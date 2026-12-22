import "./test-env.mjs";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
let email = randomUUID() + "@example.test",
  base = "http://127.0.0.1:3982";
let issued = false;
const mock = createServer(async (req, res) => {
  if (
    req.url === "/auth/v1/user" &&
    req.headers.authorization === "Bearer verified-test" &&
    req.headers.apikey === "local-test"
  )
    return res.end(
      JSON.stringify({
        email,
        id: randomUUID(),
        email_confirmed_at: new Date(),
      }),
    );
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const body = JSON.parse(raw);
  if (req.headers.apikey === "local-test" && body.email === email) {
    if (req.url === "/auth/v1/otp" && body.create_user) {
      issued = true;
      return res.end("{}");
    }
    if (
      issued &&
      req.url === "/auth/v1/verify" &&
      body.type === "email" &&
      body.token === "12345678"
    ) {
      issued = false;
      return res.end(
        JSON.stringify({
          access_token: "test",
          user: { email, id: randomUUID(), email_confirmed_at: new Date() },
        }),
      );
    }
  }
  res.writeHead(400);
  res.end("{}");
});
mock.listen(0, "127.0.0.1");
await once(mock, "listening");
const app = spawn(process.execPath, ["server.mjs"], {
  env: {
    ...process.env,
    DB: ":memory:",
    PORT: 3982,
    PUBLIC_URL: base,
    SMTP_URL: "",
    SUPABASE_URL: "http://127.0.0.1:" + mock.address().port,
    SUPABASE_PUBLISHABLE_KEY: "local-test",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await once(app.stdout, "data");
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const p = await (await browser.newContext()).newPage();
  p.setDefaultTimeout(7000);
  const field = (n) => p.locator("[name=" + n + "]"),
    state = async () => (await p.request.get(base + "/api/state")).json();
  await p.goto(base + "/entrar");
  assert.equal((await state()).autoDemo, false);
  await field("email").fill(email);
  await p.getByText("Enviar acesso", { exact: true }).click();
  await field("pin").waitFor();
  const post = (data) =>
    p.request.post(base + "/api/login", { data, headers: { "X-Louder": "1" } });
  assert.equal((await post({ email, pin: "99999999" })).status(), 400);
  assert.equal((await state()).guest, true);
  await field("pin").fill("12345678");
  await p.getByRole("button", { name: "Entrar", exact: true }).click();
  await p.getByText("Artista ou produtor", { exact: true }).click();
  await p.getByText("Vários artistas", { exact: true }).click();
  await field("user").fill("Equipe QA");
  await field("Instagram").fill("@equipe");
  await field("name").fill("Louder QA");
  await p.getByText("Continuar", { exact: true }).click();
  await p.getByText("Entrar no painel", { exact: true }).click();
  await p.locator("aside .office").waitFor();
  await p.reload();
  await p.locator("aside .office").waitFor();
  assert.equal((await state()).name, "Louder QA");
  mkdirSync("scratch", { recursive: true });
  await p.screenshot({ path: "scratch/login-qa.png" });
  await post({ action: "logout" });
  assert.equal((await state()).guest, true);
  assert.equal((await post({ email, pin: "12345678" })).status(), 400);
  await p.goto(base + "/entrar");
  await field("email").fill(email);
  await p.getByText("Enviar acesso", { exact: true }).click();
  await field("pin").waitFor();
  const tab = await p.context().newPage();
  await tab.goto(base + "/#access_token=verified-test&refresh_token=discard");
  await tab.locator("aside .office").waitFor({ timeout: 6000 });
  assert.equal(tab.url().includes("#"), false);
  assert.equal((await state()).name, "Louder QA");
  await post({ action: "logout" });
  console.log(
    "OK • link em nova aba, validação de usuário e remoção do fragmento",
  );
  assert.equal((await post({ action: "demo" })).status(), 403);
  assert.equal((await post({ action: "switch" })).status(), 403);
  const orgs = new Set();
  const other = await browser.newPage();
  other.setDefaultTimeout(6000);
  await other.goto(base + "/#access_token=verified-test&type=signup");
  await other.locator("[name=email]").fill(email);
  await other.getByRole("button", { name: "Continuar", exact: true }).click();
  await other.locator("aside .office").waitFor();
  assert.equal(other.url(), base + "/app");
  assert.equal((await state()).guest, true);
  await other.close();
  console.log("OK • confirmação em outro navegador e isolamento da sessão");
  for (const [role, label] of [
    ["creator", "Criador"],
    ["artist", "Artista solo"],
    ["artist", "Vários artistas"],
    ["brand", "Marca"],
  ]) {
    email = randomUUID() + "@example.test";
    const signIn = async () => {
      await p.goto(base + "/app");
      await field("email").fill(email);
      await p.getByText("Enviar acesso", { exact: true }).click();
      await field("pin").fill("12345678");
      await p.getByRole("button", { name: "Entrar", exact: true }).click();
    };
    await signIn();
    await p
      .getByText(role === "creator" ? "Criador" : "Artista ou produtor", {
        exact: true,
      })
      .click();
    if (role !== "creator") await p.getByText(label, { exact: true }).click();
    await field("TikTok").fill("@teste");
    await field("user").fill("Teste " + label);
    if (role === "creator") {
      await field("adult").check();
    } else await field("name").fill("Equipe " + label);
    await p.getByText("Continuar", { exact: true }).click();
    await p.getByText("Entrar no painel", { exact: true }).click();
    await p.locator("aside .office").waitFor();
    let data = await state();
    assert.equal(data.role, role);
    assert.equal(data.solo, label === "Artista solo");
    if (data.solo) {
      assert.equal(data.artists.length, 1);
      assert.equal(data.artists[0].verified, false);
      assert.equal(await p.locator(".artists").count(), 0);
      await p.getByText("Nova campanha", { exact: true }).click();
      assert.equal(await field("artist").inputValue(), data.artists[0].id);
      await p.keyboard.press("Escape");
    }
    assert.equal(data.team, role !== "creator");
    assert.equal(data.email, email);
    assert.equal(data.campaigns.length, 0);
    orgs.add(data.org);
    if (role === "creator") {
      const denied = await p.request.post(base + "/api/action", {
        headers: { "X-Louder": "1" },
        data: {
          action: "artist",
          name: "Teste",
          genre: "Pop",
          url: "https://example.test/artist",
        },
      });
      assert.equal(denied.status(), 400);
    }
    await p.reload();
    await p.locator("aside .office").waitFor();
    await p.locator("aside .office").click();
    await p.getByRole("button", { name: "Sair", exact: true }).click();
    await field("email").waitFor();
    assert.equal((await state()).guest, true);
    await signIn();
    await p.locator("aside .office").waitFor();
    assert.equal((await state()).org, data.org);
    await post({ action: "logout" });
    console.log(
      "OK • cadastro, permissões, persistência, saída e novo acesso",
      role,
    );
  }
  assert.equal(orgs.size, 4);
  console.log(
    "OK • Auth simulado, código inválido, entrada, criação, recarga, saída e rejeição de reuso",
  );
} finally {
  await browser?.close();
  app.kill();
  mock.close();
}
