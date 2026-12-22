import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const base = process.env.LOUDER_TEST_URL || "http://127.0.0.1:3888",
  b = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
mkdirSync("scratch/ux", { recursive: true });
const cache = new Map();
async function test(width) {
  const p = await b.newPage({
    viewport: { width, height: width < 600 ? 800 : 925 },
    isMobile: width < 600,
    hasTouch: width < 600,
  });
  if (base.startsWith("https"))
    await p.route(base + "/**", async (r) => {
      const url = r.request().url();
      assert.equal(r.request().method(), "GET");
      if (!cache.has(url))
        cache.set(
          url,
          fetch(url).then(async (res) => ({
            status: res.status,
            contentType: res.headers.get("content-type"),
            body: Buffer.from(await res.arrayBuffer()),
          })),
        );
      await r.fulfill(await cache.get(url));
    });
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(width, e.message);
    errors.push(e.message);
  });
  p.setDefaultTimeout(base.startsWith("https") ? 20000 : 4500);
  const loc = (s) => p.locator(s).first(),
    go = async (path) => {
      await p.goto(base + path, { waitUntil: "domcontentloaded" });
    },
    field = (n) => loc('[name="' + n + '"]'),
    click = async (x) =>
      p.getByText(x, { exact: true }).filter({ visible: true }).first().click(),
    wait = (s) => loc(s).waitFor(),
    shot = async (n) => {
      await p.emulateMedia({ reducedMotion: "reduce" });
      await p.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter(
              (a) =>
                a.effect.getTiming().iterations !== Infinity &&
                a.effect.getTiming().duration < 1200,
            )
            .map((a) => a.finished.catch(() => {})),
        ),
      );
      const over = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (over > 1) errors.push("overflow " + n + " " + over);
      await p.screenshot({
        path: "scratch/ux/" + width + n + ".jpg",
        timeout: 4000,
      });
    };
  try {
    await go("/");
    await wait(".uxEntry");
    await shot("home");
    await click("Explorar oportunidades");
    await wait(".discoverCard");
    await shot("browse");
    await click("Salvar");
    await p.reload();
    await click("Salvas (1)");
    assert.equal(await p.locator(".discoverCard").count(), 1);
    await click("Ver briefing e cachê");
    await field("pitch").fill("Cover com violão e voz");
    await click("Enviar candidatura");
    await p.getByText(/Candidatura · Pendente/).waitFor();
    await click("Ver como produtor");
    await wait("button.uxUrgent");
    await shot("prod");
    await click("Analisar");
    await click("Convidar");
    await p
      .getByText(/Convite enviado/)
      .first()
      .waitFor();
    await click("Ver como criador");
    await wait(".spotlightSong");
    await shot("creator");
    await go("/app/demo/criador/parcerias");
    await click("Convites");
    await loc(".discoverCard")
      .filter({ hasText: "Última Moda" })
      .getByText("Ver convite")
      .click();
    await click("Revisar convite");
    await field("adult").check();
    await click("Aceitar convite");
    await wait(".uxProgress");
    await shot("work");
    await click("Conversar com a equipe");
    await p
      .getByLabel("Mensagem", { exact: true })
      .fill("Podemos usar voz e violão?");
    await p.getByLabel("Enviar mensagem").click();
    await p.getByText("Podemos usar voz e violão?").last().waitFor();
    await loc(".uxThread summary").click();
    await shot("chat");
    await go("/app/demo/criador/caches");
    await p.locator(".uxTiles button").filter({ hasText: "Recebidos" }).click();
    await wait(".uxLine");
    await shot("earn");
    await go("/app/demo/criador/perfil");
    await click("Ver como artista");
    await wait(".personView");
    assert.ok(!(await loc(".personView").innerText()).includes("R$ 750"));
    await shot("kit");
    await p.pdf({ path: "scratch/ux/" + width + "kit.pdf", format: "A4" });

    await p.getByLabel("Fechar perfil").click();
    await go("/app/demo/produtor/explorar");
    await wait(".personTile");
    await shot("grid");
    await loc(".uxFilters summary").click();
    await click("Novos na Louder");
    await wait(".personTile");
    await click("Limpar filtros");
    await loc(".openPerson").click();
    await wait(".personView");
    await shot("person");
    console.log(width, "market OK");
    await go("/app/demo/artista");
    await click("Nova campanha");
    await field("name").fill("Balada QA");
    await wait(".uxWave i");
    await shot("builder");
    await p.getByLabel("Fechar", { exact: true }).click();
    await click("Nova campanha");
    assert.equal(await field("name").inputValue(), "Balada QA");
    await click("Continuar");
    await click("Cover");
    assert.ok((await field("rules").inputValue()).includes("refrão"));
    await click("Continuar");
    for (const m of [
      "Fixo + CPM",
      "Só CPM",
      "Porcentagem",
      "Fixo + porcentagem",
      "Fixo por vídeo",
    ]) {
      await p.locator(".payModes").getByText(m, { exact: true }).click();
      await wait(".composeQuote");
      assert.ok(!(await loc(".composeQuote").innerText()).includes("NaN"));
    }
    await click("Continuar");
    await p
      .locator(".uxOptions button")
      .filter({ hasText: "Campanha aberta" })
      .click();
    await field("licensed").check();
    await click("Revisar campanha");
    await wait(".composer .player");
    await shot("review");
    await click("Publicar campanha");
    await wait(".hero h1");
    assert.equal(await loc(".hero h1").innerText(), "Balada QA");
    await click("Candidaturas");
    await wait(".discovery");
    await go("/app/demo/onboarding");
    await click("Criador");
    await field("user").fill("Lia");
    await field("picture").setInputFiles("public/14.jpg");
    await field("adult").check();
    await field("Instagram").fill("@lia");
    await click("Continuar");
    await click("Pop");
    await click("Dança");
    await click("Entrar no painel");
    await wait(".demoBar");
    await go("/app/demo/criador/perfil");
    await wait(".folioHero img.profilePhoto");
    await shot("setup");
    await click("Editar perfil");
    await field("city").fill("Goiânia");
    await field("price").fill("320");
    await field("adult").check();
    await click("Salvar perfil");
    await p.locator("dialog").waitFor({ state: "detached" });
    await click("Editar parcerias");
    await field("credits").fill("Artista teste");
    await click("Salvar parcerias");
    await wait(".folio");
    if (process.env.LOUDER_TEST_VIDEO) {
      await loc(".highlightArea input").setInputFiles(
        process.env.LOUDER_TEST_VIDEO,
      );
      await wait(".clipItem video");
      await p.reload();
      await loc(".clipItem video").evaluate((v) => v.play());
      await shot("reel");
    }
    for (const role of ["Artista solo", "Vários artistas", "Marca"]) {
      await go("/app/demo/onboarding");
      await click("Artista ou produtor");
      await click(role);
      await field("user").fill("Rita");
      await field("name").fill("Equipe demo");
      await click("Continuar");
      await p.getByText("Informe pelo menos uma rede social.").waitFor();
      await field("TikTok").fill("@teste");
      await click("Continuar");
      await click("Pop");
      await click("Entrar no painel");
      await wait(".demoBar");
      await wait(".prodLinks");
    }
    for (const [path, sel] of [
      ["produtor/agenda", ".agenda"],
      ["produtor/entregas", ".entry"],
      ["marca/campanhas", ".gallery"],
      ["produtor/resultados", ".trend"],
      ["produtor/caches", ".entry"],
      ["criador/preferencias", ".genres"],
      ["criador/configuracoes", "article"],
      ["criador/mensagens", ".talk"],
    ]) {
      await go("/app/demo/" + path);
      await wait(sel);
      await shot(path.replace("/", "-"));
    }
    assert.deepEqual(errors, []);
    console.log(width, "OK");
  } catch (e) {
    console.log(
      width,
      e.message.slice(0, 340),
      errors,
      (await p.locator("body").innerText()).slice(-270),
    );
    process.exitCode = 1;
    await shot("failure").catch(() => {});
  } finally {
    await p.close();
  }
}
try {
  await Promise.all([test(1366), test(360)]);
} finally {
  await b.close();
}
