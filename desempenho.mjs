import "./test-env.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
const app = spawn(process.execPath, ["server.mjs"], {
  env: {
    ...process.env,
    DB: ":memory:",
    SMTP_URL: "",
    PUBLIC_URL: "http://127.0.0.1:3977",
    PORT: 3977,
  },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await Promise.race([
    once(app.stdout, "data"),
    once(app, "exit").then(() => {
      throw Error("Falha no servidor de testes");
    }),
  ]);
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const p = await browser.newPage({ baseURL: "http://127.0.0.1:3977" }),
    req = p.request,
    headers = { "X-Louder": "1" };
  const post = async (url, data) => {
    const r = await req.post("/api/" + url, { headers, data });
    const v = await r.json();
    assert.ok(r.ok(), v.error);
    return v;
  };
  const { org } = await post("login", { action: "demo" });
  const state = async () => (await req.get("/api/state")).json();
  const d = await state();
  const add = 100 - d.items.filter((i) => i.state === "Aceito").length;
  const audio = (
    await (
      await req.post("/api/file", {
        headers,
        multipart: {
          file: {
            name: "demo.mp3",
            mimeType: "audio/mpeg",
            buffer: readFileSync("public/demo.mp3"),
          },
        },
      })
    ).json()
  ).url;
  await post("action", {
    ...d.campaigns[0],
    action: "campaign",
    id: null,
    cover: null,
    slots: add,
    budget: 25000 * add,
    licensed: true,
    audio,
  });
  for (let i = 0; i < add; i++)
    await post("action", {
      action: "contact",
      name: "Pessoa " + i,
      email: "qa" + i + "@example.test",
      handle: "qa" + i,
      type: "Reel",
    });
  const data = await state(),
    contacts = data.contacts.slice(-add),
    id = data.campaigns[0].id;
  await post("action", {
    action: "invite",
    id,
    ids: contacts.map((c) => c.id),
  });
  const items = (await state()).items.filter((i) => i.cid === id);
  for (const c of contacts) {
    await post("login", { action: "switch", org, id: c.id });
    const i = items.find((i) => i.email === c.email);
    await post("action", {
      action: "accept",
      id: i.id,
      rev: i.rev,
      adult: true,
      handle: i.handle,
    });
  }
  await post("login", { action: "switch", org });
  await p.goto("/entregas");
  await p.locator(".entry").first().waitFor();
  assert.equal(await p.locator(".entry").count(), 100);
  await p.goto("/app");
  await p.locator(".dashboard .cashBox").waitFor();
  const samples = [];
  for (let i = 0; i < 30; i++) {
    const now = performance.now();
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.locator(".dashboard .cashBox").waitFor();
    samples.push(Math.round(performance.now() - now));
  }
  samples.sort((a, b) => a - b);
  console.log({
    n: samples.length,
    median: samples[14],
    p95: samples[28],
    max: samples[29],
  });
} finally {
  app.kill();
  await browser?.close();
}
