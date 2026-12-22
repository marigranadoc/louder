import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Music2,
  Guitar,
  Mic2,
  Clapperboard,
  Headphones,
  Disc3,
  Play,
  Pause,
  ChevronDown,
  Menu,
  X,
  Download,
  Check,
  Link2,
  Camera,
  Heart,
  MessageCircle,
  AudioLines,
  Radio,
} from "lucide-react";
import "./landing.css";
import { Ideas, Budget, Results } from "./Guide.jsx";
const formats = [
  [
    "Cover acústico",
    "Abra com o refrão em voz e violão. Depois, conte o que fez você escolher essa música.",
    Guitar,
  ],
  [
    "Versão ao vivo",
    "Mostre o instante em que o público canta junto. Deixe a reação entrar no vídeo.",
    Mic2,
  ],
  [
    "UGC musical",
    "Grave uma cena da sua rotina e use a virada do refrão para revelar o final.",
    Headphones,
  ],
  [
    "Bastidores",
    "Mostre uma ideia no estúdio e corte para a versão final da faixa.",
    Clapperboard,
  ],
  [
    "Reação",
    "Ouça a música pela primeira vez e destaque o verso que mais chamou sua atenção.",
    Radio,
  ],
  [
    "Remix",
    "Apresente o trecho original antes de mostrar a sua releitura da batida.",
    Disc3,
  ],
];
const faqs = [
  [
    "O que já posso testar sem cadastro?",
    "Monte um briefing nesta página, simule o orçamento e baixe o arquivo. Para acessar o painel, confirme seu e-mail e cadastre seu perfil.",
  ],
  [
    "O Louder encontra criadores para mim?",
    "Encontre perfis por estilo e desempenho no marketplace. Você pode abrir candidaturas, convidar criadores diretamente ou trabalhar só com sua rede.",
  ],
  [
    "Qual a diferença entre UGC e um post?",
    "No UGC, o criador produz um arquivo para a equipe usar nos canais combinados. Em Reels e TikTok, o criador publica no próprio perfil e envia o link. Combine separadamente qualquer uso em anúncios.",
  ],
  [
    "Como me cadastro como criador?",
    "Clique em Entrar e confirme o e-mail. Escolha Criador e informe seu nome, perfil e rede principal. Se já recebeu um convite, use o e-mail ao qual ele foi enviado.",
  ],

  [
    "Quem pode usar o Louder?",
    "Artistas, marcas e equipes de lançamento podem organizar campanhas. Criadores e músicos podem se candidatar a campanhas abertas ou receber convites.",
  ],
  [
    "Posso participar fazendo covers?",
    "Sim. Confira se o briefing permite uma versão própria e combine com a equipe as autorizações, o trecho e a forma de publicação.",
  ],
  [
    "Preciso ter muitos seguidores?",
    "Cada campanha tem seus critérios. A equipe escolhe quem convidar de acordo com a música, o público e o estilo do conteúdo.",
  ],
  [
    "Como funciona o cachê?",
    "A proposta indica o valor fixo, por visualizações ou combinado. O pagamento é feito diretamente entre a equipe e o criador. O Louder registra a confirmação.",
  ],
  [
    "Como acompanho os resultados?",
    "A equipe reúne os links publicados e confere as capturas de desempenho enviadas pelos criadores. O painel organiza visualizações, entregas e cachês.",
  ],
];
function Landing() {
  const [active, setActive] = useState(1),
    [paused, pause] = useState(
      matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [menu, toggle] = useState(false),
    [mode, setMode] = useState(0),
    [track, setTrack] = useState(""),
    [genre, choose] = useState(0),
    dialog = useRef(),
    touch = useRef();
  const shift = (d) => setActive((i) => (i + d + 3) % 3);
  useEffect(() => {
    if (!paused) {
      const t = setInterval(() => shift(1), 5200);
      return () => clearInterval(t);
    }
  }, [paused]);
  useEffect(() => {
    let ob = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) e.target.classList.add("seen");
      }),
    );
    document.querySelectorAll(".appear").forEach((e) => ob.observe(e));
    return () => ob.disconnect();
  }, []);
  const [terms, setTerms] = useState({}),
    [budget, setBudget] = useState("");
  const open = () => {
    dialog.current.showModal();
    dialog.current.scrollTop = 0;
  };
  const brief = [
    "Briefing musical • " + track,
    "Formato: " + formats[genre][0],
    formats[genre][1],
    "Trecho e duração: " + (terms.audio || "A definir"),
    "Canal ou entrega: " + (terms.channel || "A definir"),
    "Prazo de entrega: " + (terms.date || "A definir"),
    "Cachê e forma de pagamento: " + (budget || terms.fee || "A combinar"),
    "Permissão de uso e créditos: " +
      (terms.rights || "A definir antes da publicação"),
  ].join("\n\n");
  return (
    <>
      <div className="top">
        <div className="wrap nav">
          <a href="/" aria-label="Louder">
            <img width="122" src="/Louder-05.svg" alt="Louder" />
          </a>
          <div
            className={"links " + (menu ? "open" : "")}
            onClick={() => toggle(false)}
          >
            <a href="#como">Como funciona</a>
            <a href="#criadores" onClick={() => setMode(1)}>
              Para criadores
            </a>
            <a href="#formatos">Formatos</a>
            <a href="#caches">Cachês</a>
            <a href="#duvidas">Dúvidas</a>
          </div>
          <a className="login" href="/app">
            Entrar
          </a>
          <a className="btn dark" href="#campanha">
            Criar briefing <ArrowUpRight size={16} />
          </a>
          <button
            className="menu"
            aria-label="Menu"
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <div className="wrap hero">
        <div className="copy">
          <span className="eyebrow">
            <i /> Campanhas de UGC musical
          </span>
          <h1>
            Sua música na voz de <em>mais criadores.</em>
          </h1>
          <p>
            Conecte artistas e marcas a criadores que transformam lançamentos em
            covers, Reels e TikToks. Organize convites, vídeos e cachês em um só
            lugar.
          </p>
          <form
            id="campanha"
            onSubmit={(e) => {
              e.preventDefault();
              if (track.trim()) open();
            }}
          >
            <Music2 size={20} />
            <input
              required
              pattern=".*\S.*"
              maxLength={300}
              aria-label="Nome ou link da música"
              placeholder="Nome ou link da música"
              value={track}
              onChange={(e) => setTrack(e.target.value)}
            />
            <button className="btn">
              Criar briefing <ArrowRight size={17} />
            </button>
          </form>
          <div className="sub">
            <div className="uxEntry">
              <a href="/app" className="btn">
                Divulgar minha música
              </a>
              <a className="btn" href="/app/demo/criador/explorar">
                Explorar oportunidades <ArrowUpRight size={15} />
              </a>
            </div>
            <small>
              Veja campanhas de exemplo sem cadastro.{" "}
              <a href="/app">Criar conta</a>
            </small>
          </div>
        </div>
        <div
          className="showcase"
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            let x = touch.current - e.changedTouches[0].clientX;
            if (Math.abs(x) > 35) shift(Math.sign(x));
          }}
        >
          <div className="halftone" />
          <div className="deck">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                onClick={() => (i === active ? pause(!paused) : setActive(i))}
                aria-label={formats[i][0]}
                className={"portrait pos" + ((i - active + 3) % 3)}
              >
                <span
                  className="photo"
                  style={{ backgroundPosition: i * 50 + "% center" }}
                />
                <span className="social">
                  {i === 1 ? <Camera size={19} /> : <Music2 size={19} />}
                </span>
                <span className="meta">
                  <b>{formats[i][0]}</b>
                  <small>
                    <AudioLines size={14} /> Som original
                  </small>
                </span>
                <span className="likes">
                  <Heart size={18} fill="white" />
                  <MessageCircle size={17} fill="white" />
                </span>
              </button>
            ))}
          </div>
          <div className="mini">
            <div>
              <small>Visualizações · exemplo</small>
              <strong>128.450</strong>
            </div>
            <svg viewBox="0 0 120 45" aria-hidden="true">
              <path
                d="M1 40L14 36L22 37L30 27L42 30L53 21L58 24L71 16L80 19L89 9L98 13L117 2"
                stroke="#f85f07"
                strokeWidth="3"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </div>
          <div className="control">
            <button aria-label="Anterior" onClick={() => shift(-1)}>
              <ArrowLeft size={17} />
            </button>
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                aria-label={"Slide " + (i + 1)}
                onClick={() => setActive(i)}
                className={"dot " + (i === active ? "on" : "")}
              />
            ))}
            <button aria-label="Próximo" onClick={() => shift(1)}>
              <ArrowRight size={17} />
            </button>
            <button
              aria-label={paused ? "Reproduzir" : "Pausar"}
              onClick={() => pause(!paused)}
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
          </div>
        </div>
      </div>
      <div className="marquee">
        <div>
          {[0, 1, 2, 3].map((j) => (
            <div key={j} aria-hidden={j !== 0}>
              {formats.map(([name, _, Icon]) => (
                <span key={name}>
                  <Icon />
                  {name}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="wrap steps appear" id="como">
        <div id="criadores">
          <div className="tabs">
            {["Artistas e marcas", "Criadores"].map((s, i) => (
              <button
                key={s}
                aria-pressed={mode === i}
                onClick={() => setMode(i)}
              >
                {s}
              </button>
            ))}
          </div>
          <h2>
            {mode
              ? "Dê a sua voz ao próximo lançamento."
              : "Do primeiro convite ao último post."}
          </h2>
          {(mode
            ? [
                [
                  "Encontre sua música",
                  "Ouça o trecho, veja o cachê e envie sua ideia ou aceite um convite.",
                ],
                [
                  "Crie do seu jeito",
                  "Envie sua versão para aprovação e combine os ajustes.",
                ],
                [
                  "Compartilhe os resultados",
                  "Adicione o link publicado e envie a captura das métricas.",
                ],
              ]
            : [
                [
                  "Escolha o trecho",
                  "Defina o refrão, a ideia do vídeo e o orçamento.",
                ],
                [
                  "Escolha os criadores",
                  "Abra candidaturas ou convide diretamente pelo marketplace.",
                ],
                [
                  "Acompanhe cada entrega",
                  "Revise os vídeos, confira visualizações e registre os pagamentos.",
                ],
              ]
          ).map(([h, p], i) => (
            <div key={h} className="step">
              <span>0{i + 1}</span>
              <div>
                <b>{h}</b>
                <p>{p}</p>
              </div>
            </div>
          ))}
          <a className="btn dark" href="/app">
            {mode ? "Acessar meu perfil" : "Explorar o painel"}
            <ArrowRight size={17} />
          </a>
        </div>
        <div className="product">
          <img
            key={mode}
            src={mode ? "/louder-creator.webp" : "/louder-panel.webp"}
            alt={
              mode
                ? "Exemplo de proposta musical"
                : "Exemplo do painel de campanhas"
            }
          />
          <small>Prévia com dados ilustrativos</small>
        </div>
      </div>
      <Ideas
        formats={formats}
        start={(i) => {
          choose(i);
          open();
        }}
      />
      <Budget
        start={(n, v, pay, c, k) => {
          setBudget(
            n +
              (n === 1
                ? " criador · 1 post · "
                : " criadores · 1 post por pessoa · ") +
              ["Fixo", "CPM", "Fixo + CPM"][k] +
              " · R$ " +
              c.base / 100 +
              " fixos + R$ " +
              c.rate / 100 +
              " por mil visualizações · teto de R$ " +
              c.cap / 100 +
              " por post · estimativa de R$ " +
              (pay * n) / 100 +
              " para " +
              v +
              " visualizações por post.",
          );
          open();
        }}
      />
      <Results />
      <div className="faq wrap appear" id="duvidas">
        <h2>Perguntas frequentes</h2>
        {faqs.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <ChevronDown size={20} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
      <div className="end">
        <h2>Qual música vem agora?</h2>
        <a className="btn" href="#campanha">
          Montar meu briefing <ArrowRight size={18} />
        </a>
      </div>
      <footer className="wrap">
        <div className="footLinks">
          <a href="#como">Como funciona</a>
          <a href="#formatos">Formatos</a>
          <a href="#caches">Simulador</a>
          <a href="#resultados">Resultados</a>
          <a href="#duvidas">Dúvidas</a>
        </div>
        <img width="102" src="/Louder-05.svg" alt="Louder" />
        <a href="/app">
          Entrar no app <ArrowUpRight size={17} />
        </a>
      </footer>
      <dialog ref={dialog}>
        <button
          className="close"
          aria-label="Fechar"
          onClick={() => dialog.current.close()}
        >
          <X />
        </button>
        <small>BRIEFING MUSICAL</small>
        <h2>Monte seu briefing</h2>
        <label className="field">
          Nome ou link da música
          <input
            value={track}
            placeholder="Qual é a faixa?"
            maxLength={300}
            onChange={(e) => setTrack(e.target.value)}
          />
        </label>
        <p>Escolha o formato para começar seu rascunho.</p>
        <div className="options">
          {formats.map(([f], i) => (
            <button
              key={i}
              aria-pressed={genre === i}
              onClick={() => choose(i)}
            >
              {genre === i && <Check size={14} />}
              {f}
            </button>
          ))}
        </div>
        <p>{formats[genre][1]}</p>
        {[
          ["audio", "Trecho e duração", "Ex. 0:42 a 0:57, início do refrão"],
          ["channel", "Canal ou entrega", "Reels, TikTok ou arquivo UGC"],
          ["date", "Prazo", "Data e horário da entrega"],
          [
            "rights",
            "Uso e créditos",
            "Ex. repost orgânico por 30 dias, marcar o artista",
          ],
        ].map(([k, label, ph]) => (
          <label className="field" key={k}>
            {label}
            <input
              placeholder={ph}
              value={terms[k] || ""}
              onChange={(e) => setTerms({ ...terms, [k]: e.target.value })}
            />
          </label>
        ))}
        <label className="field">
          Cachê e condições
          <textarea
            rows={budget ? 4 : 2}
            placeholder="Ex. R$ 250 por post aprovado"
            value={budget || terms.fee || ""}
            onChange={(e) => {
              setBudget("");
              setTerms({ ...terms, fee: e.target.value });
            }}
          />
        </label>
        {!track.trim() && <p>Informe a música para baixar o briefing.</p>}
        <a
          className="btn"
          aria-disabled={!track.trim()}
          href={
            track.trim()
              ? "data:text/plain;charset=utf-8," + encodeURIComponent(brief)
              : undefined
          }
          download="Briefing-Louder.txt"
        >
          <Download size={17} />
          Baixar briefing
        </a>
        <a className="access" href="/app">
          Entrar no app <ArrowRight size={16} />
        </a>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")).render(<Landing />);
