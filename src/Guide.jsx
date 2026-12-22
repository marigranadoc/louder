import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Music2,
  SlidersHorizontal,
  Clock,
  FileVideo,
  Users,
} from "lucide-react";
import { cost } from "../model.mjs";
import "./guide.css";

const ideas = [
  [
    "Reels",
    "20 s",
    "A versão que você cantaria em casa",
    "Comece no verso mais conhecido. Deixe o último compasso sem voz para o público completar nos comentários.",
    "Releitura autorizada em voz e violão",
    0,
  ],
  [
    "TikTok",
    "15 s",
    "Quando a plateia assume o refrão",
    "Abra na reação de alguém na primeira fila. Vire a câmera para o palco quando o público começar a cantar.",
    "Registro autorizado do show",
    1,
  ],
  [
    "UGC",
    "25 s",
    "A música que mudou o caminho de volta",
    "Filme a saída do trabalho e o encontro com os amigos. Faça a troca de cena na primeira batida do refrão.",
    "Arquivo vertical para a equipe",
    2,
  ],
  [
    "Reels",
    "30 s",
    "Da primeira guia ao palco",
    "Alterne a gravação de voz do ensaio com a mesma frase cantada ao vivo. Termine com a capa do single.",
    "Montagem com material da equipe",
    "w3",
  ],
  [
    "TikTok",
    "20 s",
    "Qual verso você mandaria para alguém?",
    "Mostre a primeira escuta. Pare a faixa no verso escolhido e conte em uma frase o que ele fez você lembrar.",
    "Post com áudio oficial",
    "w2",
  ],
  [
    "Reels",
    "15 s",
    "E se esse refrão fosse eletrônico?",
    "Mostre quatro segundos da faixa original. Marque o tempo com as mãos e entre com sua nova batida.",
    "Remix aprovado pelo artista",
    "w6",
  ],
];
const fmt = (n) => n.toLocaleString("pt-BR");
const money = (n) =>
  (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function Ideas({ formats, start }) {
  const [i, select] = useState(0);
  const [channel, seconds, title, description, delivery, img] = ideas[i];
  const Icon = formats[i][2];
  React.useEffect(() => {
    const b = document.querySelector(".ideaList [aria-pressed=true]");
    if (b)
      b.parentElement.scrollTo({
        left: b.offsetLeft - b.parentElement.offsetLeft,
        behavior: "smooth",
      });
  }, [i]);
  return (
    <div className="ideas appear" id="formatos">
      <div className="wrap">
        <div className="sectionTop">
          <div>
            <small>IDEIAS DE CONTEÚDO</small>
            <h2>Um refrão, seis jeitos de contar uma história.</h2>
          </div>
          <div className="arrows">
            <button
              aria-label="Formato anterior"
              onClick={() => select((i + 5) % 6)}
            >
              <ArrowLeft />
            </button>
            <button
              aria-label="Próximo formato"
              onClick={() => select((i + 1) % 6)}
            >
              <ArrowRight />
            </button>
          </div>
        </div>
        <div className="ideasBody">
          <div className="ideaList">
            {formats.map(([name, _, Glyph], j) => (
              <button
                key={name}
                aria-pressed={i === j}
                onClick={() => select(j)}
              >
                <Glyph size={20} />
                {name}
                <ArrowRight className="point" size={18} />
              </button>
            ))}
          </div>
          <div className="story" key={i} aria-live="polite">
            <div
              className="art"
              style={
                typeof img === "number"
                  ? {
                      backgroundImage: "url(/louder-artistas.webp)",
                      backgroundSize: "300% auto",
                      backgroundPosition: img * 50 + "% 28%",
                    }
                  : { backgroundImage: "url(/" + img + ".jpg)" }
              }
            >
              <span>
                <Icon size={16} /> {seconds}
              </span>
            </div>
            <div className="storyInfo">
              <small>{channel} · 9:16</small>
              <h3>{title}</h3>
              <p>{description}</p>
              <b>
                <FileVideo size={17} />
                {delivery}
              </b>
              <button onClick={() => start(i)}>
                Usar no briefing <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export function Budget({ start }) {
  const [kind, change] = useState(2),
    [views, V] = useState(25000),
    [count, N] = useState(6);
  const c = {
      base: [25000, 0, 15000][kind],
      rate: [0, 1000, 600][kind],
      free: 0,
      cap: [25000, 60000, 50000][kind],
    },
    pay = cost(c, views);
  return (
    <div className="budget wrap appear" id="caches">
      <div>
        <small>SIMULADOR DE CACHÊ</small>
        <h2>Quanto reservar para o lançamento?</h2>
        <p>
          Compare três formas de remunerar um post. Ajuste o número de criadores
          e as visualizações estimadas para ver o impacto no orçamento.
        </p>
        <div className="plans">
          {["Fixo por post", "Por mil visualizações", "Fixo + desempenho"].map(
            (n, i) => (
              <button
                key={n}
                aria-pressed={kind === i}
                onClick={() => change(i)}
              >
                <i />
                {n}
                <span>
                  {
                    [
                      "R$ 250 por entrega aprovada, independentemente das visualizações.",
                      "R$ 10 por mil visualizações, até R$ 600 por post.",
                      "R$ 150 por post mais R$ 6 por mil visualizações, até R$ 500 por post.",
                    ][i]
                  }
                </span>
              </button>
            ),
          )}
        </div>
      </div>
      <div className="calc">
        <div className="calcHead">
          <SlidersHorizontal size={18} />
          Simulação · 1 post por criador
        </div>
        <label>
          Criadores <strong>{count}</strong>
          <input
            aria-label="Criadores"
            type="range"
            min="1"
            max="30"
            value={count}
            onChange={(e) => N(+e.target.value)}
          />
        </label>
        <label>
          Visualizações por post <strong>{fmt(views)}</strong>
          <input
            aria-label="Visualizações por post"
            type="range"
            min="0"
            max="100000"
            step="1000"
            value={views}
            onChange={(e) => V(+e.target.value)}
          />
        </label>
        <div className="calcLine">
          Cachê por pessoa <b>{money(pay)}</b>
        </div>
        <div className="calcLine">
          Reserva pelo teto <b>{money(c.cap * count)}</b>
        </div>
        <div className="amount" aria-live="polite">
          Custo estimado da campanha<strong>{money(pay * count)}</strong>
        </div>
        <button
          className="btn"
          onClick={() => start(count, views, pay, c, kind)}
        >
          Levar para o briefing <ArrowRight size={16} />
        </button>
        <p>
          Valores ilustrativos, sem taxas ou custos de produção. O pagamento é
          combinado e realizado fora do Louder.
        </p>
      </div>
    </div>
  );
}
export function Results() {
  const rows = [
    ["Cover acústico", "Reels", 48000, 3200, 160],
    ["Reação", "TikTok", 32000, 1780, 60],
    ["Bastidores", "Reels", 20000, 940, 60],
  ];
  const [sel, set] = useState(0),
    list = sel
      ? rows.filter((r) => r[1] === ["", "Reels", "TikTok"][sel])
      : rows;
  const total = (j) => list.reduce((n, r) => n + r[j], 0),
    v = total(2);
  return (
    <div className="outcomes appear" id="resultados">
      <div className="wrap">
        <div className="outCopy">
          <small>DEPOIS DA PUBLICAÇÃO</small>
          <h2>Qual vídeo levou a música mais longe?</h2>
          <p>
            Compare os posts da campanha pelo mesmo período. No exemplo, cada
            criador recebeu R$ 250. Filtre por rede para ver como o custo por
            mil visualizações muda.
          </p>
        </div>
        <div className="report">
          <div className="reportTop">
            <b>Relatório de exemplo</b>
            <div>
              {["Todas", "Reels", "TikTok"].map((s, j) => (
                <button key={s} aria-pressed={sel === j} onClick={() => set(j)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="stats" aria-live="polite">
            <div>
              Visualizações<strong>{fmt(v)}</strong>
            </div>
            <div>
              Engajamento
              <strong>
                {(((total(3) + total(4)) * 100) / v).toLocaleString("pt-BR", {
                  maximumFractionDigits: 2,
                })}
                %
              </strong>
            </div>
            <div>
              CPM efetivo
              <strong>{money((25000 * list.length * 1000) / v)}</strong>
            </div>
          </div>
          {list.map(([name, net, n]) => (
            <div className="rRow" key={name}>
              <span>
                {name}
                <small>{net}</small>
              </span>
              <div>
                <i style={{ width: n / 480 + "%" }} />
              </div>
              <b>{fmt(n)}</b>
            </div>
          ))}
          <p>
            {fmt(total(3))} curtidas e {fmt(total(4))} comentários. O
            engajamento divide a soma dessas interações pelas visualizações. CPM
            é o custo por mil visualizações.
          </p>
        </div>
        <div className="timeline">
          {[
            [
              Clock,
              "Primeiras 24 horas",
              "Guarde o link do post. A partir de 24 horas, o criador já pode registrar uma leitura preliminar.",
            ],
            [
              FileVideo,
              "Após sete dias",
              "O criador envia a captura de desempenho. A equipe confere os números e pode pedir uma correção.",
            ],
            [
              Check,
              "Fechamento",
              "Confira o cachê calculado, registre o pagamento externo e acompanhe a confirmação de recebimento.",
            ],
          ].map(([I, h, p]) => (
            <div key={h}>
              <I />
              <h3>{h}</h3>
              <p>{p}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
