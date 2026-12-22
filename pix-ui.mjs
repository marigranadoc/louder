import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.LOUDER_TEST_URL || "http://127.0.0.1:3876";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
async function run(width) {
  const p = await b.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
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
    const dialog = p.locator("dialog[open]");
    const see = () =>
      dialog.getByRole("button", { name: "Ver chave Pix" }).click();
    const creator = async () => {
      await dialog
        .getByText("Ver como criador", { exact: true })
        .first()
        .click();
      await p.waitForURL("**/demo/criador/**");
      await p.goto(base + "/app/demo/criador/configuracoes", {
        waitUntil: "domcontentloaded",
      });
      await p
        .locator(".preferences .setting")
        .filter({ hasText: "Dados de recebimento" })
        .click();
    };
    await see();
    await dialog.getByText("bia@exemplo.invalid", { exact: true }).waitFor();
    await creator();
    await p.getByText("Editar Pix", { exact: true }).click();
    const panel = p.locator(".pixPrefs");
    await panel.locator("[name=holder]").fill("Bia Teste");
    await panel.locator("[name=pixType]").selectOption("Celular");
    await panel.locator("[name=pixKey]").fill("11999999999");
    await panel.locator("[name=consent]").check();
    assert.ok(await panel.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
    await p.screenshot({ path: "/tmp/pix-settings" + width + ".jpg" });
    await panel.getByText("Salvar dados de recebimento").click();
    await panel.getByText("Mostrar chave").waitFor();
    await p.reload({ waitUntil: "domcontentloaded" });
    await panel.getByText("Mostrar chave").click();
    await panel.getByText(/Celular · .*5511999999999/).waitFor();
    const team = async () => {
      await p.goto(base + "/app/demo/produtor/caches", {
        waitUntil: "domcontentloaded",
      });
      await row.click();
      await see();
    };
    await team();
    await dialog.getByText("+5511999999999", { exact: true }).waitFor();
    await dialog.getByText("Copiar chave", { exact: true }).click();
    await dialog.getByText("Copiada", { exact: true }).waitFor();
    assert.ok(await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
    await p.screenshot({ path: "/tmp/pix-pay" + width + ".jpg" });
    await creator();
    await panel.getByText("Remover chave", { exact: true }).click();
    await panel.locator("[name=consent]").check();
    await panel.getByText("Confirmar remoção").click();
    await panel.locator("[name=pixKey]").waitFor();
    await team();
    await dialog.getByText(/ainda não cadastrou o Pix/).waitFor();
    assert.deepEqual(errors, []);
    console.log(width, "Pix OK");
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
