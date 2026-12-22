import "./test-env.mjs";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { cost, link, reserve, stats, day } from "./model.mjs";
import { spawn } from "node:child_process";
import { once } from "node:events";
test("CPM proporcional em centavos, franquia, arredondamento e teto", () => {
  let c = { base: 15000, rate: 600, free: 10000, cap: 45000 };
  assert.deepEqual(
    [8000, 42500, 60000, 90000, null].map((v) => cost(c, v)),
    [15000, 34500, 45000, 45000, null],
  );
  assert.equal(cost({ ...c, base: 0, free: 0, rate: 800 }, 42500), 34000);
  assert.equal(cost({ ...c, base: 0, free: 0, rate: 500 }, 1), 1);
});
test("A URL de um post independe do rastreamento", () => {
  assert.equal(
    link("https://instagram.com/reel/abc/?utm=1", "Reel"),
    link("https://www.instagram.com/reel/abc", "Reel"),
  );
  assert.throws(() => link("https://instagram.com/reel/abc/", "TikTok"));
});
test("Cobertura, pessoas distintas e ausência de métricas", () => {
  let a = Array.from({ length: 12 }, (_, j) => ({
    email: j % 10,
    status: "Publicado",
    amount: 25000,
    metric: j < 10 ? { views: 40000, likes: 100, comments: 100 } : null,
  }));
  a.push({ status: "Aprovado", amount: 60000 });
  assert.deepEqual(stats(a), {
    posts: 12,
    count: 10,
    people: 10,
    files: 1,
    views: 400000,
    cpm: 625,
    eng: 0.5,
  });
  assert.equal(
    stats([{ status: "Publicado", metric: { views: 0 } }]).cpm,
    null,
  );
});
test("Orçamento e vaga liberada após expiração", () => {
  let c = { id: 1, slots: 1, budget: 200, cap: 150 },
    i = { cid: 1, state: "Convite", cap: 150 };
  assert.throws(() => reserve(c, [i], 1));
  assert.throws(() => reserve({ ...c, slots: 2 }, [i], 1));
  reserve(c, [{ ...i, state: "Expirado" }], 1);
});
test("API • isolamento, última vaga, revogação, revisão concorrente e contestação", async (t) => {
  let app = spawn(process.execPath, ["server.mjs"], {
    env: { ...process.env, PORT: 3999, DB: ":memory:" },
  });
  t.after(() => app.kill());
  await once(app.stdout, "data");
  let cookie = "";
  async function req(path, data) {
    let res = await fetch("http://localhost:3999/api/" + path, {
      headers: { cookie, "Content-Type": "application/json", "X-Louder": 1 },
      method: data ? "POST" : "GET",
      body: JSON.stringify(data),
    });
    if (res.headers.has("set-cookie"))
      cookie = res.headers.get("set-cookie").split(";")[0];
    return res.json();
  }
  let { org } = await req("login", { action: "demo" }),
    d = await req("state"),
    action = (action, i, rest = {}) =>
      req("action", { action, id: i.id, rev: i.rev, ...rest });
  let r = d.items.find((i) => i.status === "Em revisão");
  assert.equal(
    (
      await Promise.all(
        [1, 2].map(() => action("approve", r, { confirm: true })),
      )
    ).filter((x) => x.ok).length,
    1,
  );
  let a = d.campaigns[0],
    c = d.campaigns[1];
  let inv = d.items.find((i) => i.state === "Convite");
  assert.ok((await action("message", inv, { text: "Antes do aceite" })).error);
  const thread = d.items.find(
    (x) => x.state === "Aceito" && x.email === d.contacts[0].email,
  );
  assert.ok((await action("message", thread, { text: "Vamos gravar?" })).ok);
  const track = {
    artist: d.artists[0].id,
    name: "Canção",
    version: "Original",
    from: 0,
    to: 12,
    audio: "/demo.mp3",
  };
  assert.ok((await action("saveTrack", {}, track)).ok);
  await action("revoke", inv);
  assert.ok((await req("preview/" + org + "/" + inv.id)).error);
  await req("login", { action: "switch", org, id: "p0" });
  let mine = await req("state");
  const received = mine.items.find((x) => x.id === thread.id);
  assert.equal(received.rev, thread.rev);
  const msg = received.messages.at(-1);
  assert.equal(msg.text, "Vamos gravar?");
  assert.equal(msg.side, "team");
  assert.ok((await action("readChat", thread, { last: msg.id })).ok);
  assert.ok((await action("message", thread, { text: "   " })).error);
  assert.ok((await action("message", thread, { text: "Sim" })).ok);
  const other = d.items.find(
    (x) => x.state === "Aceito" && x.email !== mine.email,
  );
  assert.ok((await action("message", other, { text: "oi" })).error);
  assert.ok((await action("saveTrack", {}, track)).error);
  assert.ok(!mine.tracks?.length);
  assert.ok(mine.items.every((i) => i.email === mine.email));
  assert.ok(mine.campaigns.every((c) => !c.budget));
  assert.ok((await action("phase", a, { phase: "Pausada" })).error);
  let i = mine.items.find((i) => i.status === "Publicado");
  assert.ok((await action("metrics", i, { at: i.published + day })).error);
  assert.ok((await action("dispute", i, { reason: "Valor" })).ok);
  await req("login", { action: "switch", org });
  assert.ok((await action("phase", a, { phase: "Encerrada" })).error);
  let draft = {
    ...a,
    id: null,
    name: "Teste",
    slots: 1,
    draft: true,
    audio: null,
    cover: null,
  };
  assert.ok((await action("campaign", {}, draft)).ok);
  let x = (await req("state")).campaigns[0];
  let audio = new FormData();
  audio.append(
    "file",
    new Blob([readFileSync("public/demo.mp3")], { type: "audio/mpeg" }),
    "demo.mp3",
  );
  let { url } = await (
    await fetch("http://localhost:3999/api/file", {
      headers: { cookie, "X-Louder": 1 },
      method: "POST",
      body: audio,
    })
  ).json();
  let payload = {
    ...draft,
    id: x.id,
    draft: false,
    audio: url,
    licensed: true,
  };
  assert.ok(
    (await action("campaign", x, { ...payload, to: 65, duration: 600 })).error,
  );
  assert.ok((await action("campaign", x, payload)).ok);
  let race = await Promise.all(
    ["p1", "p2"].map((id) => action("invite", x, { ids: [id] })),
  );
  assert.equal(race.filter((r) => r.ok).length, 1);
  let invs = (await req("state")).items.filter((i) => i.cid === x.id);
  assert.equal(invs.length, 1);
  let invited = invs[0];
  await req("login", {
    action: "switch",
    org,
    id: d.contacts.find((c) => c.email === invited.email).id,
  });
  assert.equal(
    (await fetch("http://localhost:3999" + url, { headers: { cookie } }))
      .status,
    200,
  );
  await req("login", { action: "switch", org });
  await action("revoke", invited);
  await req("login", {
    action: "switch",
    org,
    id: d.contacts.find((c) => c.email === invited.email).id,
  });
  assert.equal(
    (await fetch("http://localhost:3999" + url, { headers: { cookie } }))
      .status,
    400,
  );
  await req("login", { action: "switch", org });
  await t.test(
    "Dois formatos compartilham a vaga e a peça, com valores próprios",
    async () => {
      const invite = (type, base) =>
        action("invite", x, {
          ids: ["p1"],
          offers: { p1: { type, base, official: "https://example.com/audio" } },
        });
      assert.ok((await invite("Reel", 20000)).ok);
      assert.ok((await invite("UGC", 30000)).ok);
      assert.ok((await invite("TikTok", 1000000)).error);
      let selected = async () =>
        (await req("state")).items.filter(
          (i) => i.cid === x.id && ["Convite", "Aceito"].includes(i.state),
        );
      let list = await selected();
      assert.equal(list.length, 2);
      assert.equal(list[0].piece, list[1].piece);
      assert.equal(list[0].cap, 30000);
      assert.equal(list[1].cap, 20000);
      let switchTo = async (id) => req("login", { action: "switch", org, id });
      await switchTo("p1");
      for (let item of await selected()) {
        assert.ok(
          (await action("accept", item, { adult: true, handle: item.handle }))
            .ok,
        );
        assert.ok(
          (await action("accept", item, { adult: true, handle: item.handle }))
            .error,
        );
      }
      let current = async (type) =>
        (await selected()).find((i) => i.type === type);
      await switchTo();
      let item = await current("Reel");
      assert.ok(
        (
          await action("requestChange", item, {
            base: 28000,
            due: item.due,
            reason: "Ajuste do escopo",
            rules: "Teste",
            rights: "Orgânico",
          })
        ).ok,
      );
      assert.ok((await action("agreeChange", await current("Reel"))).error);
      await switchTo("p1");
      assert.equal((await current("Reel")).agreement.base, 20000);
      assert.ok((await action("agreeChange", await current("Reel"))).ok);
      item = await current("Reel");
      assert.equal(item.previous[0].terms.base, 20000);
      assert.equal(item.agreement.base, 28000);
      assert.equal(item.version, 2);
      assert.ok(
        (await action("requestCancel", item, { reason: "Retirada" })).ok,
      );
      assert.ok(
        (
          await action("submit", await current("UGC"), {
            url: "https://example.com/arquivo",
          })
        ).ok,
      );
      await switchTo();
      assert.ok((await action("agreeChange", await current("Reel"))).ok);
      assert.ok(
        (await action("approve", await current("UGC"), { confirm: true })).ok,
      );
      item = await current("UGC");
      assert.equal(item.amount, 30000);
      assert.equal(item.status, "Aprovado");
      assert.ok(item.licenseEnd > item.approved);
      assert.equal(item.url, undefined);
      assert.ok((await action("phase", x, { phase: "Encerrada" })).ok);
    },
  );
  let form = new FormData();
  form.append("file", new Blob(["photo"], { type: "image/png" }), "x.png");
  let f = await (
    await fetch("http://localhost:3999/api/file", {
      headers: { cookie, "X-Louder": 1 },
      method: "POST",
      body: form,
    })
  ).json();
  await req("login", { action: "demo" });
  assert.ok((await req(f.url.slice(5))).error);
  assert.ok((await action("phase", x, { phase: "Aberta" })).error);
});
test("Porcentagem por vídeo, teto, aprovação e conferência de receita", async () => {
  const { mutate } = await import("./campaigns.mjs");
  const c = {
    id: "music",
    name: "Música",
    share: 1250,
    cap: 50000,
    base: 15000,
    rate: 0,
    type: "UGC",
    state: "Aberta",
    pay: Date.now() + day,
  };
  assert.equal(cost(c, 99999), null);
  assert.equal(cost(c, null, 100000), 27500);
  assert.equal(cost({ ...c, base: 0 }, null, 4), 1);
  assert.equal(cost(c, null, 900000), 50000);
  const i = {
    id: "item",
    cid: c.id,
    state: "Aceito",
    status: "Em revisão",
    rev: 1,
    email: "creator@example.test",
    history: [],
  };
  const o = {
    owner: "team@example.test",
    items: [i],
    campaigns: [c],
    contacts: [],
    events: [],
  };
  const run = (action, team = true) =>
    mutate(
      {
        s: { org: "test", email: team ? o.owner : i.email },
        team,
        o,
        body: {
          action,
          id: i.id,
          rev: i.rev,
          confirm: true,
          method: "Pix",
          provider: "Teste",
          reference: "ABCDE",
          at: Date.now(),
          amount: 27500,
          source: "Cupom na semana de estreia",
          revenue: 100000,
        },
      },
      { uuid: () => crypto.randomUUID(), mail: async () => {} },
    );
  await run("approve");
  assert.equal(i.amount, null);
  await assert.rejects(run("paid"));
  await assert.rejects(run("revenue", false));
  await run("revenue");
  assert.equal(i.amount, 27500);
  await run("paid");
  await assert.rejects(run("revenue"));
});
