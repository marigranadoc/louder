import { day, cost } from "./model.mjs";
const randomUUID = () => globalThis.crypto.randomUUID();
export function seed() {
  const now = Date.now(),
    artists = ["Lucas Prado", "Marina Costa", "Davi Alves"].map((name, id) => ({
      name,
      id: "a" + id,
      img: [11, 14, 15][id],
      verified: true,
    }));
  const contacts = [
    "Bia Mendes",
    "João Victor",
    "Luiza Reis",
    "Pedro Lima",
    "Carol Dias",
    "Felipe Rocha",
    "Gabi Santos",
    "Caio Silva",
    "Ana Costa",
    "Mari Lopes",
    "Lucas Melo",
    "Leo Ramos",
  ].map((name, j) => ({
    name,
    id: "p" + j,
    email: "p" + j + "@demo.invalid",
    handle: "@" + name.toLowerCase().replace(" ", ""),
    type: j % 3 ? "Reel" : "TikTok",
    img: [10, 16, 12, 9, 17, 15, 18, 8, 14, 10, 11, 9][j],
    fav: j < 3,
  }));
  const campaigns = [
    "Depois da Porteira",
    "Sem Sinal",
    "Horizonte",
    "Ao Vivo",
  ].map((name, j) => ({
    name,
    id: "c" + j,
    artist: artists[j % 3].id,
    cover: [2, 3, 7, 6][j],
    version: "Original",
    goal: "Divulgar a faixa",
    start: now - 22 * day,
    due: now + (j + 2) * day,
    pay: now + 20 * day,
    owner: "Rafael",
    budget: [600000, 400000, 300000, 200000][j],
    slots: 20,
    type: j % 2 ? "TikTok" : "Reel",
    audio: "/demo.mp3",
    official: j % 2 ? "https://www.tiktok.com/" : "https://www.instagram.com/",
    from: 42,
    to: 54,
    rules:
      "Mostre sua rotina e corte para o refrão na primeira batida. Use #publi e marque o artista. Vídeo de 12 a 30 segundos.",
    rights:
      "Uso orgânico no perfil combinado por 30 dias no Brasil. Sem edição, exclusividade ou mídia paga.",
    cancel: "Cancelamento por acordo escrito.",
    base: 25000,
    cap: 25000,
    free: 0,
    rate: 0,
    state: "Aberta",
  }));
  let items = [],
    k = 0;
  for (let [j, c] of campaigns.entries()) {
    for (let h = 0; h < [12, 10, 8, 6][j]; h++) {
      let p = contacts[(h + j) % 12],
        status =
          h < [8, 6, 4, 3][j]
            ? "Publicado"
            : h === [8, 6, 4, -1][j]
              ? "Em revisão"
              : h === [9, 7, -1, -1][j]
                ? "Ajuste"
                : "Pendente";
      let measured = status === "Publicado" && !(h === 0 && j < 2),
        at = now - ([0, 3, 6, 5, 2, 1, 4, 0][h] || 0) * day,
        views =
          [55000, 22400, 4300, 20100, 36800, 36900, 27500, 48000][h] + j * 1700;
      let url =
        (c.type === "Reel"
          ? "https://www.instagram.com/reel/demo"
          : "https://www.tiktok.com/@demo/video/100") + k;
      items.push({
        ...p,
        id: randomUUID(),
        cid: c.id,
        state: j === 3 && h === 5 ? "Convite" : "Aceito",
        expires: c.due,
        status,
        due: status === "Ajuste" ? now - day : c.due,
        type: c.type,
        cap: c.cap,
        amount: status === "Publicado" ? c.base : null,
        metric: measured ? { views, likes: 1240, comments: 97, at } : null,
        published: at - 7.5 * day,
        submission: url,
        url: status === "Publicado" ? url : null,
        history:
          status === "Pendente"
            ? []
            : [
                { at: at - 7.5 * day, text: "Link enviado", url },
                ...(status === "Ajuste"
                  ? [
                      {
                        at: now - 2 * day,
                        text: "Ajuste solicitado • Inclua #publi no texto.",
                      },
                    ]
                  : []),
              ],
        ...(p.id === "p8" && j === 1
          ? {
              messages: [
                {
                  id: randomUUID(),
                  side: "team",
                  name: "Rafael",
                  text: "Ana, pode entrar no refrão quando a câmera virar? O trecho começa em 0:42.",
                  at: now - 1200000,
                },
              ],
            }
          : {}),
        rev: 1,
      });
      k++;
    }
  }
  return {
    name: "Estúdio Norte",
    owner: "rafael@demo.invalid",
    user: "Rafael Lima",
    demo: true,
    artists,
    contacts,
    campaigns,
    items,
    events: [],
    members: [],
    blocked: [],
  };
}
