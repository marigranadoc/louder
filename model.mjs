export const day = 86400000;
export const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
export const live = (i) => ["Convite", "Aceito", "Suspenso"].includes(i.state);
export const cost = (c, v, revenue) =>
  c.share
    ? revenue == null
      ? null
      : Math.min(
          c.cap,
          c.base + Number((BigInt(revenue) * BigInt(c.share) + 5000n) / 10000n),
        )
    : c.rate && v == null
      ? null
      : Math.min(
          c.cap,
          c.base +
            Number(
              (BigInt(c.rate) * BigInt(Math.max(0, (v || 0) - c.free)) + 500n) /
                1000n,
            ),
        );
export const checked = (i) =>
  i.status === "Publicado" || i.status === "Aprovado";
export const post = (i) => i.type !== "UGC";
export const pending = (i) => i.status === "Publicado" && !i.metric;
export const late = (i) =>
  ["Pendente", "Ajuste", "Aguardando link"].includes(i.status) &&
  i.due < Date.now();
export const stats = (a) => {
  let posts = a.filter((i) => i.status === "Publicado"),
    m = posts.filter((i) => i.metric),
    views = sum(m, (i) => i.metric.views);
  return {
    posts: posts.length,
    people: new Set(posts.map((i) => i.email)).size,
    files: a.filter((i) => i.status === "Aprovado").length,
    views,
    count: m.length,
    cpm: views ? (sum(m, (i) => i.amount) * 1000) / views : null,
    eng: views
      ? (sum(m, (i) => i.metric.likes + i.metric.comments) * 100) / views
      : null,
  };
};
export function verify(ok, msg = "Acesso indisponível") {
  if (!ok) throw Error(msg);
}
export function reserve(c, list, n) {
  if (c.unlimited === true) return;
  let active = list.filter((i) => i.cid === c.id && live(i)),
    total = sum(active, (i) => i.cap) + n * c.cap;
  verify(
    active.length + n <= c.slots,
    "Vagas insuficientes. Restam " + (c.slots - active.length) + ".",
  );
  verify(
    total <= c.budget,
    "Faltam R$ " + ((total - c.budget) / 100).toFixed(2) + " de orçamento.",
  );
}
export function link(raw, type) {
  let u = new URL(raw),
    h = u.hostname.replace(/^(www|m)\./, ""),
    p = u.pathname;
  verify(
    u.protocol === "https:" && !u.username && !u.password,
    "Use um link HTTPS válido.",
  );
  if (!type || type === "UGC") return u.href;
  let reel = type === "Reel",
    id = reel
      ? p.match(/^\/(?:reels?|p)\/([\w-]+)\/?$/)
      : p.match(/^\/@[\w.-]+\/video\/(\d+)\/?$/);
  verify(
    id && h === (reel ? "instagram.com" : "tiktok.com"),
    "Cole o link completo do " +
      (reel ? "Reel no Instagram." : "vídeo no TikTok."),
  );
  return (
    "https://www." + h + (reel ? "/reel/" + id[1] + "/" : p.replace(/\/$/, ""))
  );
}
export function payLabel(c) {
  return c.share
    ? c.base
      ? "Fixo + porcentagem"
      : "Porcentagem"
    : c.rate
      ? c.base
        ? "Fixo + CPM"
        : "Só CPM"
      : "Fixo por vídeo";
}

export const paymentMethods = [
  "Pix",
  "Transferência bancária",
  "Carteira digital",
  "Dinheiro",
  "Outro",
];
export const reported = (i) => Boolean(i.payment || i.paid);
export const receiptType = /^(image\/(png|jpeg|webp)|application\/pdf)$/;
