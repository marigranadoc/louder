import { changePix, pixRecipient } from "../pix.mjs";
import { career, maxClips } from "../portfolio.mjs";
import { demoFile } from "./demoFiles.mjs";
import { marketAction, catalog } from "../market.mjs";
import { seed } from "../seed.mjs";
import { live, receiptType } from "../model.mjs";
import { mutate } from "../campaigns.mjs";
const storageKey = (role) =>
  role === "artista"
    ? "louder.preview.solo.v1"
    : role === "marca"
      ? "louder.preview.brand.v1"
      : "louder.preview.v1";
const key = storageKey(location.pathname.split("/")[3]);
// Only persistent IDs go into session storage. Blob URLs belong to the current document.
const mediaURLs = new Map();
const storedPaths = new Map();
async function localURL(path) {
  if (typeof path !== "string" || !path.startsWith("/api/file/demo-"))
    return path;
  if (!mediaURLs.has(path)) {
    const file = await demoFile(path.slice(10));
    if (!file) return null;
    const url = URL.createObjectURL(file);
    mediaURLs.set(path, url);
    storedPaths.set(url, path);
  }
  return mediaURLs.get(path);
}
async function resolveMedia(o) {
  for (const i of o.items) {
    for (const p of [i.payment, ...i.history.map((h) => h.payment)])
      if (p?.proof) p.proof = await localURL(p.proof);
  }
  for (const track of [
    ...o.campaigns,
    ...(o.tracks || []),
    ...o.items.flatMap((i) => [i.offer, i.agreement, i.change?.terms]),
  ]) {
    if (!track) continue;
    for (const k of ["cover", "audio"])
      if (track[k]) track[k] = await localURL(track[k]);
  }
}
async function demoMetadata(sql, ...params) {
  const file = await demoFile(params.at(-1));
  if (!file) return null;
  if (sql.includes("duration")) {
    const buffer = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(
      await file.arrayBuffer(),
    );
    return { duration: buffer.duration };
  }
  return {
    mime:
      (params.at(-1).startsWith("demo-receipt-") ? "receipt:" : "") + file.type,
  };
}
export function existing() {
  return !!sessionStorage.getItem(key);
}
export async function previewApi(path, data = {}) {
  let saved = JSON.parse(sessionStorage.getItem(key) || "null");
  if (path === "login" && data.action === "logout") {
    for (const p of Object.values(saved?.o.profiles || {}))
      for (const m of [p.photo, ...(p.clips || [])])
        if (m?.local) await demoFile(m.id, null);
    for (const [path, url] of mediaURLs) {
      URL.revokeObjectURL(url);
      await demoFile(path.slice(10), null);
    }
    mediaURLs.clear();
    storedPaths.clear();
    sessionStorage.removeItem(key);
    return {};
  }
  if (!saved || data.action === "demo") {
    const o = seed();
    saved = { o, s: { org: "preview", email: o.owner } };
  }
  const { s, o } = saved;
  if (path === "login" && data.action === "switch")
    s.email = data.id
      ? o.contacts.find((c) => c.id === data.id).email
      : o.owner;
  const team = s.email === o.owner,
    owner = team;
  if (path === "pix") {
    if (data.action === "partner") {
      const email = pixRecipient(o, team, data.id);
      return { pix: o.payouts?.[email] ?? null };
    }
    if (team) throw Error("Somente o criador pode alterar os dados.");
    if (data.action === "mine") return { pix: o.payouts?.[s.email] ?? null };
    const pix = changePix(o, s.email, team, data);
    sessionStorage.setItem(key, JSON.stringify(saved));
    return { pix };
  }
  if (path === "career") return career([[s.org, o]], s.email);
  if (path === "portfolio-media") {
    const kind = data.get("kind"),
      file = data.get("file");
    const p = (o.profiles[s.email] ??= { name: o.user });
    if (kind === "clip" && (p.clips?.length || 0) >= maxClips)
      throw Error("Remova um vídeo para adicionar outro.");
    const id = crypto.randomUUID();
    await demoFile(id, file);
    const m = { id, local: true, title: data.get("title") };
    if (kind === "photo") {
      if (p.photo) await demoFile(p.photo.id, null);
      p.photo = m;
    } else (p.clips ??= []).unshift(m);
  }
  if (
    path === "action" &&
    ["removeClip", "removePhoto"].includes(data.action)
  ) {
    const p = o.profiles[s.email];
    const media =
      data.action === "removePhoto"
        ? p?.photo
        : p?.clips?.find((x) => x.id === data.id);
    if (media?.local) await demoFile(media.id, null);
  }
  if (path === "market") {
    const rows = [[s.org, o]];
    if (!data.action) {
      await resolveMedia(o);
      return catalog(rows, s, team);
    }
    if (data.action !== "open")
      await marketAction(
        { s, o, team, body: data },
        rows,
        (body) =>
          mutate(
            { s, o, team, owner, body },
            {
              mail: async () => {},
              uuid: () => crypto.randomUUID(),
              base: location.origin,
            },
          ),
        () => crypto.randomUUID(),
      );
  }
  if (path === "file") {
    const file = data.get("file");
    const receipt = data.get("purpose") === "receipt";
    if (receipt) {
      if (
        !team ||
        !file?.size ||
        file.size > 4 * 1024 * 1024 ||
        !receiptType.test(file.type)
      )
        throw Error("Envie PDF, PNG, JPG ou WebP de até 4 MB.");
    } else if (
      !team ||
      !file?.size ||
      file.size > 15 * 1024 * 1024 ||
      !/^(audio\/(mpeg|wav|x-wav|ogg)|image\/(png|jpeg|webp))$/.test(file.type)
    )
      throw Error("Escolha MP3, WAV, OGG, JPG, PNG ou WebP de até 15 MB.");
    const id = (receipt ? "demo-receipt-" : "demo-") + crypto.randomUUID();
    await demoFile(id, file);
    return { url: await localURL("/api/file/" + id) };
  }
  if (path === "action" && team) {
    data = { ...data };
    for (const k of ["cover", "audio", "proof"])
      if (storedPaths.has(data[k])) data[k] = storedPaths.get(data[k]);
  }
  if (path === "action")
    await mutate(
      { s, o, owner, team, body: data },
      {
        mail: async () => {},
        get: demoMetadata,
        base: location.origin,
        uuid: () => crypto.randomUUID(),
      },
    );

  sessionStorage.setItem(key, JSON.stringify(saved));
  if (path !== "state") return { org: s.org };
  await resolveMedia(o);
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
  return {
    org: s.org,
    email: s.email,
    role: team ? o.role || "artist" : "creator",
    team: !!team,
    solo: !!(team && o.solo),
    styles: team ? o.styles || [] : o.profiles?.[s.email]?.styles || [],
    social: team ? o.social || {} : o.profiles?.[s.email]?.social || {},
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
    profile: o.profiles?.[s.email],
  };
}

export function enterDemo(role, setup) {
  const key = storageKey(role);
  let existing;
  try {
    existing = JSON.parse(sessionStorage.getItem(key));
  } catch {}
  const o = existing?.o?.demo ? existing.o : seed();
  if (!o.pixDemoReady) {
    o.pixDemoReady = true;
    o.payouts ??= {};
    const sample = o.contacts[0];
    if (sample)
      o.payouts[sample.email] ??= {
        holder: sample.name,
        type: "E-mail",
        key: "bia@exemplo.invalid",
        updated: Date.now(),
      };
  }
  if (!o.marketReady) {
    o.marketReady = true;
    const tags = [
      ["Sertanejo", "Country"],
      ["Pop", "Funk"],
      ["Rock", "Indie"],
      ["Sertanejo", "Forró"],
      ["Rap", "Trap"],
      ["Pagode", "Samba"],
    ];
    o.styles = ["Sertanejo", "Pop"];
    o.artists.forEach((a, i) => (a.styles = tags[i]));
    o.profiles ??= {};
    o.contacts.forEach(
      (x, i) =>
        (o.profiles[x.email] ??= {
          name: x.name,
          handle: x.handle,
          network: x.type === "Reel" ? "Instagram" : "TikTok",
          mode: "UGC",
          verified: i % 3 === 0,
          price: (150 + i * 30) * 100,
          city: ["Goiânia", "São Paulo", "São Carlos"][i % 3],
          formats: [
            ["Cover", "Performance"],
            ["Reação", "Trend"],
            ["Dança", "Humor"],
          ][i % 3],
          availableNow: i !== 5,
          img: x.img,
          styles: tags[i === 8 ? 0 : i % 6],
          marketId: x.id,
          visible: true,
        }),
    );
    ["Última Moda", "Te Encontrei", "Outra Direção"].forEach((name, i) =>
      o.campaigns.push({
        ...o.campaigns[i],
        id: "open" + i,
        name,
        listed: true,
        cover: [2, 3, 7][i],
        base: [35000, 28000, 42000][i],
        cap: [35000, 28000, 42000][i],
        rules: [
          "Grave um cover do refrão com voz e violão. Marque o artista e sinalize a parceria com #publi.",
          "Crie uma transição de look na virada do refrão. Use o áudio oficial e #publi.",
          "Mostre um riff de guitarra ou uma reação à faixa em até 30 segundos. Inclua #publi.",
        ][i],
      }),
    );
  }
  if (role === "artista" && !o.solo) {
    o.solo = true;
    o.artists = o.artists.slice(0, 1);
    o.name = o.user = o.artists[0].name;
    o.styles = o.artists[0].styles;
    o.campaigns = o.campaigns.filter((c) => c.artist === o.artists[0].id);
    o.items = o.items.filter((i) => o.campaigns.some((c) => c.id === i.cid));
  }
  if (role === "marca") o.role = "brand";
  if (setup && role === "criador") {
    const person = o.contacts.find((x) => x.id === "p8");
    const profile = setup.profiles[person.email];
    const old = o.profiles[person.email];
    Object.assign(old, {
      ...profile,
      marketId: old.marketId,
      city: "",
      verified: false,
    });
    for (const record of [
      person,
      ...o.items.filter((i) => i.email === person.email),
    ]) {
      record.name = profile.name;
      record.handle = profile.handle;
      for (const m of record.messages || [])
        if (m.side === "creator") m.name = profile.name;
    }
    o.demoCreator = person.email;
    sessionStorage.removeItem("louder.preview.thread");
  } else if (setup) {
    Object.assign(o, {
      user: setup.user,
      name: setup.name,
      role: setup.role,
      styles: setup.styles,
      social: setup.social,
    });
    if (o.solo)
      Object.assign(o.artists[0], {
        ...setup.artists[0],
        id: o.artists[0].id,
        verified: true,
      });
  }
  if (!o.portfolioSeed && !o.solo) {
    const p = o.contacts.find((x) => x.id === "p8");
    for (const [i, name, views, likes, days] of [
      [0, "Meu Lugar", 38100, 2740, 11],
      [1, "Sol de Abril", 52400, 3871, 42],
      [2, "Outra Vez", 17300, 971, 79],
    ]) {
      const id = "history" + i,
        at = Date.now() - days * 86400000;
      o.campaigns.push({
        ...o.campaigns[i],
        id,
        name,
        state: "Encerrada",
        listed: false,
        start: at - 86400000,
        due: at,
        pay: at + 7 * 86400000,
      });
      o.items.push({
        ...p,
        id: "release" + i,
        cid: id,
        type: o.campaigns[i].type,
        state: "Aceito",
        status: "Publicado",
        rev: 1,
        history: [],
        published: at,
        due: at,
        approved: at,
        amount: 25000,
        cap: 25000,
        paid: at + 7 * 86400000,
        received: at + 7 * 86400000,
        metric: { views, likes, comments: 120, at: at + 7 * 86400000 },
      });
    }
    o.portfolioSeed = true;
  }
  const lastThread = sessionStorage.getItem("louder.preview.thread");
  const creator =
    o.items.find((i) => i.id === lastThread && i.state === "Aceito") ||
    o.items.find((i) => i.state === "Convite") ||
    o.items.find(live);
  const email =
    role !== "criador"
      ? o.owner
      : setup
        ? o.demoCreator
        : existing?.s?.email && existing.s.email !== o.owner
          ? existing.s.email
          : lastThread && creator?.id === lastThread
            ? creator.email
            : o.demoCreator || creator?.email || "p8@demo.invalid";
  sessionStorage.setItem(
    key,
    JSON.stringify({ o, s: { org: "preview", email } }),
  );
}

export async function startDemo(values) {
  const role =
    values.role === "creator"
      ? "criador"
      : values.solo
        ? "artista"
        : values.role === "brand"
          ? "marca"
          : "produtor";
  const s = {
    org: "preview",
    email: role === "criador" ? "p8@demo.invalid" : "rafael@demo.invalid",
  };
  const setup = await mutate(
    { s, body: { ...values, action: "setup" } },
    { uuid: () => crypto.randomUUID(), mail: async () => {} },
  );
  enterDemo(role, setup);
  if (values.picture?.size) {
    const k = storageKey(role),
      saved = JSON.parse(sessionStorage.getItem(k)),
      id = crypto.randomUUID();
    await demoFile(id, values.picture);
    saved.o.profiles ??= {};
    const p = (saved.o.profiles[saved.s.email] ??= { name: saved.o.user });
    p.photo = { id, local: true };
    sessionStorage.setItem(k, JSON.stringify(saved));
  }
  return role;
}
