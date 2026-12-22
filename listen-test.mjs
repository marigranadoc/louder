import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.LOUDER_TEST_URL || "http://127.0.0.1:3888";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
async function test(width) {
  const p = await b.newPage({
    viewport: { width, height: width < 600 ? 800 : 925 },
    isMobile: width < 600,
    hasTouch: width < 600,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(5500);
  const click = (t) =>
    p.getByText(t, { exact: true }).filter({ visible: true }).first().click();
  const shot = async (name) => {
    await p.waitForTimeout(260);
    await p.screenshot({ path: "scratch/ux/" + width + name + ".jpg" });
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      false,
    );
  };
  try {
    await p.goto(base + "/app/demo/onboarding");
    await click("Criador");
    await shot("first");
    await p.getByLabel("Arquivo da foto").setInputFiles("public/14.jpg");
    await p.waitForFunction(
      () => document.querySelector(".adjust img")?.naturalWidth,
    );
    await p.getByLabel("Zoom").fill("1.6");
    await shot("crop");
    await click("Usar foto");
    await p.locator(".photoChoose img").waitFor();
    assert.ok(
      await p
        .locator("[name=picture]")
        .evaluate((el) => el.files[0].size > 1000),
    );
    await p.goto(base + "/app/demo/criador/explorar");
    await p
      .locator(".discoverCard .player button:enabled")
      .first()
      .waitFor({ state: "attached" });
    const play = p.locator(".record");
    await play.first().click();
    await p.locator(".dock .running").waitFor();
    await click("Ver briefing e cachê");
    await p.locator(".albumBrief").waitFor();
    await shot("listen");
    const pos = () =>
      p.locator(".dock input").evaluate((el) => Number(el.value));
    const a = await pos();
    await p
      .locator(width < 600 ? "footer" : "nav")
      .getByText("Início", { exact: true })
      .first()
      .click();
    await p.waitForTimeout(450);
    assert.ok((await pos()) > a);
    await p.locator(".dock .listen button").click();
    await p.waitForTimeout(150);
    const paused = await pos();
    await p.waitForTimeout(300);
    assert.equal(await pos(), paused);
    await shot("persist");
    await p
      .locator(width < 600 ? "footer" : "nav")
      .getByText("Explorar", { exact: true })
      .first()
      .click();
    await p
      .locator(".discoverCard .player button:enabled")
      .nth(1)
      .waitFor({ state: "attached" });
    await play.nth(1).click();
    await p.locator(".dock .running").waitFor();
    assert.equal(await p.locator(".discoverCard .running").count(), 1);
    await p.locator(".dock input").focus();
    await p.keyboard.press("End");
    await p.waitForFunction(
      () =>
        document.querySelector(".dock input").value ===
          document.querySelector(".dock input").min &&
        !document.querySelector(".dock .running"),
    );
    await p.getByLabel("Fechar player").click();
    await p.locator(".dock").waitFor({ state: "detached" });
    console.log(width, "audio OK");
    await p.goto(base + "/app/demo/artista");
    await click("Nova campanha");
    await p.locator(".uxWave i").first().waitFor();
    await p.locator(".uxWave button").click();
    await p.waitForFunction(
      () => !document.querySelector(".uxWave audio").paused,
    );
    await p.locator(".uxWave button").click();
    await p.locator("[name=name]").fill("Música de teste");
    await click("Continuar");
    await click("Cover");
    await click("Continuar");
    await p.getByLabel("Abrir calendário").nth(1).click();
    await shot("calendar");
    const cal = p.locator(".calendar[open]");
    await cal.getByLabel("Próximo mês").click();
    await cal.getByText("14", { exact: true }).click();
    await cal.getByLabel("Horário").fill("18:30");
    await click("Confirmar data");
    assert.match(
      await p.locator(".calField>input").nth(1).inputValue(),
      /14T18:30/,
    );
    assert.deepEqual(errors, []);
    console.log(width, "OK");
  } catch (e) {
    console.error(width, errors, e.message.slice(0, 520));
    await shot("issue").catch(() => {});
    process.exitCode = 1;
  } finally {
    await p.close();
  }
}
try {
  await Promise.all([test(360), test(1366)]);
} finally {
  await b.close();
}
