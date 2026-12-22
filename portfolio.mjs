import { verify as check, checked } from "./model.mjs";
export const chunkSize = 3000000,
  maxClips = 6,
  maxVideo = 45000000;
export function career(rows, email, selected = null) {
  const data = [];
  for (const [, o] of rows) {
    for (const i of o.items) {
      if (
        i.email !== email ||
        i.state !== "Aceito" ||
        !checked(i) ||
        (selected && !selected.includes(i.id))
      )
        continue;
      const c =
        i.agreement || i.offer || o.campaigns.find((c) => c.id === i.cid);
      if (!c) continue;
      const m = i.metric;
      data.push({
        id: i.id,
        title: c.name,
        artist: o.artists.find((a) => a.id === c.artist)?.name || o.name,
        type: i.type,
        at: i.published || i.approved || m?.at || c.due,
        views: m?.views ?? null,
        likes: m?.likes ?? 0,
        comments: m?.comments ?? 0,
        ...(selected ? {} : { amount: i.amount ?? null }),
      });
    }
  }
  return data.sort((a, b) => b.at - a.at);
}
export function publicPortfolio(p, rows, email) {
  return {
    photo: p.photo,
    clips: p.clips || [],
    bio: p.bio,
    city: p.city,
    credits: p.credits || [],
    results: p.featured?.length ? career(rows, email, p.featured) : [],
  };
}
export function updatePortfolio(p, b) {
  if (b.action === "credits") {
    p.credits = [
      ...new Set(
        String(b.credits || "")
          .split(/[,\n]/)
          .map((v) => v.trim())
          .filter(Boolean),
      ),
    ];
    check(
      p.credits.length <= 20 && p.credits.every((v) => v.length <= 80),
      "Use até 20 nomes com até 80 caracteres cada.",
    );
  } else if (b.action === "feature") {
    check(typeof b.id === "string" && b.id.length <= 80);
    const list = (p.featured || []).filter((x) => x !== b.id);
    if (b.enabled) list.push(b.id);
    check(list.length <= 12, "Selecione até 12 resultados.");
    p.featured = list;
  } else if (b.action === "removePhoto") delete p.photo;
  else {
    const clip = p.clips?.find((x) => x.id === b.id);
    check(clip, "Vídeo indisponível.");
    p.clips = p.clips.filter((x) => x.id !== b.id);
    if (b.action === "pinClip") p.clips.unshift(clip);
  }
}
