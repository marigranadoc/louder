import { receiptType } from "./model.mjs";
import { career, chunkSize, maxVideo, maxClips } from "./portfolio.mjs";
import { catalog, marketAction, available } from "./market.mjs";
import { parseBuffer } from "music-metadata";
import express from "express";
import { sql, get, all, transaction } from "./database.mjs";
import { enabled, authenticate, verifyLink } from "./supabase-auth.mjs";
import { randomUUID as uuid, randomInt } from "node:crypto";
import nodemailer from "nodemailer";
import multer from "multer";
import {
  day,
  cost,
  verify as check,
  link,
  post,
  pending,
  live,
  sum,
  checked,
  late,
} from "./model.mjs";
import { seed } from "./seed.mjs";
const testDemo =
  process.env.LOUDER_TEST_DEMO === "1" && !process.env.VERCEL && !enabled;
const app = express(),
  port = process.env.PORT || 3000;
const smtp =
    process.env.SMTP_URL && nodemailer.createTransport(process.env.SMTP_URL),
  base = process.env.PUBLIC_URL || "http://localhost:" + port;
const send = (to, text) =>
  smtp.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: "Louder • Campanhas",
    text,
  });
async function mail(o, id, email, message) {
  if (!o.demo)
    await sql(
      "insert into queue(id,recipient,message) values(?,?,?) on conflict(id) do nothing",
      id,
      email,
      message,
    );
}
async function load(id) {
  let row = await get("select data from org where id=?", id);
  if (!row) return;
  let o = JSON.parse(row.data);
  for (let i of o.items)
    if (["Convite", "Suspenso"].includes(i.state) && i.expires <= Date.now())
      i.state = "Expirado";
  return o;
}
async function save(id, o) {
  await sql(
    "insert into org values(?,?) on conflict(id) do update set data=excluded.data",
    id,
    JSON.stringify(o),
  );
}
async function session(res, org, email) {
  let id = uuid();
  await sql(
    "insert into session values(?,?,?,?)",
    id,
    org,
    email,
    Date.now() + day * 7,
  );
  res.cookie("sid", id, {
    httpOnly: true,
    sameSite: "lax",
    secure: base.startsWith("https"),
    maxAge: 7 * day,
  });
}
async function auth(req, res, next) {
  res.set("Cache-Control", "no-store");
  if (req.method === "POST" && req.get("X-Louder") !== "1")
    return res.sendStatus(403);
  let s = await get(
    "select * from session where id=? and until>?",
    req.headers.cookie?.match(/(?:^|; )sid=([\w-]+)/)?.[1] || "",
    Date.now(),
  );
  if (s) {
    req.s = s;
    req.o = await load(s.org);
    if (req.o?.demo && !testDemo) {
      req.s = null;
      return next();
    }
    req.owner = req.o?.owner === s.email;
    req.team = req.owner || req.o?.members.includes(s.email);
  }
  next();
}
app.use("/api", express.json(), auth);
import { email, mutate } from "./campaigns.mjs";
app.post("/api/login", async (req, res) => {
  let { action, org, id, pin } = req.body,
    o = await load(org || ""),
    e = req.s?.email;
  if (action === "logout") {
    await sql("delete from session where id=?", req.s?.id || "");
    res.clearCookie("sid");
    return res.json({});
  }
  if (["demo", "switch"].includes(action) && !testDemo)
    return res.status(403).json({ error: "Demonstração desativada." });
  if (action === "demo") {
    org = uuid();
    o = seed();
    await save(org, o);
    e = o.owner;
  } else if (action === "switch") {
    check(req.o?.demo && req.s.org === org);
    e = id ? req.o.contacts.find((p) => p.id === id)?.email : req.o.owner;
    check(e);
  } else {
    e = email(req.body.email);
    if (enabled) {
      check(!e.endsWith("@demo.invalid"));
      if (action === "link") {
        await verifyLink(req.body.token, e);
      } else {
        await authenticate(e, pin);
        if (!pin) return res.json({ sent: true });
      }
    } else {
      check(
        smtp,
        "E-mail indisponível. Configure SMTP_URL e MAIL_FROM no servidor.",
      );
      let prev = await get("select * from code where email=?", e);
      if (!pin) {
        check(!e.endsWith("@demo.invalid"));
        check(!prev || prev.at < Date.now() - 60000, "Aguarde um minuto.");
        let code = String(randomInt(100000, 1000000));
        await sql(
          "insert into code values(?,?,?,0) on conflict(email) do update set pin=excluded.pin,at=excluded.at,tries=0",
          e,
          code,
          Date.now(),
        );
        await send(e, "Código de acesso válido por 10 minutos • " + code);
        return res.json({ sent: true });
      }
      await sql("update code set tries=tries+1 where email=?", e);
      check(
        prev &&
          prev.at > Date.now() - 600000 &&
          prev.tries < 5 &&
          pin === prev.pin,
        "Código inválido ou expirado.",
      );
      await sql("delete from code where email=?", e);
    }
    if (org)
      check(
        !o?.demo &&
          o &&
          (o.items.some((i) => i.id === id && i.email === e) ||
            o.owner === e ||
            o.members.includes(e)),
        "Confira o e-mail convidado.",
      );
    else {
      org = uuid();
      for (const row of await all("select id,data from org")) {
        const a = JSON.parse(row.data);
        if (!a.demo && a.accountEmail === e) {
          org = row.id;
          break;
        }
        if (
          !a.demo &&
          (a.owner === e ||
            a.members.includes(e) ||
            a.items.some((i) => i.email === e))
        ) {
          org = row.id;
        }
      }
    }
  }
  if (req.s?.id) await sql("delete from session where id=?", req.s.id);
  await session(res, org, e);
  res.json({ org });
});
app.get("/api/preview/:org/:id", async (req, res) => {
  let o = await load(req.params.org),
    i = o?.items.find((i) => i.id === req.params.id),
    c = i?.agreement || i?.offer || o?.campaigns.find((c) => c.id === i?.cid);
  check(i && live(i), "Convite indisponível ou expirado.");
  res.json({
    name: c.name,
    artist: o.artists.find((a) => a.id === c.artist).name,
    type: i.type,
    start: c.start,
    due: i.due,
    office: o.name,
    expires: i.expires,
    demo: o.demo,
  });
});
async function profileHome(req) {
  if (req.team || !req.o || req.o.demo || req.o.accountEmail === req.s.email)
    return [req.s.org, req.o];
  const rows = await marketRows(req);
  return (
    rows.find(
      ([, o]) => o.role === "creator" && o.accountEmail === req.s.email,
    ) ||
    rows.find(([, o]) => o.profiles?.[req.s.email]?.marketId) || [
      req.s.org,
      req.o,
    ]
  );
}
app.get("/api/state", async (req, res) => {
  let { s, o, team, owner } = req;
  if (!s)
    return res.json({ guest: true, autoDemo: testDemo && !smtp, testDemo });
  if (!o) return res.json({ setup: true, email: s.email });
  const [, home] = await profileHome(req);
  const profile = home.profiles?.[s.email] || o.profiles?.[s.email];
  let items = team
    ? o.items
    : o.items.filter((i) => i.email === s.email && live(i));
  let campaigns = team
    ? o.campaigns
    : o.campaigns
        .filter((c) => items.some((i) => i.cid === c.id))
        .map(({ budget, slots, owner, ...c }) => {
          let i = items.find((i) => i.cid === c.id);
          return { ...c, ...(i.agreement || i.offer), state: c.state };
        });
  res.json({
    org: s.org,
    email: s.email,
    styles: team ? o.styles || [] : profile?.styles || [],
    social: team ? o.social || {} : profile?.social || {},
    role: team ? o.role || "artist" : "creator",
    team: !!team,
    solo: !!(team && o.solo),
    owner,
    demo: o.demo,
    name: o.name,
    user: owner ? o.user : s.email.split("@")[0],
    applications: team
      ? (o.applications || [])
          .filter((x) => x.status === "Pendente")
          .map((x) => x.cid)
      : [],
    tracks: team ? o.tracks || [] : [],
    briefs: team ? o.briefs || [] : [],
    contacts: team ? o.contacts : [],
    artists: team
      ? o.artists
      : o.artists.filter((a) => campaigns.some((c) => a.id === c.artist)),
    campaigns,
    items,
    blocked: o.blocked.includes(s.email),
    profile,
  });
});
const upload = multer({ limits: { fileSize: 15 * 1024 * 1024 } });

app.post(
  "/api/showcase",
  multer({ limits: { fileSize: 4000000 } }).single("file"),
  async (req, res) => {
    check(req.o && !req.team);
    const [org] = await profileHome(req);
    const f = req.file;
    check(
      req.body.remove === "1" ||
        (f && /^(image\/(jpeg|webp|png)|video\/(mp4|webm))$/.test(f.mimetype)),
      "Selecione uma foto ou um vídeo de até 4 MB.",
    );
    await transaction(org, async () => {
      const o = await load(org),
        p = o.profiles?.[req.s.email];
      check(p, "Complete seu perfil primeiro.");
      p.marketId ??= uuid();
      if (f) {
        const id = uuid();
        await sql(
          "insert into asset values(?,?,?,?)",
          id,
          "showcase-" + org,
          f.mimetype,
          f.buffer,
        );
        p.showcase = {
          id,
          video: f.mimetype.startsWith("video/"),
          src: "/api/showcase/" + org + "/" + p.marketId + "/" + id,
        };
      } else delete p.showcase;
      await save(org, o);
    });
    res.json({ ok: true });
  },
);
app.get("/api/showcase/:org/:person/:id", async (req, res) => {
  check(req.o);
  const { org, person, id } = req.params;
  const o = await load(org);
  const entry = Object.entries(o?.profiles || {}).find(
    ([, p]) => p.marketId === person && p.showcase?.id === id,
  );
  check(entry && (entry[0] === req.s.email || (req.team && entry[1].visible)));
  const f = await get(
    "select * from asset where id=? and org=?",
    id,
    "showcase-" + org,
  );
  check(f);
  res.set({
    "Content-Type": f.mime,
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Accept-Ranges": "bytes",
  });
  const bytes = Buffer.from(f.body),
    range = req.get("range")?.match(/^bytes=(\d+)-(\d*)$/);
  if (range) {
    const start = Number(range[1]),
      end = Math.min(
        range[2] ? Number(range[2]) : bytes.length - 1,
        bytes.length - 1,
      );
    if (start > end)
      return res
        .status(416)
        .set("Content-Range", "bytes */" + bytes.length)
        .end();
    return res
      .status(206)
      .set("Content-Range", "bytes " + start + "-" + end + "/" + bytes.length)
      .send(bytes.subarray(start, end + 1));
  }
  res.send(bytes);
});
app.post("/api/file", upload.single("file"), async (req, res) => {
  let f = req.file;
  const receipt = req.body.purpose === "receipt";
  if (receipt)
    check(
      req.team &&
        f?.size &&
        f.size <= 4 * 1024 * 1024 &&
        receiptType.test(f.mimetype),
      "Envie um comprovante em PDF, PNG, JPG ou WebP de até 4 MB.",
    );
  else
    check(
      req.o &&
        f &&
        /^(image\/(png|jpeg|webp)|audio\/(mpeg|wav|ogg|x-wav))$/.test(
          f.mimetype,
        ),
      "Envie MP3, WAV, OGG, PNG, JPG ou WebP.",
    );
  let id = uuid();
  if (f.mimetype.startsWith("audio")) {
    let duration = (
      await parseBuffer(f.buffer, { mimeType: f.mimetype }, { duration: true })
    ).format.duration;
    check(
      Number.isFinite(duration) && duration > 0,
      "Não foi possível confirmar a duração do áudio.",
    );
    await sql("insert into audio values(?,?)", id, duration);
  }
  await sql(
    "insert into asset values(?,?,?,?)",
    id,
    req.s.org,
    receipt ? "receipt:" + f.mimetype : f.mimetype,
    f.buffer,
  );
  res.json({ url: "/api/file/" + id });
});
app.get("/api/file/:id", async (req, res) => {
  let { o, s, team } = req,
    path = "/api/file/" + req.params.id;
  check(
    o &&
      (team ||
        o.items.some((i) => {
          if (i.email !== s.email || !live(i)) return false;
          const terms =
            i.agreement || i.offer || o.campaigns.find((c) => c.id === i.cid);
          return (
            [terms?.cover, terms?.audio].includes(path) ||
            i.history.some((h) => h.file === path || h.payment?.proof === path)
          );
        })),
  );
  let f = await get(
    "select * from asset where id=? and org=?",
    req.params.id,
    s.org,
  );
  check(f);
  if (f.mime.startsWith("receipt:")) {
    check(
      team ||
        o.items.some(
          (i) =>
            i.email === s.email &&
            live(i) &&
            i.history.some((h) => h.payment?.proof === path),
        ),
    );
    f.mime = f.mime.slice(8);
    res.set("Cache-Control", "private, no-store");
    if (f.mime === "application/pdf")
      res.set("Content-Disposition", 'attachment; filename="comprovante.pdf"');
  }
  res
    .set({
      "Content-Type": f.mime,
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
    })
    .send(Buffer.from(f.body));
});

async function marketRows(req) {
  check(req.o && req.s);
  if (req.o.demo) return [[req.s.org, req.o]];
  return (await all("select id,data from org"))
    .map((r) => [r.id, JSON.parse(r.data)])
    .filter(([, o]) => !o.demo);
}
import { changePix, pixRecipient } from "./pix.mjs";
app.post("/api/pix", async (req, res) => {
  const { s, o, team, body: b } = req;
  check(s && o);
  const viewing = b.action === "partner";
  check(viewing || (!team && ["mine", "save", "remove"].includes(b.action)));
  // Resolve only the address on the accepted item, never a client-supplied email.
  const email = viewing ? pixRecipient(o, team, b.id) : s.email;
  const rows = await marketRows(req);
  const existing = rows.find(([, x]) => x.payouts?.[email]);
  if (viewing || b.action === "mine") {
    return res.json({ pix: existing?.[1].payouts[email] ?? null });
  }
  const home =
    existing ||
    rows.find(([, x]) => x.role === "creator" && x.accountEmail === email);
  const id = home?.[0] || s.org;
  const pix = await transaction(id, async () => {
    const account = await load(id);
    check(account);
    const result = changePix(account, email, team, b);
    await save(id, account);
    return result;
  });
  res.json({ pix });
});
app.get("/api/career", async (req, res) => {
  check(req.s && req.o && !req.team);
  res.json(career(await marketRows(req), req.s.email));
});
app.post(
  "/api/portfolio-media",
  multer({ limits: { fileSize: chunkSize + 1 } }).single("file"),
  async (req, res) => {
    check(req.o && req.s);
    const [org] = await profileHome(req);
    const { kind, token } = req.body,
      f = req.file,
      part = Number(req.body.part),
      size = Number(req.body.size);
    let uploadToken;
    const image = kind === "photo";
    check(image || (kind === "clip" && !req.team));
    check(
      f &&
        Number.isSafeInteger(size) &&
        size > 0 &&
        size <= (image ? chunkSize : maxVideo) &&
        Number.isInteger(part) &&
        part >= 0 &&
        part * chunkSize < size &&
        f.size === Math.min(chunkSize, size - part * chunkSize),
      "Arquivo incompleto ou acima do limite.",
    );
    await transaction(org, async () => {
      const o = await load(org);
      o.profiles ??= {};
      const p = (o.profiles[req.s.email] ??= {
        name: req.s.email.split("@")[0],
      });
      p.marketId ??= uuid();
      let media = p.pendingUpload;
      if (part === 0) {
        const mime = req.body.mime;
        const sig = f.buffer.subarray(0, 12).toString("hex");
        check(
          {
            "image/jpeg": sig.startsWith("ffd8ff"),
            "image/png": sig.startsWith("89504e470d0a1a0a"),
            "image/webp":
              sig.startsWith("52494646") && sig.endsWith("57454250"),
            "video/mp4": sig.slice(8, 16) === "66747970",
            "video/webm": sig.startsWith("1a45dfa3"),
          }[mime],
          "Arquivo inválido para o formato escolhido.",
        );
        check(
          image
            ? /^image\/(jpeg|webp|png)$/.test(mime)
            : /^video\/(mp4|webm)$/.test(mime),
          "Formato de arquivo inválido.",
        );
        check(
          image || (!req.team && (p.clips?.length || 0) < maxClips),
          "Remova um vídeo para adicionar outro.",
        );
        media = {
          id: uuid(),
          kind,
          mime,
          size,
          next: 0,
          title: String(req.body.title || "Vídeo")
            .trim()
            .slice(0, 90),
        };
        p.pendingUpload = media;
      } else
        check(
          media &&
            token === media.id &&
            media.next === part &&
            media.size === size &&
            media.kind === kind,
          "O envio foi interrompido. Tente novamente.",
        );
      await sql(
        "insert into asset values(?,?,?,?)",
        media.id + "-" + part,
        "portfolio-" + org,
        media.mime,
        f.buffer,
      );
      uploadToken = media.id;
      media.next++;
      if (media.next * chunkSize >= size) {
        const finished = {
          ...media,
          src:
            "/api/portfolio-media/" + org + "/" + p.marketId + "/" + media.id,
        };
        if (image) p.photo = finished;
        else (p.clips ??= []).unshift(finished);
        delete p.pendingUpload;
      }
      await save(org, o);
    });
    res.json({ token: uploadToken });
  },
);
app.get("/api/portfolio-media/:org/:person/:id", async (req, res) => {
  check(req.o);
  const { org, person, id } = req.params,
    o = await load(org);
  const entry = Object.entries(o?.profiles || {}).find(
    ([, p]) => p.marketId === person,
  );
  check(entry && (entry[0] === req.s.email || (req.team && entry[1].visible)));
  const p = entry[1],
    media = [p.photo, ...(p.clips || [])].find((m) => m?.id === id);
  check(media);
  const { size, mime } = media;
  res.set({
    "Content-Type": mime,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Accept-Ranges": "bytes",
  });
  const range = req.get("range")?.match(/^bytes=(\d+)-(\d*)$/);
  const start = range ? Number(range[1]) : 0;
  const end = range
    ? Math.min(
        range[2] ? Number(range[2]) : size - 1,
        size - 1,
        start + chunkSize - 1,
      )
    : size - 1;
  if (start > end)
    return res
      .status(416)
      .set("Content-Range", "bytes */" + size)
      .end();
  if (range)
    res
      .status(206)
      .set("Content-Range", "bytes " + start + "-" + end + "/" + size);
  res.set("Content-Length", String(end - start + 1));
  if (req.method === "HEAD") return res.end();
  for (
    let k = Math.floor(start / chunkSize);
    k <= Math.floor(end / chunkSize);
    k++
  ) {
    if (res.destroyed) return;
    const f = await get(
      "select body from asset where id=? and org=?",
      id + "-" + k,
      "portfolio-" + org,
    );
    if (!f) return res.destroy();
    res.write(
      Buffer.from(f.body).subarray(
        Math.max(0, start - k * chunkSize),
        end - k * chunkSize + 1,
      ),
    );
  }
  res.end();
});

app.get("/api/market", async (req, res) =>
  res.json(catalog(await marketRows(req), req.s, req.team)),
);
app.get("/api/discover/:org/:cid/:kind", async (req, res) => {
  const { org, cid, kind } = req.params;
  check(req.o && !req.team && ["audio", "cover"].includes(kind));
  const o = await load(org),
    c = o?.campaigns.find((c) => c.id === cid);
  check(
    c?.listed &&
      available(o, c) &&
      !o.blocked.includes(req.s.email) &&
      c[kind]?.startsWith("/api/file/"),
  );
  const f = await get(
    "select * from asset where id=? and org=?",
    c[kind].slice(10),
    org,
  );
  check(f && f.mime.startsWith(kind === "audio" ? "audio/" : "image/"));
  res
    .set({
      "Content-Type": f.mime,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    })
    .send(Buffer.from(f.body));
});
app.post("/api/market", async (req, res) => {
  const { s, body: b } = req;
  check(req.o);
  if (b.action === "open") {
    const o = await load(b.org);
    check(
      !req.team &&
        o &&
        !o.demo &&
        o.items.some((i) => i.id === b.id && i.email === s.email && live(i)),
    );
    await session(res, b.org, s.email);
    await sql("delete from session where id=?", s.id);
    return res.json({ ok: true });
  }
  const target = b.action === "apply" ? b.org : s.org;
  check(typeof target === "string" && target.length < 100);
  await transaction(target, async () => {
    const o = await load(target);
    check(o && !!o.demo === !!req.o.demo && (!o.demo || target === s.org));
    const team =
      req.team && (o.owner === s.email || o.members.includes(s.email));
    check(!req.team || team);
    await marketAction(
      { o, s, team, body: b },
      await marketRows(req),
      (body) =>
        mutate(
          { ...req, o, body, team, owner: o.owner === s.email },
          { get, mail, uuid, base },
        ),
      uuid,
    );
    await save(target, o);
  });
  res.json({ ok: true });
});
app.post("/api/action", async (req, res) => {
  check(req.s);
  if (
    !req.team &&
    [
      "profile",
      "preferences",
      "feature",
      "credits",
      "removePhoto",
      "removeClip",
      "pinClip",
    ].includes(req.body.action)
  ) {
    const [id] = await profileHome(req);
    req.s = { ...req.s, org: id };
  }
  await transaction(req.s.org, async () => {
    req.o = await load(req.s.org);
    req.owner = req.o?.owner === req.s.email;
    req.team = req.owner || req.o?.members.includes(req.s.email);
    const o = await mutate(req, {
      get,
      mail,
      base,
      uuid,
      support: process.env.SUPPORT_EMAIL,
    });
    await save(req.s.org, o);
  });
  res.json({ ok: true });
});
app.use((err, req, res, next) => {
  if (
    err.code ||
    err.name === "TimeoutError" ||
    err.message === "fetch failed"
  ) {
    console.error(
      "Louder request",
      err.code || err.name,
      /tenant or user not found/i.test(err.message)
        ? "unknown pooler tenant"
        : "",
    );
    return res.status(503).json({
      error: "Serviço temporariamente indisponível. Tente novamente.",
    });
  }
  res.status(err.status === 429 ? 429 : 400).json({ error: err.message });
});
let busy = false;
if (!process.env.VERCEL)
  setInterval(async () => {
    if (!smtp || busy) return;
    busy = true;
    try {
      for (let { id } of await all("select id from org")) {
        let o = await load(id);
        if (o.demo) continue;
        for (let i of o.items.filter((i) => i.state === "Aceito")) {
          let left = i.due - Date.now(),
            hours = ((Date.now() - i.published) * 24) / day;
          if (
            ["Pendente", "Ajuste", "Aguardando link"].includes(i.status) &&
            left > 0 &&
            left <= day
          )
            await mail(
              o,
              i.id + "due" + i.due,
              i.email,
              "Entrega em até 24h " + base + "/convite/" + id + "/" + i.id,
            );
          if (pending(i) && !i.reading && hours >= 168 && hours < 192)
            await mail(
              o,
              i.id + (hours >= 186 ? "last" : "open"),
              i.email,
              "Envie sua captura D+7 " + base + "/convite/" + id + "/" + i.id,
            );
        }
      }
      for (let m of await all("select * from queue where sent=0 limit 50"))
        try {
          await send(m.recipient, m.message);
          await sql("update queue set sent=1 where id=?", m.id);
        } catch {
          console.error("Falha de e-mail", m.id);
        }
    } finally {
      busy = false;
    }
  }, 60000).unref();
app.use((req, res, next) => {
  res.set("Referrer-Policy", "no-referrer");
  next();
});
app.use(express.static("dist"));
app.get("/{*path}", (req, res) =>
  res.sendFile(process.cwd() + "/dist/index.html"),
);
export default app;
if (!process.env.VERCEL)
  app.listen(port, "0.0.0.0", () => console.log("Louder", port));
