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
    req.owner = req.o?.owner === s.email;
    req.team = req.owner || req.o?.members.includes(s.email);
  }
  next();
}
app.use("/api", express.json(), auth);
const email = (v) => {
  let e = String(v || "")
    .trim()
    .toLowerCase();
  check(/^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]+$/.test(e), "E-mail inválido");
  return e;
};
app.post("/api/login", async (req, res) => {
  let { action, org, id, pin } = req.body,
    o = await load(org || ""),
    e = req.s?.email;
  if (action === "logout") {
    await sql("delete from session where id=?", req.s?.id || "");
    res.clearCookie("sid");
    return res.json({});
  }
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
        if (
          !a.demo &&
          (a.owner === e ||
            a.members.includes(e) ||
            a.items.some((i) => i.email === e))
        ) {
          org = row.id;
          break;
        }
      }
    }
  }
  await session(res, org, e);
  res.json({ org });
});
app.get("/api/preview/:org/:id", async (req, res) => {
  let o = await load(req.params.org),
    i = o?.items.find((i) => i.id === req.params.id),
    c = o?.campaigns.find((c) => c.id === i?.cid);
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
app.get("/api/state", (req, res) => {
  let { s, o, team, owner } = req;
  if (!s) return res.json({ guest: true, autoDemo: !smtp && !enabled });
  if (!o) return res.json({ setup: true, email: s.email });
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
    team: !!team,
    owner,
    demo: o.demo,
    name: o.name,
    user: owner ? o.user : s.email.split("@")[0],
    contacts: team ? o.contacts : [],
    artists: team
      ? o.artists
      : o.artists.filter((a) => campaigns.some((c) => a.id === c.artist)),
    campaigns,
    items,
    blocked: o.blocked.includes(s.email),
    profile: o.profiles?.[s.email],
  });
});
const upload = multer({ limits: { fileSize: 15 * 1024 * 1024 } });
app.post("/api/file", upload.single("file"), async (req, res) => {
  let f = req.file;
  check(
    req.o &&
      f &&
      /^(image\/(png|jpeg|webp)|audio\/(mpeg|wav|ogg|x-wav))$/.test(f.mimetype),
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
    f.mimetype,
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
        o.items.some(
          (i) =>
            i.email === s.email &&
            live(i) &&
            (o.campaigns.some(
              (c) => c.id === i.cid && [c.cover, c.audio].includes(path),
            ) ||
              i.history.some((h) => h.file === path)),
        )),
  );
  let f = await get(
    "select * from asset where id=? and org=?",
    req.params.id,
    s.org,
  );
  check(f);
  res
    .set({
      "Content-Type": f.mime,
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
    })
    .send(Buffer.from(f.body));
});
const int = (v, min = 0) => {
  check(
    Number.isSafeInteger(v) && v >= min && v < 1e13,
    "Confira os valores e prazos.",
  );
  return v;
};
const str = (v) => {
  check(typeof v === "string" && v.trim(), "Preencha os campos obrigatórios.");
  return v.trim();
};
function validateBudget(c, items) {
  const liveItems = items.filter((i) => i.cid === c.id && live(i));
  const count = new Set(liveItems.map((i) => i.email)).size;
  check(
    count <= c.slots,
    "Vagas insuficientes. Excesso de " +
      (count - c.slots) +
      " participante(s).",
  );
  const total = sum(liveItems, (i) =>
    Math.max(i.cap, i.change?.terms?.cap || 0),
  );
  check(
    total <= c.budget,
    "Faltam R$ " + ((total - c.budget) / 100).toFixed(2) + " de orçamento.",
  );
}
function termsFor(c, offer = {}) {
  let { budget, slots, owner, ...terms } = c;
  if (offer.type) terms.type = str(offer.type);
  check(["Reel", "TikTok", "UGC"].includes(terms.type));
  if (offer.official) terms.official = link(offer.official);
  check(
    c.type === terms.type || offer.official,
    "Informe a referência para o novo formato.",
  );
  if (offer.base != null) {
    terms.base = int(offer.base);
    terms.cap = terms.rate ? int(offer.cap, terms.base) : terms.base;
  }
  if (!post(terms)) {
    terms.rate = 0;
    terms.free = 0;
    terms.cap = terms.base;
  }
  check(
    terms.cap > 0 && terms.base <= terms.cap,
    "Confira o teto por entrega.",
  );
  return terms;
}
async function mutate(req) {
  let { o, s, team, owner, body: b } = req,
    { action: a, id } = b,
    now = Date.now();
  check(s);
  if (!o && a === "setup")
    return {
      name: str(b.name),
      owner: s.email,
      user: str(b.user),
      members: [],
      artists: [],
      items: [],
      contacts: [],
      campaigns: [],
      blocked: [],
      events: [],
    };
  check(o);
  let c = o.campaigns.find((c) => c.id === id),
    i = o.items.find((i) => i.id === id),
    p = o.contacts.find((p) => p.id === id);
  let file = async (path, type) => {
    check(
      typeof path === "string" &&
        path.startsWith("/api/file/") &&
        (
          await get(
            "select mime from asset where org=? and id=?",
            s.org,
            path.slice(10),
          )
        )?.mime.startsWith(type),
      "Arquivo inválido.",
    );
    return path;
  };
  const notify = async (x, text, who = x.email, key = uuid()) =>
    await mail(
      o,
      key,
      who,
      text + "\n" + base + "/convite/" + s.org + "/" + x.id,
    );
  o.events.push({ a, id, at: now, user: s.email });
  if (a === "profile") {
    check(b.adult);
    o.profiles ??= {};
    o.profiles[s.email] = {
      name: str(b.name),
      handle: str(b.handle),
      network: str(b.network),
      mode: str(b.mode),
      portfolio: b.portfolio,
    };
    return o;
  }
  if (a === "block") {
    o.blocked = o.blocked.includes(s.email)
      ? o.blocked.filter((x) => x !== s.email)
      : [...o.blocked, s.email];
    return o;
  }
  if (i) {
    c = o.campaigns.find((c) => c.id === i.cid);
    check(team || i.email === s.email);
    let original = c;
    c = { ...c, ...(i.agreement || i.offer), state: original.state };
    let mine = !team && i.email === s.email;
    if (
      ["Ouvir", "Falha", "Abertura", "Revisar", "WhatsApp", "Copiar"].includes(
        a,
      )
    )
      return o;
    check(
      i.rev === b.rev,
      "Este item foi atualizado. Recarregue para ver a decisão mais recente.",
    );
    let log = (text, extra = {}) =>
      i.history.push({
        at: now,
        text,
        author: team ? "Equipe" : "Criador",
        ...extra,
      });
    i.rev++;
    if (a === "report") {
      check(mine && live(i));
      if (i.state === "Convite") i.state = "Suspenso";
      log("Denúncia registrada");
      await mail(
        o,
        uuid(),
        process.env.SUPPORT_EMAIL || o.owner,
        "Denúncia " + s.org + "/" + id + " " + str(b.reason),
      );
    } else if (a === "resume") {
      check(team && o.demo && i.state === "Suspenso");
      i.state = "Convite";
    } else if (a === "remind") {
      check(team && live(i));
      await notify(
        i,
        "Lembrete • " + c.name,
        i.email,
        id + "manual" + Math.floor(now / day),
      );
    } else if (["accept", "decline", "revoke"].includes(a)) {
      check(
        i.state === "Convite" && (a === "revoke" ? team : mine),
        "Convite indisponível ou expirado.",
      );
      if (a === "accept") {
        check(
          !o.blocked.includes(s.email) &&
            b.adult &&
            str(b.handle) === i.handle &&
            c.audio &&
            c.state === "Aberta",
          "Confira seu @, sua idade e as condições.",
        );
        i.accepted = now;
        i.agreement = termsFor(c);
        i.version = 1;
        i.agreement.budget = i.agreement.slots = i.agreement.owner = undefined;
        i.state = "Aceito";
        await notify(i, "Convite aceito", o.owner);
      } else i.state = a === "decline" ? "Recusado" : "Revogado";
      log(i.state);
    } else {
      check(i.state === "Aceito");
      if (a === "requestChange" || a === "requestCancel") {
        check(
          !i.change &&
            !checked(i) &&
            !i.paid &&
            !i.dispute &&
            c.state !== "Encerrada",
          "Há uma pendência ou entrega aprovada.",
        );
        let change = {
          at: now,
          team: !!team,
          reason: str(b.reason),
          cancel: a === "requestCancel",
        };
        if (!change.cancel) {
          check(team);
          change.terms = {
            ...termsFor(c, b),
            due: int(b.due, now),
            rules: str(b.rules),
            rights: str(b.rights),
          };
          check(
            change.terms.type === i.type &&
              change.terms.due <= c.pay &&
              change.terms.due >= c.start,
            "Confira a data de vencimento e o formato.",
          );
        }
        i.change = change;
        validateBudget(original, o.items);
        log(
          (change.cancel ? "Proposta de cancelamento" : "Novas condições") +
            " • " +
            change.reason,
          { proposal: change },
        );
        await notify(
          i,
          "Confirme a proposta de alteração",
          team ? i.email : o.owner,
        );
      } else if (a === "agreeChange" || a === "denyChange") {
        check(i.change && !!team !== i.change.team && !checked(i));
        if (a === "agreeChange") {
          if (i.change.cancel) {
            i.state = "Cancelado";
            log("Cancelamento acordado");
          } else {
            check(
              i.change.terms.due > now,
              "Prazo expirado. Recuse e peça uma nova proposta.",
            );
            i.previous ??= [];
            i.previous.push({ at: i.accepted, terms: termsFor(c) });
            i.adjustments = 0;
            i.agreement = i.change.terms;
            i.accepted = now;
            i.due = i.agreement.due;
            i.cap = i.agreement.cap;
            i.version = (i.version || 1) + 1;
            log("Alteração aceita • versão " + i.version);
          }
        } else log("Alteração recusada");
        i.change = null;
        await notify(i, "Resposta à proposta", team ? i.email : o.owner);
      } else if (a === "submit") {
        check(
          mine &&
            ["Ajuste", "Pendente", "Aguardando link"].includes(i.status) &&
            c.state !== "Pausada",
        );
        let preview = c.preview && !i.ready;
        let url = link(str(b.url), preview ? null : i.type);
        if (!preview && post(i)) {
          check(
            !o.items.some(
              (x) =>
                x.id !== id &&
                x.history.some(
                  (h) =>
                    h.postId === url.split("/").filter(Boolean).at(-1) &&
                    x.type === i.type,
                ),
            ),
            "Este post já foi enviado.",
          );
          i.published = int(b.published, 1);
          check(
            i.published <= now && i.published >= c.start,
            "Confira a data da publicação.",
          );
        }
        i.submitted = now;
        i.submission = url;
        i.status = "Em revisão";
        log(preview ? "Prévia enviada" : "Link enviado", {
          url,
          postId:
            !preview && post(i) ? url.split("/").filter(Boolean).at(-1) : null,
        });
        await notify(i, "Nova entrega", o.owner);
      } else if (a === "adjust" || a === "approve") {
        check(
          team && i.status === "Em revisão" && !i.change,
          "Resolva qualquer alteração pendente antes de revisar.",
        );
        if (a === "adjust") {
          check(
            (i.adjustments || 0) < (c.rounds ?? 2),
            "Limite de rodadas atingido. Negocie novas condições.",
          );
          i.adjustments = (i.adjustments || 0) + 1;
          i.status = "Ajuste";
          i.due = int(b.due, now);
          log("Ajuste • " + str(b.reason));
          await notify(i, "Ajuste solicitado");
        } else {
          check(b.confirm);
          if (c.preview && !i.ready) {
            i.ready = true;
            i.status = "Aguardando link";
          } else {
            i.status = post(i) ? "Publicado" : "Aprovado";
            if (post(i)) i.url = i.submission;
            i.amount = cost(c);
            i.approved = now;
            if (i.amount != null) i.calculated = now;
            if (!post(i)) i.licenseEnd = now + (c.licenseDays || 30) * day;
          }
          log(i.status);
          await notify(i, "Entrega aprovada");
        }
      } else if (a === "early") {
        check(mine && pending(i) && !i.early && !i.reading);
        let at = int(b.at, i.published + day);
        check(
          at <= now && at < i.published + 7 * day,
          "A leitura preliminar começa em D+1 e termina antes de D+7.",
        );
        i.early = { at, views: int(b.views) };
        log("Leitura preliminar • " + i.early.views + " views", i.early);
      } else if (a === "metrics") {
        check(mine && pending(i) && !i.reading);
        let at = int(b.at, i.published);
        check(
          at <= now && at >= i.published + 7 * day,
          "A coleta começa 168 horas após a publicação.",
        );
        i.reading = {
          at,
          views: int(b.views),
          likes: int(b.likes),
          comments: int(b.comments),
          shares: b.shares == null ? null : int(b.shares),
          saves: b.saves == null ? null : int(b.saves),
          previous: i.history.findLast((h) => h.file)?.at || null,
          file: await file(b.file, "image"),
          outside: at > i.published + 8 * day,
        };
        log("Dados enviados", i.reading);
        await notify(i, "Conferir captura", o.owner);
      } else if (a === "validate" || a === "reject") {
        check(team && i.reading);
        if (a === "validate") {
          check(b.confirm);
          if (i.reading.outside || i.early?.views > i.reading.views)
            str(b.reason);
          i.metric = i.reading;
          i.amount = cost(c, i.metric.views);
          i.calculated = now;
          log("Dados conferidos " + (b.reason || ""));
        } else log("Refazer captura • " + str(b.reason));
        i.reading = null;
        await notify(i, "Conferência de dados atualizada");
      } else if (a === "dispute") {
        check(mine && !i.dispute && !i.received && checked(i));
        check(
          !i.calculated ||
            now <= i.calculated + 2 * day ||
            (!i.paid && now > c.pay),
          "Prazo de contestação encerrado. Procure o suporte.",
        );
        i.dispute = str(b.reason);
        log("Contestação • " + i.dispute);
        await notify(i, "Contestação aberta", o.owner);
        if (c.state === "Encerrada") c.state = "Em apuração";
      } else if (a === "resolve") {
        check(team && i.dispute);
        log("Resolução • " + str(b.reason));
        i.dispute = null;
        await notify(i, "Resposta à contestação");
      } else if (a === "paid") {
        check(team && i.amount != null && !i.paid && !i.dispute);
        i.paid = now;
        log("Pagamento externo informado");
        await notify(i, "Confirme seu recebimento");
      } else if (a === "receive") {
        check(mine && i.paid && !i.received && !i.dispute);
        i.received = now;
        log("Recebimento confirmado");
      } else check(false);
    }
    return o;
  }
  check(team);
  if (a === "member") {
    check(owner && !o.demo);
    o.members.push(email(b.email));
    await mail(
      o,
      uuid(),
      email(b.email),
      "Acesse a equipe " + o.name + " em " + base + "/?org=" + s.org,
    );
  } else if (a === "artist") {
    let artist = {
      id: uuid(),
      name: str(b.name),
      genre: str(b.genre),
      url: link(b.url),
      verified: !!o.demo,
    };
    o.artists.push(artist);
    if (process.env.SUPPORT_EMAIL)
      await mail(
        o,
        uuid(),
        process.env.SUPPORT_EMAIL,
        "Conferir vínculo " +
          artist.name +
          " " +
          artist.url +
          " • " +
          s.org +
          " " +
          artist.id,
      );
  } else if (a === "contact") {
    let handle = "@" + str(b.handle).replace(/^@/, "").toLowerCase();
    check(
      !o.contacts.some((x) => x.handle === handle && x.type === b.type),
      "Contato existente • " + handle,
    );
    o.contacts.push({
      id: uuid(),
      name: str(b.name),
      handle,
      email: email(b.email),
      type: str(b.type),
    });
  } else if (a === "fav") {
    p.fav = !p.fav;
  } else if (a === "campaign") {
    check(!id || c?.state === "Rascunho");
    let artist = o.artists.find((x) => x.id === b.artist);
    check(artist, "Cadastre seu artista.");
    let v = { id: id || uuid(), state: b.draft ? "Rascunho" : "Aberta" };
    for (let k of [
      "name",
      "artist",
      "version",
      "goal",
      "owner",
      "type",
      "rules",
      "rights",
      "cancel",
      "official",
    ])
      v[k] = b.draft ? String(b[k] || "") : str(b[k]);
    str(v.name);
    for (let k of [
      "start",
      "due",
      "pay",
      "from",
      "to",
      "budget",
      "base",
      "cap",
      "free",
      "rate",
      "slots",
    ])
      v[k] = int(b[k] || 0);
    v.audio = b.audio ? await file(b.audio, "audio") : null;
    v.cover = b.cover ? await file(b.cover, "image") : null;
    v.preview = !!b.preview;
    v.licenseDays = int(b.licenseDays || 30, 1);
    v.rounds = int(b.rounds ?? 2);
    v.tolerance = int(b.tolerance ?? 1);
    v.licensedAt = b.licensed ? now : null;
    if (!b.draft) {
      link(v.official);
      check(
        b.licensed &&
          v.audio &&
          v.to > v.from &&
          v.to <=
            (
              await get(
                "select duration from audio where id=?",
                v.audio.slice(10),
              )
            )?.duration,
        "Confira o áudio, o trecho e a autorização.",
      );
      check(
        ["Reel", "TikTok", "UGC"].includes(v.type) &&
          v.start < v.due &&
          v.due > now &&
          v.pay >= v.due,
        "Confira as datas.",
      );
      check(
        v.slots &&
          v.cap >= v.base &&
          v.cap &&
          v.budget >= v.cap &&
          (v.rate || v.cap === v.base) &&
          (!v.rate || post(v)),
        "Confira vagas, orçamento e teto.",
      );
    }
    if (c) Object.assign(c, v);
    else o.campaigns.unshift(v);
  } else if (a === "invite") {
    check(
      c?.state === "Aberta" &&
        o.artists.find((x) => x.id === c.artist).verified,
      "Confirme o vínculo do artista antes de convidar.",
    );
    check(Array.isArray(b.ids) && b.ids.length);
    check(new Set(b.ids).size === b.ids.length);
    for (let pid of b.ids) {
      let x = o.contacts.find((p) => p.id === pid);
      let offer = termsFor(c, b.offers?.[pid]);
      let sibling = o.items.find(
        (y) => y.cid === id && live(y) && x?.email === y.email,
      );
      let piece = sibling?.piece || uuid();
      if (sibling) sibling.piece = piece;
      check(
        x &&
          x.email !== o.owner &&
          !o.members.includes(x.email) &&
          !o.blocked.includes(x.email) &&
          !o.items.some(
            (y) =>
              y.cid === id &&
              live(y) &&
              x.email === y.email &&
              y.type === offer.type,
          ),
        "Contato indisponível ou já convidado.",
      );
      let t = {
        ...x,
        cid: id,
        id: uuid(),
        state: "Convite",
        status: "Pendente",
        expires: Math.min(c.due, now + 3 * day),
        due: c.due,
        cap: offer.cap,
        type: offer.type,
        offer,
        piece,
        history: [],
        rev: 1,
      };
      check(t.expires > now, "Prazo encerrado.");
      o.items.unshift(t);
      validateBudget(c, o.items);
      await notify(t, "Convite de " + o.name + " • " + c.name);
    }
  } else if (a === "phase") {
    let list = o.items.filter((i) => i.cid === id && live(i));
    check(
      c &&
        !["Rascunho", "Encerrada", "Cancelada"].includes(c.state) &&
        ["Aberta", "Pausada", "Em apuração", "Encerrada", "Cancelada"].includes(
          b.phase,
        ),
    );
    if (b.phase === "Cancelada") {
      check(
        owner && list.every((i) => i.state !== "Aceito"),
        "Resolva os compromissos aceitos antes de cancelar.",
      );
      for (let i of list) {
        i.state = "Revogado";
        i.rev++;
      }
    }
    if (b.phase === "Encerrada")
      check(
        owner &&
          list.every(
            (i) =>
              i.state === "Aceito" &&
              checked(i) &&
              !i.dispute &&
              !i.change &&
              !pending(i) &&
              i.amount != null,
          ),
        "Resolva os convites, entregas, medições e contestações pendentes.",
      );
    c.state = b.phase;
  } else check(false);
  return o;
}
app.post("/api/action", async (req, res) => {
  check(req.s);
  await transaction(req.s.org, async () => {
    req.o = await load(req.s.org);
    req.owner = req.o?.owner === req.s.email;
    req.team = req.owner || req.o?.members.includes(req.s.email);
    const o = await mutate(req);
    await save(req.s.org, o);
  });
  res.json({ ok: true });
});
app.use((err, req, res, next) => res.status(400).json({ error: err.message }));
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
