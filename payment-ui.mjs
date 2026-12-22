import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.LOUDER_TEST_URL || "http://127.0.0.1:3876";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
async function run(width) {
  const p = await b.newPage({
    viewport: { width, height: width === 360 ? 800 : 925 },
    isMobile: width === 360,
    hasTouch: width === 360,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(base.startsWith("https") ? 100000 : 5000);
  try {
    await p.goto(base + "/app/demo/produtor/caches", {
      waitUntil: "domcontentloaded",
    });
    const row = p
      .locator(".entry")
      .filter({ hasText: "Depois da Porteira" })
      .filter({ hasText: "@biamendes" })
      .first();
    await row.click();
    const box = p.locator(".paymentBox").last();
    await box.locator("summary").first().click();
    await box.locator("[name=provider]").fill("Banco de teste");
    await box.locator("[name=confirmPayment]").check();
    await box.getByText("Enviar para confirmação").click();
    await p
      .getByText(/Anexe o comprovante ou informe uma referência de pelo menos/)
      .waitFor();
    if (width === 360)
      await box.locator("[name=proof]").setInputFiles("public/c3.jpg");
    else await box.locator("[name=reference]").fill("QA12345");
    assert.ok(await box.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
    await box.getByText("Enviar para confirmação").click();
    await p.locator("dialog[open]").waitFor({ state: "hidden" });
    await p.reload({ waitUntil: "domcontentloaded" });
    assert.match(await row.innerText(), /Aguardando confirmação/);
    await row.click();
    await p
      .locator("dialog[open]")
      .getByText("Ver como criador", { exact: true })
      .first()
      .click();
    await box.locator("[name=confirmReceipt]").waitFor();
    if (width === 360)
      assert.match(await box.locator("a").getAttribute("href"), /^blob:/);
    else assert.match(await box.innerText(), /QA12345/);
    await box.locator("[name=confirmReceipt]").check();
    await box.getByRole("button", { name: "Confirmar recebimento" }).click();
    await box.getByText("Recebimento confirmado", { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log(width, "pagamento e confirmação OK");
  } catch (e) {
    console.log(
      width,
      e.message.slice(0, 230),
      errors,
      (await p.locator("body").innerText()).slice(-350),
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
