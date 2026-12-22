import { publicPortfolio } from "./portfolio.mjs";
import { verify as check, live, stats, checked } from "./model.mjs";
export const formats = [
  "Cover",
  "Dança",
  "Trend",
  "Reação",
  "Humor",
  "Lifestyle",
  "POV",
  "Instrumental",
  "Performance",
];
export function creatorInfo(b) {
  const rate = Number(b.price || 0);
  check(
    Number.isFinite(rate) && rate >= 0 && rate < 1e8,
    "Confira o valor por vídeo.",
  );
  return {
    formats: formats.filter((x) =>
      String(b.formats || "")
        .split(",")
        .includes(x),
    ),
    availableNow: b.availability !== "closed",
    price: Math.round(rate * 100),
  };
}
export const genres = [
  "Sertanejo",
  "Pop",
  "Rock",
  "Funk",
  "Pagode",
  "Samba",
  "MPB",
  "Rap",
  "Trap",
  "Eletrônica",
  "Forró",
  "Piseiro",
  "Gospel",
  "Indie",
  "Reggae",
  "R&B",
  "Country",
  "Axé",
  "Outros",
];
export function styles(raw = "") {
  const list = Array.isArray(raw)
    ? raw
    : String(raw).split(",").filter(Boolean);
  check(
    list.length <= 3 &&
      new Set(list).size === list.length &&
      list.every((s) => genres.includes(s)),
    "Escolha até 3 estilos da lista.",
  );
  return list;
}
export const networks = {
  Instagram: "instagram.com",
  TikTok: "tiktok.com",
  YouTube: "youtube.com",
};
export function social(b) {
  const result = {};
  for (const [name, host] of Object.entries(networks)) {
    let v = String(b[name] || "").trim();
    if (!v) continue;
    if (v.includes("/")) {
      let url;
      try {
        url = new URL(v.includes("://") ? v : "https://" + v);
      } catch {}
      check(
        url?.hostname.replace(/^(www|m)\./, "") === host,
        "Confira o link do " + name,
      );
      v = url.pathname.replace(/^\/|\/$/g, "");
    }
    if (name === "YouTube" && /^channel\/UC[\w-]{22}$/.test(v)) {
      result[name] = "https://www.youtube.com/" + v;
      continue;
    }
    v = v.replace(/^@/, "");
    check(
      /^[\p{L}\p{N}_][\p{L}\p{N}_.-]{0,59}$/u.test(v) &&
        !["reel", "reels", "watch", "shorts", "explore", "stories"].includes(v),
      "Use o @ do perfil no " + name + ".",
    );
    result[name] =
      "https://www." + host + "/" + (name === "Instagram" ? "" : "@") + v;
  }
  return result;
}
export function available(o, c) {
  if (
    !c ||
    c.state !== "Aberta" ||
    c.due <= Date.now() ||
    !o.artists.some((a) => a.id === c.artist && a.verified)
  )
    return false;
  if (c.unlimited === true) return true;
  const used = o.items.filter(
    (i) =>
      i.cid === c.id &&
      live(i) &&
      (i.state === "Aceito" || i.expires > Date.now()),
  );
  return (
    new Set(used.map((i) => i.email)).size < c.slots &&
    used.reduce((n, i) => n + Math.max(i.cap, i.change?.terms?.cap || 0), 0) +
      c.cap <=
      c.budget
  );
}
export function catalog(rows, s, team) {
  const people = new Map(),
    songs = [],
    history = [],
    inbox = [],
    metrics = new Map();
  for (const [org, o] of rows) {
    for (const i of o.items) {
      if (i.status === "Publicado" && i.metric) {
        if (!metrics.has(i.email)) metrics.set(i.email, []);
        metrics.get(i.email).push(i);
      }
      if (
        !team &&
        i.email === s.email &&
        live(i) &&
        (i.state === "Aceito" || i.expires > Date.now())
      )
        inbox.push({
          org,
          id: i.id,
          name:
            i.agreement?.name ??
            i.offer?.name ??
            o.campaigns.find((c) => c.id === i.cid)?.name,
          state: i.state,
          office: o.name,
          received: !!i.received,
          paymentPending: !!(i.payment || i.paid) && !i.received && !i.dispute,
          contested: !!i.dispute,
          due: i.due,
          expires: i.expires,
          status: i.status,
          artist: o.artists.find(
            (a) => a.id === o.campaigns.find((c) => c.id === i.cid)?.artist,
          )?.name,
          pay: i.agreement?.pay || i.offer?.pay,
          amount: i.amount,
          base: i.agreement?.base || 0,
          rate: !!(i.agreement?.rate || i.agreement?.share),
          published: i.published,
          waiting: !!(i.status === "Publicado" && !i.metric && !i.reading),
        });
    }
    for (const [email, p] of Object.entries(o.profiles || {}))
      if (p.marketId && (!people.has(email) || o.accountEmail === email))
        people.set(email, { p, org });
    if (team) continue;
    for (const c of o.campaigns) {
      const application = o.applications?.find(
        (a) => a.cid === c.id && a.email === s.email,
      );
      const job =
        application &&
        o.items.find((i) => i.email === s.email && i.cid === c.id);
      if (application)
        history.push({
          pitch: application.pitch,
          jobId:
            job &&
            live(job) &&
            (job.state === "Aceito" || job.expires > Date.now())
              ? job.id
              : null,
          org,
          id: c.id,
          name: c.name,
          office: o.name,
          status: job
            ? job.state === "Convite"
              ? job.expires > Date.now()
                ? "Convite recebido"
                : "Convite expirado"
              : job.state === "Aceito"
                ? "Parceria aceita"
                : job.state
            : application.status === "Pendente" && c.due < Date.now()
              ? "Prazo encerrado"
              : application.status,
        });
      if (
        !c.listed ||
        !available(o, c) ||
        o.blocked.includes(s.email) ||
        o.owner === s.email ||
        o.members.includes(s.email) ||
        o.items.some((i) => i.cid === c.id && i.email === s.email && live(i))
      )
        continue;
      const artist = o.artists.find((a) => a.id === c.artist);
      const held = o.items.filter(
        (i) =>
          i.cid === c.id &&
          live(i) &&
          (i.state === "Aceito" || i.expires > Date.now()),
      );
      const entry = {
        verified: !!artist.verified,
        duration: c.duration,
        unlimited: c.unlimited === true,
        remaining:
          c.unlimited === true
            ? null
            : Math.max(
                0,
                Math.min(
                  c.slots - new Set(held.map((i) => i.email)).size,
                  Math.floor(
                    (c.budget -
                      held.reduce(
                        (n, i) =>
                          n + Math.max(i.cap, i.change?.terms?.cap || 0),
                        0,
                      )) /
                      c.cap,
                  ),
                ),
              ),
        applicants: (o.applications || []).filter(
          (a) => a.cid === c.id && a.status === "Pendente",
        ).length,
        org,
        social: o.social || {},
        artistName: artist.name,
        styles: artist.styles?.length ? artist.styles : o.styles || [],
        applied: application?.status,
      };
      for (const k of "id name type rules goal rights version cancel pay base rate share attribution start preview free cap due from to rounds tolerance licenseDays".split(
        " ",
      ))
        entry[k] = c[k];
      for (const k of ["cover", "audio"])
        entry[k] = o.demo
          ? c[k]
          : c[k]
            ? "/api/discover/" +
              org +
              "/" +
              c.id +
              "/" +
              k +
              (c.revision ? "?v=" + c.revision : "")
            : null;
      songs.push(entry);
    }
  }
  const local = rows.find(([id]) => id === s.org)?.[1];
  const creators = [];
  const completed = new Map();
  for (const [, o] of rows)
    for (const i of o.items)
      if (i.state === "Aceito" && checked(i))
        completed.set(i.email, (completed.get(i.email) || 0) + 1);
  const reputation = (email) => ({
    completed: completed.get(email) || 0,
    interactions: (metrics.get(email) || []).reduce(
      (v, i) => v + (i.metric.likes || 0) + (i.metric.comments || 0),
      0,
    ),
  });

  for (const [email, { p, org }] of people) {
    if (!team || !p.visible || email === s.email) continue;
    const { views, count } = stats(metrics.get(email) || []);
    creators.push({
      ...card(p),
      ...publicPortfolio(p, rows, email),
      ...reputation(email),
      verified: p.verified === true,
      collaborations:
        local?.items
          .filter(
            (i) => i.email === email && checked(i) && i.state === "Aceito",
          )
          .map((i) => ({
            name:
              i.agreement?.name ??
              i.offer?.name ??
              local.campaigns.find((c) => c.id === i.cid)?.name,
            at: i.approved || i.published,
          })) || [],
      views,
      count,
      media: p.showcase
        ? {
            src:
              "/api/showcase/" + org + "/" + p.marketId + "/" + p.showcase.id,
            video: p.showcase.video,
          }
        : null,
    });
  }
  return {
    songs,
    creators,
    history,
    inbox,
    applications: team
      ? (local.applications || []).map(({ email, ...a }) => ({
          ...a,
          ...statsFor(metrics.get(email)),
        }))
      : [],
    choices: team
      ? local.campaigns
          .filter((c) => available(local, c))
          .map((c) => ({ id: c.id, name: c.name }))
      : [],
  };
}
function statsFor(items = []) {
  const { views, count } = stats(items);
  return { views, count };
}
function card(p) {
  return {
    id: p.marketId,
    name: p.name,
    handle: p.handle,
    network: p.network,
    mode: p.mode,
    formats: p.formats || [],
    price: p.price || 0,
    availableNow: p.availableNow !== false,
    city: p.city,
    styles: p.styles || [],
    social: p.social || {},
    img: p.img,
    portfolio: /^https:\/\//i.test(p.portfolio) ? p.portfolio : "",
  };
}
export async function marketAction(
  { o, s, team, body: b },
  rows,
  invite,
  uuid,
) {
  const c = o.campaigns.find((c) => c.id === b.cid);
  if (b.action === "apply") {
    check(
      !team &&
        c?.listed &&
        available(o, c) &&
        !o.blocked.includes(s.email) &&
        o.owner !== s.email &&
        !o.members.includes(s.email) &&
        !o.items.some((i) => i.cid === c.id && i.email === s.email && live(i)),
      "Campanha indisponível.",
    );
    const p = (rows.find(
      ([, o]) => o.accountEmail === s.email && o.role === "creator",
    ) ||
      rows.find(([, o]) => o.profiles?.[s.email]?.marketId) ||
      rows.find(([id]) => id === s.org))?.[1].profiles?.[s.email];
    check(p?.handle && p.name, "Complete seu perfil antes de se candidatar.");
    o.applications ??= [];
    check(
      !o.applications.some((a) => a.cid === c.id && a.email === s.email),
      "Candidatura já enviada.",
    );
    o.applications.unshift({
      id: uuid(),
      cid: c.id,
      email: s.email,
      profile: card(p),
      pitch: String(b.pitch || "")
        .trim()
        .slice(0, 500),
      status: "Pendente",
    });
    return;
  }
  check(team);
  const a = b.application
    ? o.applications?.find((a) => a.id === b.application && a.cid === b.cid)
    : null;
  if (b.application) check(a?.status === "Pendente");
  if (b.action === "reject") {
    check(a);
    a.status = "Não selecionado";
    return;
  }
  check(
    b.action === "invite" && available(o, c),
    "Campanha sem vagas ou indisponível.",
  );
  let email = a?.email,
    p = a?.profile;
  if (!a)
    for (const [, org] of rows)
      for (const [e, x] of Object.entries(org.profiles || {}))
        if (x.visible && x.marketId && x.marketId === b.person) {
          email = e;
          p = x;
        }
  check(p && email, "Perfil indisponível.");
  let contact = o.contacts.find((x) => x.email === email);
  if (!contact) {
    contact = {
      id: uuid(),
      email,
      name: p.name,
      handle: p.handle,
      type: c.type,
    };
    o.contacts.push(contact);
  }
  await invite({ action: "invite", id: c.id, ids: [contact.id] });
  const match = o.applications?.find(
    (x) => x.email === email && x.cid === c.id,
  );
  if (match) match.status = "Convite enviado";
}
export function signupSocial(b) {
  const links = social(b),
    network = Object.keys(links)[0];
  check(network, "Informe pelo menos uma rede social.");
  const url = links[network];
  return {
    links,
    network,
    url,
    handle: "@" + url.split("/").at(-1).replace(/^@/, ""),
  };
}
