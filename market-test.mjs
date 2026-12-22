import "./test-env.mjs";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { mkdtempSync, rmSync } from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { seed } from "./seed.mjs";
import { DatabaseSync } from "node:sqlite";
const dir = mkdtempSync(tmpdir() + "/market-"),
  file = dir + "/m.sqlite";
const proc = spawn(process.execPath, ["server.mjs"], {
  env: {
    ...process.env,
    DB: file,
    PORT: "3948",
    LOUDER_DATABASE_URL: "",
    SMTP_URL: "",
  },
});
try {
  await once(proc.stdout, "data");
  const db = new DatabaseSync(file);
  const o = seed();
  o.demo = false;
  o.items = [];
  o.contacts = [];
  o.campaigns[0].listed = true;
  Object.assign(o.campaigns[0], { unlimited: true, budget: null, slots: null });
  o.campaigns[0].audio = "/api/file/audio";
  o.campaigns[0].cover = null;
  db.prepare("insert into org values(?,?)").run("office", JSON.stringify(o));
  db.prepare("insert into asset values(?,?,?,?)").run(
    "audio",
    "office",
    "audio/mpeg",
    Buffer.from("test"),
  );
  for (let [id, email] of [
    ["office", o.owner],
    ["home", "music@example.test"],
    ["other", "other@example.test"],
  ])
    db.prepare("insert into session values(?,?,?,?)").run(
      id,
      id,
      email,
      Date.now() + 60000,
    );
  async function request(id, path, data, expected = 200) {
    const r = await fetch("http://127.0.0.1:3948/api/" + path, {
      method: data ? "POST" : "GET",
      headers: {
        cookie: "sid=" + id,
        "X-Louder": "1",
        "content-type": "application/json",
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    const raw = await r.text();
    assert.equal(r.status, expected, raw.slice(0, 120));
    if (r.ok && data?.action === "open")
      return r.headers.get("set-cookie").split(";")[0].slice(4);
    return raw === "test" ? raw : JSON.parse(raw);
  }
  const setup = {
    action: "setup",
    role: "creator",
    user: "Ana",
    handle: "@ana",
    network: "TikTok",
    adult: true,
    visible: true,
    styles: "Pop,Rock",
    Instagram: "ana",
    TikTok: "@anamusica",
    YouTube: "https://www.youtube.com/@anacover",
  };
  await request(
    "home",
    "action",
    { ...setup, styles: "Pop,Rock,Funk,Trap" },
    400,
  );
  await request(
    "home",
    "action",
    { ...setup, TikTok: "https://example.org/user" },
    400,
  );
  await request(
    "home",
    "action",
    { ...setup, Instagram: "", TikTok: "", YouTube: "" },
    400,
  );
  await request("home", "action", setup);
  await request("other", "action", { ...setup, visible: false });
  const pix = {
    action: "save",
    holder: "Ana Teste",
    type: "E-mail",
    key: "PRIVATE@example.test",
    version: null,
    confirm: true,
  };
  const own = await request("home", "pix", pix);
  assert.equal(own.pix.key, "private@example.test");
  await request("home", "pix", pix, 400);
  await request("office", "pix", pix, 400);
  assert.equal(
    (
      await request("other", "pix", {
        action: "mine",
        email: "music@example.test",
      })
    ).pix,
    null,
  );
  const payload = Buffer.alloc(3000050);
  payload.write("ftyp", 4);
  payload.write("abcdef", 2999998);
  let token = "";
  for (let part = 0; part < 2; part++) {
    const form = new FormData();
    for (const [k, v] of Object.entries({
      kind: "clip",
      mime: "video/mp4",
      size: payload.length,
      part,
      token,
      title: "Cover",
    }))
      form.append(k, v);
    form.append(
      "file",
      new Blob([payload.subarray(part * 3000000, (part + 1) * 3000000)]),
      "cover.mp4",
    );
    const r = await fetch("http://127.0.0.1:3948/api/portfolio-media", {
      method: "POST",
      headers: { cookie: "sid=home", "X-Louder": "1" },
      body: form,
    });
    assert.equal(r.status, 200);
    token = (await r.json()).token;
  }
  const clip = (await request("office", "market")).creators[0].clips[0];
  const stream = (who) =>
    fetch("http://127.0.0.1:3948" + clip.src, {
      headers: { cookie: "sid=" + who, Range: "bytes=2999998-3000003" },
    });
  const response = await stream("office");
  assert.equal(response.status, 206);
  assert.equal(await response.text(), "abcdef");
  assert.equal((await stream("other")).status, 400);
  await request("home", "action", { action: "removeClip", id: clip.id });
  assert.equal((await stream("office")).status, 400);
  const media = async (remove = false) => {
    const body = new FormData();
    if (remove) body.append("remove", "1");
    else
      body.append(
        "file",
        new Blob(["sample"], { type: "video/mp4" }),
        "sample.mp4",
      );
    assert.equal(
      (
        await fetch("http://127.0.0.1:3948/api/showcase", {
          method: "POST",
          headers: { cookie: "sid=home", "X-Louder": "1" },
          body,
        })
      ).status,
      200,
    );
  };
  await media();
  const url = (await request("office", "market")).creators[0].media.src;
  const play = (user) =>
    fetch("http://127.0.0.1:3948" + url, {
      headers: { cookie: "sid=" + user, range: "bytes=1-2" },
    });
  assert.equal(await (await play("office")).text(), "am");
  assert.equal((await play("other")).status, 400);
  await media(true);
  assert.equal((await play("office")).status, 400);
  let directory = await request("office", "market");
  assert.equal(directory.creators.length, 1);
  assert.equal(
    directory.creators[0].social.YouTube,
    "https://www.youtube.com/@anacover",
  );
  assert.ok(!JSON.stringify(directory).includes("music@example.test"));
  let market = await request("home", "market");
  assert.equal(market.songs.length, 1);
  assert.equal(market.songs[0].unlimited, true);
  assert.equal(market.songs[0].remaining, null);
  assert.ok(!("budget" in market.songs[0]));
  assert.equal(await request("home", market.songs[0].audio.slice(5)), "test");
  const apply = { action: "apply", org: "office", cid: "c0", pitch: "Cover" };
  await request("home", "market", { ...apply, cid: "c1" }, 400);
  await request("home", "market", apply);
  await request("home", "market", apply, 400);
  const [a] = (await request("office", "market")).applications;
  assert.equal(a.pitch, "Cover");
  await request("office", "market", {
    action: "invite",
    application: a.id,
    cid: "c0",
  });
  const [i] = (await request("home", "market")).inbox;
  const lookup = { action: "partner", id: i.id };
  await request("office", "pix", lookup, 400);
  await request("other", "market", { ...i, action: "open" }, 400);
  const sid = await request("home", "market", { ...i, action: "open" });
  assert.equal((await request(sid, "state")).profile.name, "Ana");
  await request(sid, "action", {
    action: "accept",
    id: i.id,
    rev: 1,
    handle: "@ana",
    adult: true,
  });
  assert.equal(
    (await request("office", "pix", { ...lookup, email: "other@example.test" }))
      .pix.key,
    own.pix.key,
  );
  await request("other", "pix", lookup, 400);
  await request("office", "pix", { ...lookup, id: "missing" }, 400);
  for (const path of ["market", "state"]) {
    for (const user of ["office", "other", sid])
      assert.ok(
        !JSON.stringify(await request(user, path)).includes(own.pix.key),
      );
  }
  const changed = (
    await request(sid, "pix", {
      ...pix,
      version: own.pix.updated,
      type: "Celular",
      key: "(11) 99999-9999",
    })
  ).pix;
  assert.equal(
    (await request("office", "pix", lookup)).pix.key,
    "+5511999999999",
  );
  await request(sid, "pix", {
    action: "remove",
    version: changed.updated,
    confirm: true,
  });
  assert.equal((await request("office", "pix", lookup)).pix, null);
  await request(sid, "action", { action: "message", id: i.id, text: "oi" });
  assert.equal(
    (await request("office", "state")).items[0].messages[0].text,
    "oi",
  );
  await request(sid, "action", {
    action: "preferences",
    styles: "Pop",
    visible: false,
  });
  assert.equal((await request("office", "market")).creators.length, 0);
  db.close();
  console.log(
    "OK • contas isoladas, limite de estilos, redes, visibilidade, áudio, candidatura, convite, aceite e chat",
  );
} finally {
  proc.kill();
  rmSync(dir, { recursive: true, force: true });
}
