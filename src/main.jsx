import { pixHints, normalizePix } from "../pix.mjs";
import { chunkSize, maxClips, maxVideo } from "../portfolio.mjs";
import "./profile.css";
import { formats, genres, networks, signupSocial } from "../market.mjs";
import { Headphones } from "lucide-react";
import React, { useState as state, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Pencil,
  MessageCircleMore,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  Zap,
  AtSign,
  Layers,
  Headset,
  House,
  Megaphone,
  Inbox,
  Users,
  ChartNoAxesCombined,
  Wallet,
  Settings,
  ChevronsUpDown,
  ChevronRight,
  ChevronDown,
  Plus,
  Search,
  Bell,
  PanelLeft,
  CalendarDays,
  ArrowUpRight,
  Clock3,
  Clapperboard,
  ChartColumn,
  Check,
  ArrowRight,
  Star,
  X,
  Play,
  Pause,
  Copy,
  Music2,
  ExternalLink,
  Menu,
  CircleHelp,
  AudioLines,
  UserRound,
  MicVocal,
  MoveUpRight,
  Building2,
  Download,
  Send,
  FileText,
  ArrowLeft,
  Ellipsis,
  TriangleAlert,
  ListChecks,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import "./system.css";
import "./flare.css";
import "./spaces.css";
import "./polish.css";
import { Dock, Stream, CoverButton } from "./Listen.jsx";
import { Photo, Brand, Drop, Skeleton, Calendar } from "./Polish.jsx";
import {
  LayoutGrid,
  List as RowsIcon,
  Bookmark,
  SlidersHorizontal,
  ChevronLeft,
  Compass,
  CornerDownLeft,
  Undo2,
  SkipForward,
  Radio,
  BadgeCheck,
  CalendarClock,
  ListFilter,
  Command,
} from "lucide-react";
import {
  day,
  payLabel,
  reported,
  paymentMethods,
  receiptType,
  cost,
  sum,
  post,
  pending,
  late,
  live,
  checked,
  stats,
} from "../model.mjs";
const root = createRoot(document.querySelector("#root")),
  fmt = (v) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 1 }),
  money = (v) =>
    v == null
      ? "—"
      : (v / 100).toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL",
        }),
  date = (v, opt = { day: "2-digit", month: "short" }) =>
    v
      ? new Date(v)
          .toLocaleDateString("pt-BR", {
            timeZone: "America/Sao_Paulo",
            ...opt,
          })
          .replaceAll(".", "")
      : "—",
  time = (v) =>
    date(v, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
  local = (v) =>
    v ? new Date(v - 3 * 3600000).toISOString().slice(0, 16) : "",
  stamp = (v) => (v ? Date.parse(v + ":00-03:00") : 0);
let D,
  A,
  C,
  I,
  T,
  route,
  q,
  modal,
  artist = "",
  timer,
  period = 7,
  preview,
  collapsed = false;
const camp = (i) => {
    const c = C.find((c) => c.id === i.cid);
    return c && { ...c, ...(i.agreement || i.offer), state: c.state };
  },
  art = (c) => A.find((a) => a.id === c?.artist),
  items = (c) => I.filter((i) => i.cid === c.id),
  review = (i) => i.status === "Em revisão",
  active = (i) => i.state === "Aceito",
  open = (c) => c.state === "Aberta",
  due = (i) => active(i) && !checked(i) && !review(i),
  status = (i) =>
    !active(i)
      ? i.state
      : i.dispute
        ? "Contestação"
        : i.received
          ? "Recebido"
          : reported(i)
            ? T
              ? "Aguardando confirmação"
              : "Confirmar recebimento"
            : i.reading
              ? "Conferir dados"
              : pending(i)
                ? "Aguardando dados"
                : i.status;

const demoRoute =
  /^\/app\/demo\/(criador|produtor|artista|marca|onboarding)(?=\/|$)/;
let demoRole = location.pathname.match(demoRoute)?.[1];
function DemoLinks() {
  return (
    <div className="tryLouder">
      <div className="authDivider">TESTAR SEM CADASTRO</div>
      <a className="trySetup" href="/app/demo/onboarding">
        <ArrowRight size={21} />
        <span>
          Testar cadastro completo
          <small>Escolha seu perfil e personalize o painel</small>
        </span>
        <ChevronRight size={17} />
      </a>
      <a href="/app/demo/criador">
        <UserRound size={22} />
        <span>
          Demo de criador<small>Veja convites, entregas e cachês</small>
        </span>
        <ChevronRight size={17} />
      </a>
      <a href="/app/demo/artista">
        <MicVocal size={22} />
        <span>
          Demo de artista solo<small>Divulgue suas próprias músicas</small>
        </span>
        <ChevronRight size={17} />
      </a>
      <a href="/app/demo/produtor">
        <Building2 size={22} />
        <span>
          Demo de produtor<small>Gerencie campanhas e criadores</small>
        </span>
        <ChevronRight size={17} />
      </a>
    </div>
  );
}
async function api(path, data) {
  if (demoRole) {
    const { previewApi } = await import("./demo.mjs");
    return previewApi(path, data);
  }
  let res = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: {
            "X-Louder": 1,
            ...(data instanceof FormData
              ? {}
              : { "Content-Type": "application/json" }),
          },
          body: data instanceof FormData ? data : JSON.stringify(data),
        }
      : {},
  );
  let r = await res.json();
  if (!res.ok) throw Error(r.error || "Falha ao acessar o Louder.");
  return r;
}
function toast(msg) {
  let el =
    document.querySelector("#modalToast") || document.querySelector("#toast");
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 4000);
}
async function refresh() {
  D = await api("state");
  T = D.team;
  if (!T && D.items?.length && !D.profile) D.user = D.items[0].name;
  A = D.artists || [];
  if (!A.some((x) => x.id === artist)) artist = "";
  C = (D.campaigns || []).filter((c) => !artist || c.artist === artist);
  I = (D.items || []).filter((i) => camp(i));
}
function draw() {
  route = location.pathname
    .replace(demoRoute, "/app")
    .replace(/^\/app(\/|$)/, "/")
    .split("/")
    .slice(1);
  q = Object.fromEntries(new URLSearchParams(location.search));
  root.render(<App />);
}
function go(url, replace = false) {
  if (!/^\/app(\/|$|\?)/.test(url)) url = "/app" + url;
  if (demoRole)
    url = url
      .replace(demoRoute, "/app")
      .replace(/^\/app/, "/app/demo/" + demoRole);
  modal = null;
  history.replaceState(
    {
      ...history.state,
      scroll: scrollY,
      focus: document.activeElement?.dataset?.origin,
    },
    "",
  );
  history[replace ? "replaceState" : "pushState"]({ from: !replace }, "", url);
  window.scrollTo(0, 0);
  draw();
}
function show(type, data) {
  modal = type ? { type, data } : null;
  draw();
}
async function act(
  action,
  data = {},
  after = () => show(),
  msg = "Alterações salvas",
) {
  try {
    await api("action", { ...data, action });
    await refresh();
    after();
    draw();
    if (msg) setTimeout(() => toast(msg), 60);
    return true;
  } catch (e) {
    toast(e.message);
    return false;
  }
}
const event = (action, i) =>
  api("action", { action, id: i.id }).catch(() => {});
async function login(data, url = "/") {
  try {
    let r = await api("login", data);
    if (r.sent) {
      localStorage.setItem(
        "louder.pending",
        JSON.stringify({
          email: data.email,
          org: data.org,
          id: data.id,
          path: location.pathname.includes("/convite/")
            ? location.pathname + location.search
            : "/app",
        }),
      );
      return true;
    }
    if (data.action === "logout") {
      try {
        for (let i = sessionStorage.length - 1; i >= 0; i--) {
          const k = sessionStorage.key(i);
          if (k.startsWith("draft:" + D.org + ":" + D.email + ":"))
            sessionStorage.removeItem(k);
        }
      } catch {}
    }
    if (demoRole && data.action === "logout") {
      location.assign("/app");
      return;
    }
    if (demoRole && data.action === "switch")
      demoRole = data.id ? "criador" : "produtor";
    if (!demoRole) localStorage.removeItem("louder.pending");
    artist = "";
    await refresh();
    go(url, true);
  } catch (e) {
    toast(e.message);
  }
}
onpopstate = (e) => {
  if (location.pathname.match(demoRoute)?.[1] !== demoRole) {
    location.reload();
    return;
  }
  modal = null;
  draw();
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (e.state?.focus)
        document
          .querySelector('[data-origin="' + CSS.escape(e.state.focus) + '"]')
          ?.focus({ preventScroll: true });
      scrollTo(0, e.state?.scroll || 0);
    }),
  );
};
onkeydown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && D.org) {
    e.preventDefault();
    show("Busca");
  }
};
function Logo() {
  return (
    <img
      className="logo"
      src="/Louder-05.svg"
      width="166"
      height="41"
      alt="Louder"
    />
  );
}
function Avatar({ p, size = 32 }) {
  if (p?.photo) return <ProfilePic p={p} size={size} />;
  return p?.img ? (
    <img
      className="avatar"
      width={size}
      height={size}
      src={"/" + p.img + ".jpg"}
      alt=""
    />
  ) : (
    <span className="avatar" style={{ width: size, height: size }}>
      {p?.name?.[0] || "L"}
    </span>
  );
}
function Cover({ c }) {
  return (
    <span
      className={"cover c" + c.cover}
      style={{
        backgroundImage: c.cover
          ? "url(" +
            (typeof c.cover === "number" ? "/c" + c.cover + ".jpg" : c.cover) +
            ")"
          : "",
      }}
    >
      {typeof c.cover === "number" ? (
        <b>{c.name}</b>
      ) : (
        !c.cover && <AudioLines />
      )}
    </span>
  );
}
const nav = [
  ["", "Início", House],
  ["campanhas", "Campanhas", Megaphone],
  ["agenda", "Agenda", CalendarDays],
  ["entregas", "Entregas", Inbox],
  ["rede", "Minha rede", Users],
  ["resultados", "Resultados", ChartNoAxesCombined],
  ["caches", "Cachês", Wallet],
];
function SettingsMenu() {
  return (
    <div className="settingsMenu">
      <b>Configurações</b>
      <div className="between">
        <button
          onClick={() => (history.state?.from ? history.back() : go("/"))}
        >
          <ArrowLeft size={16} />
          Voltar
        </button>
        <button title="Buscar" onClick={() => show("Busca")}>
          <Search size={16} />
        </button>
      </div>
      <nav>
        <small>Seu perfil</small>
        <button onClick={() => go("/perfil")}>
          <UserRound size={16} />
          Meu perfil
        </button>
        <button onClick={() => show("Conta")}>
          <AtSign size={16} />
          Minha conta
        </button>
        <small>Sua conta</small>
        <button
          className={!T && q.aba === "pix" ? "" : "selected"}
          onClick={() => go("/configuracoes")}
        >
          <UserRound size={16} />
          Dados de acesso
        </button>
        {!T && (
          <button
            className={q.aba === "pix" ? "selected" : ""}
            onClick={openPix}
          >
            <Wallet size={16} />
            Dados de recebimento
          </button>
        )}
        <button onClick={() => show("Perfil")}>
          <Settings size={16} />
          Perfil e privacidade
        </button>
        <small>Louder</small>

        <button onClick={() => show("Ajuda")}>
          <Headset size={16} />
          Ajuda
        </button>
      </nav>
    </div>
  );
}
function Formats({ p = {} }) {
  const [v, set] = state(p.formats || []);
  return (
    <div className="genres">
      <b>Que vídeos você faz? · opcional</b>
      <input type="hidden" name="formats" value={v.join(",")} />
      <div>
        {formats.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={v.includes(f)}
            onClick={() =>
              set(v.includes(f) ? v.filter((x) => x !== f) : [...v, f])
            }
          >
            {f}
          </button>
        ))}
      </div>
    </div>
  );
}
async function signupPhoto(file) {
  if (!file?.size) return;
  if (file.size > chunkSize || !/^image\/(png|jpeg|webp)$/.test(file.type))
    throw Error("Use JPG, PNG ou WebP até 3 MB.");
  const data = new FormData();
  for (const [k, v] of Object.entries({
    kind: "photo",
    size: file.size,
    part: 0,
    mime: file.type,
    file,
  }))
    data.append(k, v);
  await api("portfolio-media", data);
}
const pendingApps = (id) =>
  (D.applications || []).filter(
    (cid) => C.some((c) => c.id === cid) && (!id || id === cid),
  ).length;
const cashRows = () => I.filter(active);
const payGroups = () => [
  [
    "Previstos",
    (i) => !checked(i) && !review(i),
    (i) => (i.org ? i.base : camp(i).base || 0),
  ],
  [
    "Em aprovação",
    (i) => review(i),
    (i) => (i.org ? i.base : camp(i).base || 0),
  ],
  [
    "A receber",
    (i) => checked(i) && !i.received && i.amount != null,
    (i) => i.amount,
  ],
  ["Recebidos", (i) => !!i.received, (i) => i.amount || 0],
];
function useOtherTeams() {
  const [remote, set] = state([]);
  effect(() => {
    let alive = true;
    api("market")
      .then((r) => {
        if (alive)
          set(r.inbox.filter((x) => x.org !== D.org && x.state === "Aceito"));
      })
      .catch(() => toast("Não foi possível conferir as outras equipes."));
    return () => {
      alive = false;
    };
  }, [D.org]);
  return remote;
}
async function openJob(i) {
  if (!i.org || i.org === D.org) return go("/convite/" + D.org + "/" + i.id);
  try {
    await api("market", { action: "open", org: i.org, id: i.id });
    location.assign("/app/convite/" + i.org + "/" + i.id);
  } catch (e) {
    toast(e.message);
  }
}
function Earnings() {
  const all = [...cashRows(), ...useOtherTeams()];
  const [index, set] = state(2),
    [name, test, val] = payGroups()[index],
    rows = all.filter(test);
  return (
    <>
      <Title title="Ganhos">
        <button className="outline" onClick={openPix}>
          <Wallet size={16} />
          Meu Pix
        </button>
      </Title>
      <small>Todas as parcerias · valores em reais</small>
      <p className="lead">
        Pagamentos feitos diretamente pela equipe. Previsões incluem só a
        parcela fixa dos vídeos ainda não enviados. Bônus entram após a
        conferência.
      </p>
      <div className="uxTiles">
        {payGroups().map(([n, f, v], j) => (
          <button key={n} aria-pressed={j === index} onClick={() => set(j)}>
            {n}
            <b>{money(sum(all.filter(f), v))}</b>
          </button>
        ))}
      </div>
      <h2>{name}</h2>
      {rows.map((i) => (
        <button className="uxLine" key={i.id} onClick={() => openJob(i)}>
          <span>
            {i.org ? i.name : camp(i).name}
            <small>
              {i.org ? i.artist : art(camp(i))?.name} ·{" "}
              {i.org
                ? i.office +
                  (i.contested
                    ? " · Contestação"
                    : i.paymentPending
                      ? " · Confirmar recebimento"
                      : "")
                : status(i)}{" "}
              · pagamento até {date(i.org ? i.pay : camp(i).pay)}
            </small>
          </span>
          <b>
            {money(val(i))}{" "}
            {index < 2 && (i.org ? i.rate : camp(i).rate || camp(i).share)
              ? " + variável"
              : ""}
          </b>
        </button>
      ))}
      {!rows.length && <Empty>Nenhum vídeo nesta situação.</Empty>}
      {cashRows().some((i) => checked(i) && i.amount == null) && (
        <button className="outline" onClick={() => go("/agenda")}>
          Ver prazos de valores em cálculo
        </button>
      )}
    </>
  );
}
function Links({ links }) {
  return (
    <div className="uxLinks">
      {links.map(([name, path]) => (
        <button key={name} className="outline" onClick={() => go(path)}>
          {name}
        </button>
      ))}
    </div>
  );
}
function Partners() {
  const tab = q.aba || "Em andamento";
  const tabs = [
    "Em andamento",
    "Candidaturas",
    "Convites",
    "Concluídas",
    "Prazos",
  ];
  const external = useOtherTeams().filter(
    (i) => (tab === "Concluídas") === i.received,
  );
  const jobs = I.filter(
    (i) => active(i) && (tab === "Concluídas") === !!i.received,
  ).sort((a, b) => a.due - b.due);
  return (
    <>
      <Title title="Parcerias" />
      <Tabs tabs={tabs} />
      {tab === "Candidaturas" ? (
        <Discovery scope="mine" />
      ) : tab === "Convites" ? (
        <Discovery scope="inbox" />
      ) : tab === "Prazos" ? (
        <Planner embedded />
      ) : (
        <>
          {jobs.map((i) => (
            <button
              key={i.id}
              className="uxLine"
              onClick={() => go("/convite/" + D.org + "/" + i.id)}
            >
              <Cover c={camp(i)} />
              <span>
                {camp(i).name}
                <small>
                  {art(camp(i))?.name} · <Brand name={i.type} />
                  {i.type} · {date(i.due)}
                </small>
              </span>
              <b>{status(i)}</b>
              <ChevronRight size={16} />
            </button>
          ))}
          {external.map((i) => (
            <button
              className="uxLine"
              key={i.org + i.id}
              onClick={() => openJob(i)}
            >
              <span>
                {i.name}
                <small>
                  {i.artist} · {i.office} · {date(i.due)}
                </small>
              </span>
              <b>{i.received ? "Recebido" : i.status}</b>
            </button>
          ))}
          {!external.length && !jobs.length && (
            <Empty>Nenhuma parceria nesta etapa.</Empty>
          )}
        </>
      )}
      <Links
        links={[
          ["Explorar campanhas", "/explorar"],
          ["Todas as entregas", "/entregas"],
          ["Outras equipes", "/explorar?aba=inbox"],
        ]}
      />
    </>
  );
}
function Alerts({ panel = false, skip }) {
  const [data, set] = state(null),
    [err, fail] = state(false);
  effect(() => {
    let alive = true;
    const load = () => {
      if (document.hidden) return;
      api("market")
        .then((x) => {
          if (alive) {
            set(x);
            fail(false);
          }
        })
        .catch(() => alive && fail(true));
    };
    load();
    let timer = setInterval(load, 60000);
    window.addEventListener("focus", load);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, [D]);
  if (T) {
    const apps = data?.applications.filter(
        (a) => a.status === "Pendente" && C.some((c) => c.id === a.cid),
      ),
      n = apps?.length ?? pendingApps();
    return (
      <>
        {n > 0 && (
          <button
            className="uxLine uxUrgent"
            onClick={() => go("/explorar?aba=applied")}
          >
            <Inbox size={20} />
            <span>
              {n === 1 ? "1 nova candidatura" : n + " novas candidaturas"}
              <small>
                {apps?.[0] &&
                  apps[0].profile.name +
                    " · " +
                    C.find((c) => c.id === apps[0].cid)?.name}
              </small>
            </span>
            <b>Analisar</b>
          </button>
        )}
        {!C.length && !panel && (
          <div className="card">
            <h2>Seu primeiro lançamento</h2>
            <p>
              {A.length
                ? "Escolha a música e o trecho. Depois defina o vídeo e o cachê. Você poderá revisar antes de publicar."
                : "Cadastre um artista para preparar a campanha. A verificação libera convites e candidaturas."}
            </p>
          </div>
        )}
      </>
    );
  }
  const songs = (data?.songs || [])
    .filter((s) => !s.applied && s.styles.some((g) => D.styles?.includes(g)))
    .sort((a, b) => a.due - b.due);
  const notices = [
    ...(data?.inbox || [])
      .filter((x) => x.state === "Convite" && !I.some((i) => i.id === x.id))
      .map((x) => [
        "Novo convite · " + x.name,
        x.office,
        "/parcerias?aba=Convites",
      ]),
    ...(data?.inbox || [])
      .filter(
        (x) =>
          x.org !== D.org &&
          x.state === "Aceito" &&
          (x.waiting ||
            ["Pendente", "Ajuste", "Aguardando link"].includes(x.status)),
      )
      .map((x) => [
        (x.waiting ? "Enviar resultados" : x.status) + " · " + x.name,
        x.office + " · " + time(x.waiting ? x.published + 7 * day : x.due),
        x,
      ]),
    ...I.filter((i) => live(i) && i.id !== skip)
      .sort((a, b) => Number(late(b)) - Number(late(a)) || a.due - b.due)
      .map((i) => {
        const path = "/convite/" + D.org + "/" + i.id,
          c = camp(i);
        if (i.state === "Convite")
          return [
            "Responder convite · " + c.name,
            "Até " + time(i.expires),
            path,
          ];
        if (active(i) && pending(i) && !i.reading)
          return [
            "Enviar resultados · " + c.name,
            "De " +
              time(i.published + 7 * day) +
              " até " +
              time(i.published + 8 * day),
            path,
          ];
        if (due(i))
          return [
            (late(i)
              ? "Em atraso · "
              : i.status === "Ajuste"
                ? "Corrigir · "
                : "Entregar · ") + c.name,
            time(i.due),
            path,
          ];
        if (unread(i))
          return ["Mensagem · " + c.name, art(c)?.name, "/mensagens/" + i.id];
      })
      .filter(Boolean),
  ];
  return (
    <>
      {!panel && !I.length && (
        <section className="card">
          <h2>Vamos conseguir sua primeira parceria?</h2>
          {[
            ["Conta criada", true],
            ["Adicionar rede", Object.keys(D.social || {}).length],
            ["Adicionar foto", D.profile?.photo],
            ["Destacar um vídeo", D.profile?.clips?.length],
            ["Enviar candidatura", data?.history.length],
          ].map(([name, done], j) => (
            <button
              key={name}
              className="uxLine"
              onClick={() => go(j === 4 ? "/explorar" : "/perfil")}
            >
              {done ? "✓" : "○"} {name}
            </button>
          ))}
        </section>
      )}
      {panel && (
        <>
          <h2>Acompanhe seus prazos</h2>
          {!notices.length && <p>Nenhum prazo pendente.</p>}
        </>
      )}
      {notices.slice(0, panel ? 50 : 2).map(([title, msg, path], i) => (
        <button
          key={i}
          className="uxLine"
          onClick={() => (typeof path === "string" ? go(path) : openJob(path))}
        >
          <span>
            {title}
            <small>
              {msg}
              {/\d{2}:\d{2}/.test(msg) ? " · Brasília" : ""}
            </small>
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
      {songs.length > 0 && (
        <>
          <h2>Oportunidades no seu estilo</h2>
          {songs.slice(0, panel ? 10 : 2).map((s) => (
            <button
              key={s.id}
              className="uxLine"
              onClick={() => go("/explorar?faixa=" + s.id)}
            >
              <Cover c={s} />
              <span>
                {s.name}
                <small>
                  {s.artistName} · <Brand name={s.type} />
                  {s.type} · até {date(s.due)}
                </small>
              </span>
              <b>
                {s.rate || s.share ? "Até " : ""}
                {money(s.cap)}
              </b>
            </button>
          ))}
        </>
      )}
      {err && <small>Não foi possível atualizar as oportunidades agora.</small>}
    </>
  );
}
function Progress({ i }) {
  const stages = [
      "Aceite",
      "Envio",
      "Aprovação",
      ...(post(i) ? ["Métricas"] : []),
      "Recebimento",
    ],
    s = i.received
      ? stages.length
      : checked(i)
        ? pending(i)
          ? 3
          : stages.length - 1
        : review(i)
          ? 2
          : 1;
  return (
    <div className="uxProgress">
      <div>
        {stages.map((x, j) => (
          <span key={x} className={j <= s ? "on" : ""}>
            {j < s ? "✓ " : ""}
            {x}
          </span>
        ))}
      </div>
      {i.status === "Ajuste" && (
        <strong>
          {i.history
            .slice()
            .reverse()
            .find((h) => /ajuste/i.test(h.text))?.text || "Ajuste solicitado"}
        </strong>
      )}
      {pending(i) && (
        <small>
          Resultados de {time(i.published + 7 * day)} até{" "}
          {time(i.published + 8 * day)} · Brasília
        </small>
      )}
      {(!checked(i) || pending(i)) && (
        <button
          className="outline"
          onClick={(e) =>
            (
              e.currentTarget
                .closest(".proposal")
                .querySelector(".item form") ||
              e.currentTarget.closest(".proposal").querySelector(".item")
            )?.scrollIntoView({ block: "center" })
          }
        >
          {i.status === "Ajuste"
            ? "Corrigir entrega"
            : review(i)
              ? "Ver revisão"
              : "Ver próxima etapa"}
        </button>
      )}
    </div>
  );
}

function Sidebar() {
  const name = T ? D.name : D.profile?.name || D.user;
  function link([path, title, Icon]) {
    const current = path.includes("?")
      ? route[0] === "campanhas" && q.view === "list"
      : route[0] === path && !(path === "campanhas" && q.view === "list");
    return (
      <button
        key={path}
        title={title}
        aria-current={current ? "page" : undefined}
        className={current ? "selected" : ""}
        onClick={() => go("/" + path)}
      >
        <Icon size={16} />
        <span>{title}</span>
        {T && path === "explorar" && pendingApps() > 0 && (
          <b className="unreadCount">{pendingApps()}</b>
        )}
        {path === "mensagens" && I.filter(active).some(unread) && (
          <b className="unreadCount">{sum(I.filter(active), unread)}</b>
        )}
      </button>
    );
  }
  return (
    <>
      <div className="railTop">
        <button
          className="office"
          title={name}
          aria-label="Minha conta"
          onClick={() => show("Conta")}
        >
          {D.profile?.photo ? (
            <Avatar p={D.profile} size={32} />
          ) : (
            <span>{name[0]}</span>
          )}
          <div className="grow">
            <b>{name}</b>
            <small>
              {D.solo ? "Artista solo" : T ? D.user : "Criador UGC"}
            </small>
          </div>
          <ChevronDown size={13} />
        </button>
        <button
          title="Notificações"
          className="bell"
          onClick={() => show("Notificações")}
        >
          <Bell size={19} />
          {(I.some(T ? review : due) ||
            pendingApps() ||
            I.some(
              (i) => unread(i) || (!T && (pending(i) || i.state === "Convite")),
            )) && <u />}
        </button>
        <button
          title="Buscar (Ctrl + K)"
          className="search"
          onClick={() => show("Busca")}
        >
          <Search size={17} />
        </button>
      </div>
      <nav aria-label="Principal">
        <small>
          {T ? (D.solo ? "Meu projeto" : "Produção") : "UGC musical"}
        </small>
        {link(nav[0])}
        {T ? (
          <>
            {link(nav[1])}
            {link(["explorar", "Descobrir criadores", Search])}
            {!D.solo && link(nav[3])}
            {link(["mensagens", "Mensagens", MessageCircleMore])}
            {link(nav[5])}
            {!D.solo && link(nav[6])}
          </>
        ) : (
          <>
            {link(["explorar", "Explorar", Search])}
            {link(["parcerias", "Parcerias", Inbox])}
            {link(["mensagens", "Mensagens", MessageCircleMore])}
            {link(["caches", "Ganhos", Wallet])}
          </>
        )}
      </nav>
      {T && !D.solo && (
        <div className="artists">
          <div className="between">
            <small>Artistas</small>
            <button
              title="Cadastrar artista"
              onClick={() => show("Cadastrar artista")}
            >
              <Plus size={16} />
            </button>
          </div>
          {A.map((p) => (
            <button
              className={p.id === artist ? "selected" : ""}
              key={p.id}
              onClick={() => {
                artist = artist === p.id ? "" : p.id;
                refresh().then(() => go("/"));
              }}
            >
              <Avatar p={p} size={25} />
              {p.name}
              {!p.verified && <small>Em análise</small>}
            </button>
          ))}
        </div>
      )}
      <div className="bottom">
        <button title="Meu perfil" onClick={() => go("/perfil")}>
          <UserRound size={16} />
          <span>Meu perfil</span>
        </button>
        <button title="Ajuda" onClick={() => show("Ajuda")}>
          <Headset size={16} />
          <span>Ajuda</span>
        </button>
        <button title="Configurações" onClick={() => go("/configuracoes")}>
          <Settings size={16} />
          <span>Configurações</span>
        </button>
      </div>
      <button
        className="collapseRail"
        title={collapsed ? "Expandir menu" : "Recolher menu"}
        onClick={() => {
          collapsed = !collapsed;
          draw();
        }}
      >
        {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
      </button>
    </>
  );
}
function Top() {
  const jobs = I.filter(active),
    n = jobs.filter(checked).length;
  return (
    <header>
      <button title="Menu" onClick={() => show("Menu")}>
        <PanelLeft />
      </button>
      <button
        className="homeLogo"
        aria-label="Louder, ir ao início"
        onClick={() => go("/")}
      >
        <picture>
          <source media="(max-width: 460px)" srcSet="/louder-icon.svg" />
          <Logo />
        </picture>
      </button>
      <button
        title={
          T
            ? "Cachês sem confirmação de recebimento"
            : "Valores a receber desta equipe"
        }
        className="balance"
        onClick={() => go("/caches")}
      >
        <Wallet size={16} />
        {T ? "Em aberto" : "A receber"}{" "}
        {money(
          sum(
            I.filter((i) => active(i) && checked(i) && !i.received),
            (i) => i.amount || 0,
          ),
        )}
      </button>
      <button
        className="uxBell"
        data-alert={
          !!(
            pendingApps() ||
            I.some(
              (i) =>
                unread(i) ||
                (T ? review(i) : due(i) || pending(i) || i.state === "Convite"),
            )
          )
        }
        title="Ver avisos"
        onClick={() => show("Notificações")}
      >
        <Bell size={17} />
      </button>
      <button
        className="headerHelp"
        aria-label="Abrir ajuda"
        onClick={() => show("Ajuda")}
      >
        <CircleHelp size={19} />
      </button>
      <button className="rank" onClick={() => go("/entregas")}>
        <span>
          <Star fill="#ffd4a2" size={14} />
        </span>
        <div>
          Entregas{" "}
          <div>
            <i style={{ width: (100 * n) / (jobs.length || 1) + "%" }} />
          </div>
        </div>
      </button>
    </header>
  );
}
function OverviewTabs() {
  return (
    <div className="tabs">
      {[
        ["", "Visão geral"],
        ["caches", "Cachês"],
        ["resultados", "Resultados"],
      ].map(([p, label]) => (
        <button
          key={p}
          className={route[0] === p ? "on" : ""}
          onClick={() => go("/" + p)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
function unread(i) {
  return (i.messages || [])
    .slice(i.seen?.[T ? "team" : "creator"] || 0)
    .filter((m) => m.side !== (T ? "team" : "creator")).length;
}
function chatLink(i) {
  return (
    active(i) && (
      <button className="chatLink" onClick={() => go("/mensagens/" + i.id)}>
        <MessageCircleMore size={17} />
        {T ? "Conversar com " + i.name : "Conversar com a equipe"}
        {unread(i) > 0 && <b>{unread(i)}</b>}
      </button>
    )
  );
}
function InboxPage() {
  const [filter, search] = state(""),
    [busy, setBusy] = state(false),
    [draft, write] = state(""),
    [offline, setOffline] = state(false),
    bottom = useRef();
  const matches = I.filter(active).sort(
    (a, b) => (b.messages?.at(-1)?.at || 0) - (a.messages?.at(-1)?.at || 0),
  );
  const selected = useRef(route[1] || matches[0]?.id);
  const current = matches.find((i) => i.id === selected.current),
    thread = current?.messages || [],
    last = thread.at(-1),
    side = T ? "team" : "creator";
  const partner = (i) => (T ? i.name : art(camp(i))?.name || D.name);
  const heading = (i) => camp(i).name + " · " + i.type;
  const seen = async () => {
    if (
      current &&
      unread(current) &&
      last &&
      document.visibilityState === "visible" &&
      (route[1] || innerWidth > 800)
    ) {
      try {
        await api("action", {
          action: "readChat",
          id: current.id,
          last: last.id,
        });
        current.seen = { ...current.seen, [side]: thread.length };
        draw();
      } catch {
        setOffline(true);
      }
    }
  };
  effect(() => {
    if (demoRole && T && current && (route[1] || innerWidth > 800))
      sessionStorage.setItem("louder.preview.thread", current.id);
    bottom.current?.scrollIntoView({ block: "nearest" });
    seen();
  }, [current?.id, last?.id, !!route[1]]);
  effect(() => {
    let gone = false,
      running = false;
    async function checkChat() {
      if (document.hidden || running || modal) return;
      running = true;
      try {
        let fresh = await api("state");
        if (gone) return;
        if (fresh.org !== D.org || fresh.email !== D.email) {
          location.reload();
          return;
        }
        D.items = fresh.items;
        I = fresh.items.filter((i) => camp(i));
        setOffline(false);
        draw();
      } catch {
        if (!gone) setOffline(true);
      } finally {
        running = false;
      }
    }
    const interval = setInterval(checkChat, 5000);
    const focus = () => {
      checkChat();
      seen();
    };
    window.addEventListener("focus", focus);
    return () => {
      gone = true;
      clearInterval(interval);
      window.removeEventListener("focus", focus);
    };
  }, [current?.id, last?.id]);
  const send = async (e) => {
    e.preventDefault();
    if (!draft.trim() || busy) return;
    setBusy(true);
    try {
      await api("action", {
        action: "message",
        id: current.id,
        text: draft.trim(),
      });
      write("");
      await refresh();
      draw();
    } catch (e) {
      toast(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Title title="Mensagens" />
      <p className="lead">Cada parceria aceita tem uma conversa própria.</p>
      {!matches.length ? (
        <Empty>As conversas aparecem aqui após o aceite de uma proposta.</Empty>
      ) : (
        <div className={"talk " + (route[1] ? "threadOpen" : "")}>
          <div className="threadList">
            <input
              type="search"
              aria-label="Buscar conversa"
              placeholder="Buscar nome ou faixa"
              value={filter}
              onChange={(e) => search(e.target.value)}
            />
            {matches
              .filter((i) =>
                normal(partner(i) + " " + heading(i)).includes(normal(filter)),
              )
              .map((i) => (
                <button
                  key={i.id}
                  className={current === i ? "chosen" : ""}
                  onClick={() => go("/mensagens/" + i.id)}
                >
                  <Avatar p={T ? i : art(camp(i)) || { name: D.name }} />
                  <span>
                    <strong>{partner(i)}</strong>
                    <small>{heading(i)}</small>
                    <small>
                      {i.messages?.at(-1)?.text || "Iniciar conversa"}
                    </small>
                  </span>
                  {unread(i) > 0 && <b>{unread(i)}</b>}
                </button>
              ))}
          </div>
          {current ? (
            <div className="threadBody">
              <div className="threadHead">
                <button
                  aria-label="Todas as conversas"
                  onClick={() => go("/mensagens")}
                >
                  <ArrowLeft />
                </button>
                <div className="grow">
                  <b>{partner(current)}</b>
                  <small>{heading(current)}</small>
                </div>
                <button
                  className="outline"
                  onClick={() =>
                    T
                      ? show("Entrega", current)
                      : go("/convite/" + D.org + "/" + current.id)
                  }
                >
                  Ver entrega
                </button>
              </div>
              <details className="uxThread" key={current.id}>
                <summary>
                  {status(current)} · até {date(current.due)} · Briefing e
                  histórico
                </summary>
                <Terms c={camp(current)} />
                {current.history.map((h, j) => (
                  <p key={j}>
                    {time(h.at)} · {h.text}
                  </p>
                ))}
              </details>
              <div className="chatLog" role="log">
                {!thread.length && (
                  <p>
                    Combine o roteiro, o trecho ou os detalhes da gravação por
                    aqui.
                  </p>
                )}
                {thread.map((m) => (
                  <div className={m.side === side ? "mine" : ""} key={m.id}>
                    <small>
                      {m.name} · {time(m.at)}
                    </small>
                    <p>{m.text}</p>
                  </div>
                ))}
                <div ref={bottom} />
              </div>
              {offline && <small>Conexão instável. Tentando atualizar…</small>}
              <form className="sendBox" onSubmit={send}>
                <input
                  autoComplete="off"
                  aria-label="Mensagem"
                  placeholder="Escreva uma mensagem"
                  maxLength={2000}
                  value={draft}
                  onChange={(e) => write(e.target.value)}
                />
                <button
                  className="primary"
                  aria-label="Enviar mensagem"
                  disabled={busy || !draft.trim()}
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          ) : (
            <Empty>Selecione uma conversa disponível.</Empty>
          )}
        </div>
      )}
    </>
  );
}
function Genres({ value = [] }) {
  const [tags, set] = state(value);
  return (
    <div className="genres">
      <b>Estilos musicais · {tags.length}/3</b>
      <input type="hidden" name="styles" value={tags.join(",")} />
      <div>
        {genres.map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={tags.includes(g)}
            disabled={!tags.includes(g) && tags.length >= 3}
            onClick={() =>
              set(tags.includes(g) ? tags.filter((t) => t !== g) : [...tags, g])
            }
          >
            {g}
          </button>
        ))}
      </div>
    </div>
  );
}
function Networks({
  values = {},
  creator = false,
  visible = false,
  trial = false,
}) {
  return (
    <>
      <details className="netForm" open={trial || (!!D.email && !D.setup)}>
        <summary>Redes sociais</summary>
        <ProfileLinks p={{ social: values }} />
        <p>
          Use o @ ou link do perfil. Os links são informados por você, sem
          verificação ou importação de métricas. Apague o campo para
          desvincular.
        </p>
        {Object.keys(networks).map((n) => (
          <div key={n}>
            <F
              title={n}
              name={n}
              optional
              placeholder="@seuperfil"
              value={values[n] || ""}
            />
            {values[n] && (
              <button
                type="button"
                className="outline"
                onClick={(e) => {
                  const input = e.currentTarget.form.elements.namedItem(n);
                  input.value = "";
                  input.focus();
                }}
              >
                Desvincular {n}
              </button>
            )}
          </div>
        ))}
      </details>
      {creator && (
        <label className="optMarket">
          <input type="checkbox" name="visible" defaultChecked={visible} />
          {trial ? (
            "Mostrar meu perfil no marketplace desta demo"
          ) : (
            <>
              Mostrar meu perfil, estilos, links e visualizações da Louder para
              artistas e marcas. Ao receber um convite, meu e-mail fica
              disponível para a equipe da campanha.
            </>
          )}
        </label>
      )}
    </>
  );
}
function useAsset(m) {
  const [url, assign] = state("");
  effect(() => {
    if (!m?.local) return;
    let gone = false,
      object;
    import("./demoFiles.mjs")
      .then(({ demoFile }) => demoFile(m.id))
      .then((file) => {
        if (file && !gone) {
          object = URL.createObjectURL(file);
          assign(object);
        }
      })
      .catch(() => {});
    return () => {
      gone = true;
      if (object) URL.revokeObjectURL(object);
    };
  }, [m?.id]);
  return m?.local ? url : m?.src;
}
function ProfilePic({ p, size }) {
  const url = useAsset(p.photo);
  return url ? (
    <img
      className="avatar profilePhoto"
      width={size}
      height={size}
      src={url}
      alt={p.name || "Foto do perfil"}
    />
  ) : (
    <Avatar p={{ ...p, photo: null }} size={size} />
  );
}
function FilePicker({ photo = false }) {
  const [clip, previewClip] = state("");
  effect(
    () => () => {
      if (clip) URL.revokeObjectURL(clip);
    },
    [clip],
  );
  const [progress, set] = state(null),
    ref = useRef();
  async function pick(e) {
    const f = photo ? e : e.target.files[0];
    if (!photo) e.target.value = "";
    if (!f) return;
    if (!f.size || f.size > (photo ? chunkSize : maxVideo))
      return toast(
        photo
          ? "Escolha uma imagem de até 3 MB."
          : "Escolha um vídeo de até 45 MB.",
      );
    if (
      !(photo ? /^image\/(jpeg|webp|png)$/ : /^video\/(mp4|webm)$/).test(f.type)
    )
      return toast("Formato não suportado.");
    if (!photo) previewClip(URL.createObjectURL(f));
    set(0);
    try {
      let token = "",
        n = demoRole ? 1 : Math.ceil(f.size / chunkSize);
      for (let part = 0; part < n; part++) {
        const data = new FormData();
        for (const [k, v] of Object.entries({
          kind: photo ? "photo" : "clip",
          part,
          size: f.size,
          token,
          mime: f.type,
          title: f.name.replace(/\.[^.]+$/, ""),
        }))
          data.append(k, v);
        data.append(
          "file",
          demoRole
            ? f
            : f.slice(part * chunkSize, (part + 1) * chunkSize, f.type),
          f.name,
        );
        const answer = await api("portfolio-media", data);
        token = answer.token || "";
        set(Math.round(((part + 1) / n) * 100));
      }
      await refresh();
      draw();
      toast(photo ? "Foto atualizada" : "Vídeo adicionado");
    } catch (e) {
      toast(e.message);
    } finally {
      set(null);
      previewClip("");
    }
  }
  if (photo)
    return <Photo send={pick} busy={progress} exists={D.profile?.photo} />;
  return (
    <>
      {clip && <video className="sendingClip" muted playsInline src={clip} />}
      {progress !== null && <progress max="100" value={progress} />}
      <input
        hidden
        type="file"
        aria-label="Arquivo do vídeo"
        ref={ref}
        onChange={pick}
        accept="video/mp4,video/webm"
      />
      <button
        type="button"
        className="primary"
        disabled={progress !== null}
        onClick={() => ref.current.click()}
      >
        <Plus size={16} />
        {progress !== null ? progress + "%" : "Adicionar vídeo"}
      </button>
    </>
  );
}
function PhotoSettings() {
  return (
    <div className="pictureSettings">
      <Avatar p={D.profile || { name: D.user }} size={64} />
      <div>
        <FilePicker photo />
        {D.profile?.photo && (
          <button
            type="button"
            onClick={() => act("removePhoto", {}, () => {})}
          >
            Retirar foto
          </button>
        )}
        <small>JPG, PNG ou WebP · até 3 MB</small>
      </div>
    </div>
  );
}
function Clip({ item, edit, index }) {
  const src = useAsset(item);
  return (
    <div className="clipItem">
      {src ? (
        <video
          playsInline
          preload="metadata"
          controls
          onPlay={(e) =>
            document.querySelectorAll("video").forEach((v) => {
              if (v !== e.target) v.pause();
            })
          }
          src={src + "#t=0.1"}
        />
      ) : (
        <div className="lostClip">Vídeo indisponível</div>
      )}
      <b>{item.title}</b>
      {edit && (
        <div>
          {index > 0 ? (
            <button
              title="Mover para primeiro"
              onClick={() => act("pinClip", { id: item.id }, () => {})}
            >
              Destacar
            </button>
          ) : (
            <small>Principal</small>
          )}
          <button
            onClick={() => {
              if (confirm("Retirar este vídeo do portfólio?"))
                act("removeClip", { id: item.id }, () => {});
            }}
          >
            Retirar
          </button>
        </div>
      )}
    </div>
  );
}
function Highlights({ p, edit = false }) {
  const clips = p.clips || [];
  if (!edit && !clips.length) return null;
  return (
    <div className="highlightArea">
      <div className="folioLine">
        <h2>Vídeos em destaque</h2>
        {edit && clips.length < maxClips && <FilePicker />}
      </div>
      {edit && (
        <small>
          Até seis vídeos em MP4 ou WebM · 45 MB por vídeo.{" "}
          {demoRole
            ? "Na demo, os arquivos ficam neste navegador até você sair da demo."
            : "Retirar um arquivo do perfil desativa o acesso, mas mantém o arquivo armazenado."}
        </small>
      )}
      {clips.length ? (
        <div className="clipGrid">
          {clips.map((item, i) => (
            <Clip key={item.id} item={item} index={i} edit={edit} />
          ))}
        </div>
      ) : (
        <p className="folioEmpty">
          Mostre seu melhor cover, uma trend ou um vídeo que você produziu para
          um lançamento.
        </p>
      )}
    </div>
  );
}
const engagement = (x) =>
  x.views ? fmt((100 * (x.likes + x.comments)) / x.views) + "%" : "—";
function ResultRow({ x, edit = false }) {
  const chosen = D.profile?.featured?.includes(x.id);
  return (
    <div className="caseRow">
      <div>
        <b>{x.title}</b>
        <small>
          {x.artist} · <Brand name={x.type} />
          {x.type} · {date(x.at)}
        </small>
      </div>
      <div>
        <b>{x.views == null ? "—" : fmt(x.views)}</b>
        <small>Views</small>
      </div>
      <div>
        <b>{engagement(x)}</b>
        <small>Engajamento</small>
      </div>
      {edit && (
        <>
          <div>
            <b>{money(x.amount)}</b>
            <small>Cachê</small>
          </div>
          <button
            aria-label={"Destacar " + x.title}
            title={
              chosen ? "Retirar do marketplace" : "Destacar no marketplace"
            }
            aria-pressed={!!chosen}
            onClick={() =>
              act("feature", { id: x.id, enabled: !chosen }, () => {})
            }
          >
            <Bookmark size={19} fill={chosen ? "currentColor" : "none"} />
          </button>
        </>
      )}
    </div>
  );
}
function WorkCredits({ p, edit = false }) {
  const [editing, change] = state(false);
  if (!edit && !p.credits?.length) return null;
  return (
    <div>
      <div className="folioLine">
        <h2>Artistas e marcas</h2>
        {edit && (
          <button className="outline" onClick={() => change(!editing)}>
            {editing ? "Cancelar" : "Editar parcerias"}
          </button>
        )}
      </div>
      <small>Trabalhos informados pelo criador</small>
      {editing ? (
        <Form submit={(b) => act("credits", b, () => change(false))}>
          <F
            optional
            name="credits"
            type="textarea"
            rows={4}
            title="Um artista ou marca por linha"
            value={p.credits?.join("\n")}
          />
          <button className="primary">Salvar parcerias</button>
        </Form>
      ) : (
        <div className="pills">
          {p.credits?.length
            ? p.credits.map((n) => <span key={n}>{n}</span>)
            : "Adicione os nomes de quem já trabalhou com você."}
        </div>
      )}
    </div>
  );
}
function PortfolioPreview({ p }) {
  return (
    <div className="previewWork">
      <Highlights p={p} />
      {!!p.results?.length && (
        <div>
          <h2>Campanhas na Louder</h2>
          {p.results.map((x) => (
            <ResultRow key={x.id} x={x} />
          ))}
        </div>
      )}
      <WorkCredits p={p} />
    </div>
  );
}
function CreatorPortfolio() {
  const p = D.profile || { name: D.user },
    [previewing, openPreview] = state(false),
    [rows, set] = state(null),
    [period, choose] = state(0),
    [metric, pick] = state("views"),
    [error, fail] = state(false),
    [since, start] = state(""),
    [until, end] = state("");
  effect(() => {
    api("career")
      .then(set)
      .catch(() => fail(true));
  }, []);
  if (!rows && !error) return <Skeleton />;
  if (!rows)
    return (
      <p role="status">
        {error
          ? "Falha ao carregar o portfólio. Atualize a página para tentar novamente."
          : "Carregando seu portfólio…"}
      </p>
    );
  const visible = rows.filter((x) =>
    period === -1
      ? (!since || x.at >= stamp(since + "T00:00")) &&
        (!until || x.at < stamp(until + "T00:00") + day)
      : !period || x.at >= Date.now() - period * day,
  );
  const total = (key) => sum(visible, (x) => x[key] || 0);
  const cards = [
    ["amount", "Cachês confirmados", money(total("amount"))],
    ["views", "Visualizações", fmt(total("views"))],
    [
      "eng",
      "Engajamento",
      engagement({
        views: total("views"),
        likes: total("likes"),
        comments: total("comments"),
      }),
    ],
    ["likes", "Curtidas", fmt(total("likes"))],
  ];
  const points = visible
    .slice()
    .reverse()
    .map((x) => ({
      x,
      n:
        metric === "eng"
          ? x.views
            ? (100 * (x.likes + x.comments)) / x.views
            : 0
          : x[metric] || 0,
    }));
  const max = points.reduce((v, x) => Math.max(v, x.n), 1);
  const featured = p.featured || [];
  async function share() {
    const url =
      location.origin +
      "/app/explorar?perfil=" +
      encodeURIComponent(p.marketId);
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copiado para equipes conectadas à Louder");
    } catch {
      prompt("Link para equipes conectadas à Louder", url);
    }
  }
  return (
    <div className="folio">
      <Title title="Meu perfil">
        <button className="outline" onClick={() => show("Perfil")}>
          Editar perfil
        </button>
      </Title>
      {previewing && (
        <PersonDialog
          p={{
            ...p,
            id: p.marketId,
            styles: D.styles || [],
            results: rows
              .filter((x) => featured.includes(x.id))
              .map(({ amount, ...rest }) => rest),
            count: rows.filter((x) => x.views != null).length,
            views: sum(rows, (x) => x.views || 0),
            completed: rows.length,
            interactions: sum(rows, (x) => x.likes + x.comments),
            media: p.showcase || null,
          }}
          choices={[]}
          close={() => openPreview(false)}
        />
      )}
      <section className="folioHero">
        <Avatar p={p} size={88} />
        <div>
          <h2>{p.name}</h2>
          <small>
            {[p.handle, p.mode, p.city].filter(Boolean).join(" · ")}
          </small>
          {p.bio && <p>{p.bio}</p>}
          <div className="pills">
            {D.styles?.map((g) => (
              <span key={g}>{g}</span>
            ))}
          </div>
          <ProfileLinks p={p} />
        </div>
        <div className="folioTools">
          <button className="outline" onClick={() => openPreview(true)}>
            Ver como artista
          </button>
          <FilePicker photo />
          {p.visible && p.marketId && !demoRole && (
            <button className="outline" onClick={share}>
              Copiar link
            </button>
          )}
          <small>
            {p.visible ? "Visível no marketplace" : "Perfil privado"}
          </small>
        </div>
      </section>
      <section>
        <div className="folioLine">
          <h2>Desempenho</h2>
          <select
            aria-label="Período de desempenho"
            value={period}
            onChange={(e) => choose(+e.target.value)}
          >
            {[
              [0, "Todo o período"],
              [7, "7 dias"],
              [30, "30 dias"],
              [90, "90 dias"],
              [180, "180 dias"],
              [-1, "Personalizado"],
            ].map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </select>
        </div>
        {period === -1 && (
          <div className="pair">
            <label>
              De
              <Calendar
                type="date"
                value={since}
                max={until}
                onChange={(e) => start(e.target.value)}
              />
            </label>
            <label>
              Até
              <Calendar
                type="date"
                min={since}
                value={until}
                onChange={(e) => end(e.target.value)}
              />
            </label>
          </div>
        )}
        <div className="folioNumbers">
          {cards.map(([k, n, value]) => (
            <button key={k} aria-pressed={metric === k} onClick={() => pick(k)}>
              <small>{n}</small>
              <b>{value}</b>
            </button>
          ))}
        </div>
        {points.length > 0 && (
          <div className="folioBars">
            {points.map(({ x, n }) => (
              <div key={x.id} title={x.title + " · " + date(x.at)}>
                <small>
                  {metric === "amount"
                    ? money(n)
                    : metric === "eng"
                      ? engagement(x)
                      : x[metric] != null
                        ? fmt(n)
                        : "—"}
                </small>
                <i style={{ height: Math.max(2, (n * 85) / max) }} />
                <small>{x.title}</small>
              </div>
            ))}
          </div>
        )}
        <small>
          Por vídeo aprovado, em ordem de publicação. Engajamento = (curtidas +
          comentários) ÷ visualizações. Seus cachês ficam privados.
        </small>
      </section>
      <section>
        <Highlights p={p} edit />
      </section>
      <section>
        <div className="folioLine">
          <h2>Resultados das campanhas</h2>
          <small>{featured.length} em destaque</small>
        </div>
        <small>
          Use o marcador para mostrar a campanha no marketplace quando seu
          perfil estiver visível. O filtro de período também vale para esta
          lista.
        </small>
        {visible.length ? (
          visible.map((x) => <ResultRow key={x.id} x={x} edit />)
        ) : (
          <p className="folioEmpty">
            {error
              ? "Não foi possível carregar os resultados."
              : "Nenhuma entrega aprovada neste período."}
          </p>
        )}
      </section>
      <section>
        <WorkCredits p={p} edit />
      </section>
      <section>
        <div className="folioLine">
          <h2>Redes e portfólio</h2>
          <button className="outline" onClick={() => go("/preferencias")}>
            Editar redes
          </button>
        </div>
        <ProfileLinks p={p} />
      </section>
      <details className="card">
        <summary>Apresentação no marketplace</summary>
        <Showcase />
      </details>
      <div className="folioLine">
        <button onClick={() => go("/configuracoes")}>Configurações</button>
        <button onClick={() => show("Conta")}>Minha conta</button>
        <button onClick={() => show("Ajuda")}>Ajuda</button>
      </div>
    </div>
  );
}

function Showcase() {
  const [busy, set] = state(false),
    media = D.profile?.showcase;
  async function change(file) {
    if (file?.size > 4000000) return toast("Use um arquivo de até 4 MB.");
    const form = new FormData();
    if (file) form.append("file", file);
    else form.append("remove", "1");
    set(true);
    try {
      await api("showcase", form);
      await refresh();
      draw();
      toast(file ? "Apresentação salva" : "Apresentação retirada do perfil");
    } catch (e) {
      toast(e.message);
    } finally {
      set(false);
    }
  }
  return (
    <section className="showcase">
      <b>Apresentação no marketplace</b>
      <p>
        Escolha uma foto ou vídeo seu na vertical (9:16). Ao ativar a
        visibilidade do perfil, artistas e marcas poderão ver esse conteúdo.
      </p>
      {demoRole ? (
        <small>
          Na demo, usamos retratos ilustrativos. O envio está disponível na
          conta conectada.
        </small>
      ) : (
        <>
          {media &&
            (media.video ? (
              <video controls playsInline src={media.src} />
            ) : (
              <img alt="Minha apresentação" src={media.src} />
            ))}
          <label>
            JPG, PNG, WebP, MP4 ou WebM · até 4 MB. Ao retirar ou trocar, o
            arquivo anterior permanece armazenado sem acesso pelo perfil.
            <Drop
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) change(f);
                e.target.value = "";
              }}
            />
          </label>
          {media && (
            <button
              className="outline"
              disabled={busy}
              onClick={() => change(null)}
            >
              Retirar do perfil
            </button>
          )}
        </>
      )}
    </section>
  );
}
function Portrait({ p, full = false }) {
  const photo = useAsset(p.photo);
  if (!p.media && photo) return <img src={photo} alt="" />;
  if (p.media)
    return p.media.video ? (
      <video
        src={p.media.src + "#t=0.1"}
        playsInline
        preload="metadata"
        onMouseEnter={(e) => {
          if (
            !full &&
            matchMedia(
              "(hover:hover) and (prefers-reduced-motion:no-preference)",
            ).matches
          )
            e.currentTarget.play().catch(() => {});
        }}
        onMouseLeave={(e) => {
          if (!full) e.currentTarget.pause();
        }}
        muted={!full}
        controls={full}
        autoPlay={full}
      />
    ) : (
      <img src={p.media.src} alt="" loading="lazy" />
    );
  if (demoRole && /^p\d+$/.test(p.id)) {
    const n = Number(p.id.slice(1));
    return <span className={"creatorFace face" + n} />;
  }
  return (
    <span
      className="noFace"
      style={{
        background:
          "linear-gradient(140deg,hsl(" +
          p.name.charCodeAt(0) * 7 +
          " 32% 66%),#262333)",
      }}
    >
      {p.name[0]}
    </span>
  );
}
const viewNumber = (n) =>
  new Intl.NumberFormat("pt-BR", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
function PersonDialog({ p, close, choices, send }) {
  const ref = useRef();
  effect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="personView"
      aria-label={p.name}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="personBody">
        <div className="portrait">
          <Portrait p={p} full />
        </div>
        <section>
          <button
            className="dismiss"
            aria-label="Fechar perfil"
            onClick={close}
          >
            <X size={18} />
          </button>
          <small>
            {p.mode} · <Brand name={p.network} />
            {p.network}
          </small>
          {p.photo && <Avatar p={p} size={54} />}
          <h2>{p.name}</h2>
          <span>
            {p.handle} {p.city}
          </span>
          {p.bio && <p>{p.bio}</p>}
          <div className="pills">
            {p.styles.map((g) => (
              <span key={g}>{g}</span>
            ))}
          </div>
          <div className="trackStats">
            <div>
              <b>{p.views.toLocaleString("pt-BR")}</b>Visualizações
            </div>
            <div>
              <b>{p.count}</b>Vídeos
            </div>
            <div>
              <b>{p.count ? viewNumber(p.views / p.count) : "—"}</b>Média
            </div>
          </div>
          <small>Dados dos vídeos com métricas registradas na Louder.</small>
          {!send && p.visible && !demoRole && (
            <a
              className="uxKitURL"
              href={
                location.origin +
                "/app/explorar?perfil=" +
                encodeURIComponent(p.marketId)
              }
            >
              Assistir aos vídeos na Louder (acesso de equipe)
            </a>
          )}
          <ProfileLinks p={p} />
          <Reputation p={p} />
          {p.collaborations?.length > 0 && (
            <details>
              <summary>
                Trabalhos com a sua equipe ({p.collaborations.length})
              </summary>
              {p.collaborations.map((x, i) => (
                <p key={i}>
                  {x.name} · {date(x.at)}
                </p>
              ))}
            </details>
          )}
          <PortfolioPreview p={p} />
          {!send ? (
            <button className="outline" onClick={() => window.print()}>
              Salvar mídia kit em PDF
            </button>
          ) : choices.length ? (
            <Form
              submit={(b) => send({ ...b, action: "invite", person: p.id })}
            >
              <F
                title="Convidar para campanha"
                name="cid"
                options={choices.map((x) => [x.id, x.name])}
              />
              <button className="primary">
                Enviar convite <ArrowUpRight size={17} />
              </button>
            </Form>
          ) : (
            <button className="outline" onClick={() => go("/campanhas")}>
              Ver campanhas · sem vagas disponíveis
            </button>
          )}
          <div id="modalToast" role="alert" hidden />
        </section>
      </div>
    </dialog>
  );
}
function Reputation({ p }) {
  return (
    <div className="uxFacts">
      {!p.count && <b>Novo na Louder</b>}
      {p.verified && (
        <b>Perfil verificado{demoRole ? " · demonstração" : ""}</b>
      )}
      <span>
        {p.completed || 0}{" "}
        {p.completed === 1 ? "entrega aprovada" : "entregas aprovadas"}
      </span>
      {p.views > 0 && (
        <span>{fmt((100 * p.interactions) / p.views)}% de engajamento</span>
      )}
      <span>
        {p.availableNow === false ? "Sem disponibilidade" : "Disponível"}
      </span>
      {p.price > 0 && <span>A partir de {money(p.price)}</span>}
      {p.formats?.map((x) => (
        <span key={x}>{x}</span>
      ))}
    </div>
  );
}
function CreatorGrid({
  list,
  choices,
  send,
  expanded,
  expand,
  tag,
  filter,
  text,
  search,
  sort,
  order,
}) {
  const key = "louder.favorites." + D.org + "." + D.email;
  const [saved, save] = state(() => {
      try {
        return JSON.parse(localStorage.getItem(key)) || [];
      } catch {
        return [];
      }
    }),
    [only, stars] = state(false),
    [network, platform] = state(""),
    [filters, filterBy] = state({});
  const param = (key) => ({
    value: filters[key] || "",
    onChange: (e) => filterBy({ ...filters, [key]: e.target.value }),
  });
  const people = list.filter(
    (p) =>
      (!filters.format || p.formats?.includes(filters.format)) &&
      (!filters.local ||
        normal(p.city || "").includes(normal(filters.local))) &&
      (!filters.price || (p.price && p.price <= Number(filters.price) * 100)) &&
      (!filters.min || p.views >= +filters.min) &&
      (!filters.max || p.views <= +filters.max) &&
      (!filters.start || !p.count) &&
      (!filters.verified || p.verified) &&
      (!filters.known || p.collaborations?.length) &&
      (!filters.open || p.availableNow !== false) &&
      (!only || saved.includes(p.id)) &&
      (!network || p.network === network || p.social?.[network]),
  );
  const current = people.find((p) => p.id === expanded);
  function toggle(id) {
    const next = saved.includes(id)
      ? saved.filter((i) => i !== id)
      : [...saved, id];
    save(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }
  return (
    <>
      <div className="peopleTools">
        <label>
          <Search size={18} />
          <input
            type="search"
            placeholder="Buscar nome, @ ou estilo musical"
            aria-label="Buscar criadores"
            value={text}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <select
          aria-label="Rede social"
          value={network}
          onChange={(e) => platform(e.target.value)}
        >
          <option value="">Todas as redes</option>
          {Object.keys(networks).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <select
          aria-label="Ordenar"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          <option value="views">Mais visualizações</option>
          <option value="match">Meus estilos primeiro</option>
        </select>
        <button aria-pressed={only} onClick={() => stars(!only)}>
          <Bookmark size={16} fill={only ? "currentColor" : "none"} />
          Salvos
        </button>
      </div>
      <details className="uxFilters">
        <summary>
          <SlidersHorizontal size={15} /> Mais filtros ·{" "}
          {Object.values(filters).filter(Boolean).length ||
            "formato, cidade, cachê e desempenho"}
        </summary>
        <div>
          <select aria-label="Tipo de conteúdo" {...param("format")}>
            <option value="">Todos os formatos</option>
            {formats.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          {[
            ["local", "Cidade"],
            ["price", "Cachê máximo (R$)"],
            ["min", "Views mínimas"],
            ["max", "Views máximas"],
          ].map(([key, label]) => (
            <input
              key={key}
              placeholder={label}
              aria-label={label}
              type={key === "local" ? "text" : "number"}
              min="0"
              {...param(key)}
            />
          ))}
          {[
            ["start", "Novos na Louder"],
            ["verified", "Perfis verificados"],
            ["known", "Já trabalhei com eles"],
            ["open", "Disponíveis"],
          ].map(([key, n]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={!!filters[key]}
                onChange={(e) =>
                  filterBy({ ...filters, [key]: e.target.checked })
                }
              />
              {n}
            </label>
          ))}
          <button
            className="outline"
            onClick={() => {
              filterBy({});
              filter("");
              stars(false);
              search("");
              platform("");
            }}
          >
            Limpar filtros
          </button>
        </div>
      </details>
      <div className="styleStrip">
        {["", ...genres].map((g) => (
          <button
            key={g}
            aria-pressed={tag === g}
            onClick={() => filter(tag === g ? "" : g)}
          >
            {g || "Todos"}
          </button>
        ))}
      </div>
      <div className="peopleGrid">
        {people.map((p) => (
          <div key={p.id} className="personTile">
            <button
              className="openPerson"
              aria-label={"Ver perfil de " + p.name}
              onClick={() => expand(p.id)}
            >
              <Portrait p={p} />
              <span className="tileGenres">
                {p.styles.map((g) => (
                  <span key={g}>{g}</span>
                ))}
              </span>
              {p.media?.video && (
                <span className="watchIcon">
                  <Play size={18} fill="currentColor" />
                </span>
              )}
              <span className="tileInfo">
                <b>
                  {p.name}
                  {p.verified && (
                    <BadgeCheck size={15} aria-label="Verificado" />
                  )}
                  <ArrowUpRight size={15} />
                </b>
                <span>
                  <span>
                    <Brand name={p.network} />
                    {p.network}
                  </span>
                  <span aria-label={p.views + " visualizações"}>
                    <Eye size={14} />
                    {p.count ? viewNumber(p.views) : "Novo na Louder"}
                  </span>
                </span>
                {p.count > 0 && (
                  <small>
                    <ChartNoAxesCombined size={13} />{" "}
                    {viewNumber(p.views / p.count)} em média · {p.completed}{" "}
                    aprovados
                    {p.views > 0
                      ? " · " + fmt((p.interactions * 100) / p.views) + "% eng."
                      : ""}
                  </small>
                )}
                <small>
                  {[
                    p.formats?.[0],
                    p.price ? money(p.price) + "+" : null,
                    p.availableNow === false ? "Indisponível" : "Disponível",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              </span>
            </button>
            <button
              className="markPerson"
              aria-label={"Salvar " + p.name}
              aria-pressed={saved.includes(p.id)}
              onClick={() => toggle(p.id)}
            >
              <Bookmark
                size={16}
                fill={saved.includes(p.id) ? "currentColor" : "none"}
              />
            </button>
          </div>
        ))}
      </div>
      {!people.length && (
        <Empty>
          {only
            ? "Nenhum perfil salvo com esses filtros."
            : "Nenhum criador encontrado."}
        </Empty>
      )}
      {current && (
        <PersonDialog
          p={current}
          close={() => expand("")}
          choices={choices}
          send={send}
        />
      )}
    </>
  );
}

function Preferences() {
  return (
    <>
      <Title title="Estilos e redes sociais" />
      <p className="lead">
        Escolha até três estilos para personalizar suas recomendações.
      </p>
      <section className="marketPrefs card">
        {!T && <Showcase />}
        <Form submit={(b) => act("preferences", b, () => {})}>
          <Genres value={D.styles} />
          <Networks
            values={D.social}
            creator={!T}
            visible={D.profile?.visible}
          />
          <button className="primary">Salvar preferências</button>
        </Form>
        {T &&
          !D.solo &&
          D.artists.map((a) => (
            <details key={a.id}>
              <summary>
                {a.name} ·{" "}
                {a.styles?.join(", ") || a.genre || "Definir estilos"}
              </summary>
              <Form
                submit={(b) =>
                  act("artistStyles", { ...b, id: a.id }, () => {})
                }
              >
                <Genres value={a.styles || []} />
                <button className="primary">Salvar estilos do artista</button>
              </Form>
            </details>
          ))}
      </section>
    </>
  );
}
function ProfileLinks({ p }) {
  return (
    <div className="marketLinks">
      {Object.entries(p.social || {}).map(([n, url]) => (
        <a key={n} target="_blank" rel="noreferrer" href={url}>
          <Brand name={n} />
          {n} <ExternalLink size={13} />
        </a>
      ))}
      {/^https:\/\//i.test(p.portfolio || "") && (
        <a target="_blank" rel="noreferrer" href={p.portfolio}>
          Portfólio ↗
        </a>
      )}
    </div>
  );
}
function Discovery({ scope }) {
  const saveKey = "louder.saved." + D.org + "." + D.email;
  const [marked, mark] = state(() => {
      try {
        return JSON.parse(localStorage.getItem(saveKey)) || [];
      } catch {
        return [];
      }
    }),
    [onlyMarked, restrict] = state(false);
  function bookmark(id) {
    const v = marked.includes(id)
      ? marked.filter((x) => x !== id)
      : [...marked, id];
    mark(v);
    try {
      localStorage.setItem(saveKey, JSON.stringify(v));
    } catch {
      toast("Salvo apenas nesta tela.");
    }
  }

  const [data, update] = state(null),
    [selected, choose] = state(q.aba || "all"),
    tab = scope ? (scope === "inbox" ? "inbox" : "applied") : selected,
    [tag, filter] = state(""),
    [text, search] = state(""),
    [sort, order] = state(T ? "views" : "match"),
    [expanded, expand] = state(q.perfil || q.faixa || ""),
    [error, fail] = state("");
  const load = () =>
    api("market")
      .then(update)
      .catch((e) => fail(e.message));
  effect(() => {
    load();
  }, []);
  async function send(b) {
    try {
      if (b.action === "open" && b.org === D.org) {
        go("/convite/" + b.org + "/" + b.id);
        return;
      }
      await api("market", b);
      if (b.action === "open") {
        if (!demoRole) location.assign("/app/convite/" + b.org + "/" + b.id);
        else go("/convite/" + b.org + "/" + b.id);
        return;
      }
      await refresh();
      draw();
      await load();
      expand("");
      toast(
        b.action === "apply"
          ? "Candidatura enviada"
          : b.action === "invite"
            ? "Convite enviado"
            : "Candidatura atualizada",
      );
    } catch (e) {
      toast(e.message);
    }
  }
  if (!data) return error ? <p>{error}</p> : <Skeleton />;
  const { history, creators, songs, choices } = data,
    applications = data.applications.filter(
      (a) => C.some((c) => c.id === a.cid) && (!scope || scope === a.cid),
    ),
    inbox = data.inbox.filter((x) => !scope || x.state === "Convite");
  const prefs = artist
    ? A.find((x) => x.id === artist)?.styles || D.styles
    : D.styles;
  const match = (x) => x.styles.filter((g) => prefs?.includes(g)).length;

  const list = (T ? creators : songs)
    .filter(
      (x) =>
        (!tag || x.styles.includes(tag)) &&
        (T || !onlyMarked || marked.includes(x.id)) &&
        [x.name, x.handle, x.artistName, ...x.styles]
          .join(" ")
          .toLowerCase()
          .includes(text.trim().toLowerCase()),
    )
    .sort((a, b) =>
      !T && q.faixa && [a.id, b.id].includes(q.faixa)
        ? a.id === q.faixa
          ? -1
          : 1
        : sort === "views"
          ? b.views - a.views
          : sort === "fee"
            ? b.cap - a.cap
            : sort === "date"
              ? a.due - b.due
              : match(b) - match(a),
    );
  function person(p, metrics, a) {
    const key = a?.id || p.id;
    return (
      <section key={key} className="discoverCard">
        {a && (
          <small>
            {D.campaigns.find((c) => c.id === a.cid)?.name} · {a.status}
          </small>
        )}
        <div className="line">
          <Avatar p={p} size={48} />
          <div>
            <h2>{p.name}</h2>
            <small>
              {p.handle} · <Brand name={p.network} />
              {p.network}
            </small>
          </div>
        </div>
        <div className="pills">
          {p.styles.map((g) => (
            <span key={g}>{g}</span>
          ))}
        </div>
        <div>
          <strong>{metrics.views.toLocaleString("pt-BR")}</strong> visualizações{" "}
          <small>
            · {metrics.count} {metrics.count === 1 ? "vídeo" : "vídeos"}
          </small>
        </div>
        <ProfileLinks p={p} />
        {a?.pitch && <p>{a.pitch}</p>}
        {a && creators.some((x) => x.id === p.id) && (
          <button
            className="outline"
            onClick={() => go("/explorar?perfil=" + p.id)}
          >
            Ver portfólio
          </button>
        )}
        {a ? (
          a.status === "Pendente" && (
            <div className="line">
              <button
                className="primary"
                onClick={() =>
                  send({ action: "invite", application: key, cid: a.cid })
                }
              >
                Convidar
              </button>
              <button
                className="outline"
                onClick={() =>
                  send({ action: "reject", application: key, cid: a.cid })
                }
              >
                Recusar
              </button>
            </div>
          )
        ) : expanded === key ? (
          choices.length ? (
            <Form submit={(b) => send({ ...b, action: "invite", person: key })}>
              <F
                name="cid"
                title="Para qual campanha?"
                options={choices.map((x) => [x.id, x.name])}
              />
              <button className="primary">Enviar convite</button>
            </Form>
          ) : (
            <button className="outline" onClick={() => go("/campanhas")}>
              Ver campanhas · sem vagas disponíveis
            </button>
          )
        ) : (
          <button className="outline" onClick={() => expand(key)}>
            Convidar para campanha
          </button>
        )}
      </section>
    );
  }
  return (
    <div className="discovery">
      {!scope && (
        <>
          <Title title={T ? "Descobrir criadores" : "Explorar campanhas"}>
            <button className="outline" onClick={() => go("/preferencias")}>
              Estilos e redes
            </button>
          </Title>
          <p className="lead">
            {T
              ? "Encontre criadores por estilo musical e compare as visualizações registradas na Louder."
              : "Ouça o trecho, confira o cachê e conte ao artista como você usaria a música."}
          </p>
          <div className="tabs">
            {[
              ["all", T ? "Criadores" : "Abertas"],
              [
                "applied",
                T
                  ? "Candidaturas (" +
                    applications.filter((a) => a.status === "Pendente").length +
                    ")"
                  : "Minhas candidaturas",
              ],
              ...(T ? [] : [["inbox", "Parcerias e convites"]]),
            ].map(([id, name]) => (
              <button
                key={id}
                className={tab === id ? "selected" : ""}
                aria-pressed={tab === id}
                onClick={() => {
                  choose(id);
                  expand("");
                }}
              >
                {name}
              </button>
            ))}
          </div>
        </>
      )}
      {tab === "all" && T ? (
        <CreatorGrid
          {...{
            list,
            choices,
            send,
            expanded,
            expand,
            tag,
            filter,
            text,
            search,
            sort,
            order,
          }}
        />
      ) : tab === "all" ? (
        <>
          <div className="marketTools">
            <input
              type="search"
              placeholder={T ? "Nome ou @ do criador" : "Música ou artista"}
              value={text}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Estilo musical"
              value={tag}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">Todos os estilos</option>
              {genres.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
            <select
              aria-label="Ordenar"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              <option value="match">Meus estilos primeiro</option>
              {T ? (
                <option value="views">Mais visualizações</option>
              ) : (
                <>
                  <option value="fee">Maior cachê</option>
                  <option value="date">Prazo mais próximo</option>
                </>
              )}
            </select>
          </div>
          <button
            className="outline"
            aria-pressed={onlyMarked}
            onClick={() => restrict(!onlyMarked)}
          >
            <Bookmark size={15} />
            {onlyMarked
              ? "Todas as campanhas"
              : "Salvas (" + marked.length + ")"}
          </button>
          <div className="marketGrid">
            {list.map((x) =>
              T ? (
                person(x, x)
              ) : (
                <section
                  key={x.id}
                  className="discoverCard"
                  data-expanded={expanded === x.id}
                >
                  <div className="line songHead">
                    <CoverButton c={x}>
                      <Cover c={x} />
                    </CoverButton>
                    <div>
                      <h2>{x.name}</h2>
                      <small>
                        {x.artistName} · <Brand name={x.type} />
                        {x.type}
                      </small>
                    </div>
                  </div>
                  <div className="pills">
                    {x.styles.map((g) => (
                      <span key={g}>{g}</span>
                    ))}
                  </div>
                  <Player c={x} mini />
                  <div className="payLine">
                    <strong>
                      {x.rate || x.share ? "Até " : ""}
                      {money(x.cap)}
                    </strong>{" "}
                    · Entrega até {date(x.due)}
                  </div>
                  {x.share > 0 && <small>{shareLabel(x)}</small>}
                  {x.rate > 0 && (
                    <small>
                      {money(x.base)} fixos + {money(x.rate)} por mil views
                      acima de {x.free}
                    </small>
                  )}
                  <small>
                    {x.verified ? "Artista verificado · " : ""}
                    {x.unlimited
                      ? "Sem limite de vagas"
                      : x.remaining +
                        (x.remaining === 1 ? " vaga" : " vagas")}{" "}
                    · {x.applicants}{" "}
                    {x.applicants === 1 ? "candidatura" : "candidaturas"}
                  </small>
                  <small>
                    {x.type === "Reel"
                      ? "Publicar no Instagram"
                      : x.type === "TikTok"
                        ? "Publicar no TikTok"
                        : "Enviar arquivo sem postar"}{" "}
                    · {x.duration ? x.duration + " s de vídeo · " : ""}
                    {x.to - x.from}s de música ·{" "}
                    {x.preview ? "Prévia obrigatória" : "Sem prévia"}
                  </small>
                  <div className="uxFacts">
                    {match(x) > 0 && <span>Seu estilo</span>}
                    <b>
                      {Math.ceil((x.due - Date.now()) / day) === 1
                        ? "Menos de 24 h"
                        : Math.ceil((x.due - Date.now()) / day) +
                          " dias restantes"}
                    </b>
                    <button
                      aria-pressed={marked.includes(x.id)}
                      onClick={() => bookmark(x.id)}
                    >
                      <Bookmark size={14} />
                      {marked.includes(x.id) ? "Salva" : "Salvar"}
                    </button>
                  </div>
                  <ProfileLinks p={x} />
                  {expanded === x.id ? (
                    <>
                      {demoRole && x.audio === "/demo.mp3" && (
                        <small>
                          Áudio de exemplo compartilhado pelas campanhas da
                          demo.
                        </small>
                      )}
                      <div className="albumBrief">
                        <Backdrop c={x} />
                        <Cover c={x} />
                        <div>
                          <b>{x.name}</b>
                          <br />
                          {x.artistName}
                        </div>
                      </div>
                      <Terms c={x} />
                      {!x.applied && (
                        <Form
                          submit={(b) =>
                            send({
                              ...b,
                              action: "apply",
                              cid: x.id,
                              org: x.org,
                            })
                          }
                        >
                          <F
                            title="Como você usaria a música?"
                            name="pitch"
                            type="textarea"
                            maxLength={500}
                            placeholder="Ex. Um cover acústico do refrão…"
                          />
                          <small>
                            O artista receberá seu perfil, links e métricas da
                            Louder. Se enviar um convite, a equipe terá acesso
                            ao seu e-mail. A candidatura não confirma a
                            parceria.
                          </small>
                          <button className="primary">
                            Enviar candidatura
                          </button>
                        </Form>
                      )}
                      <button className="outline" onClick={() => expand("")}>
                        Fechar
                      </button>
                    </>
                  ) : (
                    <button className="primary" onClick={() => expand(x.id)}>
                      <Headphones size={16} />
                      Ver briefing e cachê
                    </button>
                  )}
                  {x.applied && <small>Candidatura · {x.applied}</small>}
                </section>
              ),
            )}
          </div>
          {!list.length && (
            <Empty>
              {tag || text
                ? "Nenhum resultado com esses filtros."
                : T
                  ? "Nenhum criador publicou o perfil ainda."
                  : "Nenhuma campanha aberta no momento."}
            </Empty>
          )}
        </>
      ) : tab === "applied" && T ? (
        <div className="marketGrid">
          {applications.length ? (
            applications.map((a) => person(a.profile, a, a))
          ) : (
            <Empty>
              As candidaturas das suas campanhas abertas aparecem aqui.
            </Empty>
          )}
        </div>
      ) : (
        <>
          {(tab === "inbox" ? inbox : history).map((x) => (
            <section className="discoverCard" key={x.org + x.id}>
              <b>
                {x.name} · {x.office}
              </b>
              {x.state ? (
                <button
                  className="outline"
                  onClick={() => send({ ...x, action: "open" })}
                >
                  {x.state === "Aceito" ? "Abrir parceria" : "Ver convite"}
                </button>
              ) : (
                <>
                  <span>{x.status}</span>
                  {x.pitch && <small>{x.pitch}</small>}
                  {x.jobId && (
                    <button
                      className="outline"
                      onClick={() => openJob({ id: x.jobId, org: x.org })}
                    >
                      {x.status === "Parceria aceita"
                        ? "Abrir parceria"
                        : "Ver convite"}
                    </button>
                  )}
                </>
              )}
            </section>
          ))}
          {!(tab === "inbox" ? inbox : history).length && (
            <Empty>Nenhum registro ainda.</Empty>
          )}
        </>
      )}
    </div>
  );
}

function CreatorDesk({ invites = false }) {
  const requests = I.filter((i) => i.state === "Convite"),
    work = I.filter(active).sort(
      (a, b) => Number(due(b)) - Number(due(a)) || a.due - b.due,
    ),
    urgent =
      work.find((i) => i.status === "Ajuste" || late(i)) ||
      work.find((i) => due(i) && i.due <= Date.now() + day) ||
      work.find(
        (i) => pending(i) && !i.reading && i.published + 7 * day <= Date.now(),
      ),
    pick = urgent || requests[0] || work[0],
    firstName = (D.profile?.name || D.user || "").trim().split(/\s+/)[0],
    artistName = pick && art(camp(pick))?.name;
  return (
    <div className="desk">
      <Title
        title={
          invites
            ? "Convites para campanhas"
            : firstName
              ? `Oi, ${firstName}!`
              : "Início"
        }
      >
        <button className="outline" onClick={() => go("/perfil")}>
          <UserRound size={17} />
          Meu perfil
        </button>
        <button className="primary" onClick={() => go("/explorar")}>
          Explorar campanhas
        </button>
      </Title>
      <p className="lead">
        {invites
          ? "Ouça a música e confira o que o artista pediu, o prazo e o cachê antes de aceitar."
          : urgent
            ? urgent.status === "Ajuste"
              ? urgent.history
                  .slice()
                  .reverse()
                  .find((h) => /ajuste/i.test(h.text))?.text ||
                "Corrija seu vídeo."
              : pending(urgent)
                ? "Envie os resultados da publicação."
                : "Confira sua entrega mais urgente."
            : requests.length
              ? `${artistName || "Um artista"} convidou você pra criar um vídeo. Ouça o trecho e veja o briefing.`
              : work.some(due)
                ? "Confira o briefing e o prazo do seu próximo vídeo."
                : work.length
                  ? "Acompanhe seus vídeos, os retornos dos artistas e os cachês."
                  : "Curte fazer covers, trends ou vídeos com música? Os convites dos artistas vão aparecer aqui."}
      </p>
      {pick && !invites && (
        <div
          className="spotlightSong"
          style={{
            backgroundImage:
              'linear-gradient(90deg,#100e0be8,#15110f50),url("' +
              (coverUrl(camp(pick)) || "/w3.jpg") +
              '")',
          }}
        >
          <small>
            <AudioLines size={18} />{" "}
            {active(pick) ? status(pick).toUpperCase() : "NOVO CONVITE"} ·{" "}
            <Brand name={pick.type} />
            {pick.type}
          </small>
          <h2>{camp(pick).name}</h2>
          <p>
            {art(camp(pick))?.name} · Entrega até {date(pick.due)} ·{" "}
            {camp(pick).rate || camp(pick).share
              ? "Até " + money(pick.cap)
              : money(camp(pick).base) + " fixos"}
          </p>
          <div className="songActions">
            <button onClick={() => go("/convite/" + D.org + "/" + pick.id)}>
              {pick.status === "Ajuste"
                ? "Corrigir entrega"
                : pending(pick)
                  ? "Ver resultados"
                  : active(pick)
                    ? "Ver campanha"
                    : "Ver convite"}
              <ArrowUpRight size={17} />
            </button>
            {camp(pick).audio && <Player c={camp(pick)} mini />}
          </div>
        </div>
      )}
      {!invites && (
        <>
          <Alerts skip={pick?.id} />
          <div className="deskShort">
            {[
              [Inbox, "Convites", requests.length, "convites"],
              [
                Clapperboard,
                "Vídeos pendentes",
                work.filter(due).length,
                "entregas",
              ],
              [
                MessageCircleMore,
                "Mensagens novas",
                sum(work, unread),
                "mensagens",
              ],
              [
                Wallet,
                "A receber",
                money(
                  sum(
                    work.filter((i) => !i.received),
                    (i) => i.amount || 0,
                  ),
                ),
                "caches",
              ],
            ].map(([Icon, name, value, p]) => (
              <button key={p} onClick={() => go("/" + p)}>
                <Icon size={19} />
                <span>
                  {name}
                  <b>{value}</b>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      <h2>{invites ? "Aguardando resposta" : "Meus vídeos"}</h2>
      {(invites ? requests : work).map((i) => (
        <div className="jobLine" key={i.id}>
          <button onClick={() => go("/convite/" + D.org + "/" + i.id)}>
            <Cover c={camp(i)} />
            <span>
              <b>{camp(i).name}</b>
              <small>
                {art(camp(i))?.name} · <Brand name={i.type} />
                {i.type} · {date(i.due)}
              </small>
            </span>
            <strong>{status(i)}</strong>
            <ChevronRight size={18} />
          </button>
          {active(i) && (
            <button
              aria-label={"Chat de " + camp(i).name}
              onClick={() => go("/mensagens/" + i.id)}
            >
              <MessageCircleMore size={19} />
              {unread(i) > 0 && <b>{unread(i)}</b>}
            </button>
          )}
        </div>
      ))}
      {!(invites ? requests : work).length && (
        <Empty>
          {invites
            ? "Nenhum convite pendente."
            : "Aceitou uma campanha? Acompanhe seu vídeo aqui, da gravação à aprovação."}
        </Empty>
      )}
    </div>
  );
}
function LibraryPage({ tracks }) {
  const [query, search] = state(""),
    list = (tracks ? D.tracks : D.briefs) || [],
    records = list.filter((x) => !tracks || !artist || x.artist === artist);
  const visible = records.filter((x) =>
    normal(x.name + " " + (art(x)?.name || "")).includes(normal(query)),
  );
  const add = (x = {}) =>
    !A.length && tracks
      ? show("Cadastrar artista")
      : show(tracks ? "Faixa" : "Modelo de briefing", x);
  const apply = (x) => {
    if (!A.length) return show("Cadastrar artista");
    const { id, updated, ...v } = x;
    if (!tracks) delete v.name;
    show("Nova campanha", v);
  };
  return (
    <>
      <Title title={tracks ? "Músicas" : "Briefings"}>
        <button className="primary" onClick={() => add()}>
          <Plus />
          {tracks ? "Nova faixa" : "Novo briefing"}
        </button>
      </Title>
      <p className="lead">
        {tracks
          ? "Organize os áudios, links oficiais e trechos de cada lançamento."
          : "Guarde modelos para novas campanhas. Propostas já enviadas mantêm as condições originais."}
      </p>
      <input
        aria-label="Buscar na biblioteca"
        className="libSearch"
        type="search"
        placeholder={tracks ? "Buscar música ou artista" : "Buscar briefing"}
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {!!visible.length && (
        <h2 className="libHeading">
          {tracks ? "Faixas salvas" : "Modelos salvos"}
        </h2>
      )}
      <div className="libraryGrid">
        {visible.map((x) => (
          <div className="libEntry" key={x.id}>
            <small>{tracks ? art(x)?.name : x.type}</small>
            <h2>{x.name}</h2>
            {tracks ? (
              <>
                <p>
                  {x.version} · {x.from}s a {x.to}s
                </p>
                {x.audio && <Player c={x} mini />}
              </>
            ) : (
              <p>{x.rules}</p>
            )}
            <div>
              <button className="outline" onClick={() => add(x)}>
                Editar
              </button>
              <button className="primary" onClick={() => apply(x)}>
                Usar em campanha
              </button>
            </div>
          </div>
        ))}
      </div>
      <h2 className="libHeading">Nas campanhas</h2>
      {C.filter((c) =>
        normal(c.name + " " + (art(c)?.name || "")).includes(normal(query)),
      ).map((c) => (
        <div key={c.id} className="libRow">
          <button onClick={() => go("/campanhas/" + c.id)}>
            <Cover c={c} />
            <span>
              <b>{c.name}</b>
              <small>
                {art(c)?.name} · {tracks ? c.version : c.type}
              </small>
            </span>
          </button>
          {tracks ? (
            c.audio && <Player c={c} mini />
          ) : (
            <p>{c.rules || "Sem orientações"}</p>
          )}
          <button
            className="outline"
            onClick={() => add({ ...c, id: undefined })}
          >
            {tracks ? "Salvar faixa" : "Criar modelo"}
          </button>
        </div>
      ))}
      {!C.length && !visible.length && (
        <Empty>Adicione o primeiro item para começar.</Empty>
      )}
    </>
  );
}
function LibraryEditor({ tracks, x }) {
  return (
    <Form
      submit={async (b) => {
        if (tracks) {
          b.audio = b.audio?.size
            ? await upload(b.audio)
            : x.audio || (D.demo ? "/demo.mp3" : null);
        }
        await act(tracks ? "saveTrack" : "saveBrief", { ...b, id: x.id });
      }}
    >
      <F
        name="name"
        title={tracks ? "Nome da faixa" : "Nome do modelo"}
        value={x.name}
      />
      {tracks ? (
        <>
          <F
            name="artist"
            title="Artista"
            options={A.map((a) => [a.id, a.name])}
            value={x.artist || artist}
          />
          <F name="version" title="Versão" value={x.version || "Original"} />
          <F
            name="official"
            title="Link oficial"
            type="url"
            value={x.official}
            optional
          />
          {D.demo ? (
            <small>
              A demonstração usa um áudio de exemplo de 60 segundos.
            </small>
          ) : (
            <F
              name="audio"
              type="file"
              title={x.audio ? "Substituir áudio" : "Áudio privado"}
              accept="audio/*"
              optional
            />
          )}
          <div className="pair">
            <F
              name="from"
              type="number"
              title="Início (s)"
              value={x.from ?? 0}
            />
            <F name="to" type="number" title="Fim (s)" value={x.to ?? 12} />
          </div>
        </>
      ) : (
        <>
          <F
            name="type"
            title="Formato"
            options={["Reel", "TikTok", "UGC"]}
            value={x.type}
          />
          <F name="goal" title="Objetivo" value={x.goal} />
          <F
            name="rules"
            title="Orientações do vídeo"
            type="textarea"
            value={x.rules}
          />
          <F
            name="rights"
            title="Uso, créditos e prazo"
            type="textarea"
            value={x.rights}
          />
        </>
      )}
      <button className="primary">
        {tracks ? "Salvar música" : "Salvar briefing"}
      </button>
    </Form>
  );
}

function App() {
  let page = route[0],
    title =
      page === "sistema"
        ? "Sistema visual"
        : nav.find((x) => x[0] === page)?.[1] || "Convite",
    c = C.find((x) => x.id === route[1]),
    i = I.find((x) => x.id === route[2]);
  return (
    <>
      <div hidden id="toast" role="alert" />

      {!D.org ? (
        <Login />
      ) : (
        <div
          className={
            (T ? "shell producerView" : "shell creatorView") +
            (page === "configuracoes"
              ? " settingsPage"
              : collapsed
                ? " mini"
                : "") +
            (!T && (i || c) ? " focused" : "")
          }
        >
          <aside>
            {page === "configuracoes" ? <SettingsMenu /> : <Sidebar />}
          </aside>
          <main>
            <Top />
            {demoRole && (
              <div className="demoBar">
                <b>Demo de {D.solo ? "artista solo" : demoRole}</b>
                <a
                  href={
                    T && !D.solo && D.role !== "brand"
                      ? "/app/demo/criador"
                      : "/app/demo/produtor"
                  }
                >
                  {T && !D.solo && D.role !== "brand"
                    ? "Ver como criador"
                    : "Ver como produtor"}
                </a>
                <a className="redoSetup" href="/app/demo/onboarding">
                  Refazer cadastro
                </a>
                <button onClick={() => login({ action: "logout" })}>
                  Sair da demo
                </button>
              </div>
            )}
            <article
              key={
                location.pathname + (page === "explorar" ? location.search : "")
              }
            >
              {q.inicio && (
                <p className="uxUrgent" role="status">
                  Perfil pronto! Você está testando o painel com campanhas e
                  valores fictícios.
                </p>
              )}
              {artist && (
                <button
                  className="chip"
                  onClick={() => {
                    artist = "";
                    refresh().then(draw);
                  }}
                >
                  {A.find((a) => a.id === artist).name}
                  <X size={14} />
                </button>
              )}
              {page === "parcerias" && !T ? (
                <Partners />
              ) : page === "caches" && !T ? (
                <Earnings />
              ) : page === "explorar" ? (
                <Discovery />
              ) : page === "preferencias" ? (
                <Preferences />
              ) : page === "mensagens" ? (
                <InboxPage />
              ) : T && ["musicas", "briefings"].includes(page) ? (
                <Campaigns />
              ) : !T && page === "convites" ? (
                <CreatorDesk invites />
              ) : ["perfil", "configuracoes"].includes(page) ? (
                <AccountPage settings={page === "configuracoes"} />
              ) : page === "sistema" ? (
                <DesignSystem />
              ) : page === "agenda" ? (
                <Planner />
              ) : !page ? (
                T ? (
                  <Home />
                ) : (
                  <CreatorDesk />
                )
              ) : page === "convite" ? (
                i ? (
                  T ? (
                    <Item i={i} />
                  ) : (
                    <Work i={i} />
                  )
                ) : (
                  <Login />
                )
              ) : page === "rede" && T ? (
                <Network />
              ) : page === "campanhas" ? (
                c ? (
                  <Campaign c={c} />
                ) : (
                  <Campaigns />
                )
              ) : (
                <List kind={title} list={I} />
              )}
            </article>
          </main>
          <Dock Cover={Cover} key={D.org} />
          <footer>
            {[
              nav[0],
              ["explorar", T ? "Criadores" : "Explorar", Search],
              T ? nav[1] : ["parcerias", "Parcerias", Inbox],
              T ? nav[3] : ["caches", "Ganhos", Wallet],
              ["mensagens", "Chat", MessageCircleMore],
              ["perfil", "Perfil", UserRound],
            ].map(([p, t, Icon]) => (
              <button
                key={p}
                className={page === p ? "blue" : ""}
                onClick={() => go("/" + p)}
              >
                <Icon />
                {t}
              </button>
            ))}
          </footer>
        </div>
      )}
      {modal && <Modal key={modal.type + (modal.data?.id || "")} />}
    </>
  );
}
function Title({ title, children }) {
  return (
    <div className="between title">
      <h1>{title}</h1>
      <div className="actions">{children}</div>
    </div>
  );
}
function New() {
  return (
    T && (
      <button
        className="primary"
        onClick={() => show(A.length ? "Nova campanha" : "Cadastrar artista")}
      >
        <Plus /> {A.length ? "Nova campanha" : "Cadastrar artista"}
      </button>
    )
  );
}
function Empty({ children }) {
  return <div className="card empty">{children}</div>;
}
function jobRank(i) {
  return i.change
    ? 0
    : due(i) && late(i)
      ? 1
      : due(i)
        ? 2
        : !active(i)
          ? 3
          : pending(i)
            ? 4
            : reported(i) && !i.received
              ? 5
              : 6;
}
function Home() {
  let accepted = I.filter(active),
    ongoing = C.filter((c) => ["Aberta", "Em apuração"].includes(c.state)),
    jobs = I.filter(live);
  jobs.sort((a, b) => jobRank(a) - jobRank(b) || a.due - b.due);
  return (
    <>
      <Title title={D.solo ? "Meus lançamentos" : "Painel de produção"}>
        {T && !D.solo && (
          <label className="picker">
            <MicVocal size={16} />
            {artist ? A.find((a) => a.id === artist).name : "Todos os artistas"}
            <ChevronDown size={14} />
            <select
              aria-label="Filtrar artista"
              value={artist}
              onChange={(e) => {
                artist = e.target.value;
                refresh().then(draw);
              }}
            >
              <option value="">Todos os artistas</option>
              {A.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <New />
      </Title>
      <p className="lead">
        {D.solo
          ? A[0]?.verified
            ? "Escolha uma música sua e encontre criadores para divulgá-la."
            : "Seu perfil artístico está em análise. Você já pode preparar campanhas. Convites e candidaturas serão liberados após a verificação."
          : "Configure música, briefing, cachê e prazos em uma única campanha."}
      </p>
      <Alerts />
      <Links
        links={[
          ["Candidaturas", "/explorar?aba=applied"],
          ["Agenda", "/agenda"],
          ["Minha rede", "/rede"],
          ["Estilos e redes", "/preferencias"],
          ...(D.solo
            ? [
                ["Entregas", "/entregas"],
                ["Cachês", "/caches"],
              ]
            : []),
        ]}
      />
      <div className="prodLinks">
        {[
          [
            Megaphone,
            "Campanhas",
            "campanhas",
            C.filter((c) => c.state === "Aberta").length + " abertas",
          ],
          [
            FileText,
            "Rascunhos",
            "campanhas?view=list&aba=Rascunho",
            C.filter((c) => c.state === "Rascunho").length + " para editar",
          ],
          [
            Clapperboard,
            "Aprovações",
            "entregas?status=Em%20revis%C3%A3o",
            I.filter(review).length + " em revisão",
          ],
          [
            MessageCircleMore,
            "Mensagens",
            "mensagens",
            sum(I.filter(active), unread) + " não lidas",
          ],
        ].map(([Icon, name, path, n]) => (
          <button key={path} onClick={() => go("/" + path)}>
            <Icon />
            <span>
              {name}
              <small>{n}</small>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
      <OverviewTabs />
      <div className="grid dashboard">
        <div className="stack">
          <section>
            <h2>Recomendado</h2>
            <div className="tasks">
              {T ? (
                <Task
                  Icon={CalendarClock}
                  title="Organize os prazos da semana"
                  desc="Confira as próximas entregas e publicações na agenda."
                  run={() => go("/agenda")}
                />
              ) : (
                <Task
                  Icon={Settings}
                  title="Revise seu perfil"
                  desc="Mantenha seus dados de contato e redes sociais atualizados."
                  run={() => show("Perfil")}
                />
              )}
            </div>
          </section>
          <section>
            <h2>{T ? "Pendências" : "Minhas tarefas"}</h2>
            {T ? (
              <Tasks />
            ) : jobs.length ? (
              <div className="tasks work">
                {jobs.map((i) => (
                  <Task
                    key={i.id}
                    Icon={Clapperboard}
                    title={camp(i).name}
                    desc={status(i) + " · " + i.type + " · " + time(i.due)}
                    run={() => go("/convite/" + D.org + "/" + i.id)}
                  />
                ))}
              </div>
            ) : (
              <Empty>Nenhuma tarefa por enquanto.</Empty>
            )}
          </section>
          <section>
            <div className="between">
              <h2>Campanhas em andamento</h2>
              <button className="blue" onClick={() => go("/campanhas")}>
                Ver todas <ArrowRight size={15} />
              </button>
            </div>
            <CampaignRows list={ongoing} />
          </section>
          {ongoing.length > 0 && <Spotlight list={ongoing} />}
        </div>
        <div className="stack side">
          <OverviewCards jobs={accepted} count={ongoing.length} />
        </div>
      </div>
    </>
  );
}
function Task({ Icon, title, desc, run }) {
  return (
    <button className="task" onClick={run}>
      <span className="square">
        <Icon size={20} />
      </span>
      <div>
        <strong>{title}</strong>
        <small>{desc}</small>
      </div>
      <ArrowRight size={16} />
    </button>
  );
}
function OverviewCards({ jobs, count }) {
  const complete = jobs.filter(checked).length,
    statsNow = stats(jobs),
    liveItems = I.filter(live),
    step = Math.floor((3 * complete) / (jobs.length || 1));
  return (
    <>
      <section className="cashBox">
        <button onClick={() => go("/caches")}>
          <span className="line">
            <i>
              <Wallet size={16} />
            </i>
            Cachês confirmados
          </span>
          <strong>{money(sum(liveItems, (i) => i.amount || 0))}</strong>
          <small>
            {money(sum(liveItems, (i) => i.cap))} em cachês previstos
          </small>
        </button>
        {[
          [
            ChartNoAxesCombined,
            "Últimos 30 dias",
            "Ver cachês →",
            money(
              sum(
                liveItems.filter((i) => i.metric?.at >= Date.now() - 30 * day),
                (i) => i.amount || 0,
              ),
            ),
            "caches",
          ],
          [
            Eye,
            "Visualizações",
            statsNow.count + " posts medidos",
            fmt(statsNow.views),
            "resultados",
          ],
          [
            Clapperboard,
            "Campanhas ativas",
            "Ver campanhas",
            count,
            "campanhas?view=list",
          ],
        ].map(([Icon, t, d, n, url]) => (
          <button key={t} onClick={() => go("/" + url)}>
            <i>
              <Icon size={16} />
            </i>
            <div>
              {t}
              <small>{d}</small>
            </div>
            <b>{n}</b>
          </button>
        ))}
      </section>
      <button className="progressBox" onClick={() => go("/entregas")}>
        <span className="between">
          <span className="line">
            <Zap size={14} fill="currentColor" /> ENTREGAS
          </span>
          <b>
            {complete} / {jobs.length}
          </b>
        </span>
        <h2>
          {jobs.length
            ? "Acompanhe a aprovação das suas entregas."
            : "Comece com a primeira campanha."}
        </h2>
        <div>
          {["0%", "33%", "66%", "100%"].map((t, j) => (
            <span key={t} className={step === j ? "current" : ""}>
              {t}
            </span>
          ))}
        </div>
        <small>
          {complete} de {jobs.length} entregas aprovadas
        </small>
      </button>
    </>
  );
}
const filters = {
  "A pagar": (i) => !reported(i) && !i.received && i.amount > 0 && !i.dispute,
  "Em aberto": (i) => !i.received && i.amount > 0,
  "Aguardando confirmação": (i) => reported(i) && !i.received && !i.dispute,
  "Recebimento confirmado": (i) => !!i.received,
  "Em revisão": review,
  "Em atraso": late,
  "Medição pendente": pending,
  Aprovados: checked,
  Pendentes: due,
  Contestações: (i) => i.dispute,
  Ajuste: (i) => i.status === "Ajuste",
  UGC: (i) => !post(i),
  Reel: (i) => i.type === "Reel",
  TikTok: (i) => i.type === "TikTok",
  Medidos: (i) => i.metric,
  Posts: (i) => i.status === "Publicado",
};
function Tasks() {
  let tasks = [
    [
      Clapperboard,
      "Em revisão",
      "entregas",
      "entrega para revisar",
      "entregas para revisar",
    ],
    [
      Clock3,
      "Em atraso",
      "entregas",
      "entrega em atraso",
      "entregas em atraso",
    ],
    [
      ChartColumn,
      "Medição pendente",
      "resultados",
      "medição pendente",
      "medições pendentes",
    ],
  ]
    .map(([Icon, f, path, s, p]) => {
      let n = I.filter((i) => active(i) && filters[f](i)).length;
      return (
        !!n && (
          <Task
            key={f}
            Icon={Icon}
            title={n + " " + (n === 1 ? s : p)}
            desc={
              {
                "Em revisão":
                  "Confira o material enviado e aprove ou solicite ajustes.",
                "Em atraso":
                  "Consulte os prazos e acompanhe os envios em aberto.",
                "Medição pendente":
                  "Valide as métricas dos posts para apurar os cachês.",
              }[f]
            }
            run={() => go("/" + path + "?status=" + f)}
          />
        )
      );
    })
    .filter(Boolean);
  return tasks.length ? (
    <div className="tasks">{tasks}</div>
  ) : (
    <Empty>
      {!A.length
        ? "Cadastre seu artista para começar."
        : !C.length
          ? "Crie sua primeira campanha."
          : "Tudo em dia por aqui."}
    </Empty>
  );
}
function CampaignRows({ list }) {
  return (
    <div className="card rows">
      {list.length ? (
        list.map((c) => {
          let a = items(c).filter(active),
            n = a.filter(checked).length;
          return (
            <div className="campaignRow" key={c.id}>
              <button
                className="campaign"
                data-origin={c.id}
                onClick={() => go("/campanhas/" + c.id)}
              >
                <Cover c={c} />
                <div className="grow">
                  <strong>{c.name}</strong>
                  <small>{art(c)?.name}</small>
                </div>
                <div className="faces">
                  {a.slice(0, 3).map((i) => (
                    <Avatar key={i.id} p={i} size={28} />
                  ))}
                  {a.length > 3 && <span>+{a.length - 3}</span>}
                </div>
                <div className="progress">
                  {a.length ? (
                    <>
                      <div>
                        <b>
                          {n}/{a.length}
                        </b>{" "}
                        entregas
                      </div>
                      <progress value={n} max={a.length} />
                    </>
                  ) : (
                    c.state
                  )}
                </div>
                <ChevronRight size={17} />
              </button>
              <EditCampaignButton c={c} compact />
            </div>
          );
        })
      ) : (
        <Empty>Nenhuma campanha nesta lista.</Empty>
      )}
    </div>
  );
}
function Performance({ list }) {
  let [hover, set] = state(null),
    start =
      new Date(local(Date.now()).slice(0, 10) + "T00:00:00-03:00").getTime() -
      (period - 1) * day;
  let days = Array.from({ length: period }, (_, j) => start + j * day),
    values = days.map((d) =>
      sum(
        list.filter((i) => i.metric?.at >= d && i.metric.at < d + day),
        (i) => i.metric.views,
      ),
    );
  let s = stats(list.filter((i) => i.metric?.at >= start)),
    max = Math.max(1, ...values),
    points = values.map((v, j) => [
      (j * 300) / (period - 1),
      96 - (v * 86) / max,
    ]);
  let path =
    "M" +
    points[0] +
    points
      .slice(1)
      .map(([x, y], j) => {
        let [a, b] = points[j],
          m = (a + x) / 2;
        return " C" + m + "," + b + " " + m + "," + y + " " + x + "," + y;
      })
      .join("");
  return (
    <section className="card perf">
      <div className="between">
        <h2>Resultados</h2>
        <label className="picker bare">
          Últimos {period} dias <ChevronDown size={14} />
          <select
            aria-label="Período"
            value={period}
            onChange={(e) => {
              period = +e.target.value;
              draw();
            }}
          >
            {[7, 14, 30, 90].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <small>Visualizações</small>
      <div className="number">{s.count ? fmt(s.views) : "—"}</div>
      <div
        className="plot"
        tabIndex={0}
        aria-label="Visualizações por dia. Navegue com as setas."
        onBlur={() => set(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            set(
              Math.max(
                0,
                Math.min(
                  period - 1,
                  (hover ?? 0) + (e.key === "ArrowRight" ? 1 : -1),
                ),
              ),
            );
          }
        }}
        onMouseLeave={() => set(null)}
        onMouseMove={(e) =>
          set(
            Math.round(
              ((period - 1) *
                (e.clientX - e.currentTarget.getBoundingClientRect().left)) /
                e.currentTarget.clientWidth,
            ),
          )
        }
      >
        <svg viewBox="0 0 300 105" preserveAspectRatio="none">
          <defs>
            <linearGradient id="fill" x2="0" y2="1">
              <stop stopColor="#306bff" stopOpacity=".23" />
              <stop offset="100%" stopColor="#306bff" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {[12, 53, 95].map((y) => (
            <path
              key={y}
              d={"M0 " + y + "h300"}
              stroke="#ddd"
              strokeDasharray="3 4"
            />
          ))}
          <path d={path + " L300 105 H0Z"} fill="url(#fill)" />
          <path d={path} fill="none" stroke="#245cf4" strokeWidth="2.5" />
          {points.map(
            ([x, y], j) =>
              (j === period - 1 || hover === j) && (
                <circle
                  key={j}
                  cx={x}
                  cy={y}
                  r="4.5"
                  stroke="white"
                  strokeWidth="2"
                  fill="#245cf4"
                />
              ),
          )}
        </svg>
        {days[hover] && (
          <b className="tip">
            {date(days[hover])} ·{" "}
            {list.some(
              (i) =>
                i.metric?.at >= days[hover] && i.metric.at < days[hover] + day,
            )
              ? fmt(values[hover])
              : "Sem medição"}
          </b>
        )}
        <div className="between">
          {[0, 2, 4, 6].map((j) => (
            <small key={j}>
              {date(days[Math.round((j * (period - 1)) / 6)]).replace(
                " de ",
                " ",
              )}
            </small>
          ))}
        </div>
      </div>
      {[
        ["Posts medidos", s.count],
        ["Criadores", s.people],
        ["CPM efetivo", money(s.cpm)],
      ].map(([t, v]) => (
        <button
          key={t}
          className="stat"
          onClick={() => go("/resultados?status=Medidos&dias=" + period)}
        >
          {t}
          <b>{v}</b>
        </button>
      ))}
      <button className="blue more" onClick={() => go("/resultados")}>
        Ver resultados <ArrowRight size={16} />
      </button>
    </section>
  );
}
function Budget({ c }) {
  let a = (c ? items(c) : I).filter(live),
    campaigns = c ? [c] : C.filter((x) => x.state !== "Rascunho"),
    openBudget = T && campaigns.some((x) => x.unlimited),
    total = T ? sum(campaigns, (x) => x.budget) : sum(a, (x) => x.cap),
    reserved = sum(a, (x) => Math.max(x.cap, x.change?.terms?.cap || 0)),
    paid = sum(a, (x) => x.amount || 0);
  return (
    <section className="card budget">
      <svg
        className="ribbon"
        aria-hidden="true"
        viewBox="0 0 360 160"
        preserveAspectRatio="none"
      >
        {Array.from({ length: 38 }, (_, j) => (
          <path
            key={j}
            d={`M 35 ${130 + j * 1.2} C 160 ${150 - j * 1.3} 205 ${-38 + j * 3.1} 272 ${53 + j * 1.5} S 360 ${115 - j * 4.6} 420 ${-40 + j * 1.4}`}
          />
        ))}
      </svg>
      <div className="between">
        <h2>
          <Wallet />
          {T ? "Orçamento" : "Meus cachês"}
        </h2>
        <button
          title="Ver cachês"
          onClick={() =>
            go(c ? "/campanhas/" + c.id + "?aba=Cachês" : "/caches")
          }
        >
          <ArrowUpRight />
        </button>
      </div>
      <small>
        {openBudget
          ? "Total comprometido"
          : T
            ? "Total em campanhas"
            : "Máximo previsto"}
      </small>
      <div className="number">{money(openBudget ? reserved : total)}</div>
      {openBudget ? (
        <small>
          {c
            ? "Sem teto de orçamento"
            : "Inclui campanhas sem teto de orçamento"}
        </small>
      ) : (
        <div className="bar">
          <span style={{ width: (100 * reserved) / (total || 1) + "%" }}>
            <b style={{ width: (100 * paid) / (reserved || 1) + "%" }} />
          </span>
        </div>
      )}
      {[
        ["Apurado", paid],
        ["Reservado", reserved - paid],
        ...(T && !openBudget ? [["Disponível", total - reserved]] : []),
      ].map(([t, v], j) => (
        <div className={"stat dot d" + j} key={t}>
          {t}
          <b>{money(v)}</b>
        </div>
      ))}
    </section>
  );
}
function Tabs({ tabs }) {
  return (
    <div className="tabs">
      {tabs.map((t) => (
        <button
          className={(q.aba || tabs[0]) === t ? "on" : ""}
          key={t}
          aria-current={(q.aba || tabs[0]) === t ? "page" : undefined}
          onClick={() =>
            go(
              location.pathname +
                "?" +
                new URLSearchParams({
                  ...(q.view ? { view: q.view } : {}),
                  aba: t,
                }),
            )
          }
        >
          {t}
        </button>
      ))}
    </div>
  );
}
function Campaigns() {
  const [library, pick] = state("");

  let tabs = T
    ? [
        "Todas",
        "Rascunho",
        "Aberta",
        "Pausada",
        "Em apuração",
        "Encerrada",
        "Cancelada",
        "Agenda",
      ]
    : ["Todas", "Convites", "Em andamento", "Encerrada", "Agenda"];
  return (
    <>
      <Title title={q.view === "list" ? "Minhas campanhas" : "Campanhas"}>
        <New />
      </Title>
      {T && (
        <div className="campaignLibrary">
          <button className="outline" onClick={() => go("/agenda")}>
            Agenda
          </button>

          <button
            className="outline"
            onClick={() => pick(library ? "" : "faixa")}
          >
            {library ? "Fechar biblioteca" : "Biblioteca de modelos"}
          </button>
        </div>
      )}
      {T && library && (
        <section className="modelShelf">
          <div className="tabs">
            {["faixa", "briefing"].map((x) => (
              <button
                className={library === x ? "on" : ""}
                key={x}
                onClick={() => pick(x)}
              >
                {x === "faixa" ? "Faixas" : "Modelos de briefing"}
              </button>
            ))}
          </div>
          <LibraryPage key={library} tracks={library === "faixa"} />
        </section>
      )}
      {q.view === "list" && <Tabs tabs={tabs} />}
      {q.view === "list" && q.aba === "Agenda" ? (
        <Planner embedded />
      ) : (
        <Catalog
          list={C.filter(
            (c) =>
              q.view !== "list" ||
              !q.aba ||
              q.aba === "Todas" ||
              c.state === q.aba ||
              (q.aba === "Convites" && items(c).some((i) => !active(i))) ||
              (q.aba === "Em andamento" &&
                items(c).some(active) &&
                c.state !== "Encerrada"),
          )}
        />
      )}
    </>
  );
}
function EditCampaignButton({ c, compact = false }) {
  if (!T || !["Aberta", "Pausada", "Rascunho"].includes(c.state)) return null;
  const draft = c.state === "Rascunho";
  const label = draft ? "Editar rascunho" : "Editar campanha";
  return (
    <button
      type="button"
      className="outline editCampaign"
      aria-label={compact ? label + " · " + c.name : label}
      title={label}
      onClick={() => show(draft ? "Nova campanha" : "Editar campanha", c)}
    >
      <Pencil size={15} />
      {compact ? "Editar" : label}
    </button>
  );
}
function Campaign({ c }) {
  let list = items(c),
    r = list.filter(review);
  if (!T) return list.map((i) => <Work key={i.id} i={i} />);
  return (
    <>
      <button
        className="back"
        onClick={() =>
          history.state?.from ? history.back() : go("/campanhas")
        }
      >
        <ArrowLeft /> Campanhas
      </button>
      <div className="line hero">
        <Cover c={c} />
        <div className="grow">
          <h1>{c.name}</h1>
          <small>
            {art(c).name} · {c.state} · Até {date(c.due)}
          </small>
        </div>
        {c.state === "Rascunho" ? (
          <button className="primary" onClick={() => show("Nova campanha", c)}>
            Editar rascunho
          </button>
        ) : (
          <>
            <EditCampaignButton c={c} />
            {open(c) && art(c)?.verified && (
              <button
                className="primary"
                onClick={() => show("Convidar", { c })}
              >
                <Plus />
                Convidar
              </button>
            )}
            {!["Cancelada", "Encerrada"].includes(c.state) && (
              <button
                className="outline"
                aria-label="Alterar campanha"
                onClick={() => show("Situação", c)}
              >
                <Ellipsis />
              </button>
            )}
          </>
        )}
      </div>
      {c.state === "Aberta" && !art(c)?.verified && (
        <p className="lead">
          O perfil do artista está em análise. Convites e candidaturas só serão
          liberados após a verificação.
        </p>
      )}
      {c.state === "Aberta" && (
        <div className="marketTools">
          <button
            className="outline"
            onClick={() =>
              act("listing", { id: c.id, listed: !c.listed }, () => {})
            }
          >
            {c.listed
              ? "Fechar candidaturas"
              : "Abrir candidaturas e compartilhar áudio e briefing"}
          </button>
          <button
            className="outline"
            onClick={() => go("/campanhas/" + c.id + "?aba=Candidaturas")}
          >
            Ver candidaturas ({pendingApps(c.id)})
          </button>
        </div>
      )}
      {!!r.length && (
        <button className="task" onClick={() => show("Entrega", r[0])}>
          {r.length} em revisão{" "}
          <span className="blue">
            Revisar próxima <ArrowRight />
          </span>
        </button>
      )}
      <Tabs
        tabs={[
          "Visão geral",
          "Candidaturas",
          "Convidados",
          "Participantes",
          "Criadores",
          "Entregas",
          "Resultados",
          "Cachês",
        ]}
      />
      {!q.aba || q.aba === "Visão geral" ? (
        <div className="grid">
          <div className="card">
            <h2>Briefing</h2>
            {c.audio && <Player c={c} />}
            <Terms c={c} />
          </div>
          <Budget c={c} />
        </div>
      ) : q.aba === "Candidaturas" ? (
        <Discovery scope={c.id} />
      ) : (
        <List
          kind={
            ["Convidados", "Participantes"].includes(q.aba)
              ? "Criadores"
              : q.aba
          }
          list={list.filter((i) =>
            q.aba === "Participantes"
              ? active(i)
              : q.aba === "Convidados"
                ? i.state === "Convite"
                : true,
          )}
          embedded
        />
      )}
    </>
  );
}
function csv(a) {
  let lines = [
    [
      "Artista",
      "Campanha",
      "Peça",
      "Versão",
      "Criador",
      "Rede",
      "Formato",
      "Trecho",
      "URL",
      "Data UTC",
      "Status",
      "Origem",
      "Captura UTC",
      "Views",
      "Curtidas",
      "Comentários",
      "Compartilhamentos",
      "Salvamentos",
      "Base R$",
      "Variável R$",
      "Teto R$",
      "Apurado R$",
      "Pendência",
      "Método de pagamento",
      "Pagamento informado UTC",
      "Recebimento confirmado UTC",
    ],
    ...a.map((i) => {
      let c = camp(i),
        m = i.metric;
      return [
        art(c).name,
        c.name,
        i.piece || i.id,
        i.version || 1,
        i.handle,
        i.type === "Reel" ? "Instagram" : i.type,
        i.type,
        c.from + "–" + c.to,
        i.url,
        i.published && i.url ? new Date(i.published).toISOString() : "",
        i.status,
        m ? "Captura" : "",
        m && new Date(m.at).toISOString(),
        m?.views,
        m?.likes,
        m?.comments,
        m?.shares,
        m?.saves,
        c.base / 100,
        i.amount != null ? (i.amount - c.base) / 100 : "",
        c.cap / 100,
        i.amount != null ? i.amount / 100 : "",
        status(i),
        i.payment?.method || "",
        i.payment?.at ? new Date(i.payment.at).toISOString() : "",
        i.received ? new Date(i.received).toISOString() : "",
      ];
    }),
  ];
  let el = document.createElement("a");
  el.href = URL.createObjectURL(
    new Blob(
      [
        "\ufeff" +
          lines
            .map((row) =>
              row
                .map(
                  (v) =>
                    '"' +
                    String(v ?? "")
                      .replace(/^([\s]*[=+@-])/, "'$1")
                      .replaceAll('"', '""') +
                    '"',
                )
                .join(";"),
            )
            .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  el.download = "louder.csv";
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 1000);
}
function Trend({ list, days, select }) {
  const end = stamp(local(Date.now()).slice(0, 10) + "T00:00") + day;
  const metrics = list.filter((i) => i.metric?.at);
  const span =
    days ||
    Math.max(7, ...metrics.map((i) => Math.ceil((end - i.metric.at) / day)));
  const width = Math.ceil(span / 13);
  const bars = Array.from({ length: Math.ceil(span / width) }, (_, j) => {
    const from = end - (span - j * width) * day,
      to = Math.min(end, from + width * day);
    const entries = metrics.filter(
      (i) => i.metric.at >= from && i.metric.at < to,
    );
    return { from, to, views: stats(entries).views, count: entries.length };
  });
  const max = Math.max(1, ...bars.map((b) => b.views));
  return (
    <section className="trend">
      <h2>Visualizações por data de medição</h2>
      <div>
        {bars.map((b) => (
          <button
            key={b.from}
            aria-label={date(b.from) + " · " + fmt(b.views) + " visualizações"}
            onClick={() => select(b)}
          >
            <span>
              {date(b.from)} – {date(b.to - day)}
              <br />
              {fmt(b.views)} views · {b.count} posts
            </span>
            <i style={{ height: (100 * b.views) / max + "%" }} />
            <small>{date(b.from)}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
function List({ kind, list, embedded }) {
  const [interval, pickInterval] = state(null);
  const [order, sort] = state(kind === "Entregas" ? "Mais recentes" : "Prazo");
  const days =
    kind === "Resultados" && !embedded && q.dias === undefined && !q.status
      ? 90
      : [7, 14, 30, 90, 365].includes(Number(q.dias))
        ? Number(q.dias)
        : 0;
  const start =
    stamp(local(Date.now()).slice(0, 10) + "T00:00") - (days - 1) * day;

  const query = q.busca || "",
    creators = kind === "Criadores",
    results = kind === "Resultados",
    pay = kind === "Cachês";
  let all = list
    .filter((i) => creators || active(i))
    .filter((i) => !results || !days || (i.metric?.at || i.due) >= start);
  effect(() => pickInterval(null), [days, kind]);
  let a = all
    .filter(
      (i) =>
        !interval ||
        (i.metric?.at >= interval.from && i.metric.at < interval.to),
    )
    .filter(
      (i) =>
        (!q.rede || i.type === q.rede) &&
        (!q.ate || i.due <= stamp(q.ate + "T23:59") + 59999) &&
        (!filters[q.status] || filters[q.status](i)) &&
        [i.handle, i.name, camp(i).name, i.type, camp(i).owner, status(i)]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      order === "Mais recentes"
        ? (b.history?.at(-1)?.at || 0) - (a.history?.at(-1)?.at || 0)
        : order === "Mais views"
          ? (b.metric?.views || 0) - (a.metric?.views || 0)
          : a.due - b.due,
    );
  const paid = all.filter((i) => i.received && (!days || i.received >= start));
  let s = stats(all),
    filter = (t) =>
      go(
        location.pathname +
          "?" +
          new URLSearchParams({
            ...q,
            ...(results && !embedded ? { dias: days || "" } : {}),
            status: t,
          }),
      );
  return (
    <>
      {!embedded && (
        <Title title={!T && kind === "Entregas" ? "Meus vídeos" : kind} />
      )}
      {!embedded && (results || pay) && (
        <>
          <OverviewTabs />
          <div className="between period">
            <span>
              {pay
                ? "Recebimentos confirmados no período"
                : "Desempenho das publicações"}
            </span>
            <div className="segments">
              {[
                [7, "7 dias"],
                [30, "30 dias"],
                [90, "90 dias"],
                [365, "1 ano"],
                [0, "Tudo"],
              ].map(([d, t]) => (
                <button
                  key={d}
                  aria-pressed={days === d}
                  onClick={() =>
                    go(
                      location.pathname +
                        "?" +
                        new URLSearchParams({ ...q, dias: d || "" }),
                    )
                  }
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      {pay && !embedded && (
        <div className="budget earnings">
          <div>
            <small>Recebimentos confirmados</small>
            <h2>{money(sum(paid, (i) => i.amount || 0))}</h2>
            <small>{paid.length} pagamentos no período</small>
          </div>
          <div>
            <small>Em aberto · todos os períodos</small>
            <h2>
              {money(
                sum(
                  all.filter((i) => !i.received),
                  (i) => i.amount || 0,
                ),
              )}
            </h2>
            <small>
              {money(
                sum(
                  all.filter(filters["Aguardando confirmação"]),
                  (i) => i.amount || 0,
                ),
              )}{" "}
              aguardando confirmação
            </small>
          </div>
          <button className="primary" onClick={() => filter("Em aberto")}>
            Ver pendentes
          </button>
        </div>
      )}
      {results && (
        <>
          <div className="summary">
            {[
              [
                Clapperboard,
                "Posts",
                s.posts,
                "Posts",
                s.people + (s.people === 1 ? " criador" : " criadores"),
              ],
              [
                Eye,
                "Views após 7 dias",
                s.count ? fmt(s.views) : "—",
                "Medidos",
                s.count + " medidos",
              ],
              [
                ChartColumn,
                "Posts medidos (%)",
                s.posts ? fmt((100 * s.count) / s.posts) + "%" : "—",
                "Medição pendente",
                s.posts - s.count + " pendentes",
              ],
              [Wallet, "CPM", money(s.cpm), "Medidos", "Custo por mil"],
            ].map(([Icon, t, v, f, n]) => (
              <button key={t} onClick={() => filter(f)}>
                <small>
                  <Icon size={16} />
                  {t}
                </small>
                <h2>{v}</h2>
                <small>{n}</small>
              </button>
            ))}
          </div>
          {!embedded && (
            <Trend
              list={all}
              days={days}
              select={(b) => {
                pickInterval(b);
                document
                  .querySelector(".tools")
                  ?.scrollIntoView({ block: "center", behavior: "instant" });
              }}
            />
          )}
          <div className="reportbar">
            <button onClick={() => filter("UGC")}>
              {s.files} arquivos UGC
            </button>
            <b>
              {s.count} de {s.posts} posts medidos
            </b>
            <span>Custo apurado · {money(sum(all, (i) => i.amount || 0))}</span>
            <span>
              Posts medidos ·{" "}
              {money(
                sum(
                  all.filter((i) => i.metric),
                  (i) => i.amount || 0,
                ),
              )}
            </span>
          </div>
          {["Reel", "TikTok"].map((t) => {
            let n = stats(all.filter((i) => i.type === t));
            return (
              n.posts > 0 && (
                <button key={t} className="task wrap" onClick={() => filter(t)}>
                  <b>{t}</b> {n.count}/{n.posts} medidos ·{" "}
                  {n.count ? fmt(n.views) : "—"} views · CPM {money(n.cpm)} ·
                  Interações {n.eng == null ? "—" : fmt(n.eng) + "%"}{" "}
                  <ChevronRight />
                </button>
              )
            );
          })}
        </>
      )}
      {pay && embedded && <Budget c={C.find((c) => c.id === route[1])} />}
      {pay && !embedded && (
        <details className="budgetDetails">
          <summary>Orçamento e reservas</summary>
          <Budget />
        </details>
      )}
      <div className="actions tools">
        <label className="findDelivery">
          <Search size={16} />
          <input
            aria-label="Buscar criador, faixa ou responsável"
            placeholder="Buscar criador, faixa ou responsável"
            value={query}
            onChange={(e) => {
              q.busca = e.target.value;
              history.replaceState(
                history.state,
                "",
                "?" + new URLSearchParams(q),
              );
              draw();
            }}
          />
        </label>
        <select
          aria-label="Filtrar entregas"
          value={q.status || ""}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">Todos</option>
          {Object.keys(filters).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <button className="outline" onClick={() => show("Filtros")}>
          <SlidersHorizontal size={16} />
          Filtros{q.ate || q.rede ? " •" : ""}
        </button>
        <select
          aria-label="Ordenação"
          value={order}
          onChange={(e) => sort(e.target.value)}
        >
          {["Prazo", "Mais recentes", "Mais views"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        {D.owner && (
          <button className="outline" onClick={() => csv(a)}>
            <Download /> CSV
          </button>
        )}
      </div>
      {interval && (
        <button className="chip" onClick={() => pickInterval(null)}>
          {date(interval.from)} – {date(interval.to - day)} <X size={14} />
        </button>
      )}
      <small className="count">
        {a.length} {a.length === 1 ? "entrega" : "entregas"}
      </small>
      <div className="card rows">
        {a.length ? (
          a.map((i) => (
            <button
              className="line entry"
              key={i.id}
              onClick={() =>
                T
                  ? show("Entrega", { ...i, queue: a.map((x) => x.id) })
                  : go("/convite/" + D.org + "/" + i.id)
              }
            >
              <Avatar p={i} />
              <div className="grow">
                <b>{i.handle}</b>
                <small>
                  {camp(i).name} · <Brand name={i.type} />
                  {i.type}
                </small>
              </div>
              <div>
                <b>
                  {pay
                    ? i.amount == null
                      ? "Até " + money(i.cap)
                      : money(i.amount)
                    : results
                      ? i.metric
                        ? fmt(i.metric.views) + " views"
                        : "—"
                      : creators
                        ? i.state
                        : late(i)
                          ? "Em atraso"
                          : status(i)}
                </b>
                <small>
                  {pay
                    ? status(i) + " · " + date(camp(i).pay)
                    : results
                      ? status(i)
                      : date(i.due)}
                </small>
              </div>
              <ChevronRight />
            </button>
          ))
        ) : (
          <Empty>
            <Clapperboard size={40} />
            <b>Nenhuma entrega encontrada</b>
            <small>Confira os filtros e os convites da campanha.</small>
            <button
              className="outline"
              onClick={() => {
                pickInterval(null);
                go(location.pathname + (embedded ? "?aba=" + kind : ""));
              }}
            >
              Limpar filtros
            </button>
          </Empty>
        )}
      </div>
    </>
  );
}
function Player({ c, i, mini = false, onReady, preview = false }) {
  effect(() => {
    if (i) event("Abertura", i);
  }, [i?.id]);
  return (
    <Stream
      c={c}
      mini={mini}
      artist={c.artistName || art(c)?.name}
      preview={preview}
      report={() => {
        if (i) event("Ouvir", i);
      }}
      onReady={(ok) => {
        onReady?.(ok);
        if (!ok && i) event("Falha", i);
      }}
    />
  );
}
function Terms({ c }) {
  return (
    <div className="terms">
      <b>
        {c.goal} · {c.version}
      </b>
      <p>{c.rules}</p>
      <p>
        {c.rounds ?? 2} rodadas de ajustes · Diferença permitida de{" "}
        {c.tolerance ?? 1} s no trecho.{" "}
        {!post(c) &&
          "Licença por " + (c.licenseDays || 30) + " dias após a aprovação."}
      </p>
      <b>Direitos de uso</b>
      <p>{c.rights}</p>
      <b>Pagamento externo até {time(c.pay)}</b>
      <p>
        {c.cancel} A Louder registra o acordo. O pagamento é feito entre as
        partes.
      </p>
      <p>
        {c.duration ? c.duration + " s de vídeo. " : ""}
        {c.preview ? "Prévia obrigatória. " : ""}
        {post(c) ? "Publicação" : "Entrega"} de {time(c.start)} a {time(c.due)}{" "}
        (Brasília).{" "}
        {post(c) &&
          "Envie um print dos resultados sem impulsionamento 7 dias depois de publicar. Você terá 24 horas. Confira o horário na agenda."}
      </p>
      <b>{payLabel(c)}</b>
      {c.share > 0 && (
        <>
          <p>{shareLabel(c)}</p>
          <p>{c.attribution}</p>
          <small>Receita informada pela equipe da campanha.</small>
        </>
      )}
      {!!c.rate && (
        <details>
          <summary>Como é calculado?</summary>Base {money(c.base)} +{" "}
          {money(c.rate)} por mil views acima de {fmt(c.free)}. Teto de{" "}
          {money(c.cap)}.
          {[8000, 42500, 60000].map((v) => (
            <p key={v}>
              {fmt(v)} views → {money(cost(c, v))}
            </p>
          ))}
        </details>
      )}
      {c.official && (
        <a href={c.official} target="_blank" rel="noreferrer">
          Abrir áudio oficial ↗
        </a>
      )}
    </div>
  );
}
function Work({ i, compact }) {
  let c = camp(i),
    [read, set] = state(false),
    [ok, ready] = state(false);
  return (
    <div className={compact ? "card work" : "work proposal"}>
      {!compact && (
        <>
          {chatLink(i)}
          <div className="between proposalNav">
            <button
              onClick={() =>
                history.state?.from ? history.back() : go("/campanhas")
              }
            >
              <ArrowLeft />
              Voltar
            </button>
            <button
              aria-label="Minha conta"
              className="account"
              onClick={() => show("Conta")}
            >
              <Avatar p={D.profile || { name: D.user }} />
              {D.profile?.name || D.user}
              <ChevronDown size={14} />
            </button>
          </div>
          {active(i) && <Progress i={i} />}
          <button
            className="coverPlayer"
            aria-label="Reproduzir ou pausar o trecho"
            onClick={(e) =>
              e.currentTarget
                .closest(".proposal")
                .querySelector(".player button")
                ?.click()
            }
          >
            <Poster c={c} />
          </button>
        </>
      )}
      <div className={compact ? "job" : "card job"}>
        <div className="line">
          <Cover c={c} />
          <div>
            <h2>{c.name}</h2>
            <small>
              {art(c).name} · {D.name}
            </small>
          </div>
        </div>
        <p>
          <Brand name={i.type} />1{" "}
          {i.type === "UGC"
            ? "vídeo UGC para enviar ao artista"
            : i.type === "Reel"
              ? "Reel para publicar no Instagram"
              : "vídeo para publicar no " + i.type}{" "}
          ·{" "}
          {c.rate || c.share ? "Até " + money(c.cap) : money(c.base) + " fixos"}
        </p>
        <p>Prazo de entrega · {time(i.due)} (Brasília)</p>
        {compact ? (
          <button
            className="primary"
            onClick={() => go("/convite/" + D.org + "/" + i.id)}
          >
            {i.change
              ? "Revisar alteração"
              : due(i)
                ? i.status === "Ajuste"
                  ? "Ajustar vídeo"
                  : "Enviar link"
                : pending(i) && !i.reading
                  ? "Enviar dados"
                  : active(i)
                    ? status(i) + " · Ver vídeo"
                    : "Revisar convite"}{" "}
            <ArrowRight />
          </button>
        ) : (
          <>
            <Player c={c} i={i} onReady={ready} />
            {active(i) ? (
              <details>
                <summary>Briefing, cachê e direitos de uso</summary>
                <Terms c={c} />
              </details>
            ) : (
              read && <Terms c={c} />
            )}
            {active(i) ? (
              <Item i={i} />
            ) : i.state === "Suspenso" ? (
              <p>Convite suspenso para análise.</p>
            ) : (
              <>
                <p>
                  Convite válido até {time(i.expires)} · Contato cadastrado por{" "}
                  {D.name}
                </p>
                {read ? (
                  <Form
                    submit={async (b) => {
                      if (
                        !D.profile &&
                        !(await act(
                          "profile",
                          {
                            ...b,
                            network: i.type,
                            mode: post(i) ? "Influencer" : "UGC",
                          },
                          () => {},
                          "",
                        ))
                      )
                        return;
                      await act(
                        "accept",
                        { ...b, id: i.id, rev: i.rev },
                        () => {},
                        "Convite aceito",
                      );
                    }}
                  >
                    <F
                      name="name"
                      title="Seu nome"
                      value={D.profile?.name || i.name}
                    />
                    <F
                      name="handle"
                      title="Confirmar perfil"
                      value={i.handle}
                    />
                    <F
                      name="adult"
                      type="checkbox"
                      title="Tenho 18 anos ou mais e aceito as condições e direitos de uso."
                    />
                    <button disabled={!ok} className="primary">
                      Aceitar convite
                    </button>
                  </Form>
                ) : (
                  <button
                    className="primary sticky"
                    onClick={() => {
                      set(true);
                      event("Revisar", i);
                    }}
                  >
                    Revisar convite
                  </button>
                )}
                <button
                  className="outline"
                  onClick={() => show("Recusar convite", i)}
                >
                  Recusar
                </button>
              </>
            )}
            <button onClick={() => show("Denunciar", i)}>
              Denunciar problema
            </button>
            <button className="blue" onClick={() => go("/campanhas")}>
              Minhas campanhas
            </button>
          </>
        )}
      </div>
    </div>
  );
}
function Item({ i }) {
  let c = camp(i),
    url = location.origin + "/app/convite/" + D.org + "/" + i.id,
    preview = c.preview && !i.ready;
  function update(a, b = {}, advance = false) {
    return act(
      a,
      { ...b, id: i.id, rev: i.rev },
      () => {
        let next =
          advance &&
          (i.queue || items(c).map((i) => i.id))
            .map((id) => I.find((x) => x.id === id))
            .find((x) => x && review(x));
        show(
          next ? "Entrega" : null,
          next ? { ...next, queue: i.queue } : null,
        );
      },
      a === "paid"
        ? "Pagamento informado. Aguardando confirmação do criador."
        : a === "receive"
          ? "Recebimento confirmado pelo criador"
          : "Registrado • " + i.id.slice(0, 8),
    );
  }
  return (
    <div className="item">
      {T && chatLink(i)}
      <h2>
        {i.handle} · {status(i)}
      </h2>
      <small>
        {c.name} · <Brand name={i.type} />
        {i.type} · {time(i.due)} (Brasília)
      </small>
      {T && (
        <details>
          <summary>Briefing e cachê · {money(c.cap)} máx.</summary>
          <Terms c={c} />
        </details>
      )}
      {T && live(i) && (
        <div className="actions">
          <button
            className="outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                event("Copiar", i);
                toast("Link copiado");
              } catch {
                prompt("Link", url);
              }
            }}
          >
            <Copy />
            Copiar link
          </button>
          <a
            className="outline"
            href={
              "https://wa.me/?text=" +
              encodeURIComponent(
                "Oi! Confira a ação de " + c.name + " na Louder. " + url,
              )
            }
            target="_blank"
            rel="noreferrer"
            onClick={() => event("WhatsApp", i)}
          >
            WhatsApp ↗
          </a>
          {D.demo ? (
            <button
              className="blue"
              onClick={() =>
                login(
                  {
                    action: "switch",
                    org: D.org,
                    id: D.contacts.find((p) => p.email === i.email).id,
                  },
                  new URL(url).pathname,
                )
              }
            >
              Ver como criador
            </button>
          ) : (
            <button onClick={() => update("remind")}>Lembrar por e-mail</button>
          )}
          {i.state === "Convite" && (
            <button onClick={() => update("revoke")}>Revogar convite</button>
          )}
          {i.state === "Suspenso" && D.demo && (
            <button onClick={() => update("resume")}>Reativar</button>
          )}
        </div>
      )}
      {active(i) && !checked(i) && (
        <details open={!!i.change}>
          <summary>
            Acordo · versão {i.version || 1}
            {i.change ? " · Resposta pendente" : ""}
          </summary>
          {i.change ? (
            <div className="item">
              <b>
                {i.change.cancel
                  ? "Pedido de cancelamento"
                  : "Proposta de alteração"}
              </b>
              {i.change.reason}
              {i.change.terms && (
                <>
                  <b>
                    {money(i.change.terms.base)} fixos · teto{" "}
                    {money(i.change.terms.cap)}
                  </b>
                  <Terms c={i.change.terms} />
                </>
              )}
              {Boolean(T) !== i.change.team ? (
                <div className="actions">
                  <button
                    className="primary"
                    onClick={() => update("agreeChange")}
                  >
                    {i.change.cancel
                      ? "Confirmar cancelamento"
                      : "Aceitar novas condições"}
                  </button>
                  <button
                    className="outline"
                    onClick={() => update("denyChange")}
                  >
                    Recusar alteração
                  </button>
                </div>
              ) : (
                <p>
                  Aguardando resposta da outra parte. O acordo atual segue
                  válido.
                </p>
              )}
            </div>
          ) : (
            <>
              {T && (
                <Form
                  submit={(b) =>
                    update("requestChange", {
                      ...b,
                      base: Math.round(100 * b.base),
                      cap: c.cap,
                      due: stamp(b.due),
                    })
                  }
                >
                  <F
                    name="base"
                    title="Novo valor fixo (R$)"
                    type="number"
                    step=".01"
                    value={c.base / 100}
                  />
                  <F
                    name="due"
                    title="Novo prazo"
                    type="datetime-local"
                    value={local(i.due)}
                  />
                  <F
                    name="rules"
                    title="Briefing"
                    type="textarea"
                    value={c.rules}
                  />
                  <F
                    name="rights"
                    title="Uso"
                    type="textarea"
                    value={c.rights}
                  />
                  <F
                    name="official"
                    title="Áudio oficial"
                    value={c.official}
                    type="url"
                  />
                  <F name="reason" title="Motivo da mudança" />
                  <button className="outline">Propor alteração</button>
                </Form>
              )}
              <Form submit={(b) => update("requestCancel", b)}>
                <F name="reason" title="Motivo do cancelamento" />
                <button className="outline">Pedir cancelamento</button>
              </Form>
            </>
          )}
        </details>
      )}
      {i.history.map((h, j) => (
        <div className="history" key={j}>
          <small>
            {time(h.at)} · {h.author}
          </small>
          {h.text}{" "}
          {h.payment && h.payment.reportedAt !== i.payment?.reportedAt && (
            <details>
              <summary>Ver registro anterior</summary>
              <Receipt p={h.payment} />
            </details>
          )}
          {h.proposal?.terms && (
            <details>
              <summary>Conferir versão proposta</summary>
              <Terms c={h.proposal.terms} />
            </details>
          )}
          {h.url && (
            <a href={h.url} target="_blank" rel="noreferrer">
              Abrir link original ↗
            </a>
          )}
          {h.file && (
            <a href={h.file} target="_blank" rel="noreferrer">
              Ver captura ↗
            </a>
          )}
        </div>
      ))}
      {active(i) && (
        <>
          {T && !checked(i) && !i.received && <PixLookup i={i} key={i.id} />}
          {!T && due(i) && (
            <Form
              submit={(b) =>
                update("submit", { ...b, published: stamp(b.published) })
              }
            >
              <F
                title={
                  preview
                    ? "Link da prévia"
                    : post(i)
                      ? "Link do post"
                      : "Link privado do arquivo"
                }
                name="url"
                value={i.status === "Ajuste" ? i.submission : undefined}
                type="url"
              />
              {!preview && post(i) && (
                <F
                  name="published"
                  value={i.status === "Ajuste" ? local(i.published) : undefined}
                  title="Publicado em (Brasília)"
                  type="datetime-local"
                />
              )}
              <button className="primary">
                {i.status === "Ajuste" ? "Reenviar" : "Enviar link"}
              </button>
            </Form>
          )}
          {review(i) &&
            (T ? (
              <>
                <Form submit={(b) => update("approve", b, true)}>
                  <F
                    title="Conferi o acesso, a conta, o conteúdo, o áudio, a publicidade, os direitos e o prazo."
                    name="confirm"
                    type="checkbox"
                  />
                  <button className="primary">Aprovar e avançar</button>
                </Form>
                <details>
                  <summary>Pedir ajuste</summary>
                  <Form
                    submit={(b) =>
                      update("adjust", { ...b, due: stamp(b.due) })
                    }
                  >
                    <F name="reason" title="Motivo" />
                    <F
                      name="due"
                      title="Novo prazo (Brasília)"
                      type="datetime-local"
                    />
                    <button className="outline">Pedir ajuste</button>
                  </Form>
                </details>
              </>
            ) : (
              <p>Aguardando revisão da equipe.</p>
            ))}
          {pending(i) && (
            <>
              <p>
                Enviar resultados · {time(i.published + 7 * day)} a{" "}
                {time(i.published + 8 * day)} (Brasília)
              </p>
              {i.early ? (
                <small>
                  D+1 · {fmt(i.early.views)} views preliminares em{" "}
                  {time(i.early.at)}
                </small>
              ) : (
                !T &&
                !i.reading &&
                Date.now() < i.published + 7 * day && (
                  <details>
                    <summary>Registrar leitura preliminar D+1</summary>
                    <Form
                      submit={(b) =>
                        update("early", {
                          views: +b.initial,
                          at: stamp(b.initialAt),
                        })
                      }
                    >
                      <F
                        type="number"
                        title="Views preliminares"
                        name="initial"
                      />
                      <F
                        type="datetime-local"
                        title="Data da leitura"
                        name="initialAt"
                      />
                      <button className="primary">Salvar leitura</button>
                    </Form>
                  </details>
                )
              )}
              {i.reading ? (
                <>
                  <p>
                    Aguardando conferência · {fmt(i.reading.views)} views ·{" "}
                    {i.reading.likes} curtidas · {i.reading.comments}{" "}
                    comentários · {time(i.reading.at)}
                  </p>
                  {T && (
                    <>
                      <Form submit={(b) => update("validate", b)}>
                        {(i.reading.outside ||
                          i.early?.views > i.reading.views) && (
                          <F
                            name="reason"
                            title="Justifique a exceção de prazo ou a queda na contagem"
                          />
                        )}
                        <F
                          name="confirm"
                          type="checkbox"
                          title="Conferi a captura e o tráfego orgânico"
                        />
                        <button className="primary">Validar dados</button>
                      </Form>
                      <Form submit={(b) => update("reject", b)}>
                        <F name="reason" title="Motivo da devolução" />
                        <button className="outline">
                          Solicitar nova captura
                        </button>
                      </Form>
                    </>
                  )}
                </>
              ) : (
                !T && (
                  <Form
                    submit={async (b) =>
                      update("metrics", {
                        at: stamp(b.at),
                        views: +b.views,
                        likes: +b.likes,
                        comments: +b.comments,
                        shares: b.shares ? +b.shares : null,
                        saves: b.saves ? +b.saves : null,
                        file: await upload(b.file),
                      })
                    }
                  >
                    <F
                      type="datetime-local"
                      title="Data da captura"
                      name="at"
                    />
                    {["Views", "Likes", "Comments"].map((v, j) => (
                      <F
                        key={v}
                        name={v.toLowerCase()}
                        title={
                          [
                            "Visualizações orgânicas",
                            "Curtidas",
                            "Comentários",
                          ][j]
                        }
                        type="number"
                      />
                    ))}
                    <div className="pair">
                      <F
                        name="shares"
                        title="Compartilhamentos"
                        type="number"
                        optional
                      />
                      <F
                        name="saves"
                        title="Salvamentos"
                        type="number"
                        optional
                      />
                    </div>
                    <F
                      name="file"
                      type="file"
                      title="Captura do post • recorte dados alheios"
                    />
                    <button className="primary">Enviar dados</button>
                  </Form>
                )
              )}
            </>
          )}
          {i.metric && (
            <p>
              {fmt(i.metric.views)} views · {time(i.metric.at)} · resultados
              conferidos
            </p>
          )}
          {checked(i) && (
            <>
              <h2>
                {i.amount == null
                  ? "Aguardando apuração"
                  : "Apurado · " + money(i.amount)}
              </h2>
              {c.share > 0 && (
                <>
                  <p>{shareLabel(c)}</p>
                  <small>{c.attribution}</small>
                  {i.revenue != null && (
                    <p>
                      Receita atribuída · {money(i.revenue)} · {i.source}
                    </p>
                  )}
                  {T && !reported(i) && (i.revenue == null || i.dispute) ? (
                    <Form
                      submit={(b) =>
                        update("revenue", {
                          revenue: Math.round(+b.revenue * 100),
                          source: b.source,
                        })
                      }
                    >
                      <F
                        name="revenue"
                        type="number"
                        step=".01"
                        title="Receita atribuída a este vídeo (R$)"
                      />
                      <F name="source" title="Fonte e período da apuração" />
                      <button className="primary">Calcular cachê</button>
                    </Form>
                  ) : (
                    i.revenue == null && (
                      <small>
                        A equipe ainda não informou a receita deste vídeo.
                      </small>
                    )
                  )}
                </>
              )}
              {i.licenseEnd && (
                <small>Direitos válidos até {time(i.licenseEnd)}</small>
              )}
              {i.calculated && !reported(i) && (
                <small>Contestação até {time(i.calculated + 2 * day)}</small>
              )}
              <small>Vencimento externo · {time(c.pay)}</small>
              <Payment i={i} update={update} />
            </>
          )}
        </>
      )}
    </div>
  );
}
function Receipt({ p }) {
  return (
    <div className="receiptSummary">
      <b>
        {money(p.amount)} · {p.method}
      </b>
      <span>
        {p.provider} · {time(p.at)} (Brasília)
      </span>
      {p.reference && <small>Referência · {p.reference}</small>}
      {p.proof && (
        <a className="outline" href={p.proof} target="_blank" rel="noreferrer">
          Abrir comprovante ↗
        </a>
      )}
    </div>
  );
}
function Payment({ i, update }) {
  const sent = reported(i),
    [method, setMethod] = state("Pix");
  const value = money(i.amount);
  async function report(b) {
    const reference = b.reference.trim(),
      file = b.proof;
    if (b.provider.trim().length < 2)
      throw Error("Informe o banco, a plataforma ou o local de entrega.");
    if (!file?.size && reference.length < 5)
      throw Error(
        "Anexe o comprovante ou informe uma referência de pelo menos 5 caracteres.",
      );
    const at = stamp(b.at);
    if (
      !at ||
      at > Date.now() ||
      at < Math.floor((i.accepted || 0) / 60000) * 60000
    )
      throw Error("Informe uma data entre o aceite e agora.");
    let proof = null;
    if (file?.size) {
      if (!receiptType.test(file.type) || file.size > 4194304)
        throw Error("Envie PDF, PNG, JPG ou WebP de até 4 MB.");
      const data = new FormData();
      data.append("purpose", "receipt");
      data.append("file", file);
      proof = (await api("file", data)).url;
    }
    return update("paid", {
      method,
      provider: b.provider,
      reference,
      at,
      proof,
      amount: i.amount,
      confirm: !!b.confirmPayment,
    });
  }
  return (
    <section className="paymentBox">
      <b>
        {i.received
          ? "Recebimento confirmado"
          : i.dispute
            ? "Em contestação"
            : sent
              ? T
                ? "Aguardando confirmação do criador"
                : "Confira se o valor entrou na sua conta"
              : i.amount === 0
                ? "Sem valor a pagar"
                : "Pagamento externo"}
      </b>
      {!i.received &&
        !sent &&
        i.amount !== 0 &&
        (T ? (
          <PixLookup i={i} key={i.id} />
        ) : (
          <button className="outline" onClick={openPix}>
            <Wallet size={16} />
            Meus dados de recebimento
          </button>
        ))}
      {i.payment ? (
        <Receipt p={i.payment} />
      ) : i.paid ? (
        <small>
          Registro anterior de {time(i.paid)} · sem dados da transferência
        </small>
      ) : null}
      {i.received ? (
        <small>Confirmado pelo criador em {time(i.received)}</small>
      ) : i.dispute ? (
        <>
          <p>{i.dispute}</p>
          {T && (
            <Form submit={(b) => update("resolve", b)}>
              {i.paymentIssue && (
                <small>
                  Combine a correção pelo chat. O registro anterior fica no
                  histórico e o cachê volta a ficar em aberto. Confira a
                  transferência antes de enviar outra.
                </small>
              )}
              <F name="reason" title="Resolução acordada" />
              <button className="primary">
                {i.paymentIssue
                  ? "Reabrir para correção"
                  : "Registrar resolução"}
              </button>
            </Form>
          )}
        </>
      ) : T ? (
        sent ? (
          <small>
            O valor continua em aberto até o criador confirmar o recebimento.
            Não repita a transferência.
          </small>
        ) : (
          i.amount > 0 && (
            <details>
              <summary>Registrar pagamento externo</summary>
              <Form submit={report}>
                <p>
                  Faça a transferência fora do Louder. Registre aqui o pagamento
                  integral de <b>{value}</b> para {i.handle}.
                </p>
                <F
                  name="method"
                  title="Forma de pagamento"
                  options={paymentMethods}
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                />
                <F
                  name="provider"
                  title={
                    method === "Dinheiro"
                      ? "Local da entrega"
                      : "Banco ou plataforma de origem"
                  }
                  placeholder={
                    method === "Dinheiro"
                      ? "Ex. escritório"
                      : "Ex. Nubank, Itaú ou Mercado Pago"
                  }
                  minLength={2}
                  maxLength={80}
                />
                <F
                  name="at"
                  title="Data e hora do pagamento (Brasília)"
                  type="datetime-local"
                  value={local(Date.now())}
                />
                <small>
                  Anexe o comprovante ou informe a referência da transação.
                  Oculte CPF, saldo e dados bancários. A equipe e o criador
                  poderão consultar o registro.
                </small>
                <F
                  type="file"
                  name="proof"
                  title="Comprovante · PDF, JPG, PNG ou WebP até 4 MB"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  optional
                />
                <F
                  name="reference"
                  title="ID da transação ou nº do recibo"
                  optional
                  maxLength={100}
                  placeholder="Ex. código de identificação do Pix"
                />
                <F
                  name="confirmPayment"
                  title={"Já paguei " + value + " fora do Louder."}
                  type="checkbox"
                />
                <button className="primary">Enviar para confirmação</button>
              </Form>
            </details>
          )
        )
      ) : (
        <>
          {sent ? (
            <Form
              submit={(b) =>
                update("receive", {
                  amount: i.amount,
                  confirm: !!b.confirmReceipt,
                })
              }
            >
              <small>
                Confira seu extrato. Um comprovante sozinho não garante que o
                valor entrou.
              </small>
              <F
                type="checkbox"
                name="confirmReceipt"
                title={"Recebi o valor integral de " + value + "."}
              />
              <button className="primary">Confirmar recebimento</button>
            </Form>
          ) : (
            i.amount > 0 && (
              <small>Aguardando a equipe informar o pagamento.</small>
            )
          )}
          <details>
            <summary>
              {sent ? "Não recebi ou o valor está incorreto" : "Contestar"}
            </summary>
            <Form submit={(b) => update("dispute", b)}>
              <F
                name="reason"
                title="O que aconteceu?"
                type="textarea"
                maxLength={600}
              />
              <button className="outline">Abrir contestação</button>
            </Form>
          </details>
        </>
      )}
    </section>
  );
}
async function upload(file, progress) {
  let form = new FormData();
  form.append("file", file);
  if (!progress || demoRole) return (await api("file", form)).url;
  return new Promise((resolve, reject) => {
    const req = new XMLHttpRequest();
    req.open("POST", "/api/file");
    req.setRequestHeader("X-Louder", "1");
    req.responseType = "json";
    req.upload.onprogress = (e) => {
      if (e.lengthComputable) progress(Math.round((e.loaded / e.total) * 100));
    };
    req.onload = () =>
      req.status === 200 && req.response?.url
        ? resolve(req.response.url)
        : reject(
            Error(req.response?.error || "Não foi possível enviar o arquivo."),
          );
    req.onerror = () =>
      reject(Error("Conexão interrompida. Tente enviar novamente."));
    req.send(form);
  }).finally(() => progress(null));
}
function Form({ children, submit }) {
  let [busy, set] = state(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        set(true);
        try {
          await submit(Object.fromEntries(new FormData(e.target)));
        } catch (e) {
          toast(e.message);
        } finally {
          set(false);
        }
      }}
    >
      <fieldset disabled={busy}>{children}</fieldset>
    </form>
  );
}
function F({ title, name, type = "text", value, optional, options, ...props }) {
  let p = { name, required: !optional, defaultValue: value, ...props };
  if (type === "date" || type === "datetime-local")
    return (
      <div className="calLabel">
        {title}
        <Calendar type={type} {...p} aria-label={title} />
      </div>
    );
  return (
    <label className={type === "checkbox" ? "check" : ""}>
      {type !== "checkbox" &&
        (Object.hasOwn(networks, name) ? (
          <span>
            <Brand name={name} />
            {title}
          </span>
        ) : (
          title
        ))}
      {options ? (
        <select {...p}>
          {options.map((v) =>
            Array.isArray(v) ? (
              <option key={v[0]} value={v[0]}>
                {v[1]}
              </option>
            ) : (
              <option key={v}>{v}</option>
            ),
          )}
        </select>
      ) : type === "file" ? (
        <Drop {...p} />
      ) : type === "textarea" ? (
        <textarea {...p} />
      ) : (
        <input type={type} min={type === "number" ? 0 : undefined} {...p} />
      )}
      {type === "checkbox" && title}
    </label>
  );
}
function IdentityFields({ kind, business, trial = false }) {
  const creator = kind === "creator";
  return (
    <>
      <F name="user" title="Seu nome" />
      <Photo start />
      {!creator && (
        <F
          name="name"
          key={business}
          title={
            business === "brand"
              ? "Nome da marca"
              : business === "solo"
                ? "Nome artístico"
                : "Nome do escritório ou produtora"
          }
        />
      )}
      <div className="signupSocial">
        <b>Redes sociais</b>
        <small>
          Informe ao menos um @ ou link. A primeira rede preenchida na lista
          será a principal.
        </small>
        {Object.keys(networks).map((n) => (
          <F key={n} title={n} placeholder="@seuperfil" optional name={n} />
        ))}
        {!creator && business === "solo" && (
          <small>
            {trial
              ? "A verificação do perfil principal será simulada."
              : "Vamos verificar o perfil principal antes de liberar os convites e as candidaturas."}
          </small>
        )}
      </div>
      {creator && (
        <>
          <F type="checkbox" name="adult" title="Tenho 18 anos ou mais" />
          <F
            type="checkbox"
            name="visible"
            optional
            title={
              trial
                ? "Mostrar meu perfil no marketplace desta demo"
                : "Exibir meu perfil, redes e métricas no marketplace. A equipe da campanha recebe meu e-mail ao enviar um convite."
            }
          />
        </>
      )}
    </>
  );
}
function Onboarding({ trial = false }) {
  const [kind, select] = state(""),
    [business, represent] = state(""),
    [page, move] = state("role"),
    [busy, lock] = state(false),
    [error, warn] = state("");
  const creator = kind === "creator";
  const steps = creator
    ? ["role", "profile", "styles"]
    : ["role", "business", "profile", "styles"];
  const headers = {
    role: "Como você quer usar a Louder?",
    business: "Quem você representa?",
    profile: "Crie seu perfil",
    styles: "Qual é o seu som?",
  };
  const descriptions = {
    role: trial
      ? "Teste o cadastro com dados de exemplo, sem precisar de e-mail."
      : "Escolha como quer participar. Você poderá configurar seu perfil em seguida.",
    business: "O painel se adapta à sua forma de trabalhar.",
    profile: creator
      ? "Apresente-se aos artistas que buscam criadores."
      : "Essas informações vão aparecer no seu painel.",
    styles: creator
      ? "Escolha até três estilos para encontrar campanhas que combinam com você."
      : "Escolha até três estilos para encontrar criadores para suas campanhas.",
  };
  function change(next) {
    warn("");
    move(next);
    window.scrollTo(0, 0);
  }
  const options =
    page === "role"
      ? [
          [
            "creator",
            "Criador",
            "Quero criar vídeos, covers e trends com músicas.",
            Clapperboard,
          ],
          [
            "producer",
            "Artista ou produtor",
            "Quero divulgar músicas e contratar criadores.",
            Megaphone,
          ],
        ]
      : [
          [
            "solo",
            "Artista solo",
            "Vou divulgar minhas próprias músicas.",
            MicVocal,
          ],
          [
            "multi",
            "Vários artistas",
            "Gerencio campanhas para um elenco.",
            Users,
          ],
          [
            "brand",
            "Marca",
            "Quero contratar criadores para minha marca.",
            Building2,
          ],
        ];
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    if (page === "profile") {
      for (const input of form.querySelectorAll(
        ".demoIdentity input,.demoIdentity select",
      )) {
        if (!input.reportValidity()) return;
        if (input.required && !input.value.trim()) {
          warn("Preencha os campos do perfil.");
          input.focus();
          return;
        }
      }
      try {
        signupSocial(Object.fromEntries(new FormData(form)));
      } catch (err) {
        warn(err.message);
        return;
      }
      change("styles");
      return;
    }
    if (page !== "styles") return;
    lock(true);
    try {
      const values = {
        ...Object.fromEntries(new FormData(form)),
        role: creator ? "creator" : business === "brand" ? "brand" : "artist",
        solo: !creator && business === "solo",
      };
      if (trial) {
        const { startDemo } = await import("./demo.mjs");
        const role = await startDemo(values);
        location.assign("/app/demo/" + role + "?inicio=1");
      } else {
        const { picture, ...fields } = values;
        await api("action", { ...fields, action: "setup" });
        let msg = "Perfil criado";
        try {
          await signupPhoto(picture);
        } catch {
          msg = "Perfil salvo. Adicione a foto em Meu perfil.";
        }
        await refresh();
        go("/");
        setTimeout(() => toast(msg), 100);
      }
    } catch (e) {
      warn(e.message);
      lock(false);
    }
  }
  return (
    <div className="login authPanel trial">
      <Logo />
      <div className="trialBadge">
        {trial ? "Demonstração" : "Cadastro"} ·{" "}
        {page === "role"
          ? "Início"
          : "Etapa " + (steps.indexOf(page) + 1) + " de " + steps.length}{" "}
        · cerca de 2 min
      </div>
      {kind && page !== "role" && (
        <div
          className="trialProgress"
          aria-label={
            "Etapa " + (steps.indexOf(page) + 1) + " de " + steps.length
          }
        >
          {steps.map((s, index) => (
            <i key={s} className={index <= steps.indexOf(page) ? "done" : ""} />
          ))}
        </div>
      )}
      <h2>{headers[page]}</h2>
      <p>{descriptions[page]}</p>
      {["role", "business"].includes(page) && (
        <div className="trialOptions">
          {options.map(([id, title, hint, Icon]) => (
            <button
              key={id}
              onClick={() => {
                if (page === "role") {
                  select(id);
                  change(id === "creator" ? "profile" : "business");
                } else {
                  represent(id);
                  change("profile");
                }
              }}
            >
              <Icon size={21} />
              <span>
                <b>{title}</b>
                <small>{hint}</small>
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      )}
      <form
        noValidate
        onSubmit={submit}
        hidden={page === "role" || page === "business"}
        key={kind + "-" + business}
      >
        <div hidden={page !== "profile"} className="demoIdentity">
          <IdentityFields kind={kind} business={business} trial={trial} />
        </div>
        <div hidden={page !== "styles"}>
          <Genres />
          {creator && <Formats />}
        </div>

        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={busy} className="primary">
          {busy
            ? "Preparando painel…"
            : page === "styles"
              ? "Entrar no painel"
              : "Continuar"}
          <ArrowRight size={17} />
        </button>
      </form>
      {page !== "role" ? (
        <button
          className="authNote"
          disabled={busy}
          onClick={() => change(steps[steps.indexOf(page) - 1])}
        >
          Voltar
        </button>
      ) : !trial ? (
        <button
          className="authNote"
          onClick={() => login({ action: "logout" }, "/entrar")}
        >
          Usar outro e-mail
        </button>
      ) : (
        <a className="authNote" href="/app">
          Voltar ao login
        </a>
      )}
      <small className="trialPrivacy">
        {trial
          ? "Os dados da demo ficam nesta aba. Nenhuma conta real será criada."
          : D.email}
      </small>
    </div>
  );
}

function Login() {
  if (D.unavailable)
    return (
      <div className="login authPanel">
        <Logo />
        <h2>Estamos preparando seu acesso</h2>
        <p className="authIntro">
          O Louder está em configuração. Tente novamente em alguns minutos.
        </p>
        <button className="primary" onClick={() => location.reload()}>
          Tentar novamente
        </button>
        <DemoLinks />
      </div>
    );
  let [sent, set] = state(false),
    [email, mail] = state(""),
    [pin, code] = state(""),
    p = route[0] === "convite" ? preview : null;
  if (D.setup && (route[0] !== "convite" || p)) return <Onboarding />;
  return (
    <div className="login authPanel">
      <Logo />
      {p && (
        <>
          <h1>{p.name}</h1>
          <p>
            {p.artist} · {p.office} · 1 <Brand name={p.type} />
            {p.type}
          </p>
          <p>
            {date(p.start)} – {time(p.due)} · Brasília
          </p>
        </>
      )}
      {route[0] === "convite" && !p ? (
        <>
          <p>
            O convite expirou ou está indisponível. Solicite um novo link à
            equipe que enviou a proposta.
          </p>
          <button className="outline" onClick={() => go("/campanhas")}>
            Minhas campanhas
          </button>
        </>
      ) : (
        <>
          <h2>
            {route[0] === "convite"
              ? "Acesse com o e-mail convidado"
              : "Entre ou crie sua conta"}
          </h2>
          <p className="authIntro">
            {sent
              ? "Abra o link recebido neste navegador ou digite o código do e-mail."
              : "Use seu e-mail para entrar. No primeiro acesso, escolha Criador ou Produtor. Artistas e marcas entram por Produtor."}
          </p>
          {D.testDemo && !sent && !p && (
            <>
              <button
                className="outline"
                onClick={() => login({ action: "demo" })}
              >
                <Building2 /> Explorar como escritório
              </button>
              <button
                className="outline"
                onClick={async () => {
                  try {
                    const { org } = await api("login", { action: "demo" });
                    const demo = await api("state");
                    const person =
                      demo.items.find((i) => i.state === "Convite") ||
                      demo.items[0];
                    await login({
                      action: "switch",
                      org,
                      id: demo.contacts.find((p) => p.email === person.email)
                        .id,
                    });
                  } catch (e) {
                    toast(e.message);
                  }
                }}
              >
                <UserRound /> Explorar como criador
              </button>
              <div className="authDivider">OU</div>
            </>
          )}
          <Form
            submit={async (b) => {
              if (
                await login(
                  { ...b, org: route[1] || q.org, id: route[2] },
                  route[0] === "convite" ? location.pathname : "/",
                )
              )
                set(true);
            }}
          >
            <F
              name="email"
              aria-label="E-mail"
              autoComplete="email"
              autoFocus
              placeholder="nome@exemplo.com"
              type="email"
              readOnly={sent}
              onChange={(e) => mail(e.target.value)}
            />
            {sent && (
              <F
                name="pin"
                autoFocus
                aria-label="Código enviado por e-mail"
                autoComplete="one-time-code"
                inputMode="numeric"
                placeholder="Código recebido por e-mail"
                maxLength={10}
                onChange={(e) => code(e.target.value)}
              />
            )}
            <button
              className="primary"
              disabled={sent ? !/^\d{6,10}$/.test(pin) : !email.trim()}
            >
              {sent ? "Entrar" : "Enviar acesso"}
            </button>
          </Form>
          {!sent && !D.testDemo && !p && <DemoLinks />}
          {D.demo && (
            <button onClick={() => show("Conta")}>Trocar perfil</button>
          )}
          {sent ? (
            <button
              className="authNote"
              onClick={() => {
                set(false);
                code("");
              }}
            >
              Usar outro e-mail
            </button>
          ) : (
            <p className="authNote">
              O acesso é por link ou código, sem senha. Confira também a caixa
              de spam.
            </p>
          )}
        </>
      )}
    </div>
  );
}
function Network({ invite }) {
  let [offers, override] = state({});
  let [search, set] = state(""),
    [type, filter] = state(""),
    [fav, favorite] = state(false),
    [ids, select] = state(invite?.ids || []),
    [cid, choose] = state(invite?.c?.id || C.find(open)?.id),
    c = C.find((x) => x.id === cid);
  let a = D.contacts.filter(
    (p) =>
      (
        p.name +
        " " +
        p.handle +
        " " +
        (p.type === "Reel" ? "Instagram" : p.type)
      )
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (!fav || p.fav) &&
      (!type || p.type === type),
  );
  return (
    <>
      {!invite ? (
        <Title title="Minha rede">
          <button className="primary" onClick={() => show("Adicionar contato")}>
            <Plus />
            Adicionar contato
          </button>
        </Title>
      ) : (
        <select
          aria-label="Campanha"
          value={cid}
          onChange={(e) => {
            override({});
            choose(e.target.value);
          }}
        >
          {C.filter(open).map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} · <Brand name={x.type} />
              {x.type}
            </option>
          ))}
        </select>
      )}
      <div className="tools actions">
        <input
          placeholder="Buscar nome, @ ou rede"
          onChange={(e) => set(e.target.value)}
        />
        <select aria-label="Formato" onChange={(e) => filter(e.target.value)}>
          <option value="">Todos</option>
          <option>Reel</option>
          <option>TikTok</option>
          <option>UGC</option>
        </select>
        <button
          className={fav ? "blue outline" : "outline"}
          aria-label="Favoritos"
          onClick={() => favorite(!fav)}
        >
          <Star fill={fav ? "currentColor" : "none"} />
        </button>
      </div>
      {invite && c && !!ids.length && (
        <details className="personal">
          <summary>Personalizar propostas por criador</summary>
          {ids.map((id) => {
            let p = D.contacts.find((p) => p.id === id),
              o = offers[id] || {};
            function edit(key, value) {
              override({
                ...offers,
                [id]: { base: c.base, cap: c.cap, ...o, [key]: value },
              });
            }
            return (
              <div key={id}>
                <b>{p.handle}</b>
                <div className="pair">
                  <label>
                    Formato
                    <select
                      value={o.type || c.type}
                      onChange={(e) => edit("type", e.target.value)}
                    >
                      <option>Reel</option>
                      <option>TikTok</option>
                      <option>UGC</option>
                    </select>
                  </label>
                  <label>
                    Fixo (R$)
                    <input
                      type="number"
                      min="0"
                      step=".01"
                      defaultValue={c.base / 100}
                      onChange={(e) =>
                        edit("base", Math.round(100 * Number(e.target.value)))
                      }
                    />
                  </label>
                </div>
                {(!!c.share || (!!c.rate && o.type !== "UGC")) && (
                  <label>
                    Teto (R$)
                    <input
                      type="number"
                      defaultValue={c.cap / 100}
                      onChange={(e) =>
                        edit("cap", Math.round(100 * Number(e.target.value)))
                      }
                    />
                  </label>
                )}
                {o.type && o.type !== c.type && (
                  <label>
                    Áudio oficial ou referência da rede
                    <input
                      type="url"
                      onChange={(e) => edit("official", e.target.value)}
                    />
                  </label>
                )}
              </div>
            );
          })}
        </details>
      )}
      {!!ids.length && (
        <div className="actions sticky">
          <button
            className="primary"
            disabled={invite && !c}
            onClick={() =>
              invite
                ? act(
                    "invite",
                    { ids, id: cid, offers },
                    () => go("/campanhas/" + cid + "?aba=Criadores"),
                    "Convites criados",
                  )
                : show("Convidar", { ids })
            }
          >
            {!invite
              ? "Convidar selecionados (" + ids.length + ")"
              : c
                ? ids.length +
                  " convite(s) · até " +
                  money(
                    sum(ids, (id) => {
                      let o = offers[id];
                      return c.share || (c.rate && o?.type !== "UGC")
                        ? (o?.cap ?? c.cap)
                        : (o?.base ?? c.base);
                    }),
                  )
                : "Abra uma campanha"}
          </button>
        </div>
      )}
      <div className="card rows">
        {a.map((p) => (
          <div key={p.id} className="line entry">
            <input
              type="checkbox"
              aria-label={p.name}
              checked={ids.includes(p.id)}
              onChange={() =>
                select(
                  ids.includes(p.id)
                    ? ids.filter((x) => x !== p.id)
                    : [...ids, p.id],
                )
              }
            />
            <Avatar p={p} />
            <div className="grow">
              <b>{p.name}</b>
              <small>
                {p.handle} · <Brand name={p.type} />
                {p.type}
              </small>
            </div>
            {!invite && (
              <button title="Histórico" onClick={() => show("Contato", p)}>
                {I.filter((i) => i.email === p.email && checked(i)).length}{" "}
                entregas
              </button>
            )}
            <button
              title="Favoritar"
              onClick={() => act("fav", { id: p.id }, () => {}, "")}
            >
              <Star
                fill={p.fav ? "#ffbd36" : "none"}
                color={p.fav ? "#ffbd36" : "currentColor"}
              />
            </button>
          </div>
        ))}
        {!a.length && <Empty>Adicione contatos ou limpe os filtros.</Empty>}
      </div>
      {invite && (
        <button className="blue" onClick={() => show("Adicionar contato", c)}>
          Adicionar contato
        </button>
      )}
    </>
  );
}
function shareLabel(c) {
  return (
    (c.base ? money(c.base) + " + " : "") +
    (c.share / 100).toLocaleString("pt-BR") +
    "% da receita atribuída ao vídeo, até " +
    money(c.cap)
  );
}
function WaveEditor({ src, field, save }) {
  const [bars, set] = state([]),
    [range, change] = state([0, 12]),
    [playing, playingNow] = state(false),
    [length, size] = state(0),
    a = useRef();
  const read = () =>
    change([Number(field("from").value), Number(field("to").value)]);
  effect(() => {
    let live = true;
    const form = field("from").form;
    read();
    form.addEventListener("input", read);
    set([]);
    size(0);
    let objectURL;
    if (src)
      fetch(src)
        .then((r) => r.blob())
        .then((file) => {
          if (live) {
            objectURL = URL.createObjectURL(file);
            a.current.src = objectURL;
          }
          return file.arrayBuffer();
        })
        .then((x) => new OfflineAudioContext(1, 1, 8000).decodeAudioData(x))
        .then((b) => {
          if (!live) return;
          const samples = b.getChannelData(0),
            peaks = Array.from({ length: 120 }, (_, i) => {
              let v = 0;
              for (
                let j = Math.floor((i * samples.length) / 120);
                j < ((i + 1) * samples.length) / 120;
                j += 8
              )
                v = Math.max(v, Math.abs(samples[j]));
              return v;
            });
          size(Math.floor(b.duration));
          set(peaks);
        })
        .catch(() => {});
    return () => {
      live = false;
      if (objectURL) URL.revokeObjectURL(objectURL);
      form.removeEventListener("input", read);
    };
  }, [src]);
  if (!src) return null;
  const [start, end] = range;
  return (
    <div className="uxWave">
      <audio
        controls={!length}
        onPlay={() => playingNow(true)}
        onPause={() => playingNow(false)}
        ref={a}
        onTimeUpdate={(e) => {
          if (e.target.currentTime >= end && end > start) e.target.pause();
        }}
      />
      {length > 0 && (
        <>
          <div
            aria-hidden="true"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const v = Math.round((length * (e.clientX - r.left)) / r.width);
              const n = Math.max(0, Math.min(length - (end - start), v));
              field("from").value = n;
              field("to").value = n + (end - start);
              read();
              save();
            }}
          >
            {bars.map((x, i) => (
              <i
                key={i}
                style={{
                  height: 6 + x * 94 + "%",
                  background:
                    (i * length) / 120 >= start && (i * length) / 120 < end
                      ? "#f85f07"
                      : "#ccc",
                }}
              />
            ))}
          </div>
          <small>
            Toque na onda para mover o trecho ou ajuste os limites abaixo.
          </small>
          {["from", "to"].map((k, i) => (
            <label key={k}>
              {i ? "Fim" : "Início"} · {range[i]} s
              <input
                type="range"
                min={i ? start + 1 : 0}
                max={i ? length : Math.min(length - 1, end - 1)}
                value={range[i]}
                onChange={(e) => {
                  field(k).value = e.target.value;
                  read();
                  save();
                }}
              />
            </label>
          ))}
          <button
            className="outline"
            type="button"
            onClick={() => {
              if (playing) return a.current.pause();
              a.current.currentTime = start;
              a.current.play().catch(() => toast("Áudio indisponível."));
            }}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}{" "}
            {playing ? "Pausar" : "Ouvir trecho"} · {end - start} s
          </button>
        </>
      )}
    </div>
  );
}
const templates = {
  Cover:
    "Cante o refrão em voz e violão, com sua interpretação. Marque o artista e use #publi.",
  Trend: "Use o refrão na transição da trend e sinalize com #publi.",
  Dança:
    "Crie uma sequência de passos para o refrão. Mostre o corpo inteiro e use #publi.",
  Reação:
    "Grave sua primeira reação ao trecho e explique o que chamou atenção. Use #publi.",
  Lifestyle:
    "Mostre um momento da sua rotina e corte para o refrão na primeira batida. Use #publi.",
  "Divulgação espontânea":
    "Conte em tom natural por que a letra combina com uma história sua. Identifique a parceria com #publi.",
  Personalizado: "",
};

function Builder({ c: initial = {}, editing = false }) {
  const held = editing ? items(initial).filter(live) : [];
  const reserved = sum(held, (i) => Math.max(i.cap, i.change?.terms?.cap || 0));
  const occupied = new Set(held.map((i) => i.email)).size;
  const [mediaKey, resetMedia] = state(0);
  const c = initial,
    ref = useRef(),
    [view, see] = state(null),
    [busy, lock] = state(false),
    [audio, setAudio] = state(c.audio || (demoRole ? "/demo.mp3" : "")),
    [cover, setCover] = state(c.cover || ""),
    [costs, quote] = state({}),
    [format, setFormat] = state(c.type || "Reel");
  const [percentSent, progress] = state(null);
  const [unlimited, setUnlimited] = state(!!c.unlimited);
  const prices = useRef({});
  const [mode, choose] = state(payLabel(c)),
    percent = mode.includes("porcentagem") || mode === "Porcentagem",
    cpm = mode.includes("CPM"),
    fixed = mode.startsWith("Fixo");
  const field = (k) => ref.current.elements.namedItem(k);
  const parts = ["Música", "Briefing", "Cachê e prazos", "Participação"];
  const cacheKey = "draft:" + D.org + ":" + D.email + ":" + (c.id || "new");
  const [step, move] = state(0),
    [src, listen] = state(""),
    [saved, notice] = state(""),
    [listed, setListed] = state(!!c.listed);
  const [draft] = state(() => {
    if (editing) return null;
    try {
      return JSON.parse(sessionStorage.getItem(cacheKey));
    } catch {
      return null;
    }
  });
  effect(() => {
    if (draft) {
      setUnlimited(draft.unlimited === "on");
      choose(draft.model || payLabel(c));
      setFormat(draft.type);
      setListed(draft.listed === "on");
      notice(
        "Rascunho desta aba recuperado. Confira os dados e selecione novamente os arquivos locais.",
      );
      if (draft.audioURL) setAudio(draft.audioURL);
      if (draft.coverURL) setCover(draft.coverURL);
    }
  }, []);
  const restored = useRef(false);
  effect(() => {
    if (!draft || restored.current || mode !== draft.model) return;
    restored.current = true;
    for (const [k, v] of Object.entries(draft)) {
      const el = field(k);
      if (
        el &&
        el.type !== "file" &&
        el.type !== "checkbox" &&
        k !== "licensed"
      )
        el.value = v;
    }
    field("preview").checked = !!draft.preview;
    calculate();
  }, [mode]);
  effect(
    () => () => {
      if (src) URL.revokeObjectURL(src);
    },
    [src],
  );
  function remember() {
    if (editing || !ref.current) return;
    const b = Object.fromEntries(new FormData(ref.current));
    delete b.audio;
    delete b.cover;
    delete b.licensed;
    try {
      sessionStorage.setItem(
        cacheKey,
        JSON.stringify({ ...b, audioURL: audio, coverURL: cover }),
      );
      notice("Texto salvo nesta aba. Reanexe arquivos locais ao voltar.");
    } catch {
      notice("Salve o rascunho antes de sair.");
    }
  }
  function jump(i) {
    remember();
    move(i);
  }
  function next() {
    const part = ref.current.querySelectorAll(".composePart")[step];
    for (const el of part.querySelectorAll("input,textarea,select"))
      if (!el.reportValidity()) return;
    if (step === 0) {
      if (
        field("audio")?.files[0] &&
        !field("audio").files[0].type.startsWith("audio/")
      )
        return toast("Escolha um arquivo de áudio.");
      if (
        field("cover")?.files[0] &&
        !field("cover").files[0].type.startsWith("image/")
      )
        return toast("Escolha uma imagem para a capa.");
      if (!field("audio")?.files?.length && !audio)
        return toast("Selecione o áudio.");
      if (+field("to").value <= +field("from").value)
        return toast("O fim precisa vir depois do início.");
    }
    if (step === 2 && format === "UGC" && cpm)
      return toast("Escolha um modelo sem CPM para vídeos sem postagem.");
    jump(step + 1);
  }
  function calculate() {
    const price = fixed ? +field("base").value : 0,
      slots = +field("slots").value,
      rate = cpm ? +field("rate").value : 0,
      cap = cpm || percent ? +field("cap").value : price;
    quote({
      slots,
      cap: Math.round(cap * 100),
      max: reserved + Math.round(cap * 100) * Math.max(0, slots - occupied),
      budget: Math.round(+field("budget").value * 100),
      rate,
    });
  }
  effect(() => {
    calculate();
  }, [mode]);
  effect(() => {
    ref.current.closest("dialog").scrollTop = 0;
  }, [!!view, step]);
  function reuse(tracks) {
    const saved = (tracks ? D.tracks : D.briefs) || [],
      sources = [
        ...saved,
        ...D.campaigns.filter(
          (x) => x.id !== c.id && (tracks ? x.audio : x.rules),
        ),
      ];
    if (!sources.length) return null;
    return (
      <label>
        {" "}
        {tracks ? "Reutilizar música" : "Reutilizar briefing"}
        <select
          defaultValue=""
          onChange={(e) => {
            const x = sources[Number(e.target.value)];
            if (!x) return;
            for (const k of tracks
              ? ["name", "artist", "version", "official", "from", "to"]
              : [
                  "goal",
                  "rules",
                  "rights",
                  "type",
                  "cancel",
                  "rounds",
                  "tolerance",
                  "duration",
                  "licenseDays",
                ]) {
              if (x[k] != null && !(editing && k === "artist"))
                field(k).value = x[k];
            }
            if (tracks) {
              listen("");
              if (field("audio")) field("audio").value = "";
              if (field("cover")) field("cover").value = "";
              setAudio(x.audio || "");
              setCover(x.cover || "");
              resetMedia((n) => n + 1);
              field("from").dispatchEvent(
                new Event("input", { bubbles: true }),
              );
            } else {
              setFormat(x.type);
              if (x.preview != null) field("preview").checked = !!x.preview;
            }
            field("licensed").checked = false;
            e.target.value = "";
            calculate();
          }}
        >
          <option disabled value="">
            Selecionar da biblioteca ou de outra campanha
          </option>
          {sources.map((x, i) => (
            <option key={i} value={i}>
              {x.name} ·{" "}
              {i < saved.length ? "Biblioteca" : art(x)?.name + " · " + x.type}
            </option>
          ))}
        </select>
      </label>
    );
  }
  async function save(draft, publish = false) {
    if (busy) return;
    if (!draft && !publish) {
      const bad = ref.current.querySelector(":invalid");
      if (bad) {
        move(
          [...ref.current.querySelectorAll(".composePart")].indexOf(
            bad.closest("section"),
          ),
        );
        requestAnimationFrame(() => bad.reportValidity());
        return;
      }
    }
    lock(true);
    try {
      const b = publish ? view : Object.fromEntries(new FormData(ref.current));
      if (!publish) {
        b.id = c.id;
        if (editing) b.revision = c.revision ?? 0;
        b.draft = draft;
        if (!b.name.trim()) throw Error("Informe o nome da faixa para salvar.");
        for (const k of ["start", "due", "pay"])
          b[k] = editing && b[k] === local(c[k]) ? c[k] : stamp(b[k]);
        for (const k of [
          "from",
          "to",
          "free",
          "slots",
          "rounds",
          "tolerance",
          "duration",
          "licenseDays",
        ])
          b[k] = +(b[k] ?? 0);
        for (const k of ["budget", "rate", "cap", "base"])
          b[k] = Math.round(100 * (b[k] ?? 0));
        b.unlimited = unlimited;
        if (unlimited) b.slots = b.budget = null;
        b.share = percent ? Math.round(100 * Number(b.share)) : 0;
        if (!fixed) b.base = 0;
        if (!cpm) {
          b.rate = 0;
          b.free = 0;
        }
        if (!percent) b.attribution = "";
        if (!cpm && !percent) b.cap = b.base;
        if (
          (percent &&
            (!(b.share > 0 && b.share <= 10000) || !b.attribution.trim())) ||
          (cpm && !(b.rate > 0)) ||
          (fixed && !(b.base > 0))
        )
          throw Error("Confira os valores e as regras do modelo de cachê.");
        if ((cpm || percent) && b.cap <= b.base)
          throw Error("O teto precisa superar a parcela fixa.");
        if (!draft) {
          if (!b.licensed) {
            move(3);
            throw Error("Confirme a autorização de uso da música.");
          }
          if (!unlimited && (b.slots < occupied || b.budget < reserved)) {
            move(2);
            throw Error(
              "Mantenha ao menos " +
                occupied +
                " vagas e " +
                money(reserved) +
                " já reservados.",
            );
          }
          if (!(b.start < b.due && b.due <= b.pay && b.due > Date.now()))
            throw Error(
              "Confira o início, o prazo de entrega e a data de pagamento.",
            );
          if (
            !b.cap ||
            b.cap < b.base ||
            (!unlimited && (!b.slots || b.cap > b.budget))
          )
            throw Error("Confira as vagas, o cachê e o orçamento disponível.");
          if (b.type === "UGC" && b.rate)
            throw Error("Para UGC sem postagem, escolha um modelo sem CPM.");
          if (!/^https:\/\//.test(b.official))
            throw Error("Use um link oficial com HTTPS.");
          if (b.to <= b.from)
            throw Error("O fim do trecho precisa vir depois do início.");
        }
        for (const k of ["audio", "cover"]) {
          if (b[k]?.size) {
            if (!b[k].type.startsWith(k === "audio" ? "audio/" : "image/")) {
              move(0);
              throw Error("Confira os arquivos de áudio e capa.");
            }
            const url = await upload(b[k], progress);
            b[k] = url;
            field(k).value = "";
            if (k === "audio") setAudio(url);
            else setCover(url);
          } else b[k] = k === "audio" ? audio : cover;
        }
        if (!draft) {
          if (!b.audio) throw Error("Selecione a música da campanha.");
          const duration = await new Promise((resolve, reject) => {
            const a = new Audio(b.audio);
            a.onloadedmetadata = () => resolve(a.duration);
            a.onerror = () => reject(Error("Não foi possível ler o áudio."));
          });
          if (b.to > duration) {
            move(0);
            throw Error("O trecho ultrapassa a duração da música.");
          }
          see(b);
          return;
        }
      }
      await act(
        editing ? "reviseCampaign" : "campaign",
        b,
        () => {
          const x = c.id
            ? D.campaigns.find((x) => x.id === c.id)
            : D.campaigns[0];
          if (artist && x?.artist !== artist) {
            artist = "";
            C = D.campaigns;
            I = D.items;
          }
          try {
            sessionStorage.removeItem(cacheKey);
          } catch {}
          if (!x) return go("/campanhas");
          go("/campanhas/" + x.id);
          if (!editing && !draft && !b.listed && art(x)?.verified)
            show("Convidar", { c: x });
        },
        editing
          ? "Campanha atualizada"
          : draft
            ? "Rascunho salvo"
            : !art(b)?.verified
              ? "Campanha salva. Aguardando verificação do artista."
              : b.listed
                ? "Campanha publicada"
                : "Campanha salva",
      );
    } catch (e) {
      toast(e.message);
    } finally {
      lock(false);
    }
  }
  const f = (name, title, type = "text", def, props = {}) => (
    <F
      {...{ name, title, type }}
      {...props}
      value={prices.current[name] ?? props.value ?? c[name] ?? def}
    />
  );
  const num = (n, t, d) =>
    f(n, t, "number", d, {
      value:
        n === "cap" && !c.rate && !c.share
          ? Math.max(d, (c.base || 0) / 100 + 100)
          : c[n] != null && (n === "budget" || c[n] > 0)
            ? c[n] / 100
            : d,
      step: ".01",
      min: 0.01,
      disabled: n === "budget" && unlimited,
    });
  return (
    <form
      className="composer"
      ref={ref}
      noValidate
      onInput={({ target }) => {
        if (
          ["base", "rate", "cap", "share", "free", "attribution"].includes(
            target.name,
          )
        )
          prices.current[target.name] = target.value;
        calculate();
        remember();
      }}
      onChange={(e) => {
        if (e.target.name === "audio") {
          field("licensed").checked = false;
          listen(
            e.target.files[0] ? URL.createObjectURL(e.target.files[0]) : "",
          );
          if (e.target.files[0]) {
            field("from").value = 0;
            field("to").value = 12;
          }
        }
        queueMicrotask(remember);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!view && step < 3) next();
        else save(false, !!view);
      }}
    >
      {editing && (step === 0 || view) && (
        <div className="revisionNotice">
          <b>
            {c.name} · {c.state}
          </b>
          <br />
          As mudanças valem para novos convites. Convites já enviados e acordos
          aceitos mantêm a música, o cachê e os prazos originais.
        </div>
      )}
      <div hidden={!!view}>
        <small role="status">
          Etapa {step + 1} de 5 · {saved || "Revise tudo antes de publicar."}
        </small>
        <div className="composeJump">
          {parts.map((name, i) => (
            <button
              type="button"
              key={name}
              aria-current={step === i ? "step" : undefined}
              onClick={() => jump(i)}
            >
              {i + 1}. {name}
            </button>
          ))}
        </div>
        <section hidden={step !== 0} className="composePart">
          <h3>
            <Music2 size={19} />
            Música
          </h3>
          {reuse(true)}
          <div className="pair">
            {D.solo || editing ? (
              <>
                <input
                  type="hidden"
                  name="artist"
                  defaultValue={editing ? c.artist : A[0].id}
                />
                <label>
                  Artista
                  <input readOnly value={editing ? art(c)?.name : A[0].name} />
                </label>
              </>
            ) : (
              <F
                name="artist"
                title="Artista"
                options={A.map((a) => [a.id, a.name])}
                value={c.artist || artist}
              />
            )}
            {f("owner", "Responsável", "text", D.user)}
          </div>
          <div className="pair">
            {f("name", "Nome da faixa")}
            {f("version", "Versão", "text", "Original")}
          </div>
          {demoRole && (
            <small>
              Na demo, os arquivos ficam neste navegador. Use MP3, WAV ou OGG
              para o áudio e JPG, PNG ou WebP para a capa.
            </small>
          )}
          <div className="pair" key={mediaKey}>
            <F
              name="audio"
              title={audio ? "Substituir áudio" : "Arquivo de áudio"}
              type="file"
              accept="audio/mpeg,audio/wav,audio/x-wav,audio/ogg"
              optional
            />
            <F
              name="cover"
              title={cover ? "Substituir capa" : "Capa (opcional)"}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              optional
            />
          </div>
          {cover && (
            <div className="line">
              <Cover c={{ cover, name: c.name }} />
              <small>Capa salva · substitua o arquivo acima para trocar.</small>
            </div>
          )}
          {step === 0 && !view && (
            <WaveEditor src={src || audio} field={field} save={remember} />
          )}
          {f(
            "official",
            "Link oficial da música ou referência autorizada",
            "url",
            demoRole ? "https://www.instagram.com/" : undefined,
            { placeholder: "https://" },
          )}
          <div className="pair">
            {f("from", "Início do trecho (s)", "number", 0)}
            {f("to", "Fim do trecho (s)", "number", 12)}
          </div>
        </section>
        <section hidden={step !== 1} className="composePart">
          <h3>
            <FileText size={19} />
            Briefing
          </h3>
          {reuse(false)}
          {f(
            "duration",
            "Duração desejada do vídeo (s)",
            "number",
            editing ? "" : 30,
            { optional: editing, min: 1, max: 3600 },
          )}
          <div className="uxOptions">
            {Object.entries(templates).map(([name, text]) => (
              <button
                type="button"
                key={name}
                onClick={() => {
                  field("rules").value = text;
                  remember();
                  field("rules").focus();
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <small>
            Selecione um modelo para substituir as instruções. Personalizado
            começa em branco.
          </small>
          <div className="pair">
            {f("goal", "Objetivo", "text", "Divulgar a faixa")}
            <F
              name="type"
              title="Formato por criador"
              options={["Reel", "TikTok", "UGC"]}
              value={c.type}
              onChange={(e) => setFormat(e.target.value)}
            />
          </div>
          {f(
            "rules",
            "O que o criador deve gravar?",
            "textarea",
            "Use #publi e o áudio oficial. Corte no refrão.",
            { rows: 4 },
          )}
          <div className="pair">
            {f("rounds", "Rodadas de ajustes", "number", 2)}
            {f("tolerance", "Tolerância do trecho (s)", "number", 1)}
          </div>
          <F
            name="preview"
            type="checkbox"
            optional
            title="Pedir uma prévia antes da publicação"
            defaultChecked={c.preview}
          />
        </section>
        <section hidden={step !== 2} className="composePart">
          <h3>
            <Wallet size={19} />
            Cachê e prazos
          </h3>
          <input type="hidden" name="model" value={mode} />
          <div
            className="payModes"
            role="group"
            aria-label="Modelo de remuneração"
          >
            {[
              "Fixo por vídeo",
              "Fixo + CPM",
              "Só CPM",
              "Porcentagem",
              "Fixo + porcentagem",
            ].map((m) => (
              <button
                type="button"
                key={m}
                aria-pressed={mode === m}
                disabled={format === "UGC" && m.includes("CPM")}
                onClick={() => {
                  choose(m);
                  queueMicrotask(remember);
                }}
              >
                {m}
              </button>
            ))}
          </div>
          {format === "UGC" && (
            <small>
              CPM exige postagem em Reel ou TikTok.{" "}
              {cpm && "Selecione outro modelo para continuar."}
            </small>
          )}
          <div className="pair payInputs">
            {fixed && (
              <React.Fragment key="base">
                {num("base", "Fixo por vídeo (R$)", 250)}
              </React.Fragment>
            )}
            {cpm && (
              <React.Fragment key="rate">
                {num("rate", "CPM (R$ por mil visualizações)", 10)}
                {f(
                  "free",
                  "Visualizações sem remuneração por CPM",
                  "number",
                  0,
                )}
              </React.Fragment>
            )}
            {percent && (
              <React.Fragment key="share">
                {f("share", "Percentual da receita (%)", "number", 10, {
                  value: c.share ? c.share / 100 : 10,
                  min: 0.01,
                  max: 100,
                  step: ".01",
                })}
              </React.Fragment>
            )}
            {(cpm || percent) && (
              <React.Fragment key="cap">
                {num("cap", "Teto total por vídeo (R$)", 450)}
              </React.Fragment>
            )}
          </div>
          {cpm && (
            <small>
              O CPM é calculado sobre as visualizações acima da franquia, com as
              métricas conferidas após 7 dias. Requer Reel ou TikTok.
            </small>
          )}
          {percent && (
            <>
              {f(
                "attribution",
                "Como a receita será atribuída e por quanto tempo?",
                "textarea",
                undefined,
                {
                  value:
                    c.attribution ||
                    "Vendas pelo cupom exclusivo do criador nos primeiros 7 dias, descontados os cancelamentos.",
                },
              )}
              <small>
                A equipe informa a receita e a fonte após a aprovação. A Louder
                calcula o cachê respeitando o teto.
              </small>
            </>
          )}
          <div className="payLimits">
            <b>Limites da campanha</b>
            <F
              type="checkbox"
              name="unlimited"
              optional
              title="Sem limite de orçamento e participantes"
              checked={unlimited}
              onChange={(e) => setUnlimited(e.target.checked)}
            />
            <div className="pair" hidden={unlimited}>
              {num("budget", "Orçamento total (R$)", 5000)}
              {f("slots", "Participantes", "number", 10, {
                min: 1,
                disabled: unlimited,
              })}
            </div>
          </div>
          <div className="composeQuote">
            {occupied > 0 && (
              <small>
                {occupied} vagas ocupadas · {money(reserved)} reservados
              </small>
            )}
            {unlimited ? (
              <>
                Você escolhe quem entra. Cada convite reserva{" "}
                {cpm || percent ? "até " : ""}
                <b>{money(costs.cap)}</b> por vídeo, sem teto de gasto total.
              </>
            ) : (
              <>
                {Math.max(0, costs.slots - occupied)}{" "}
                {occupied ? "vagas restantes" : "vagas"} × {money(costs.cap)} ·
                orçamento {money(costs.budget)}
                <br />
                Total máximo para todas as vagas <b>{money(costs.max || 0)}</b>
                {costs.max > costs.budget && (
                  <small>
                    O orçamento pode acabar antes de preencher as vagas.
                  </small>
                )}
              </>
            )}
          </div>
          <small>Horários de Brasília</small>
          <div className="composeDates">
            {["start", "due", "pay"].map((n, j) => (
              <F
                key={n}
                type="datetime-local"
                name={n}
                title={["Início", "Entrega até", "Pagamento até"][j]}
                value={local(c[n] || Date.now() + [0, 10, 30][j] * day)}
              />
            ))}
          </div>
        </section>
        <section hidden={step !== 3} className="composePart">
          <h3>
            <Megaphone size={19} />
            Quem pode participar?
          </h3>
          <div className="uxOptions">
            {["Somente convidados", "Campanha aberta"].map((x, i) => (
              <button
                type="button"
                key={x}
                aria-pressed={listed === !!i}
                onClick={() => {
                  setListed(!!i);
                  setTimeout(remember, 0);
                }}
              >
                {x}
                <small>
                  {i
                    ? "Exiba áudio, capa, briefing e cachê no marketplace. Você escolhe quem participa."
                    : "Apenas criadores que você convidar terão acesso."}
                </small>
              </button>
            ))}
          </div>
          {listed && <input type="hidden" name="listed" value="on" />}
          <h3>Direitos e publicação</h3>
          {f(
            "rights",
            "Canais, duração, edição, crédito e território",
            "textarea",
            "Uso orgânico no perfil combinado por 30 dias no Brasil. Sem edição, exclusividade ou mídia paga.",
          )}
          {f("licenseDays", "Licença de UGC (dias)", "number", 30)}
          {f(
            "cancel",
            "Cancelamento",
            "textarea",
            "Por acordo escrito entre as partes.",
          )}
          <F
            type="checkbox"
            name="licensed"
            title="Confirmo autorização da composição, gravação e sincronização para estes usos e territórios."
            optional
          />
        </section>
      </div>
      {view && (
        <section className="composePart">
          <small>
            Etapa 5 de 5 · Revisão ·{" "}
            {view.listed ? "Candidaturas abertas" : "Somente por convite"}
            {!art(view)?.verified &&
              " · Disponível após a verificação do artista"}
          </small>
          <h2>
            {art(view)?.name} · {view.name}
          </h2>
          <p>
            {view.unlimited ? "Sem limite de vagas" : view.slots + " vagas"} ·{" "}
            <Brand name={view.type} />
            {view.type} · {view.rate || view.share ? "Até " : ""}
            {money(view.cap)} por vídeo ·{" "}
            {view.unlimited
              ? "Sem teto de orçamento"
              : "Orçamento de " + money(view.budget)}
          </p>
          <p>
            {payLabel(view)} · Trecho de {view.from}s a {view.to}s<br />
            Início em {time(view.start)} · Entrega até {time(view.due)} ·
            Pagamento até {time(view.pay)}
          </p>
          {view.rate > 0 && (
            <p>
              Fixo de {money(view.base)} + {money(view.rate)} por mil views
              acima de {view.free}.
            </p>
          )}
          {editing && (
            <p>
              Modelo de cachê · {payLabel(c)} → {payLabel(view)}
              <br />
              Valor máximo por vídeo · {money(c.cap)} → {money(view.cap)}
            </p>
          )}
          <h3>Prévia para o criador</h3>
          <div className="uxLine">
            <Cover c={view} />
            <span>
              {view.name} · <Brand name={view.type} />
              {view.type}
              <small>
                {art(view)?.name} ·{" "}
                {view.unlimited ? "Sem limite de vagas" : view.slots + " vagas"}{" "}
                · até {date(view.due)}
              </small>
            </span>
            <b>
              {view.rate || view.share ? "Até " : ""}
              {money(view.cap)}
            </b>
          </div>
          <Player c={view} preview />
          <Terms c={view} />
        </section>
      )}
      <div className="composeActions">
        {percentSent != null && (
          <progress
            aria-label="Envio de arquivo"
            max="100"
            value={percentSent}
          />
        )}
        {step > 0 && !view && (
          <button type="button" onClick={() => jump(step - 1)}>
            Voltar
          </button>
        )}
        {view ? (
          <button type="button" disabled={busy} onClick={() => see(null)}>
            Editar informações
          </button>
        ) : editing ? (
          <button type="button" disabled={busy} onClick={() => show()}>
            Cancelar
          </button>
        ) : (
          <button disabled={busy} type="button" onClick={() => save(true)}>
            Salvar rascunho
          </button>
        )}
        <button disabled={busy} className="primary">
          {busy
            ? "Aguarde…"
            : view
              ? editing
                ? "Salvar alterações"
                : !art(view)?.verified
                  ? "Salvar campanha"
                  : view.listed
                    ? "Publicar campanha"
                    : "Salvar e convidar"
              : step < 3
                ? "Continuar"
                : "Revisar campanha"}
        </button>
      </div>
    </form>
  );
}
function DesignSystem() {
  let [selected, choose] = state("Componentes");
  return (
    <>
      <Title title="Sistema visual">
        <button className="outline" onClick={() => show("Busca")}>
          <Search />
          Busca global
        </button>
      </Title>
      <Tabs tabs={["Componentes", "Tipografia", "Cores", "Movimento"]} />
      <div className="spec">
        {q.aba === "Tipografia" ? (
          <section className="card">
            <small>Inter variável · 36 / 39,6 · 600</small>
            <h1>Olá, Rafael!</h1>
            <small>18 / 24,75 · 560</small>
            <h2>Campanhas em andamento</h2>
            <small>15 / 20 · 500</small>
            <div className="tabs">
              <button className="on">Visão geral</button>
            </div>
            <small>14 / 20 · 400 e 500</small>
            <nav>
              <button>
                <House />
                Início
              </button>
              <button className="selected">
                <Inbox />
                Entregas
              </button>
            </nav>
          </section>
        ) : q.aba === "Cores" ? (
          <section className="card swatches">
            {[
              ["Fundo", "#F6F6F6"],
              ["Lateral", "#FAFAFA"],
              ["Superfície", "#FFFFFF"],
              ["Borda", "#E8E8E8"],
              ["Texto", "#171717"],
              ["Apoio", "#666666"],
              ["Ação principal", "#121212"],
              ["Link", "#2155E5"],
            ].map(([k, v]) => (
              <div key={v}>
                <span style={{ background: v }} />
                <b>{k}</b>
                <small>{v}</small>
              </div>
            ))}
          </section>
        ) : q.aba === "Movimento" ? (
          <section className="card">
            <h2>Controles · 150 ms</h2>
            <p>
              Curva cubic-bezier(0, 0, .2, 1). Teste com o mouse, Tab, Enter e
              Escape. A preferência de movimento reduzido do dispositivo
              desativa as animações.
            </p>
            <div className="actions">
              <button className="primary" onClick={() => show("Busca")}>
                Abrir busca <Search />
              </button>
              <button
                className="outline"
                onClick={() => toast("Alterações salvas")}
              >
                Mostrar confirmação
              </button>
            </div>
            {I.length > 0 && (
              <button
                className="task"
                onClick={() =>
                  T
                    ? show("Entrega", I[0])
                    : go("/convite/" + D.org + "/" + I[0].id)
                }
              >
                Abrir entrega <ChevronRight />
              </button>
            )}
          </section>
        ) : (
          <div className="grid">
            <div className="stack">
              <section className="card">
                <h2>Ações e estados</h2>
                <div className="actions">
                  <New />
                  <button className="outline" onClick={() => go("/campanhas")}>
                    Campanhas
                  </button>
                  <button className="primary" disabled>
                    Indisponível
                  </button>
                </div>
                <div className="segments">
                  {["Componentes", "Exemplos"].map((t) => (
                    <button
                      key={t}
                      aria-pressed={selected === t}
                      onClick={() => choose(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {selected === "Componentes" ? (
                  <F
                    name="exemplo"
                    title="Nome da faixa"
                    placeholder="Digite para testar o foco"
                    optional
                  />
                ) : (
                  <CampaignRows list={C.slice(0, 2)} />
                )}
              </section>
              {T && <Tasks />}
            </div>
            <div className="stack side">
              <OverviewCards
                jobs={I.filter(active)}
                count={C.filter((c) => c.state === "Aberta").length}
              />
              <Performance list={I.filter(active)} />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
function coverUrl(c) {
  return typeof c.cover === "number" ? "/w" + c.cover + ".jpg" : c.cover;
}
function Backdrop({ c }) {
  return c.cover ? (
    <img className={"backdrop cover" + c.cover} src={coverUrl(c)} alt="" />
  ) : (
    <AudioLines className="fallback" />
  );
}
function Spotlight({ list }) {
  let [index, change] = state(0),
    c = list[index % list.length];
  return (
    <section className="spot" aria-label="Campanhas em destaque">
      <Backdrop key={c.id} c={c} />
      <div className="between">
        <div className="now">
          <Radio size={16} />
          Em destaque
        </div>
        {list.length > 1 && (
          <div className="arrows">
            <button
              aria-label="Campanha anterior"
              onClick={() => change((index + list.length - 1) % list.length)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Próxima campanha"
              onClick={() => change((index + 1) % list.length)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      <div className="track" key={c.id + "title"}>
        <button
          data-origin={"home" + c.id}
          onClick={() => go("/campanhas/" + c.id)}
        >
          <h2>{c.name}</h2>
          <ArrowUpRight />
        </button>
        <span>{art(c).name}</span>
      </div>
      {c.audio && <Player key={c.id + "player"} c={c} mini />}
    </section>
  );
}
function Planner({ embedded }) {
  let entries = I.filter(live)
    .flatMap((i) => {
      let c = camp(i),
        add = (at, label) => ({ at, label, i });
      if (!active(i))
        return [
          add(i.expires, i.state === "Convite" ? "Responder convite" : i.state),
        ];
      return [
        !checked(i) &&
          add(
            i.due,
            review(i)
              ? "Revisão"
              : i.status === "Ajuste"
                ? "Ajustar vídeo"
                : "Entrega",
          ),
        pending(i) &&
          add(
            i.published + 8 * day,
            i.reading ? "Conferir captura" : "Enviar resultados após 7 dias",
          ),
        !i.received &&
          add(
            c.pay,
            reported(i)
              ? T
                ? "Aguardando confirmação"
                : "Confirmar recebimento"
              : "Acerto externo",
          ),
      ].filter(Boolean);
    })
    .sort((a, b) => a.at - b.at);
  let groups = Object.groupBy(entries, (x) =>
    x.at < Date.now() ? "Em atraso" : local(x.at).slice(0, 10),
  );
  return (
    <div className="agenda">
      {!embedded && (
        <Title title="Agenda">
          <New />
        </Title>
      )}
      {!entries.length && (
        <Empty>
          Sem compromissos.{" "}
          <button className="blue" onClick={() => go("/campanhas")}>
            Ver campanhas
          </button>
        </Empty>
      )}
      {Object.entries(groups).map(([key, rows]) => (
        <section key={key}>
          <h2>
            {key === "Em atraso"
              ? key
              : date(rows[0].at, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
            <em>{rows.length}</em>
          </h2>
          <div className="card rows">
            {rows.map(({ i, at, label }) => (
              <button
                key={i.id + label}
                className="entry line"
                onClick={() =>
                  T ? show("Entrega", i) : go("/convite/" + D.org + "/" + i.id)
                }
              >
                <Avatar p={i} />
                <div className="grow">
                  <b>{label}</b>
                  <small>
                    {camp(i).name} · {i.handle}
                  </small>
                </div>
                <small>{time(at)}</small>
                <ChevronRight />
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
function Poster({ c }) {
  return (
    <div className="poster">
      <Backdrop c={c} />
      <span className="format">
        <Brand name={c.type} />
        {c.type}
      </span>
      <div className="caption">
        <h2>{c.name}</h2>
        {art(c).name}
        <strong>
          {c.rate || c.share ? "Até " : ""}
          {money(c.cap)}
        </strong>
        <small>
          <Brand name={c.type} />
          {c.type} · Até {date(c.due)}
        </small>
      </div>
    </div>
  );
}
function normal(s) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}
function Catalog({ list }) {
  const [expanded, toggle] = state(
      !!q.busca || !!q.rede || !!q.modelo || !!q.ate || !!q.genero,
    ),
    [saved, save] = state(() =>
      JSON.parse(localStorage.getItem("saved:" + D.org + D.email) || "[]"),
    );
  let view = q.view || (T ? "browse" : "listen"),
    update = (patch, replace = true) => {
      let params = new URLSearchParams({ ...q, ...patch });
      history[replace ? "replaceState" : "pushState"](
        history.state,
        "",
        "?" + params,
      );
      draw();
    };
  let filtered = list.filter(
    (c) =>
      (!q.busca ||
        normal(c.name + " " + art(c).name).includes(normal(q.busca))) &&
      (!q.rede || q.rede === c.type) &&
      (!q.genero || q.genero === art(c).genre) &&
      (!q.modelo || payLabel(c) === q.modelo) &&
      (!q.ate || local(c.due).slice(0, 10) <= q.ate) &&
      (!q.salvos || saved.includes(c.id)),
  );
  let focus = filtered.find((c) => c.id === q.faixa) || filtered[0],
    idx = filtered.indexOf(focus);
  function cycle(offset) {
    if (focus)
      update({
        faixa: filtered[(idx + filtered.length + offset) % filtered.length].id,
      });
  }
  function mark(c) {
    let next = saved.includes(c.id)
      ? saved.filter((id) => id !== c.id)
      : [...saved, c.id];
    save(next);
    localStorage.setItem("saved:" + D.org + D.email, JSON.stringify(next));
  }
  function bookmark(c) {
    return (
      <button
        className="save"
        aria-label="Salvar campanha"
        aria-pressed={saved.includes(c.id)}
        onClick={() => mark(c)}
      >
        <Bookmark fill={saved.includes(c.id) ? "currentColor" : "none"} />
      </button>
    );
  }
  function openIt(c) {
    go("/campanhas/" + c.id);
  }
  return (
    <>
      {view !== "list" && (
        <div className="tabs catalogTabs">
          {[
            ["listen", Layers, T ? "Ouvir faixas" : "Para você"],
            ["browse", LayoutGrid, T ? "Gerenciar" : "Explorar"],
          ].map(([key, Icon, label]) => (
            <button
              key={key}
              className={view === key ? "on" : ""}
              onClick={() => update({ view: key }, false)}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="catalogTools">
        <span className="catalogCount">
          {filtered.length} {filtered.length === 1 ? "campanha" : "campanhas"}
        </span>
        <button
          className="outline moreOptions"
          aria-label="Opções do catálogo"
          popoverTarget="catalogMenu"
          aria-pressed={!!q.salvos}
        >
          <Ellipsis />
        </button>
        <div id="catalogMenu" popover="auto">
          <button
            onClick={(e) => {
              e.currentTarget.parentElement.hidePopover();
              update({ salvos: q.salvos ? "" : "1" });
            }}
          >
            <Bookmark size={16} />
            {q.salvos ? "Todas as campanhas" : "Apenas salvas"}
          </button>
          <button onClick={() => go("/campanhas?view=list")}>
            <RowsIcon size={16} />
            Minhas campanhas
          </button>
        </div>
        <button
          className="outline"
          aria-expanded={expanded}
          onClick={() => toggle(!expanded)}
        >
          <SlidersHorizontal />
          Filtros
        </button>
      </div>
      {expanded && (
        <div className="card facets">
          <input
            placeholder="Buscar artista ou faixa"
            aria-label="Buscar artista ou faixa"
            value={q.busca || ""}
            onChange={(e) => update({ busca: e.target.value })}
          />
          {[
            ["rede", "Formato", ["Reel", "TikTok", "UGC"]],
            [
              "modelo",
              "Cachê",
              [
                "Fixo por vídeo",
                "Fixo + CPM",
                "Só CPM",
                "Porcentagem",
                "Fixo + porcentagem",
              ],
            ],
            [
              "genero",
              "Gênero",
              [...new Set(list.map((c) => art(c).genre).filter(Boolean))],
            ],
          ].map(
            ([key, t, opts]) =>
              !!opts.length && (
                <div key={key} className="facetGroup">
                  <b>{t}</b>
                  {opts.map((o) => (
                    <button
                      key={o}
                      aria-pressed={q[key] === o}
                      onClick={() => update({ [key]: o === q[key] ? "" : o })}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              ),
          )}
          <label>
            Prazo até
            <Calendar
              type="date"
              value={q.ate || ""}
              onChange={(e) => update({ ate: e.target.value })}
            />
          </label>
          <span>{filtered.length} resultado(s)</span>
          <button
            className="blue"
            onClick={() => go("/campanhas?view=" + view)}
          >
            Limpar filtros
          </button>
        </div>
      )}
      {!focus ? (
        <Empty>
          <Megaphone size={40} />
          <b>Nenhuma campanha disponível</b>
          <small>Confira os filtros ou selecione outra aba.</small>
          <button
            className="blue"
            onClick={() => {
              toggle(false);
              go("/campanhas?view=" + view);
            }}
          >
            Limpar filtros
          </button>
        </Empty>
      ) : view === "list" ? (
        <CampaignRows list={filtered} />
      ) : view === "listen" ? (
        <div
          tabIndex={0}
          className="listen"
          onKeyDown={(e) => {
            if (e.target.tagName === "INPUT") return;
            if (e.key === "ArrowLeft") cycle(1);
            if (e.key === "ArrowRight") openIt(focus);
          }}
        >
          <div>
            <Poster key={focus.id} c={focus} />
            <div className="transport">
              <button
                title="Desfazer"
                disabled={filtered.length === 1}
                onClick={() => cycle(-1)}
              >
                <Undo2 />
                Desfazer
              </button>
              <button disabled={filtered.length === 1} onClick={() => cycle(1)}>
                <SkipForward />
                Pular
              </button>
              {bookmark(focus)}
            </div>
          </div>
          <div className="card">
            <div className="line">
              <Avatar p={art(focus)} size={40} />
              <div>
                <b>{art(focus).name}</b>
                <small>
                  {focus.type.toUpperCase()} · {idx + 1} de {filtered.length}
                </small>
              </div>
            </div>
            <p>{focus.rules}</p>
            <strong>
              {focus.rate || focus.share ? "Até " : ""}
              {money(focus.cap)}
            </strong>
            <div className="detailRows">
              {[
                ["Faixa", focus.name],
                ["Formato", focus.type],
                ["Prazo", date(focus.due)],
                ["Objetivo", focus.goal],
                ["Versão", focus.version],
              ].map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  {v}
                </div>
              ))}
            </div>
            {focus.audio && <Player key={focus.id} c={focus} />}
            <button
              data-origin={focus.id}
              className="primary"
              onClick={() => openIt(focus)}
            >
              Ver briefing <ArrowRight />
            </button>
            <details className="termsDetails">
              <summary>Condições da campanha</summary>
              <Terms c={focus} />
            </details>
          </div>
        </div>
      ) : (
        <>
          <div className="gallery">
            {filtered.map((c) => (
              <section key={c.id}>
                <button
                  className="tile"
                  data-origin={c.id}
                  onClick={() => openIt(c)}
                >
                  <Poster c={c} />
                  <div className="tileInfo">
                    <div className="line">
                      <Avatar p={art(c)} size={24} />
                      <div>
                        <b>{c.name}</b>
                        <small>{art(c).name}</small>
                      </div>
                    </div>
                    <p>{c.rules || c.goal || c.version}</p>
                  </div>
                  <div className="between">
                    <b>
                      {c.rate || c.share ? "Até " : ""}
                      {money(c.cap)} por <Brand name={c.type} />
                      {c.type}
                    </b>
                    <small>
                      {c.state === "Rascunho" ? c.state : "Até " + date(c.due)}
                    </small>
                  </div>
                </button>
                <EditCampaignButton c={c} compact />
                {bookmark(c)}
                {T && (
                  <button
                    className="options"
                    aria-label={"Opções de " + c.name}
                    onClick={() => show("Ações da campanha", c)}
                  >
                    <Ellipsis />
                  </button>
                )}
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
function SearchUI() {
  let [v, set] = state(""),
    [idx, pick] = state(0);
  const actions = [
    ...nav
      .filter(([path]) => T || path !== "rede")
      .map(([path, name, Icon]) => [
        "Navegação",
        name,
        Icon,
        () => go("/" + path),
      ]),
    ...(T
      ? [
          ...(D.solo
            ? []
            : [
                [
                  "Ações",
                  "Cadastrar artista",
                  MicVocal,
                  () => show("Cadastrar artista"),
                ],
              ]),
          [
            "Ações",
            "Nova campanha",
            Plus,
            () => show(A.length ? "Nova campanha" : "Cadastrar artista"),
          ],
          [
            "Ações",
            "Adicionar contato",
            Users,
            () => show("Adicionar contato"),
          ],
        ]
      : []),
    ...C.map((c) => [
      "Campanhas",
      c.name + " · " + art(c).name,
      Music2,
      () => go("/campanhas/" + c.id),
    ]),
    ...A.map((a) => [
      "Artistas",
      a.name,
      MicVocal,
      () => {
        artist = a.id;
        refresh().then(() => go("/"));
      },
    ]),
    ...D.contacts.map((p) => [
      "Minha rede",
      p.name + " " + p.handle,
      UserRound,
      () => show("Contato", p),
    ]),
    [
      "Navegação",
      "Minhas campanhas",
      Megaphone,
      () => go("/campanhas?view=list"),
    ],
    ...(!T
      ? [["Configurações", "Dados de recebimento · Pix", Wallet, openPix]]
      : []),
    ["Configurações", "Dados de acesso", Settings, () => go("/configuracoes")],
    ["Configurações", "Meu perfil", UserRound, () => go("/perfil")],
    ["Configurações", "Ajuda e suporte", CircleHelp, () => show("Ajuda")],
  ].filter(([, name]) => normal(name).includes(normal(v)));
  effect(() => {
    document
      .querySelector(".palette .chosen")
      ?.scrollIntoView({ block: "nearest" });
  }, [idx]);
  return (
    <>
      <label className="query">
        <Search />
        <input
          autoFocus
          placeholder="Buscar pessoas, páginas e ações"
          value={v}
          onChange={(e) => {
            pick(0);
            set(e.target.value);
          }}
          onKeyDown={(e) => {
            if (!actions.length) return;
            if (["ArrowUp", "ArrowDown"].includes(e.key)) {
              e.preventDefault();
              pick(
                (idx + actions.length + (e.key === "ArrowUp" ? -1 : 1)) %
                  actions.length,
              );
            }
            if (e.key === "Enter") actions[idx][3]();
          }}
        />
        <button title="Fechar busca" onClick={() => show()}>
          <X />
        </button>
      </label>
      <div className="matches">
        {actions.map(([group, name, Icon, run], j) => (
          <React.Fragment key={j}>
            {actions[j - 1]?.[0] !== group && <small>{group}</small>}
            <button
              className={idx === j ? "chosen" : ""}
              onMouseMove={() => pick(j)}
              onClick={run}
            >
              <Icon />
              {name}
              {idx === j && <CornerDownLeft size={15} />}
            </button>
          </React.Fragment>
        ))}
        {!actions.length && <Empty>Nenhum resultado para esta busca.</Empty>}
      </div>
    </>
  );
}
const openPix = () => go("/configuracoes?aba=pix");
function PixSettings() {
  const [pix, setPix] = state(undefined),
    [error, fail] = state(""),
    [edit, editing] = state(false),
    [showKey, reveal] = state(false),
    [type, select] = state("Chave aleatória"),
    [remove, removing] = state(false);
  async function load() {
    fail("");
    try {
      setPix((await api("pix", { action: "mine" })).pix);
    } catch {
      fail("Não foi possível consultar seus dados.");
    }
  }
  effect(() => {
    load();
  }, []);
  async function save(b) {
    const body = remove
      ? { action: "remove" }
      : {
          action: "save",
          holder: b.holder,
          type,
          key: normalizePix(type, b.pixKey),
        };
    const result = await api("pix", {
      ...body,
      confirm: !!b.consent,
      version: pix?.updated ?? null,
    });
    setPix(result.pix);
    editing(false);
    removing(false);
    reveal(false);
    toast(result.pix ? "Dados de recebimento salvos" : "Chave Pix removida");
  }
  const setup = edit || pix === null;
  return (
    <div className="preferences pixPrefs">
      <button onClick={() => go("/configuracoes")}>
        <ArrowLeft size={16} /> Configurações
      </button>
      <Title title="Dados de recebimento" />
      <p className="lead">
        A equipe de cada campanha pode consultar seu Pix depois que você aceitar
        a parceria e até você confirmar o recebimento. A chave não aparece no
        seu perfil público.
      </p>
      <section className="card pixPanel">
        <h3>
          <Wallet size={19} /> Pix
        </h3>
        {D.demo && (
          <small className="pixTip">
            Demonstração · use dados fictícios. Eles ficam nesta sessão do
            navegador.
          </small>
        )}
        {error ? (
          <button className="outline" onClick={load}>
            {error} Tentar novamente
          </button>
        ) : pix === undefined ? (
          <span role="status">Carregando…</span>
        ) : remove ? (
          <Form submit={save}>
            <b>Remover chave Pix?</b>
            <small>
              As equipes vão perder acesso à chave no Louder. Isso não apaga
              cópias já feitas nem altera os pagamentos.
            </small>
            <F
              type="checkbox"
              name="consent"
              title="Quero remover meus dados de recebimento."
            />
            <div className="actions">
              <button
                className="outline"
                type="button"
                onClick={() => removing(false)}
              >
                Cancelar
              </button>
              <button className="primary">Confirmar remoção</button>
            </div>
          </Form>
        ) : setup ? (
          <Form submit={save} key={"form-" + (pix?.updated || 0)}>
            <F
              name="holder"
              title="Nome do titular ou razão social"
              placeholder="Como aparece no banco"
              value={pix?.holder || ""}
              maxLength={100}
              minLength={2}
              autoComplete="off"
            />
            <F
              name="pixType"
              title="Tipo de chave"
              options={Object.keys(pixHints)}
              value={type}
              onChange={(e) => select(e.target.value)}
            />
            <F
              key={type}
              name="pixKey"
              title="Chave Pix"
              placeholder={pixHints[type]}
              value={pix?.type === type ? pix.key : ""}
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="none"
              maxLength={100}
              inputMode={
                type === "E-mail"
                  ? "email"
                  : type === "Celular"
                    ? "tel"
                    : type === "CPF" || type === "CNPJ"
                      ? "numeric"
                      : "text"
              }
            />
            <small>
              Para evitar compartilhar CPF, telefone ou e-mail, use uma chave
              aleatória criada no app do seu banco.
            </small>
            <F
              type="checkbox"
              name="consent"
              title="Conferi os dados e autorizo o compartilhamento com as equipes das minhas parcerias aceitas e ainda não quitadas."
            />
            <div className="actions">
              <button className="primary">Salvar dados de recebimento</button>
              {pix && (
                <button type="button" onClick={() => editing(false)}>
                  Cancelar
                </button>
              )}
            </div>
          </Form>
        ) : (
          <>
            <b>{pix.holder}</b>
            <div className="pixValue">
              <span>
                {pix.type} · {showKey ? pix.key : "••••" + pix.key.slice(-3)}
              </span>
              <button className="outline" onClick={() => reveal(!showKey)}>
                {showKey ? "Ocultar" : "Mostrar chave"}
              </button>
            </div>
            <small>Atualizado em {time(pix.updated)} · Brasília</small>
            <div className="actions">
              <button
                className="outline"
                onClick={() => {
                  select(pix.type);
                  editing(true);
                  reveal(false);
                }}
              >
                <Pencil size={15} />
                Editar Pix
              </button>
              <button
                onClick={() => {
                  removing(true);
                  reveal(false);
                }}
              >
                Remover chave
              </button>
            </div>
          </>
        )}
      </section>
      <small>
        O pagamento é feito fora do Louder. Confira seu extrato antes de
        confirmar o recebimento.
      </small>
    </div>
  );
}
function PixLookup({ i }) {
  const [pix, setPix] = state(undefined),
    [busy, wait] = state(false),
    [copied, mark] = state(false);
  effect(() => {
    if (!pix) return;
    const timer = setTimeout(() => setPix(undefined), 60000);
    return () => clearTimeout(timer);
  }, [pix]);
  async function lookup() {
    wait(true);
    mark(false);
    setPix(undefined);
    try {
      setPix((await api("pix", { action: "partner", id: i.id })).pix);
    } catch (e) {
      toast(e.message);
    } finally {
      wait(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(pix.key);
      mark(true);
    } catch {
      toast("Selecione a chave exibida para copiar.");
    }
  }
  return (
    <div className="pixPanel pixLookup">
      {pix ? (
        <>
          <b>Pix de {pix.holder}</b>
          <small>
            {pix.type} · atualizado em {time(pix.updated)}
          </small>
          <div className="pixValue">
            <span>{pix.key}</span>
            <button className="outline" onClick={copy}>
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? "Copiada" : "Copiar chave"}
            </button>
          </div>
          <small>
            Confira o titular no app do banco antes de pagar. A chave será
            ocultada em 1 minuto.
          </small>
          <button onClick={() => setPix(undefined)}>Ocultar chave</button>
        </>
      ) : (
        <>
          <button className="outline" disabled={busy} onClick={lookup}>
            <Wallet size={16} />
            {busy
              ? "Consultando…"
              : pix === null
                ? "Consultar novamente"
                : "Ver chave Pix"}
          </button>
          {pix === null && (
            <small role="status">
              O criador ainda não cadastrou o Pix. Peça pelo chat que ele
              preencha os dados de recebimento em Configurações.
            </small>
          )}
        </>
      )}
    </div>
  );
}
function AccountPage({ settings }) {
  if (settings && !T && q.aba === "pix") return <PixSettings key={D.email} />;
  if (settings)
    return (
      <div className="preferences">
        <Title title="Dados de acesso" />
        <p className="lead">
          Veja como você acessa a Louder e recebe avisos da conta.
        </p>
        <button className="setting" onClick={() => go("/preferencias")}>
          Estilos e redes sociais
          <ChevronRight />
        </button>
        {!T && (
          <button className="setting" onClick={openPix}>
            <div>
              <b>Dados de recebimento</b>
              <small>Cadastre ou altere sua chave Pix.</small>
            </div>
            <ChevronRight size={16} />
          </button>
        )}
        <h2>Acesso</h2>
        {[
          [
            "E-mail",
            "Usado para entrar e receber notificações.",
            D.email,
            () => show("Conta"),
          ],
          [
            "Perfil",
            "Dados e privacidade da conta.",
            D.profile?.name || D.user,
            () => show("Perfil"),
          ],
          [
            D.solo ? "Perfil artístico" : T ? "Escritório" : "Conta",
            D.owner
              ? D.role === "brand"
                ? "Marca"
                : D.solo
                  ? "Artista solo"
                  : "Produtor"
              : T
                ? "Gestor"
                : "Criador",
            D.name,
            () => show("Conta"),
          ],
        ].map(([t, d, v, run]) => (
          <button className="setting" key={t} onClick={run}>
            <div>
              <b>{t}</b>
              <small>{d}</small>
            </div>
            <span>{v}</span>
            <ChevronRight size={16} />
          </button>
        ))}
        {D.owner && !D.demo && D.role !== "brand" && A.length === 1 && (
          <button
            className="setting"
            onClick={() => act("soloMode", { solo: !D.solo }, () => {})}
          >
            <div>
              <b>
                {D.solo
                  ? "Gerenciar vários artistas"
                  : "Usar como artista solo"}
              </b>
              <small>Seu catálogo e suas campanhas serão mantidos.</small>
            </div>
            <ChevronRight />
          </button>
        )}
        <h2>Aplicativo</h2>

        <button className="setting" onClick={() => show("Ajuda")}>
          Ajuda
          <ChevronRight />
        </button>
      </div>
    );
  if (!T) return <CreatorPortfolio />;
  const links = [
    [AtSign, "Estilos e redes sociais", () => go("/preferencias")],
    [UserRound, "Perfil e privacidade", () => show("Perfil")],
    [AtSign, "Minha conta", () => show("Conta")],

    [Headset, "Ajuda", () => show("Ajuda")],
  ];
  return (
    <div className="identity">
      <Title title="Meu perfil" />
      <p className="lead">{D.name}</p>
      <div className="between">
        <div className="line">
          <Avatar p={D.profile || { name: D.user }} size={52} />
          <div>
            <h2>{D.profile?.name || D.user}</h2>
            <small>{D.email}</small>
          </div>
        </div>
        <button className="outline" onClick={() => show("Perfil")}>
          {T ? "Gerenciar" : "Editar"}
        </button>
      </div>
      <div className="summary">
        {[
          [C.length, "Campanhas"],
          [I.filter(active).length, "Entregas"],
          [fmt(stats(I).views), "Visualizações"],
        ].map(([n, t]) => (
          <button
            key={t}
            onClick={() =>
              go("/" + (t === "Visualizações" ? "resultados" : t.toLowerCase()))
            }
          >
            <h2>{n}</h2>
            <small>{t}</small>
          </button>
        ))}
      </div>
      {links.map(([Icon, t, run]) => (
        <button className="setting" key={t} onClick={run}>
          <Icon />
          {t}
          <ChevronRight />
        </button>
      ))}
    </div>
  );
}
function Help() {
  const [search, set] = state("");
  const entries = [
    [
      "Como criar uma campanha?",
      "Abra Nova campanha, selecione a música, o briefing e o cachê. Escolha entre receber candidaturas ou convidar diretamente. Revise antes de publicar. As propostas ficam em Campanhas → Candidaturas.",
    ],
    [
      "Como editar o briefing?",
      "Em Campanhas, toque em Editar no cartão ou abra a campanha e escolha Editar campanha. Em campanhas abertas e pausadas, as mudanças valem para novos convites. Para propor mudanças em um acordo aceito, abra a entrega do criador.",
    ],
    [
      "Como enviar uma entrega?",
      "Em Explorar, ouça a música e envie sua ideia. Em Parcerias, abra Convites e revise os termos. Envie o link ou o arquivo no prazo da campanha.",
    ],
    [
      "Como funcionam os cachês?",
      "Pague fora do Louder. Registre o método, a data e o comprovante ou referência. O valor fica em aberto até o criador confirmar.",
    ],
    [
      "Como funciona o acesso?",
      "Use o e-mail do convite para acessar uma proposta. Em Minha conta, você pode encerrar a sessão.",
    ],
  ];
  return (
    <>
      <input
        type="search"
        placeholder="Buscar na ajuda"
        value={search}
        onChange={(e) => set(e.target.value)}
      />
      {entries
        .filter((row) => normal(row.join(" ")).includes(normal(search)))
        .map(([t, a]) => (
          <details key={t}>
            <summary>{t}</summary>
            <p>{a}</p>
          </details>
        ))}
      <button className="blue" onClick={() => show("Perfil")}>
        Perfil e privacidade
      </button>
    </>
  );
}
function Modal() {
  let { type: t, data: x } = modal,
    ref = useRef();
  effect(() => {
    let d = ref.current;
    const origin = document.activeElement;
    d.showModal();
    d.scrollTop = 0;
    if (t === "Busca") d.querySelector("input")?.focus();
    return () => {
      d.close();
      origin?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={() => show()}
      onClick={(e) => {
        if (e.target === ref.current) show();
      }}
      aria-label={t}
      className={
        t === "Nova campanha" || t === "Editar campanha"
          ? "composerDialog"
          : t === "Ajuda"
            ? "drawer help"
            : t === "Entrega"
              ? "drawer"
              : t === "Busca"
                ? "palette"
                : ""
      }
    >
      <div className="inner">
        <div className="between">
          <h2>
            {t === "Nova campanha" && x?.state === "Rascunho"
              ? "Editar rascunho"
              : t}
          </h2>
          <button aria-label="Fechar" onClick={() => show()}>
            <X />
          </button>
        </div>
        {t === "Confirmar cancelamento" ? (
          <>
            <p>
              Os convites em aberto serão revogados. Esta ação encerra a
              campanha.
            </p>
            <button
              className="primary"
              onClick={() => act("phase", { id: x.id, phase: "Cancelada" })}
            >
              Cancelar campanha
            </button>
          </>
        ) : t === "Editar campanha" ? (
          <Builder c={x} editing />
        ) : t === "Ações da campanha" ? (
          <>
            <EditCampaignButton c={x} />
            <button
              className="outline"
              onClick={() => go("/campanhas/" + x.id)}
            >
              Ver briefing
            </button>
            {T && open(x) && (
              <button
                className="primary"
                onClick={() => show("Convidar", { c: x })}
              >
                Convidar criadores
              </button>
            )}
            <button
              className="outline"
              onClick={() => go("/campanhas/" + x.id + "?aba=Entregas")}
            >
              Ver entregas
            </button>
          </>
        ) : t === "Filtros" ? (
          <Form
            submit={(b) =>
              go(location.pathname + "?" + new URLSearchParams({ ...q, ...b }))
            }
          >
            <F
              name="rede"
              title="Formato"
              optional
              value={q.rede}
              options={[["", "Todos"], "Reel", "TikTok", "UGC"]}
            />
            <F
              type="date"
              name="ate"
              title="Prazo até"
              optional
              value={q.ate}
            />
            <div className="actions">
              <button className="primary">Aplicar</button>
              <button
                type="button"
                onClick={() =>
                  go(location.pathname + (q.aba ? "?aba=" + q.aba : ""))
                }
              >
                Limpar filtros
              </button>
            </div>
          </Form>
        ) : t === "Menu" ? (
          <Sidebar />
        ) : t === "Busca" ? (
          <SearchUI />
        ) : t === "Entrega" ? (
          <Item i={x} />
        ) : ["Faixa", "Modelo de briefing"].includes(t) ? (
          <LibraryEditor tracks={t === "Faixa"} x={x || {}} />
        ) : t === "Nova campanha" ? (
          <Builder c={x} />
        ) : t === "Convidar" ? (
          <Network invite={x} />
        ) : t === "Notificações" ? (
          <>
            <Alerts panel />
            {T && <Tasks />}
            <Links
              links={[
                ["Abrir agenda", "/agenda"],
                ["Mensagens", "/mensagens"],
              ]}
            />
          </>
        ) : t === "Contato" ? (
          <>
            <p>
              {x.name} · {x.email}
            </p>
            <button
              className="primary"
              onClick={() => show("Convidar", { ids: [x.id] })}
            >
              Convidar
            </button>
            <List
              list={I.filter((i) => i.email === x.email)}
              embedded
              kind="Criadores"
            />
          </>
        ) : t === "Cadastrar artista" ? (
          <Form submit={(b) => act("artist", b)}>
            <F name="name" title="Nome artístico" />
            <F name="url" title="Perfil oficial" type="url" />
            <Genres value={D.styles} />
            <button className="primary">Cadastrar artista</button>
          </Form>
        ) : t === "Adicionar contato" ? (
          <Form
            submit={(b) => {
              let p = D.contacts.find(
                (p) =>
                  p.handle === "@" + b.handle.replace(/^@/, "").toLowerCase() &&
                  p.type === b.type,
              );
              if (p) return show("Contato", p);
              return act("contact", b, () =>
                x ? show("Convidar", { c: x }) : show(),
              );
            }}
          >
            <F name="name" title="Nome" />
            <F name="handle" title="@ do perfil" />
            <F name="email" title="E-mail autorizado" type="email" />
            <F
              name="type"
              title="Rede e formato"
              options={["Reel", "TikTok", "UGC"]}
            />
            <button className="primary">Salvar contato</button>
          </Form>
        ) : t === "Situação" ? (
          ["Aberta", "Pausada", "Em apuração", "Encerrada", "Cancelada"]
            .filter(
              (v) =>
                v !== x.state &&
                (D.owner || !["Encerrada", "Cancelada"].includes(v)),
            )
            .map((v) => (
              <button
                key={v}
                className="outline"
                onClick={() =>
                  v === "Cancelada"
                    ? show("Confirmar cancelamento", x)
                    : act("phase", { id: x.id, phase: v })
                }
              >
                {v}
              </button>
            ))
        ) : t === "Denunciar" ? (
          <Form submit={(b) => act("report", { ...b, id: x.id, rev: x.rev })}>
            <F name="reason" title="Descreva o ocorrido" />
            <button className="primary">Registrar denúncia</button>
          </Form>
        ) : t === "Recusar convite" ? (
          <button
            className="primary"
            onClick={() =>
              act("decline", { id: x.id, rev: x.rev }, () => go("/"))
            }
          >
            Confirmar recusa
          </button>
        ) : t === "Ajuda" ? (
          <Help />
        ) : t === "Conta" ? (
          <>
            <p>
              {D.name} · {D.email}
            </p>
            {D.demo && !D.solo && (
              <>
                <small>Demonstração · Dados fictícios</small>
                {T ? (
                  <>
                    {D.contacts
                      .filter((p) =>
                        I.some((i) => i.email === p.email && live(i)),
                      )
                      .map((p) => (
                        <button
                          className="line"
                          key={p.id}
                          onClick={() =>
                            login({ action: "switch", org: D.org, id: p.id })
                          }
                        >
                          <Avatar p={p} />
                          {p.name} · Criador
                        </button>
                      ))}
                  </>
                ) : (
                  <button
                    className="primary"
                    onClick={() => login({ action: "switch", org: D.org })}
                  >
                    Voltar ao escritório
                  </button>
                )}
              </>
            )}
            <button
              className="outline"
              onClick={() => login({ action: "logout" }, "/entrar")}
            >
              {D.demo ? "Entrar com e-mail" : "Sair"}
            </button>
          </>
        ) : (
          <>
            <PhotoSettings />
            <button className="outline" onClick={() => show("Conta")}>
              Minha conta
            </button>

            <button onClick={() => go("/preferencias")}>
              Estilos e redes sociais
            </button>
            <button onClick={() => go("/configuracoes")}>Configurações</button>
            {nav.slice(4).map(
              ([p, n]) =>
                (T || p !== "rede") && (
                  <button key={p} onClick={() => go("/" + p)}>
                    {n}
                  </button>
                ),
            )}
            {D.owner && !D.demo && !D.solo && (
              <Form submit={(b) => act("member", b)}>
                <F type="email" name="email" title="E-mail do gestor" />
                <button className="primary">Convidar gestor</button>
              </Form>
            )}
            {!T && (
              <>
                <Form submit={(b) => act("profile", b)}>
                  <Genres value={D.styles} />
                  <Formats p={D.profile} />
                  <F
                    name="price"
                    type="number"
                    title="Cachê inicial público (R$, opcional)"
                    optional
                    step=".01"
                    value={D.profile?.price ? D.profile.price / 100 : ""}
                  />
                  <F
                    name="availability"
                    title="Novas parcerias"
                    options={[
                      ["open", "Disponível"],
                      ["closed", "Sem disponibilidade"],
                    ]}
                    value={
                      D.profile?.availableNow === false ? "closed" : "open"
                    }
                  />
                  <Networks
                    values={D.social}
                    creator
                    visible={D.profile?.visible}
                  />
                  <F title="Nome" name="name" value={D.profile?.name} />
                  <F
                    title="Cidade"
                    name="city"
                    value={D.profile?.city}
                    optional
                    maxLength={80}
                  />
                  <F
                    title="Sobre mim"
                    type="textarea"
                    name="bio"
                    value={D.profile?.bio}
                    optional
                    maxLength={350}
                    placeholder="Que tipo de conteúdo musical você cria?"
                  />
                  <F
                    title="Perfil principal (exibido nos convites)"
                    name="handle"
                    value={D.profile?.handle}
                  />
                  <F title="Rede" name="network" value={D.profile?.network} />
                  <F
                    title="Modalidade"
                    name="mode"
                    options={["Influencer", "UGC", "Ambas"]}
                    value={D.profile?.mode}
                  />
                  <F
                    name="portfolio"
                    optional
                    title="Portfólio"
                    type="url"
                    value={D.profile?.portfolio}
                  />
                  <F
                    name="adult"
                    type="checkbox"
                    title="Tenho 18 anos ou mais"
                  />
                  <button className="primary">Salvar perfil</button>
                </Form>
                <button onClick={() => act("block")}>
                  {D.blocked ? "Permitir" : "Bloquear"} novos convites
                </button>
              </>
            )}
          </>
        )}
        <div id="modalToast" role="alert" hidden />
      </div>
    </dialog>
  );
}
function ConfirmAccess({ token }) {
  const [err, showError] = state("");
  return (
    <div className="login authPanel">
      <Logo />
      <h2>Confirme seu e-mail</h2>
      <p>
        Digite o endereço que recebeu o link para concluir o acesso neste
        navegador.
      </p>
      <Form
        submit={async ({ email }) => {
          try {
            await api("login", { action: "link", email, token });
            localStorage.removeItem("louder.pending");
            location.replace("/app");
          } catch {
            showError("Confira o endereço. Se o link expirou, solicite outro.");
          }
        }}
      >
        <F
          name="email"
          type="email"
          title="E-mail"
          autoComplete="email"
          placeholder="nome@exemplo.com"
        />
        <button className="primary">Continuar</button>
      </Form>
      {err && <p role="alert">{err}</p>}
      <a className="authNote" href="/app">
        Solicitar novo acesso
      </a>
    </div>
  );
}
async function init() {
  if (demoRole === "onboarding") {
    D = { setup: true, demo: true };
    root.render(<Onboarding trial />);
    return;
  }
  if (demoRole) {
    const { enterDemo } = await import("./demo.mjs");
    enterDemo(demoRole);
    await refresh();
    draw();
    return;
  }
  const hash = new URLSearchParams(location.hash.slice(1));
  const token = hash.get("access_token");
  if (token || hash.has("error")) {
    history.replaceState({}, "", "/app/entrar");
    try {
      const pending = JSON.parse(
        localStorage.getItem("louder.pending") || "null",
      );
      if (token && !pending?.email) {
        root.render(<ConfirmAccess token={token} />);
        return;
      }
      if (!token) throw Error("Solicite um novo acesso neste navegador.");
      await api("login", {
        action: "link",
        email: pending.email,
        org: pending.org,
        id: pending.id,
        token,
      });
      localStorage.removeItem("louder.pending");
      const next = new URL(pending.path || "/app", location.origin);
      history.replaceState(
        {},
        "",
        next.origin === location.origin && next.pathname.includes("/convite/")
          ? next.pathname + next.search
          : "/app",
      );
    } catch {
      if (token) {
        root.render(<ConfirmAccess token={token} />);
        return;
      }
      setTimeout(
        () =>
          toast(
            "Link inválido ou expirado. Solicite outro acesso neste navegador.",
          ),
        500,
      );
    }
  }
  await refresh();
  if (
    D.guest &&
    D.autoDemo &&
    !location.pathname.endsWith("/entrar") &&
    !/^\/(app\/)?convite\//.test(location.pathname) &&
    !location.search.includes("org=")
  ) {
    await api("login", { action: "demo" });
    await refresh();
  }
  if (/^\/(app\/)?convite\//.test(location.pathname))
    try {
      preview = await api(
        "preview/" +
          location.pathname.split("/convite/")[1].split("/").join("/"),
      );
    } catch {
      preview = null;
    }
  draw();
}
init().catch(() => {
  D = { guest: true, unavailable: true };
  draw();
});
