import { seed } from "../seed.mjs";
import { live } from "../model.mjs";
import { mutate } from "../campaigns.mjs";
const key = "louder.preview.v1";
export function existing() {
  return !!sessionStorage.getItem(key);
}
export async function previewApi(path, data = {}) {
  let saved = JSON.parse(sessionStorage.getItem(key) || "null");
  if (path === "login" && data.action === "logout") {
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
  if (path === "action")
    await mutate(
      { s, o, owner, team, body: data },
      {
        mail: async () => {},
        get: async () => {
          throw Error("Arquivos disponíveis apenas na conta conectada.");
        },
        base: location.origin,
        uuid: () => crypto.randomUUID(),
      },
    );
  if (path === "file")
    throw Error("O envio de arquivos requer uma conta conectada.");
  sessionStorage.setItem(key, JSON.stringify(saved));
  if (path !== "state") return { org: s.org };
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
    team: !!team,
    owner,
    demo: o.demo,
    name: o.name,
    user: owner ? o.user : s.email.split("@")[0],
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

export function enterDemo(role) {
  let existing;
  try {
    existing = JSON.parse(sessionStorage.getItem(key));
  } catch {}
  const o = existing?.o?.demo ? existing.o : seed();
  const lastThread = sessionStorage.getItem("louder.preview.thread");
  const creator =
    o.items.find((i) => i.id === lastThread && i.state === "Aceito") ||
    o.items.find((i) => i.state === "Convite") ||
    o.items.find(live);
  const email =
    role === "produtor"
      ? o.owner
      : existing?.s?.email && existing.s.email !== o.owner
        ? existing.s.email
        : creator.email;
  sessionStorage.setItem(
    key,
    JSON.stringify({ o, s: { org: "preview", email } }),
  );
}
