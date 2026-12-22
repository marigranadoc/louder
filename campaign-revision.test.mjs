import "./test-env.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { day } from "./model.mjs";

test("Edição completa isola arquivos, valores, prazos e termos por parceria", async (t) => {
  const app = spawn(process.execPath, ["server.mjs"], {
    env: { ...process.env, PORT: 3974, DB: ":memory:" },
  });
  t.after(() => app.kill());
  await once(app.stdout, "data");
  let cookie = "";
  const request = async (path, body) => {
    const multipart = body instanceof FormData;
    const response = await fetch("http://127.0.0.1:3974" + path, {
      headers: {
        cookie,
        "X-Louder": "1",
        ...(!multipart && { "Content-Type": "application/json" }),
      },
      method: body ? "POST" : "GET",
      body: multipart ? body : JSON.stringify(body),
    });
    cookie = response.headers.get("set-cookie")?.split(";")[0] ?? cookie;
    return response;
  };
  const api = async (path, body) =>
    (await request("/api/" + path, body)).json();
  const { org } = await api("login", { action: "demo" });
  const user = (id) => api("login", { org, id, action: "switch" });
  const upload = async (name, type) => {
    const data = new FormData();
    data.set(
      "file",
      new Blob([readFileSync("public/" + name)], { type }),
      name,
    );
    const { url } = await api("file", data);
    assert.ok(url);
    return url;
  };
  const state = await api("state");
  const initial = {
    ...state.campaigns[0],
    id: undefined,
    name: "Versão inicial",
    licensed: true,
    audio: await upload("demo.mp3", "audio/mpeg"),
    cover: await upload("c2.jpg", "image/jpeg"),
    listed: false,
    start: Date.now() - day,
    due: Date.now() + 4 * day,
    pay: Date.now() + 11 * day,
  };
  const action = (action, fields) => api("action", { ...fields, action });
  assert.ok((await action("campaign", initial)).ok);
  const old = (await api("state")).campaigns[0];
  const id = old.id;
  assert.ok((await action("invite", { id, ids: ["p1", "p2"] })).ok);
  const mine = async () => (await api("state")).items.find((i) => i.cid === id);
  await user("p1");
  const invite = await mine();
  assert.ok((await action("accept", { ...invite, adult: true })).ok);
  const signed = await mine();
  await user();
  const next = {
    ...old,
    revision: 0,
    licensed: true,
    name: "Novo single",
    audio: await upload("demo.mp3", "audio/mpeg"),
    cover: await upload("c3.jpg", "image/jpeg"),
    from: 2,
    to: 19,
    base: 18000,
    rate: 900,
    cap: 35000,
    free: 500,
    due: old.due + day,
    pay: old.pay + day,
  };
  const edit = (fields) => action("reviseCampaign", { ...next, ...fields });
  for (const change of [
    { budget: 40000 },
    { slots: 1 },
    { to: 9000 },
    { pay: 1 },
    { licensed: false },
    { draft: true },
    { artist: "a1" },
    { cover: next.audio },
    { share: 2000 },
  ])
    assert.ok((await edit(change)).error, JSON.stringify(change));
  assert.ok((await edit({})).ok);
  assert.ok((await edit({})).error);
  assert.ok((await action("invite", { id, ids: ["p3"] })).ok);
  for (const contact of ["p1", "p2", "p3"]) {
    await user(contact);
    const current = await mine();
    const expected = contact === "p3" ? next : old;
    const terms = current.agreement || current.offer;
    for (const k of [
      "name",
      "audio",
      "cover",
      "base",
      "cap",
      "rate",
      "due",
      "pay",
      "from",
      "to",
    ])
      assert.equal(terms[k], expected[k], contact + " " + k);
    if (contact === "p1") assert.deepEqual(current.agreement, signed.agreement);
    for (const k of ["audio", "cover"]) {
      const res = await request(terms[k]);
      assert.equal(res.status, 200);
      assert.ok((await res.arrayBuffer()).byteLength > 100);
      assert.ok(!(await request((contact === "p3" ? old : next)[k])).ok);
    }
    assert.ok((await edit({ revision: 1 })).error);
    await user();
  }
  const unbounded = { unlimited: true, slots: null, budget: null, revision: 1 };
  assert.ok((await edit({ ...unbounded, model: "Só CPM" })).error);
  assert.ok((await edit({ ...unbounded, cap: 0 })).error);
  assert.ok((await edit(unbounded)).ok);
  const campaign = (await api("state")).campaigns[0];
  assert.equal(campaign.slots, null);
  assert.equal(campaign.budget, null);
  assert.equal(campaign.unlimited, true);
  assert.ok((await action("invite", { id, ids: ["p4"] })).ok);
  assert.ok((await edit({ revision: 2, unlimited: false, slots: 3 })).error);
  assert.ok(
    (await edit({ revision: 2, unlimited: false, budget: 35000 })).error,
  );
  assert.ok(
    (await edit({ revision: 2, unlimited: false, slots: 20, budget: 1000000 }))
      .ok,
  );
  assert.equal((await api("state")).campaigns[0].unlimited, false);
  assert.ok((await action("phase", { id, phase: "Pausada" })).ok);
  assert.ok(
    (await edit({ revision: 4, rate: 0, share: 1000, attribution: "Cupom" }))
      .ok,
  );
  const final = (await api("state")).campaigns[0];
  assert.equal(final.state, "Pausada");
  assert.equal(final.share, 1000);
});
