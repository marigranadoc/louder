import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Play, Pause, X, RefreshCw, Music2 } from "lucide-react";

let now = null,
  frame,
  deadline;
const listeners = new Set();
// Keep active object URLs alive across route changes until the dock releases them.
const released = new WeakSet();
function dispose(a) {
  if (a.src.startsWith("blob:")) URL.revokeObjectURL(a.src);
  a.removeAttribute("src");
}
function listen(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function update(value) {
  now = value;
  listeners.forEach((fn) => fn());
}
const snapshot = () => now;
function stop() {
  clearTimeout(deadline);
  cancelAnimationFrame(frame);
  const a = now?.a;
  if (a) {
    a.onseeked =
      a.onpause =
      a.onplaying =
      a.ontimeupdate =
      a.onended =
      a.onerror =
        null;
    a.pause();
    if (released.has(a)) dispose(a);
    update(null);
  }
}
function tick() {
  cancelAnimationFrame(frame);
  if (!now) return;
  const { a, c } = now;
  if (a.currentTime < c.from - 0.02 && !a.seeking && a.readyState >= 1) {
    a.pause();
    update({ ...now, playing: false, failed: true });
    return;
  }
  if (a.currentTime >= c.to || a.ended) {
    a.pause();
    a.currentTime = c.from;
    update({ ...now, playing: false, pos: c.from });
    return;
  }
  if (Math.abs(a.currentTime - now.pos) > 0.045)
    update({ ...now, pos: a.currentTime });
  if (!a.paused) frame = requestAnimationFrame(tick);
}
function toggle(track) {
  if (now?.id === track.id && !now.a.paused && !now.failed) {
    now.a.pause();
    return;
  }
  if (now?.id !== track.id || now.failed) {
    stop();
    const { a, c } = track;
    update({
      ...track,
      pos: track.pos ?? c.from,
      playing: false,
      failed: false,
    });
    a.onpause = () => {
      if (now?.a === a) {
        clearTimeout(deadline);
        update({ ...now, playing: false });
      }
    };
    function checkEnd() {
      clearTimeout(deadline);
      if (now?.a !== a || a.paused) return;
      if (a.currentTime >= c.to) {
        tick();
        return;
      }
      deadline = setTimeout(
        checkEnd,
        Math.max(10, 1000 * (c.to - a.currentTime)),
      );
    }
    a.onseeked = checkEnd;
    a.onplaying = () => {
      if (now?.a === a) {
        update({ ...now, playing: true });
        checkEnd();
        tick();
      }
    };
    a.ontimeupdate = a.onended = tick;
    a.onerror = () => {
      if (now?.a === a) update({ ...now, failed: true, playing: false });
    };
    if (a.error) a.load();
    a.currentTime = now.pos;
  }
  document.querySelectorAll("audio,video:not([muted])").forEach((media) => {
    if (!media.muted) media.pause();
  });
  const { a, c } = now;
  if (a.currentTime >= c.to || a.currentTime < c.from) a.currentTime = c.from;
  a.play().catch(() => {
    if (now?.a === a && a.paused)
      update({ ...now, failed: true, playing: false });
  });
}
function identity(c) {
  return JSON.stringify([c.org, c.id, c.audio, c.from, c.to]);
}
const clock = (t) =>
  new Date(Math.max(0, Math.floor(t)) * 1000).toISOString().slice(14, 19);
export function CoverButton({ c, children }) {
  const current = useSyncExternalStore(listen, snapshot);
  const playing = current?.id === identity(c) && current.playing;
  return (
    <button
      type="button"
      className="record"
      aria-label={(playing ? "Pausar " : "Reproduzir ") + c.name}
      onClick={(e) =>
        e.currentTarget
          .closest(".discoverCard")
          .querySelector(".player button")
          .click()
      }
    >
      {children}
      <span>{playing ? <Pause /> : <Play />}</span>
    </button>
  );
}
function Controls({
  track,
  mini,
  dock = false,
  ready = true,
  failed = false,
  action,
}) {
  const { c, wave, playing, pos } = track;
  const [cursor, seek] = useState(c.from);
  const at = now?.id === track.id ? pos : cursor;
  const label = failed
    ? "Tentar novamente"
    : !ready
      ? "Preparando"
      : playing
        ? "Pausar"
        : "Ouvir " + (c.to - c.from) + " s";
  return (
    <div
      className={
        "player listen" +
        (mini ? " compactPlayer" : "") +
        (playing ? " running" : "")
      }
    >
      <button
        type="button"
        disabled={!ready && !failed}
        title={label}
        aria-label={label + " " + c.name}
        onClick={() => action(cursor)}
      >
        {failed ? (
          <RefreshCw />
        ) : !ready ? (
          <span className="spinner" />
        ) : playing ? (
          <Pause />
        ) : (
          <Play />
        )}
        {!mini && <span className="readLabel">{label}</span>}
      </button>
      <div className="soundTrack">
        <svg viewBox="0 0 300 36" preserveAspectRatio="none" aria-hidden="true">
          {Array.from({ length: 75 }, (_, j) => {
            const h = wave?.[j] || 4;
            return (
              <rect
                key={j}
                x={j * 4}
                y={18 - h / 2}
                width="2.6"
                height={h}
                rx="1.3"
                fill={
                  j / 75 < (at - c.from) / (c.to - c.from)
                    ? "#f85f07"
                    : "currentColor"
                }
              />
            );
          })}
        </svg>
        <input
          aria-label="Posição do áudio"
          type="range"
          min={c.from}
          max={c.to}
          step=".1"
          value={at}
          onChange={(e) => {
            const t = +e.target.value;
            seek(t);
            if (now?.id === track.id) {
              now.a.currentTime = t;
              update({ ...now, pos: t });
            }
          }}
        />
      </div>
      <small>
        {failed ? (
          "Repetir"
        ) : (
          <>
            {(!mini || dock || playing) && clock(at - c.from) + " / "}
            {clock(c.to - c.from)}
          </>
        )}
      </small>
    </div>
  );
}
export function Stream({ c, mini, onReady, artist, report, preview }) {
  const id = identity(c);
  const current = useSyncExternalStore(listen, snapshot);
  const active = current?.id === id;
  const [wave, peaks] = useState([]);
  const [source, set] = useState(null),
    [retry, again] = useState(0);
  useEffect(() => {
    const a = new Audio();
    a.preload = "metadata";
    let disposed = false;
    const done = (ok) => {
      if (!disposed) {
        set({ a, id, ready: ok, failed: !ok });
        onReady?.(ok);
      }
    };
    const loaded = () =>
      done(Number.isFinite(a.duration) && a.duration >= c.to);
    const error = () => done(false);
    a.addEventListener("loadedmetadata", loaded);
    a.addEventListener("error", error);
    peaks([]);
    const abort = new AbortController();
    // Private uploads may be sent as a single response without byte ranges.
    // Use the same local bytes for precise seeking and waveform analysis.
    async function prepare() {
      const result = await fetch(c.audio, { signal: abort.signal });
      if (!result.ok) throw Error("Áudio indisponível");
      const file = await result.blob();
      if (disposed) return;
      a.src = URL.createObjectURL(file);
      drawAudio(file).catch(() => {});
    }
    async function drawAudio(file) {
      const context = new OfflineAudioContext(1, 1, 8000);
      const buffer = await context.decodeAudioData(await file.arrayBuffer());
      const samples = buffer
        .getChannelData(0)
        .subarray(c.from * buffer.sampleRate, c.to * buffer.sampleRate);
      let rms = Array.from({ length: 75 }, (_, j) => {
        let power = 0,
          a = Math.floor((samples.length * j) / 75),
          b = Math.floor((samples.length * (j + 1)) / 75);
        for (let n = a; n < b; n++) power += samples[n] * samples[n];
        return Math.sqrt(power / Math.max(b - a, 1));
      });
      const max = Math.max(...rms, 0.001);
      if (!abort.signal.aborted) peaks(rms.map((n) => 3 + (30 * n) / max));
    }
    prepare().catch(error);
    return () => {
      disposed = true;
      abort.abort();
      a.removeEventListener("loadedmetadata", loaded);
      a.removeEventListener("error", error);
      if (now?.a === a && preview) stop();
      if (now?.a !== a) dispose(a);
      else released.add(a);
    };
  }, [id, retry]);
  useEffect(() => {
    if (wave.length && now?.id === id) update({ ...now, wave });
  }, [wave]);
  const track = active ? current : { c, id, a: source?.a, wave, artist };
  return (
    <Controls
      key={id}
      track={track}
      mini={mini}
      ready={active || !!(source?.id === id && source.ready)}
      failed={active ? current.failed : source?.id === id && source.failed}
      action={(pos) => {
        if (!active && source.failed) {
          set(null);
          again(retry + 1);
          return;
        }
        if (!track.playing) report?.();
        toggle({ ...track, pos });
      }}
    />
  );
}
export function Dock({ Cover }) {
  const track = useSyncExternalStore(listen, snapshot);
  useEffect(() => {
    const quiet = (e) => {
      if (
        e.target instanceof HTMLMediaElement &&
        !e.target.muted &&
        now &&
        e.target !== now.a
      )
        now.a.pause();
    };
    document.addEventListener("play", quiet, true);
    return () => {
      document.removeEventListener("play", quiet, true);
      stop();
    };
  }, []);
  if (!track) return null;
  return (
    <section className="dock" aria-label="Player de música">
      <div className="playingTitle">
        <Cover c={track.c} />
        <div>
          <strong>{track.c.name}</strong>
          <small>{track.artist || "Trecho da campanha"}</small>
        </div>
        {track.playing ? (
          <span className="meters">
            <i />
            <i />
            <i />
            <i />
          </span>
        ) : (
          <Music2 size={16} />
        )}
      </div>
      <Controls
        track={track}
        dock
        mini
        failed={track.failed}
        action={() => toggle(track)}
      />
      <button type="button" aria-label="Fechar player" onClick={stop}>
        <X size={18} />
      </button>
    </section>
  );
}
