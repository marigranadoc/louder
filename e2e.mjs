import { chromium } from "playwright";
const base = process.env.LOUDER_TEST_URL || "http://localhost:3000";
let b = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  }),
  p = await b.newPage();
p.setDefaultTimeout(6000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => m.type() === "error" && console.log(m.text()));
let click = async (t) => p.getByText(t, { exact: true }).first().click(),
  field = (n) => p.locator("[name=" + n + "]");
try {
  await p.goto(base+"/app");
  await click("Nova campanha");
  await field("name").fill("Teste");
  await click("Continuar");
  await field("audio").setInputFiles("public/demo.mp3");
  await field("official").fill("https://www.instagram.com/reels/audio/123");
  await click("Continuar");
  await field("licensed").check();
  await p.locator("dialog .primary").click();
  await click("Salvar e convidar");
  await p.locator("dialog input[type=checkbox]").first().check();
  await p.locator("dialog .primary").click();
  await p.locator(".entry").first().click();
  await click("Ver como criador");
  await p.setViewportSize({ width: 360, height: 800 });
  await click("Ouvir 12 s");
  await click("Pausar");
  await click("Revisar convite");
  await field("adult").check();
  await click("Aceitar convite");
  await field("url").fill("https://www.instagram.com/reel/AbCD/");
  await field("published").fill(
    new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 16),
  );
  await click("Enviar link");
  await p.getByText("Aguardando revisão da equipe.").waitFor();
  await p.reload();
  await click("Perfil");
  await click("Minha conta");
  await click("Voltar ao escritório");
  await p.setViewportSize({ width: 1366, height: 940 });
  await click("4 entregas para revisar");
  await p.locator(".entry").filter({ hasText: "Teste" }).click();
  await field("confirm").check();
  await click("Aprovar e avançar");
  await p.locator("dialog").getByText("@anacosta · Em revisão").waitFor();
  await p.keyboard.press("Escape");
  await click("Início");
  await click("3 medições pendentes");
  const openPost = async () =>
    p
      .locator(".entry")
      .filter({ hasText: "Depois da Porteira" })
      .first()
      .click();
  await openPost();
  await click("Ver como criador");
  await field("views").fill("42500");
  await field("likes").fill("1270");
  await field("comments").fill("82");
  await field("file").setInputFiles("public/c2.jpg");
  await p.waitForTimeout(100);
  const apiState = async () =>
    (await p.request.get(base + "/api/state")).json();
  const item = (await apiState()).items.find((i) => i.cid === "c0");
  await field("at").fill(
    new Date(item.published + 7.25 * 86400000 - 3 * 3600000)
      .toISOString()
      .slice(0, 16),
  );
  await click("Enviar dados");
  await p.getByText(/Aguardando conferência/).waitFor();
  await p.locator(".account").click();
  await click("Voltar ao escritório");
  await click("3 medições pendentes");
  await openPost();
  await field("confirm").check();
  await click("Validar dados");
  await p.locator("dialog").waitFor({ state: "detached" });
  await p.locator("nav").getByText("Cachês").click();
  await p
    .locator(".entry")
    .filter({ hasText: "Depois da Porteira" })
    .filter({ hasText: "@biamendes" })
    .click();
  await click("Registrar pagamento externo");
  await p.locator("dialog").waitFor({ state: "detached" });
  await p
    .locator(".entry")
    .filter({ hasText: "Depois da Porteira" })
    .filter({ hasText: "@biamendes" })
    .click();
  await click("Ver como criador");
  await click("Confirmar recebimento");
  await p.getByText("Recebimento confirmado").waitFor();
  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Fluxo concluído");
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
await b.close();
