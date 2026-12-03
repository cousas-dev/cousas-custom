"use client";

import { useEffect, useRef } from "react";

/**
 * Comprobación de Cloudflare Turnstile dentro de un formulario (lib/turnstile.ts). Invisible
 * salvo que Cloudflare necesite un clic; deja la respuesta en el campo oculto
 * «cf-turnstile-response», que el servidor comprueba. Cada respuesta vale una vez: al cambiar
 * `resetSignal` (p. ej. tras un error) se pide otra.
 */
type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<void> | null = null;
function load() {
  if (window.turnstile) return Promise.resolve();
  loading ??= new Promise<void>((ok, fail) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => {
      loading = null;
      fail(new Error("Turnstile no ha cargado"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export type TurnstileState = "loading" | "ready" | "error";

export function Turnstile({
  siteKey,
  resetSignal = 0,
  className,
  onState,
}: {
  siteKey: string;
  resetSignal?: number;
  className?: string;
  /**
   * Estado de la comprobación: «ready» cuando ya hay respuesta (se puede enviar el formulario),
   * «error» si Cloudflare no la ha podido hacer (p. ej. el dominio no está en el widget).
   */
  onState?: (state: TurnstileState) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  // La función más reciente de onState (sin volver a pintar el widget si cambia).
  const stateRef = useRef(onState);
  useEffect(() => {
    stateRef.current = onState;
  }, [onState]);
  const id = useRef<string | null>(null);

  useEffect(() => {
    if (!siteKey) return;
    let cancelled = false;
    load()
      .then(() => {
        if (cancelled || !box.current || !window.turnstile) return;
        id.current = window.turnstile.render(box.current, {
          sitekey: siteKey,
          appearance: "interaction-only",
          language: "es",
          "refresh-expired": "auto",
          callback: () => stateRef.current?.("ready"),
          "expired-callback": () => stateRef.current?.("loading"),
          // Con el código de Cloudflare en la consola (p. ej. 110200: el dominio no está en el widget).
          "error-callback": (code: string) => {
            console.warn("[turnstile] Error de Cloudflare:", code);
            stateRef.current?.("error");
          },
        });
      })
      .catch(() => stateRef.current?.("error"));
    return () => {
      cancelled = true;
      if (id.current) window.turnstile?.remove(id.current);
      id.current = null;
    };
  }, [siteKey]);

  useEffect(() => {
    if (resetSignal && id.current) {
      stateRef.current?.("loading");
      window.turnstile?.reset(id.current);
    }
  }, [resetSignal]);

  return <div ref={box} className={className} />;
}
