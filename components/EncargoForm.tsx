"use client";

import { useEffect, useRef, useState } from "react";
import { turnstileSiteKey } from "@/lib/turnstile-key";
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
  if (
    !/^image\/(jpeg|png|webp)$/.test(file.type) ||
    file.size < 700 * 1024
  )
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
const FIELD = "block w-full rounded-none border-b border-current bg-transparent pb-[6px] outline-none placeholder:text-current";

/**
 * Formulario de encargos (Figma «encargos»): nombre, email, tipo de pieza, descripción y
 * adjuntos (fotos o PDF de referencia). Se envía a /api/encargo, que lo manda por correo
 * con los adjuntos (Studio → Páginas → Encargos).
 */
export function EncargoForm({
  types,
  split = false,
}: {
  types: string[];
  /**
   * Escritorio (página de Encargos): el formulario va en el bloque fijo de la derecha (subgrid de 5
   * columnas, de la 6 a la 10 de la página), debajo de los párrafos (fila 2): los
   * campos en la 6-9 y, debajo, «Enviar» como un enlace de texto.
   */
  split?: boolean;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");
  // Cada envío fallido pide una comprobación nueva a Turnstile (cada respuesta vale una vez).
  const [attempt, setAttempt] = useState(0);
  // Estado de la comprobación anti-robots: no se envía hasta que Cloudflare la ha hecho.
  const [check, setCheck] = useState<TurnstileState>(turnstileSiteKey ? "loading" : "ready");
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

  // Móvil: al enviarse, el formulario (largo) se cambia por el mensaje de gracias, que puede quedar
  // fuera de la pantalla. Se baja (o sube) hasta él, en el centro de la pantalla.
  const thanksRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state !== "sent" || !window.matchMedia("(max-width: 1023px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    thanksRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  }, [state]);

  if (state === "sent") {
    return (
      <p
        ref={thanksRef}
        role="status"
        
      >
        Gracias, he recibido tu encargo.
        <br />
        Te contestaré en cuanto me sea posible.
      </p>
    );
  }

  // Debajo del formulario, en absolute (no ocupa sitio: el formulario no se sube ni se mueve), a
  // 10 px: el aviso de error (si lo hay) y la lista de adjuntos elegidos, cada uno con «Quitar»
  // justo al lado de su nombre. Normal: justo debajo de Adjuntos y Enviar. split: debajo de todo
  // el formulario (Adjuntos va en medio, al lado del tipo de pieza), del ancho de los campos.
  const notes = (state === "error" || files.length > 0) && (
    <div
      className={
        split
          ? "absolute left-0 right-0"
          : "absolute inset-x-0"
      }
    >
      {state === "error" && (
        <p role="alert" className="text-[var(--error)]">
          {message}
        </p>
      )}
      {files.length > 0 && (
        <ul>
          {files.map((f, i) => (
            <li key={`${f.name}-${f.size}-${i}`}>
              <span>{f.name}</span>
              <button
                type="button"
                onClick={() => {
                  setFiles((prev) => prev.filter((_, j) => j !== i));
                  setFilesBad(false);
                }}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  // split: en escritorio, dos columnas (nombre y email; tipo de pieza y adjuntos) y la descripción a
  // todo el ancho; en móvil, todo en una columna.
  const half = "";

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
          (e.currentTarget.querySelector(":invalid") as HTMLElement | null)?.focus();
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
        className={`${FIELD} ${half}`}
      />
      <input
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="Email"
        aria-label="Email"
        className={`${FIELD} ${half}`}
      />

      <div className={`relative ${half}`}>
        <select
          name="tipo"
          defaultValue=""
          required={types.length > 0}
          aria-label="Tipo de pieza"
          className={`${FIELD} cursor-pointer appearance-none pr-[20px]`}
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
        {/* Flecha fina a la derecha, encima de la línea. */}
        <svg
          viewBox="0 0 10 6"
          width="10"
          height="6"
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-[5px]"
        >
          <path d="M.4.4 5 5 9.6.4" fill="none" stroke="currentColor" strokeWidth="0.75" />
        </svg>
      </div>

      {/* relative: la lista de adjuntos va debajo, en absolute (así el formulario no se mueve). */}
      <div className={`relative ${half}`}>
        <label className={`flex cursor-pointer justify-between gap-[10px] border-b border-current pb-[6px] ${filesBad ? "text-[var(--error)]" : ""}`}>
          <span>Adjuntos</span>
          <span className="min-w-0 truncate opacity-40">
            {files.length === 0
              ? split
                ? "Referencias, etc"
                : `Referencias, etc (hasta ${MAX_FILES})`
              : `${files.length} de ${MAX_FILES} · añadir más`}
          </span>
          <input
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
        {!split && (
          <button
            type="submit"
            disabled={state === "sending"}
          >
            {state === "sending" ? "Enviando…" : "Enviar"}
          </button>
        )}
        {!split && notes}
      </div>


      <textarea
        name="descripcion"
        required
        rows={4}
        placeholder="Descripción"
        aria-label="Descripción: pieza deseada, forma, tamaño y colores"
        className={`${FIELD} resize-none`}
      />

      {split && notes}

      {/* Comprobación anti-robots (invisible salvo que Cloudflare necesite un clic). */}
      <Turnstile siteKey={turnstileSiteKey} resetSignal={attempt} onState={setCheck}  />

      {/* split: «Enviar» dentro del formulario, debajo de la descripción, a la izquierda, como un
          enlace de texto. */}
      {split && (
        <button
          type="submit"
          disabled={state === "sending"}
          className="justify-self-start"
        >
          <span className="inline-flex items-center gap-[6px]">
          {/* La misma flecha que «Hacer un encargo» (ficha): corta, con la punta ancha. */}
          <svg
            aria-hidden="true"
            viewBox="0 0 10 8"
            width="10"
            height="8"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.75"
          >
            <path d="M0 4h9.4M6 0.6 9.4 4 6 7.4" />
          </svg>
          {state === "sending" ? "Enviando…" : "Enviar"}
          </span>
        </button>
      )}
    </form>
  );
}
