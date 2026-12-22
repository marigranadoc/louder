import "./test-env.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { createInterface } from "node:readline";
import { chromium } from "playwright";
import { seed } from "./seed.mjs";
import { day } from "./model.mjs";

// Caixa local descartável. Não há encaminhamento de mensagens.
const messages = [];
function mailbox(socket) {
  let body = null;
  socket.write("220 localhost SMTP\r\n");
  createInterface({ input: socket }).on("line", (line) => {
    if (body !== null) {
      if (line !== ".") {
        body.push(line);
        return;
      }
      messages.push(body.join("\n").replace(/=\n/g, ""));
      body = null;
    } else if (line === "DATA") {
      body = [];
      socket.write("354 Start\r\n");
      return;
    } else if (line === "QUIT") {
      socket.end("221 Bye\r\n");
      return;
    }
    socket.write("250 OK\r\n");
  });
}
let base, env, browser;
async function page(t) {
  const p = await browser.newPage();
  t.after(() => p.close());
  p.setDefaultTimeout(5500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, []));
  return p;
}
function client() {
  let cookie = "";
  async function req(path, data) {
    const file = data instanceof FormData;
    const r = await fetch(base + "/api/" + path, {
      headers: {
        cookie,
        "X-Louder": "1",
        ...(file ? {} : { "Content-Type": "application/json" }),
      },
      method: data ? "POST" : "GET",
      body: file ? data : JSON.stringify(data),
    });
    if (r.headers.has("set-cookie"))
      cookie = r.headers.get("set-cookie").split(";")[0];
    const v = await r.json();
    assert.ok(r.ok, v.error);
    return v;
  }
  async function upload(audio, receipt = false) {
    const f = new FormData(),
      name = audio ? "demo.mp3" : "c2.jpg";
    f.append(
      "file",
      new Blob([readFileSync("public/" + name)], {
        type: audio ? "audio/mpeg" : "image/jpeg",
      }),
      name,
    );
    if (receipt) f.append("purpose", "receipt");
    return (await req("file", f)).url;
  }
  return {
    req,
    readFile: (path) => fetch(base + path, { headers: { cookie } }),
    upload,
    state: () => req("state"),
    login: (data) => req("login", data),
    act: (action, data = {}) => req("action", { action, ...data }),
  };
}
async function demo() {
  const api = client(),
    { state, act, login } = api;
  const { org } = await login({ action: "demo" });
  const d = await state();
  const role = (id) => login({ action: "switch", org, id });
  const item = async (id) => (await state()).items.find((i) => i.id === id);
  const update = async (id, a, data) =>
    act(a, { id, rev: (await item(id)).rev, ...data });
  return { ...api, d, role, item, update, org };
}
async function campaign(api, opts = {}) {
  const { id, cover, ...c } = seed().campaigns[0];
  await api.act("campaign", {
    ...c,
    name: "Faixa QA",
    audio: await api.upload(true),
    licensed: true,
    ...opts,
  });
  return (await api.state()).campaigns[0].id;
}
test("Fluxos complementares", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "louder-qa-"));
  const smtp = createServer(mailbox).listen(0, "127.0.0.1");
  await once(smtp, "listening");
  const port = 3979;
  base = "http://127.0.0.1:" + port;
  env = {
    ...process.env,
    PORT: port,
    DB: join(dir, "qa.sqlite"),
    PUBLIC_URL: base,
    SMTP_URL: "smtp://127.0.0.1:" + smtp.address().port,
    MAIL_FROM: "qa@example.test",
    SUPPORT_EMAIL: "",
  };
  const app = spawn(process.execPath, ["server.mjs"], {
    env,
    stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(async () => {
    await browser?.close();
    if (app.exitCode === null) {
      app.kill();
      await once(app, "exit");
    }
    smtp.close();
    rmSync(dir, { recursive: true, force: true });
  });
  await once(app.stdout, "data");
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  await t.test(
    "Código por SMTP local, criação de escritório, gestor, verificação de artista e convite",
    async (t) => {
      const p = await page(t);
      await p.goto(base + "/entrar");
      const field = (n) => p.locator('[name="' + n + '"]');
      await field("email").fill("owner-" + Date.now() + "@example.test");
      await p.getByText("Enviar acesso", { exact: true }).click();
      await field("pin").waitFor();
      const pin = messages
        .at(-1)
        .match(/\b\d{6}\b/g)
        .at(-1);
      await field("pin").fill(pin);
      await p.getByRole("button", { name: "Entrar", exact: true }).click();
      await p.getByText("Artista ou produtor", { exact: true }).click();
      await p.getByText("Vários artistas", { exact: true }).click();
      await field("user").fill("Equipe QA");
      await field("Instagram").fill("@equipe");
      await field("name").fill("Escritório QA");
      await p.getByText("Continuar", { exact: true }).click();
      await p.getByText("Entrar no painel", { exact: true }).click();
      await p.locator("aside .office").waitFor();
      const state = async () =>
        (await p.request.get(base + "/api/state")).json();
      const d = await state();
      assert.equal(d.name, "Escritório QA");
      assert.equal(d.owner, true);
      const post = async (action, data) => {
        const res = await p.request.post(base + "/api/action", {
          headers: { "X-Louder": "1" },
          data: { action, ...data },
        });
        const result = await res.json();
        assert.ok(result.ok, result.error);
      };
      const email = "gestor-" + Date.now() + "@example.test";
      await post("member", { email });
      const mgr = client();
      await mgr.login({ email });
      await mgr.login({
        email,
        org: d.org,
        pin: messages
          .at(-1)
          .match(/\b\d{6}\b/g)
          .at(-1),
      });
      assert.equal((await mgr.state()).team, true);
      await assert.rejects(mgr.act("member", { email: "extra@example.test" }));
      await mgr.act("artist", {
        name: "Artista QA",
        genre: "Pop",
        url: "https://example.test/artista",
      });
      const artist = (await state()).artists[0].id;
      await mgr.act("contact", {
        name: "Pessoa QA",
        email: "pessoa-" + Date.now() + "@example.test",
        type: "Reel",
        handle: "pessoaqa",
      });
      const ids = [(await state()).contacts[0].id],
        id = await campaign(mgr, { artist });
      const ops = (action, key) =>
        execFileSync(
          process.execPath,
          ["operations.mjs", action, d.org, key, "QA"],
          { env },
        );
      await assert.rejects(mgr.act("invite", { id, ids }), /vínculo/);
      ops("verify", artist);
      await mgr.act("invite", { id, ids });
      const inv = (await state()).items[0];
      ops("suspend", artist);
      assert.equal((await state()).items[0].state, "Suspenso");
      ops("verify", artist);
      ops("resume", inv.id);
      const creator = client();
      await creator.login({ email: inv.email });
      await creator.login({
        email: inv.email,
        pin: messages
          .at(-1)
          .match(/\b\d{6}\b/g)
          .at(-1),
        org: d.org,
        id: inv.id,
      });
      assert.equal((await creator.state()).items[0].id, inv.id);
      await creator.login({ action: "logout" });
      assert.equal((await creator.state()).guest, true);
    },
  );
  await t.test(
    "Rede, duplicidade, favoritos, perfil e bloqueio de novos convites",
    async () => {
      const { act, role, state, d } = await demo();
      const contact = {
        name: "Contato QA",
        email: "teste@example.test",
        handle: "TesteQA",
        type: "Reel",
      };
      await act("contact", contact);
      await assert.rejects(
        act("contact", { ...contact, handle: "@testEqa" }),
        /existente/,
      );
      const id = (await state()).contacts.at(-1).id;
      await act("fav", { id });
      assert.ok((await state()).contacts.at(-1).fav);
      await role(id);
      const profile = {
        name: "Nome QA",
        handle: "@test e",
        mode: "UGC",
        network: "Instagram",
      };
      await assert.rejects(act("profile", profile));
      await act("profile", { ...profile, adult: true });
      assert.equal((await state()).profile.name, profile.name);
      await act("block");
      await role();
      const invite = () => act("invite", { id: d.campaigns[0].id, ids: [id] });
      await assert.rejects(invite(), /indisponível/);
      await role(id);
      await act("block");
      await role();
      await invite();
    },
  );
  await t.test(
    "Denúncia, suspensão, retomada, lembrete, recusa e cancelamento",
    async () => {
      const api = await demo(),
        { role, state, act, update, item } = api;
      const id = await campaign(api);
      await act("invite", { id, ids: ["p2", "p3"] });
      const inv = (await state()).items.find(
        (i) => i.cid === id && i.email.startsWith("p2@"),
      );
      await update(inv.id, "remind");
      await role("p2");
      await update(inv.id, "report", { reason: "Conferir autoria" });
      assert.equal((await item(inv.id)).state, "Suspenso");
      await role();
      await update(inv.id, "resume");
      await role("p2");
      await update(inv.id, "decline");
      await role();
      assert.equal((await item(inv.id)).state, "Recusado");
      await act("phase", { id, phase: "Cancelada" });
      assert.equal(
        (await state()).items.find((i) => i.cid === id && i.id !== inv.id)
          .state,
        "Revogado",
      );
    },
  );
  await t.test(
    "Pausa, prévia, ajuste, reenvio, publicação e recusa de mudança",
    async () => {
      const api = await demo(),
        { role, state, act, update, item } = api;
      const cid = await campaign(api, { preview: true });
      await act("invite", { id: cid, ids: ["p1"] });
      const { id, handle } = (await state()).items[0];
      const phase = (phase) => act("phase", { id: cid, phase });
      await phase("Pausada");
      await role("p1");
      const accept = () => update(id, "accept", { handle, adult: true });
      await assert.rejects(accept());
      await role();
      await phase("Aberta");
      await role("p1");
      await accept();
      await role();
      await assert.rejects(phase("Cancelada"));
      await update(id, "requestCancel", { reason: "Alteração de plano" });
      await role("p1");
      await update(id, "denyChange");
      assert.equal((await item(id)).state, "Aceito");
      await update(id, "submit", { url: "https://example.test/v1" });
      await role();
      await update(id, "adjust", {
        reason: "Usar refrão",
        due: Date.now() + day,
      });
      await role("p1");
      assert.equal((await item(id)).status, "Ajuste");
      await update(id, "submit", { url: "https://example.test/v2" });
      await role();
      await update(id, "approve", { confirm: true });
      await role("p1");
      assert.equal((await item(id)).status, "Aguardando link");
      await assert.rejects(
        update(id, "submit", {
          url: "https://example.test/post",
          published: Date.now(),
        }),
      );
      await update(id, "submit", {
        url: "https://www.instagram.com/reel/TesteQA/?utm_medium=test",
        published: Date.now(),
      });
      await role();
      await update(id, "approve", { confirm: true });
      const result = await item(id);
      assert.equal(result.status, "Publicado");
      assert.ok(!result.url.includes("?"));
      assert.equal(result.adjustments, 1);
      await phase("Em apuração");
      await assert.rejects(phase("Encerrada"));
    },
  );
  await t.test(
    "Leitura preliminar, devolução de captura, queda nas views, contestação e pagamento",
    async () => {
      const { d, role, item, update, upload, readFile, req } = await demo();
      const i = d.items.find((i) => i.status === "Publicado" && !i.metric);
      const { id, published } = i;
      const pid = d.contacts.find((p) => p.email === i.email).id;
      await role(pid);
      await update(id, "early", { at: published + day, views: 7500 });
      const data = {
        file: await upload(false),
        views: 7100,
        likes: 90,
        comments: 3,
        at: published + 7 * day,
      };
      await assert.rejects(
        update(id, "metrics", { ...data, at: data.at - 1 }),
        /168/,
      );
      await update(id, "metrics", data);
      await role();
      await update(id, "reject", { reason: "Imagem cortada" });
      await role(pid);
      await update(id, "metrics", { ...data, file: await upload(false) });
      await role();
      assert.ok((await item(id)).reading.previous);
      await assert.rejects(update(id, "validate", { confirm: true }));
      await update(id, "validate", {
        confirm: true,
        reason: "Ajuste de audiência conferido",
      });
      await role(pid);
      await update(id, "dispute", { reason: "Revisar cachê" });
      await role();
      await assert.rejects(update(id, "paid"));
      await update(id, "resolve", { reason: "Valor conferido" });
      const amount = (await item(id)).amount;
      const transfer = {
        method: "Pix",
        provider: "Banco teste",
        at: Date.now(),
        amount,
        confirm: true,
      };
      await assert.rejects(update(id, "paid", transfer));
      const proof = await upload(false, true);
      const b = { ...transfer, proof };
      for (const wrong of [
        { method: "?" },
        { amount: 1 },
        { confirm: false },
        { at: Date.now() + day },
        { proof: data.file },
      ])
        await assert.rejects(update(id, "paid", { ...b, ...wrong }));
      await update(id, "paid", b);
      assert.equal((await item(id)).paid, undefined);
      await assert.rejects(update(id, "paid", b));
      await assert.rejects(update(id, "receive", transfer));
      await role(d.contacts.find((p) => p.id !== pid).id);
      assert.ok(!(await readFile(proof)).ok);
      await role(pid);
      assert.ok((await readFile(proof)).ok);
      await assert.rejects(update(id, "receive"));
      await update(id, "dispute", { reason: "Não recebi" });
      await assert.rejects(update(id, "receive", transfer));
      await role();
      await update(id, "resolve", { reason: "Conferido e corrigido" });
      assert.equal((await item(id)).payment, null);
      await update(id, "paid", { ...transfer, reference: "PIX1234" });
      await role(pid);
      await req("pix", {
        action: "save",
        type: "E-mail",
        key: "teste@example.test",
        holder: "Teste",
        confirm: true,
        version: null,
      });
      await update(id, "receive", transfer);
      assert.ok((await item(id)).received);
      assert.equal((await item(id)).paid, transfer.at);
      await assert.rejects(update(id, "receive", transfer));
      await role();
      await assert.rejects(req("pix", { action: "partner", id }));
    },
  );
  await t.test(
    "Download CSV restrito à busca, com valores e colunas",
    async (t) => {
      const p = await page(t);
      await p.goto(base + "/entrar");
      await p.getByText("Explorar como escritório").click();
      await p.locator("nav").getByText("Cachês").click();
      await p.locator(".tools input").fill("@biamendes");
      const rows = await p.locator(".entry").count();
      assert.ok(rows > 0);
      const [download] = await Promise.all([
        p.waitForEvent("download"),
        p.getByText("CSV", { exact: true }).click(),
      ]);
      const data = readFileSync(await download.path(), "utf8")
        .trim()
        .split("\r\n");
      assert.match(data.shift(), /Apurado R\$/);
      assert.equal(data.length, rows);
      assert.ok(
        data.every(
          (line) =>
            line.includes("@biamendes") && line.split(";").length === 26,
        ),
      );
    },
  );
  async function office(t) {
    const p = await page(t);
    await p.goto(base + "/entrar");
    await p.getByText("Explorar como escritório").click();
    await p.locator("aside .office").waitFor();
    return p;
  }
  await t.test(
    "Rascunho criado, editado e reaberto após recarregar",
    async (t) => {
      const p = await office(t);
      await p.getByText("Nova campanha", { exact: true }).click();
      const name = p.locator("dialog [name=name]");
      await name.fill("Rascunho QA");
      await p.getByText("Salvar rascunho").click();
      await p.getByText("Editar rascunho").click();
      assert.equal(await name.inputValue(), "Rascunho QA");
      await name.fill("Segunda versão");
      await p.getByText("Salvar rascunho").click();
      await p.locator(".hero h1").getByText("Segunda versão").waitFor();
      await p.reload();
      await p.getByText("Editar rascunho").waitFor();
      assert.equal(await p.locator(".hero h1").innerText(), "Segunda versão");
    },
  );
  await t.test(
    "Notificações, revisão, agenda e histórico da rede",
    async (t) => {
      const p = await office(t);
      await p.locator("aside .bell").click();
      await p.locator("dialog .task").first().click();
      await p.locator(".entry").first().waitFor();
      assert.equal(await p.locator(".entry").count(), 3);
      await p.locator("aside .bell").click();
      await p.getByText("Abrir agenda", { exact: true }).click();
      await p.locator(".agenda .entry").first().click();
      await p.locator("dialog.drawer").waitFor();
      await p.keyboard.press("Escape");
      await p.locator("nav").getByText("Início").click();
      await p.getByText("Minha rede", { exact: true }).click();
      await p.getByLabel("Favoritos").click();
      assert.equal(await p.locator(".entry").count(), 3);
      await p.getByTitle("Histórico").first().click();
      await p.getByText("Convidar", { exact: true }).click();
      await p.locator("dialog input:checked").first().waitFor();
    },
  );
  await t.test(
    "Campanhas salvas persistem e a fila de áudio permite pular e desfazer",
    async (t) => {
      const p = await office(t);
      await p.locator("nav").getByText("Campanhas", { exact: true }).click();
      await p.locator(".gallery .save").first().click();
      await p.reload();
      await p.locator(".moreOptions").click();
      await p.getByText("Apenas salvas").click();
      assert.equal(await p.locator(".tile").count(), 1);
      await p.locator(".moreOptions").click();
      await p.getByText("Todas as campanhas", { exact: true }).click();
      await p.getByText("Ouvir faixas", { exact: true }).click();
      const title = p.locator(".listen .caption h2");
      const first = await title.innerText();
      await p.getByText("Pular").click();
      assert.notEqual(await title.innerText(), first);
      await p.getByText("Desfazer").click();
      assert.equal(await title.innerText(), first);
    },
  );
  await t.test(
    "Criador em 360 px altera perfil e abre proposta pela lista de convites",
    async (t) => {
      const p = await page(t);
      await p.setViewportSize({ width: 360, height: 800 });
      await p.goto(base + "/entrar");
      await p.getByText("Explorar como criador").click();
      await p.locator("footer").getByText("Perfil").click();
      await p
        .getByRole("button", { name: "Editar perfil", exact: true })
        .click();
      for (const [k, v] of Object.entries({
        name: "Nome QA",
        handle: "@criadorqa",
        network: "Instagram",
      }))
        await p.locator("dialog [name=" + k + "]").fill(v);
      await p.locator("dialog [name=adult]").check();
      await p.getByText("Salvar perfil").click();
      await p.locator("dialog").waitFor({ state: "detached" });
      await p.reload();
      await p.locator('header [title="Menu"]').click();
      await p
        .locator("dialog nav")
        .getByText("Parcerias", { exact: true })
        .click();
      await p.locator(".tabs").getByText("Convites").click();
      await p.locator(".discoverCard").getByText("Ver convite").first().click();
      await p.locator(".proposal").first().waitFor();
      assert.equal(
        (await (await p.request.get(base + "/api/state")).json()).profile.name,
        "Nome QA",
      );
    },
  );
  await t.test("Filtros de entregas e limpeza da busca", async (t) => {
    const p = await office(t);
    await p.locator("nav").getByText("Entregas").click();
    const input = p.locator(".tools input");
    await input.waitFor();
    const total = await p.locator(".entry").count();
    await input.fill("porteira");
    await p.getByText("Filtros", { exact: true }).click();
    await p.locator("dialog [name=rede]").selectOption("Reel");
    await p.getByText("Aplicar", { exact: true }).click();
    await p.locator("dialog").waitFor({ state: "detached" });
    assert.ok((await p.locator(".entry").count()) < total);
    await p.locator(".tools .outline").first().click();
    await p.locator("dialog").getByText("Limpar filtros").click();
    await p.locator("dialog").waitFor({ state: "detached" });
    assert.equal(await input.inputValue(), "");
    assert.equal(await p.locator(".entry").count(), total);
    assert.equal(new URL(p.url()).search, "");
    await p.goBack();
    await p.waitForFunction(
      () => document.querySelector(".tools input")?.value === "porteira",
    );
    assert.ok((await p.locator(".entry").count()) < total);
    await p.goForward();
    await p.waitForFunction(
      () => document.querySelector(".tools input")?.value === "",
    );
    assert.equal(await p.locator(".entry").count(), total);
  });
  await t.test(
    "Lote excedente reverte todos os convites e a campanha pausada bloqueia o envio",
    async () => {
      const api = await demo(),
        { act, state, role, update } = api;
      const id = await campaign(api, { slots: 1 });
      await assert.rejects(act("invite", { id, ids: ["p1", "p2"] }), /Vagas/);
      assert.equal((await state()).items.filter((i) => i.cid === id).length, 0);
      await act("invite", { id, ids: ["p1"] });
      const inv = (await state()).items[0];
      await role("p1");
      await update(inv.id, "accept", { adult: true, handle: inv.handle });
      await role();
      await act("phase", { id, phase: "Pausada" });
      await role("p1");
      await assert.rejects(
        update(inv.id, "submit", {
          url: "https://www.instagram.com/reel/testelote/",
          published: Date.now(),
        }),
      );
    },
  );
});
