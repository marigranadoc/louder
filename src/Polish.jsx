import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Music2,
  ImagePlus,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
  UploadCloud,
} from "lucide-react";
export function Brand({ name }) {
  const icon =
    name === "Instagram" || name === "Reel" ? (
      <g stroke="currentColor" fill="none" strokeWidth="2.1">
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.6" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="17.7" cy="6.5" r=".45" />
      </g>
    ) : name === "TikTok" ? (
      <path d="M13 2h3.7c.3 3.1 2.2 5 5.3 5.3V11a10 10 0 0 1-5.3-1.7v6.4a7 7 0 1 1-8-6.96v3.9a3.15 3.15 0 1 0 4.3 3Z" />
    ) : name === "YouTube" || name === "Shorts" ? (
      <path
        fillRule="evenodd"
        d="M1 12Q1 5 4 4.7a66 66 0 0 1 16 0Q23 5 23 12t-3 7.3a66 66 0 0 1-16 0Q1 19 1 12M10 8.4v7.2l6-3.6Z"
      />
    ) : null;
  return icon ? (
    <svg
      className="brandMark"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      {icon}
    </svg>
  ) : null;
}
export function Skeleton() {
  return (
    <div role="status" aria-label="Carregando" className="shimmer">
      <i />
      <i />
      <i />
    </div>
  );
}
function assign(input, file) {
  const data = new DataTransfer();
  data.items.add(file);
  input.files = data.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
export function Drop({ onChange, ...props }) {
  const [file, set] = useState(null),
    [url, show] = useState("");
  const input = useRef();
  const audio = props.accept?.includes("audio");
  useEffect(() => {
    if (!file) return;
    const src = URL.createObjectURL(file);
    show(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return (
    <span
      className="uploadZone"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const f = e.dataTransfer.files[0];
        if (f && !input.current.matches(":disabled")) assign(input.current, f);
      }}
    >
      {file?.type.startsWith("image/") ? (
        <img src={url || undefined} alt="Prévia" />
      ) : file?.type.startsWith("video/") ? (
        <video src={url || undefined} muted playsInline />
      ) : audio ? (
        <Music2 />
      ) : (
        <ImagePlus />
      )}
      <span>
        {file?.name || (audio ? "Escolher música" : "Escolher arquivo")}
      </span>
      <small>
        <UploadCloud size={15} />
        Arraste ou toque para selecionar
      </small>
      <input
        ref={input}
        type="file"
        {...props}
        onChange={(e) => {
          set(e.target.files[0]);
          onChange?.(e);
        }}
      />
    </span>
  );
}
export function Photo({ start = false, send, busy, exists }) {
  const [src, show] = useState(""),
    [photo, set] = useState(""),
    [error, warn] = useState(""),
    [crop, move] = useState([1, 50, 50]);
  const ref = useRef(),
    out = useRef(),
    canvas = useRef(),
    image = useRef(),
    dialog = useRef();
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  useEffect(() => {
    if (!src) return;
    dialog.current.showModal();
    return () => URL.revokeObjectURL(src);
  }, [src]);
  function paint() {
    const img = image.current;
    if (!img?.naturalWidth) return;
    const w = img.naturalWidth,
      h = img.naturalHeight,
      s = Math.min(w, h) / crop[0];
    canvas.current
      .getContext("2d")
      .drawImage(
        img,
        ((w - s) * crop[1]) / 100,
        ((h - s) * crop[2]) / 100,
        s,
        s,
        0,
        0,
        720,
        720,
      );
  }
  useEffect(() => {
    if (src) paint();
  }, [crop]);
  function confirm() {
    canvas.current.toBlob(
      (blob) => {
        if (!blob || !dialog.current?.open) return;
        const file = new File([blob], "perfil.jpg", { type: "image/jpeg" });
        if (start) {
          const dt = new DataTransfer();
          dt.items.add(file);
          out.current.files = dt.files;
          set(URL.createObjectURL(file));
        } else send(file);
        dialog.current.close();
      },
      "image/jpeg",
      0.93,
    );
  }
  return (
    <div className="photoControl">
      {start && <input hidden type="file" name="picture" ref={out} />}
      <input
        hidden
        ref={ref}
        type="file"
        aria-label="Arquivo da foto"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const file = e.target.files[0];
          e.target.value = "";
          if (!file) return;
          if (
            !/^image\/(jpeg|png|webp)$/.test(file.type) ||
            file.size > 3000000
          )
            return warn("Escolha JPG, PNG ou WebP de até 3 MB.");
          move([1, 50, 50]);
          warn("");
          show(URL.createObjectURL(file));
        }}
      />
      <button
        type="button"
        disabled={busy != null}
        className={start ? "photoChoose" : "outline"}
        onClick={() => ref.current.click()}
      >
        {start ? (
          <span>
            {photo ? <img alt="Prévia" src={photo} /> : <Camera size={22} />}
          </span>
        ) : (
          <Camera size={17} />
        )}
        <span>
          {busy != null
            ? busy + "%"
            : exists || photo
              ? "Trocar foto"
              : "Adicionar foto"}
          {start && <small>Opcional · JPG, PNG ou WebP até 3 MB</small>}
        </span>
      </button>
      {busy != null && <progress value={busy} max="100" />}
      {error && <small role="alert">{error}</small>}
      {src && (
        <dialog
          aria-label="Ajustar foto"
          ref={dialog}
          className="adjust"
          onClose={() => show("")}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <img
            ref={image}
            hidden
            src={src}
            alt=""
            onLoad={paint}
            onError={() => {
              warn("Imagem inválida.");
              dialog.current.close();
            }}
          />
          <strong>Ajustar foto</strong>
          <canvas width="720" height="720" ref={canvas} />
          {["Zoom", "Horizontal", "Vertical"].map((t, i) => (
            <label key={t}>
              {t}
              <input
                type="range"
                min={i ? 0 : 1}
                max={i ? 100 : 3}
                step={i ? 1 : 0.01}
                value={crop[i]}
                onChange={(e) =>
                  move(crop.map((v, j) => (i === j ? +e.target.value : v)))
                }
              />
            </label>
          ))}
          <div className="between">
            <button type="button" onClick={() => dialog.current.close()}>
              Cancelar
            </button>
            <button type="button" className="primary" onClick={confirm}>
              Usar foto
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
export function Calendar({ type, ...props }) {
  const input = useRef(),
    box = useRef();
  const [value, set] = useState(props.defaultValue || props.value || ""),
    [month, change] = useState(new Date()),
    [time, hour] = useState(""),
    [day, pick] = useState("");
  const [open, toggle] = useState(false);
  useEffect(() => {
    if (open) box.current.showModal();
  }, [open]);
  useEffect(() => {
    set(input.current.value);
  });
  const dt = type === "datetime-local",
    y = month.getFullYear(),
    m = month.getMonth(),
    pad = (n) => String(n).padStart(2, "0");
  function apply() {
    const el = input.current;
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set.call(el, day ? day + (dt ? "T" + time : "") : "");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    set(el.value);
    box.current.close();
  }
  return (
    <span className="calField">
      <input
        ref={input}
        type={type}
        {...props}
        onChange={(e) => {
          set(e.target.value);
          props.onChange?.(e);
        }}
      />
      <span className="dateText">
        {value
          ? value.slice(0, 10).split("-").reverse().join("/") +
            (dt ? " · " + value.slice(11, 16) : "")
          : dt
            ? "dd/mm/aaaa · hh:mm"
            : "dd/mm/aaaa"}
      </span>
      <button
        type="button"
        aria-label="Abrir calendário"
        onClick={() => {
          const v = input.current.value;
          change(v ? new Date(v.slice(0, 10) + "T12:00") : new Date());
          pick(v.slice(0, 10));
          hour(v.slice(11, 16) || "12:00");
          toggle(true);
        }}
      >
        <CalendarDays size={17} />
      </button>
      {open && (
        <dialog
          onClose={() => toggle(false)}
          onCancel={(e) => e.stopPropagation()}
          ref={box}
          className="adjust calendar"
          aria-label="Escolha a data"
          onKeyDown={(e) => e.stopPropagation()}
        >
          <span className="between">
            {[-1, 1].map((n) => (
              <React.Fragment key={n}>
                {n === 1 &&
                  month.toLocaleDateString("pt-BR", {
                    month: "long",
                    year: "numeric",
                  })}
                <button
                  type="button"
                  aria-label={n === 1 ? "Próximo mês" : "Mês anterior"}
                  onClick={() => change(new Date(y, m + n, 1))}
                >
                  {n === 1 ? <ChevronRight /> : <ChevronLeft />}
                </button>
              </React.Fragment>
            ))}
          </span>
          <span className="days">
            {["D", "S", "T", "Q", "Q", "S", "S"].map((v, i) => (
              <b key={i}>{v}</b>
            ))}
            {Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
              const date = y + "-" + pad(m + 1) + "-" + pad(i + 1);
              return (
                <button
                  key={date}
                  type="button"
                  disabled={date < props.min || date > props.max}
                  aria-pressed={day === date}
                  style={{
                    gridColumn: i ? undefined : new Date(y, m, 1).getDay() + 1,
                  }}
                  onClick={() => pick(date)}
                >
                  {i + 1}
                </button>
              );
            })}
          </span>
          {dt && (
            <input
              type="text"
              aria-label="Horário"
              inputMode="numeric"
              placeholder="hh:mm"
              value={time}
              onChange={(e) => {
                let digits = e.target.value.replace(/[^0-9]/g, "").slice(0, 4);
                hour(
                  digits.length > 2
                    ? digits.slice(0, 2) + ":" + digits.slice(2)
                    : digits,
                );
              }}
            />
          )}
          <span className="between">
            <button type="button" onClick={() => box.current.close()}>
              Cancelar
            </button>
            <button
              className="primary"
              type="button"
              disabled={!day || (dt && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))}
              onClick={apply}
            >
              Confirmar data
            </button>
          </span>
        </dialog>
      )}
    </span>
  );
}
