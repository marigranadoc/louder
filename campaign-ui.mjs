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
      await rules.fill(value);
      await check();
      await p.waitForTimeout(280);
      await p.screenshot({ path: "scratch/ux/edit" + width + ".jpg" });
      assert.ok(
        await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
      );
      await dialog.locator(".primary").click();
      await dialog.waitFor({ state: "hidden" });
      await p.reload();
      await p.locator(".gallery .tile").first().click();
      await p.getByText(value, { exact: true }).waitFor();
      await p.locator(".hero .editCampaign").click();
      assert.equal(await rules.inputValue(), value);
      await rules.fill("Cancelar teste");
      await dialog.getByText("Cancelar", { exact: true }).click();
      await p.getByText(value, { exact: true }).waitFor();
      await go(role + "/campanhas?view=list");
      await p.locator(".campaignRow .editCampaign").first().waitFor();
      await check();
      await p.locator(".campaignRow .editCampaign").first().click();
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
