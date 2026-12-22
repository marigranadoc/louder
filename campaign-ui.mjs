import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.LOUDER_TEST_URL || "http://127.0.0.1:3876";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
async function run(width) {
  const p = await b.newPage({
    viewport: { width, height: width < 600 ? 800 : 925 },
    isMobile: width < 600,
    hasTouch: width < 600,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(base.startsWith("https") ? 35000 : 4500);
  const go = (path) =>
    p.goto(base + "/app/demo/" + path, { waitUntil: "domcontentloaded" });
  const check = async () =>
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  try {
    await go("onboarding");
    await p.getByText("Criador", { exact: true }).first().click();
    await p.locator("[name=adult]").check();
    for (const box of await p
      .locator(".demoIdentity input[type=checkbox]")
      .all()) {
      const { width, height } = await box.boundingBox();
      assert.equal(width, 19);
      assert.equal(height, 19);
    }
    await check();
    for (const role of ["produtor", "artista"]) {
      await go(role + "/campanhas");
      await p.locator(".gallery .editCampaign").first().click();
      const dialog = p.locator("dialog[open]");
      const rules = dialog.locator("[name=rules]");
      const value = "Cante o refrão no violão. " + role;
      const field = (n) => dialog.locator("[name=" + n + "]");
      const jump = (n) => dialog.locator(".composeJump button").nth(n).click();
      const name = "Refrão " + role;
      await field("name").fill(name);
      await field("audio").setInputFiles("public/demo.mp3");
      await field("cover").setInputFiles("public/c3.jpg");
      await field("from").fill("9");
      await field("to").fill("21");
      await dialog.locator(".uxWave i").first().waitFor();
      await jump(1);
      await rules.fill(value);
      await jump(2);
      for (const mode of [
        "Só CPM",
        "Porcentagem",
        "Fixo + porcentagem",
        "Fixo por vídeo",
        "Fixo + CPM",
      ]) {
        await dialog
          .locator(".payModes")
          .getByText(mode, { exact: true })
          .click();
        const fixed = mode.startsWith("Fixo"),
          cpm = mode.includes("CPM"),
          share = mode.toLowerCase().includes("porcentagem");
        for (const [k, show] of Object.entries({
          base: fixed,
          rate: cpm,
          free: cpm,
          share,
          attribution: share,
          cap: cpm || share,
        }))
          assert.equal(await field(k).isVisible(), show, mode + " " + k);
        assert.ok(
          (await field(fixed ? "base" : cpm ? "rate" : "share").boundingBox())
            .y <
            (await dialog.locator(".composeActions").boundingBox()).y - 40,
        );
      }
      await field("unlimited").check();
      assert.equal(await field("slots").isVisible(), false);
      assert.equal(await field("budget").isDisabled(), true);
      await field("unlimited").uncheck();
      assert.ok(await field("budget").isVisible());
      await field("unlimited").check();
      await field("base").fill("155.50");
      await field("cap").fill("400");
      await field("rate").fill("9");
      const later = (d) =>
        new Date(Date.now() + 86400000 * d).toISOString().slice(0, 16);
      const due = later(18);
      await field("start").fill(later(2));
      await field("due").fill(due);
      await field("pay").fill(later(29));
      await jump(3);
      await field("licensed").check();
      await dialog.locator(".composeActions .primary").click();
      await dialog.getByText("Salvar alterações", { exact: true }).waitFor();
      await dialog.locator(".player button:enabled").first().click();
      await dialog.locator(".player.running").waitFor();
      await dialog.locator(".player button").click();
      await check();
      await p.waitForTimeout(280);
      await p.screenshot({ path: "scratch/ux/edit" + width + ".jpg" });
      assert.ok(
        await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
      );
      await dialog.locator(".composeActions .primary").click();
      await dialog.waitFor({ state: "hidden" });
      await p.reload();
      await p.locator(".hero h1").filter({ hasText: name }).waitFor();
      await p.getByText(value, { exact: true }).waitFor();
      await p.locator(".hero .editCampaign").click();
      assert.equal(await rules.inputValue(), value);
      assert.equal(await field("name").inputValue(), name);
      assert.equal(await field("from").inputValue(), "9");
      assert.equal(await field("to").inputValue(), "21");
      assert.equal(await field("model").inputValue(), "Fixo + CPM");
      assert.equal(await field("base").inputValue(), "155.5");
      assert.equal(await field("rate").inputValue(), "9");
      assert.ok(await field("unlimited").isChecked());
      assert.equal(await field("due").inputValue(), due);
      await dialog.locator(".uxWave i").first().waitFor();
      await jump(1);
      await rules.fill("Cancelar teste");
      await dialog.getByText("Cancelar", { exact: true }).click();
      await p.getByText(value, { exact: true }).waitFor();
      await go(role + "/campanhas?view=list");
      await p.locator(".campaignRow .editCampaign").first().waitFor();
      await check();
      await p
        .locator(".campaignRow")
        .filter({ hasText: name })
        .locator(".editCampaign")
        .first()
        .click();
      assert.equal(await rules.inputValue(), value);
      console.log(width, role, "OK");
    }
    assert.deepEqual(errors, []);
  } catch (e) {
    console.error(
      width,
      e.message.slice(0, 400),
      errors,
      (await p.locator("body").innerText()).slice(-210),
    );
    process.exitCode = 1;
  } finally {
    await p.close();
  }
}
try {
  await Promise.all([run(360), run(1366)]);
} finally {
  await b.close();
}
