"use client";

import { useEffect, useId, useRef, useState } from "react";
import { turnstileSiteKey } from "@/lib/turnstile-key";
import { Arrow } from "./Arrow";
import { Turnstile, type TurnstileState } from "./Turnstile";

/**
 * Límites de los adjuntos (los mismos que comprueba app/api/encargo/route.ts). 4 MB entre todos:
 * en Netlify, una petición a una función puede llevar como mucho unos 4,5 MB de archivos.
 */
const MAX_FILES = 5;
const MAX_FILE_MB = 4;
const MAX_TOTAL_MB = 4;

/**
 * Las fotos grandes (las del móvil pesan 3-6 MB) se reducen en el navegador antes de enviarlas:
 * como mucho 1800 px de lado, en JPEG al 80 % (unos 300-700 KB cada una). Así caben 5 fotos en
 * los 4 MB y se ven bien de sobra como referencia. Los PDF y lo que el navegador no sepa abrir se
 * envían tal cual.
 */
async function shrinkImage(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 700 * 1024)
    return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas
      .getContext("2d")
      ?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) =>
      canvas.toBlob(ok, "image/jpeg", 0.8),
    );
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", {
      type: "image/jpeg",
    });
  } catch {
    return file;
  }
}

// Cada campo: el nombre (de marcador) y una línea debajo.
/** Alto de los campos de una línea: el mismo que «Adjuntos» (que lleva las miniaturas dentro). */
const LINE_H = "h-[27px]"; // miniaturas de 20 px + 6 de margen + la línea de 1 px
const FIELD =
  "block w-full rounded-none border-b border-current bg-transparent pb-[6px] outline-none placeholder:text-current";

/**
 * Formulario de encargos (Figma «encargos»): nombre, email, tipo de pieza, descripción y
 * adjuntos (fotos o PDF de referencia). Se envía a /api/encargo, que lo manda por correo
 * con los adjuntos (Studio → Páginas → Encargos).
 */
/**
 * Miniatura de un adjunto dentro de la línea de «Adjuntos» (15 × 20 px, en 3:4): la foto tal
 * cual o, si es un PDF, «PDF». La foto se enseña desde el propio archivo (una dirección temporal del
 * navegador, que se libera al quitarlo). Al pulsarla se quita; con el ratón encima se aclara, como
 * los demás enlaces y botones de la web.
 */
function Thumb({ file, onRemove }: { file: File; onRemove: () => void }) {
  const img = useRef<HTMLImageElement>(null);
  const isImage = file.type.startsWith("image/");
  useEffect(() => {
    if (!isImage) return;
    const url = URL.createObjectURL(file);
    if (img.current) img.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file, isImage]);
  return (
    <button
      type="button"
      aria-label={`Quitar ${file.name}`}
      title={`Quitar ${file.name}`}
      onClick={(e) => {
        e.preventDefault(); // dentro de la etiqueta: que no abra el selector de archivos
        onRemove();
      }}
      className="photo-bg relative block h-[20px] w-[15px] shrink-0 overflow-hidden transition-opacity duration-200 hover:opacity-50"
    >
      {isImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- foto local del navegador
        <img ref={img} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-[5px] leading-none">PDF</span>
      )}
    </button>
  );
}

export function EncargoForm({ types }: { types: string[] }) {
  const filesId = useId();
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");
  // Cada envío fallido pide una comprobación nueva a Turnstile (cada respuesta vale una vez).
  const [attempt, setAttempt] = useState(0);
  // Estado de la comprobación anti-robots: no se envía hasta que Cloudflare la ha hecho.
  const [check, setCheck] = useState<TurnstileState>(
    turnstileSiteKey ? "loading" : "ready",
  );
  // Se ha intentado enviar con algún campo mal: los que siguen mal, con la línea y el texto en rojo
  // (globals.css, .encargo-intentado). Sin los avisos del navegador (noValidate).
  // El último error fue de los adjuntos (demasiados o demasiado grandes): «Adjuntos» en rojo.
  const [filesBad, setFilesBad] = useState(false);
  const [tried, setTried] = useState(false);
  // Adjuntos elegidos (se van sumando cada vez que se eligen más; se pueden quitar uno a uno).
  const [files, setFiles] = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  // Momento en que se abrió el formulario: un robot lo envía en menos de un par de segundos.
  const openedAt = useRef(0);
  useEffect(() => {
    openedAt.current = Date.now();
  }, []);

  // Móvil: al enviarse, el formulario (largo) se cambia por el mensaje de gracias y la página sube
  // arriba del todo (el título, el texto y debajo el mensaje).
  const thanksRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state !== "sent" || !window.matchMedia("(max-width: 1023px)").matches)
      return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, [state]);

  if (state === "sent") {
    return (
      // Al tamaño de los títulos (13 px), en el móvil y en escritorio.
      <p ref={thanksRef} role="status" className="text-[13px]">
        Gracias, he recibido tu encargo.
        <br />
        Te contestaré en cuanto me sea posible.
      </p>
    );
  }

  // El aviso de error, debajo de «Enviar». Escritorio: fuera del formulario (absoluto: no lo alarga
  // ni mueve el bloque fijo a media pantalla). Móvil: dentro, en su sitio, para que empuje lo de debajo.
  const notes = state === "error" && (
    <p role="alert" className="text-[10px] text-[var(--error)] lg:absolute lg:inset-x-0 lg:top-full lg:mt-[20px]">
      {message}
    </p>
  );

  return (
    <form
      className={`relative grid gap-[20px] ${tried ? "encargo-intentado" : ""}`}
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (!e.currentTarget.checkValidity()) {
          // Los campos que faltan o están mal, en rojo (sin ningún aviso; el cursor, en el primero).
          setTried(true);
          if (state === "error") setState("idle");
          (
            e.currentTarget.querySelector(":invalid") as HTMLElement | null
          )?.focus();
          return;
        }
        if (check !== "ready") {
          setState("error");
          setMessage(
            check === "error"
              ? "No se ha podido hacer la comprobación anti-robots. Recarga la página."
              : "Un momento: estamos comprobando que no eres un robot.",
          );
          return;
        }
        setState("sending");
        setMessage("");
        setFilesBad(false);
        let filesProblem = false;
        try {
          const data = new FormData(e.currentTarget);
          const picked = files;
          data.delete("adjuntos");
          filesProblem = true;
          if (picked.length > MAX_FILES)
            throw new Error(`Puedes adjuntar hasta ${MAX_FILES} archivos.`);
          const ready = await Promise.all(picked.map(shrinkImage));
          if (ready.some((f) => f.size > MAX_FILE_MB * 1024 * 1024))
            throw new Error(
              `Cada archivo puede ocupar como mucho ${MAX_FILE_MB} MB.`,
            );
          if (
            ready.reduce((n, f) => n + f.size, 0) >
            MAX_TOTAL_MB * 1024 * 1024
          )
            throw new Error(
              `Entre todos, los archivos pueden ocupar como mucho ${MAX_TOTAL_MB} MB.`,
            );
          filesProblem = false;
          for (const f of ready) data.append("adjuntos", f, f.name);
          data.set("t", String(openedAt.current));
          const res = await fetch("/api/encargo", {
            method: "POST",
            body: data,
          });
          const body = (await res.json().catch(() => ({}))) as {
            message?: string;
          };
          if (!res.ok)
            throw new Error(body.message || "No se ha podido enviar.");
          setState("sent");
        } catch (err) {
          setAttempt((n) => n + 1);
          setState("error");
          setFilesBad(filesProblem);
          setMessage(
            err instanceof Error ? err.message : "No se ha podido enviar.",
          );
        }
      }}
    >
      {/* Campo trampa para robots: las personas no lo ven ni lo rellenan. */}
      <input
        type="text"
        name="web"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <input
        name="nombre"
        required
        autoComplete="name"
        placeholder="Nombre"
        aria-label="Nombre"
        className={`${FIELD} ${LINE_H}`}
      />
      <input
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="Email"
        aria-label="Email"
        className={`${FIELD} ${LINE_H}`}
      />

      <div className="relative">
        <select
          name="tipo"
          defaultValue=""
          required={types.length > 0}
          aria-label="Tipo de pieza"
          className={`${FIELD} ${LINE_H} cursor-pointer appearance-none pr-[20px]`}
        >
          <option value="" disabled>
            Tipo de pieza
          </option>
          {types.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        {/* Flecha fina a la derecha, centrada con el texto. */}
        <svg
          viewBox="0 0 10 6"
          width="10"
          height="6"
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-[7px]"
        >
          <path
            d="M.4.4 5 5 9.6.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.75"
          />
        </svg>
      </div>

      <div>
        {/* htmlFor: la línea abre el selector de archivos. Sin él, con miniaturas dentro, el navegador
            tomaba la primera miniatura (un botón) como el control de la etiqueta y al pulsar la línea
            la quitaba en vez de añadir más. */}
        <label
          htmlFor={filesId}
          className={`flex ${LINE_H} cursor-pointer items-center justify-between gap-[10px] border-b border-current pb-[6px] ${filesBad ? "text-[var(--error)]" : ""}`}
        >
          <span>Adjuntos</span>
          {/* Sin archivos, la pista; con archivos, sus miniaturas aquí mismo, en la línea. La línea
              tiene siempre el alto de las miniaturas (min-h), así el formulario no cambia al adjuntar. Pulsando en el resto de la línea se añaden más. */}
          {files.length === 0 ? (
            <span className="min-w-0 truncate opacity-40">Referencias, etc</span>
          ) : (
            <span className="flex shrink-0 items-center gap-[5px]">
              {files.length < MAX_FILES && <span className="mr-[5px] opacity-40">+ añadir</span>}
              {files.map((f, i) => (
                <Thumb
                  key={`${f.name}-${f.size}-${i}`}
                  file={f}
                  onRemove={() => {
                    setFiles((prev) => prev.filter((_, j) => j !== i));
                    setFilesBad(false);
                  }}
                />
              ))}
            </span>
          )}
          <input
            id={filesId}
            ref={fileRef}
            type="file"
            multiple
            accept="image/*,application/pdf"
            className="sr-only"
            onChange={(e) => {
              const chosen = Array.from(e.currentTarget.files ?? []);
              e.currentTarget.value = ""; // para poder volver a elegir el mismo archivo
              setFiles((prev) => {
                const key = (f: File) => `${f.name}-${f.size}`;
                const seen = new Set(prev.map(key));
                const next = [
                  ...prev,
                  ...chosen.filter((f) => !seen.has(key(f))),
                ];
                setFilesBad(next.length > MAX_FILES);
                if (next.length > MAX_FILES) {
                  setState("error");
                  setMessage(`Puedes adjuntar hasta ${MAX_FILES} archivos.`);
                }
                return next.slice(0, MAX_FILES);
              });
            }}
          />
        </label>
      </div>

      <textarea
        name="descripcion"
        required
        rows={3}
        placeholder="Descripción"
        aria-label="Descripción: pieza deseada, forma, tamaño y colores"
        className={`${FIELD} resize-none`}
      />

      {/* Comprobación anti-robots (invisible salvo que Cloudflare necesite un clic). */}
      <Turnstile
        siteKey={turnstileSiteKey}
        resetSignal={attempt}
        onState={setCheck}
      />

      {/* «Enviar», debajo de la descripción, a la izquierda, como un enlace de texto. */}
      <button
        type="submit"
        disabled={state === "sending"}
        // Algo más separado de lo de encima (10 px más que entre campos).
        className="mt-[10px] inline-flex items-center gap-[6px] justify-self-start"
      >
        <Arrow />
        {state === "sending" ? "Enviando…" : "Enviar"}
      </button>

      {notes}
    </form>
  );
}
