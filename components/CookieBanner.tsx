"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lockPageScroll } from "@/lib/scroll-lock";
import { OPEN_CONSENT_EVENT, getConsent, saveConsent } from "@/lib/consent";
import {
  COOKIE_CATEGORIES,
  OPTIONAL_CATEGORIES,
  type CookieCategory,
  type OptionalCategory,
} from "@/lib/cookies";

type Choice = Record<OptionalCategory, boolean>;
const none: Choice = { performance: false, targeting: false };
const all: Choice = { performance: true, targeting: true };

/** Página con la política de cookies (texto en el Studio). */
const POLICY_URL = "/politica-de-cookies";

const link = "link";

/**
 * Banner de cookies (misma lógica que el de Tatsmood), con los botones y el fondo difuminado de la web:
 * - Aviso pequeño abajo con «Aceptar», «Rechazar» (si hay cookies opcionales) y «Preferencias».
 * - «Preferencias» abre el panel con cada categoría, su interruptor y el detalle de cada cookie
 *   (lib/cookies.ts).
 * Las cookies opcionales empiezan apagadas (el RGPD no admite casillas marcadas de antemano)
 * y sus scripts solo se cargan con permiso (components/ConsentScripts.tsx).
 * Sale hasta que el visitante elige; cualquier enlace a «#cookie-settings» abre el panel.
 */
export function CookieBanner() {
  const [view, setView] = useState<"closed" | "banner" | "prefs">("closed");
  const [choice, setChoice] = useState<Choice>(none);

  useEffect(() => {
    // La cookie solo se puede leer en el navegador: se decide aquí, después de hidratar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!getConsent()) setView("banner");
    const openPrefs = () => {
      const c = getConsent();
      setChoice(
        c ? { performance: c.performance, targeting: c.targeting } : none,
      );
      setView("prefs");
    };
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest?.('a[href$="#cookie-settings"]')) {
        e.preventDefault();
        openPrefs();
      }
    };
    window.addEventListener(OPEN_CONSENT_EVENT, openPrefs);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener(OPEN_CONSENT_EVENT, openPrefs);
      document.removeEventListener("click", onClick);
    };
  }, []);

  // Con las preferencias abiertas, la página de detrás no se mueve (como con el carrito y el menú).
  useEffect(() => {
    if (view !== "prefs") return;
    return lockPageScroll();
  }, [view]);

  if (view === "closed") return null;

  const save = (value: Choice) => {
    setView("closed");
    saveConsent(value);
  };
  const back = () => setView(getConsent() ? "closed" : "banner");
  const hasOptional = OPTIONAL_CATEGORIES.length > 0;

  if (view === "banner") {
    return (
      <div
        role="dialog"
        aria-label="Cookies"
        className="overlay-in fixed inset-x-[var(--margin)] bottom-[calc(var(--margin)+var(--safe-bottom))] z-[100] grid gap-[15px] border border-line bg-background p-[15px] text-sm lg:inset-x-auto lg:bottom-[var(--margin)] lg:right-[var(--margin)] lg:w-[calc(3*var(--col)+2*var(--gutter))] 2xl:w-[calc(2*var(--col)+var(--gutter))]"
      >
        <p>
          {hasOptional
            ? "Usamos cookies para que la tienda funcione y, con tu permiso, para entender cómo se usa la web y medir nuestras campañas. "
            : "Solo usamos las cookies que la tienda necesita para funcionar: tu carrito, el pago y tu sesión. "}
          <Link href={POLICY_URL} className={link}>
            Más información
          </Link>
        </p>
        <div className="flex items-center gap-[10px]">
          <button
            type="button"
            className="btn-line flex-1"
            onClick={() => save(all)}
          >
            Aceptar
          </button>
          {hasOptional && (
            <button
              type="button"
              className="btn-line flex-1"
              onClick={() => save(none)}
            >
              Rechazar
            </button>
          )}
          <button
            type="button"
            className="link ml-[10px]"
            onClick={() => setView("prefs")}
          >
            Preferencias
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="cookie-overlay fixed inset-0 z-[100] flex touch-none items-end bg-[rgba(243,240,231,0.4)] backdrop-blur-[15px]"
      onClick={(e) => e.target === e.currentTarget && back()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cookie-prefs-title"
        className="flex max-h-[85svh] w-full touch-auto flex-col gap-[15px] border-t border-line bg-background px-[var(--margin)] pb-[calc(var(--margin)+env(safe-area-inset-bottom))] pt-[var(--margin)] text-sm lg:max-h-[70vh]"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h2 id="cookie-prefs-title" className="text-lg">
            Preferencias de cookies
          </h2>
          {hasOptional && (
            <div className="flex gap-[15px]">
              <button type="button" className={link} onClick={() => save(none)}>
                Rechazar todas
              </button>
              <button type="button" className={link} onClick={() => save(all)}>
                Aceptar todas
              </button>
            </div>
          )}
        </div>

        <p className="max-w-3xl text-muted">
          Usamos cookies para que la web funcione
          {hasOptional ? ", analizar su uso y medir nuestras campañas" : ""}.
          Algunas son imprescindibles para que la tienda funcione y no se pueden
          desactivar. Aquí puedes ver para qué sirve cada una
          {hasOptional ? " y elegir cuáles permites" : ""}. Más información en
          nuestra{" "}
          <Link href={POLICY_URL} className={link} onClick={back}>
            política de cookies
          </Link>
          .
        </p>

        <div className="-mr-2 grid gap-3 overflow-y-auto overscroll-contain pr-2">
          {COOKIE_CATEGORIES.map((cat) => (
            <Category
              key={cat.id}
              category={cat}
              checked={cat.id === "necessary" ? true : choice[cat.id]}
              onChange={
                cat.id === "necessary"
                  ? undefined
                  : (v) => setChoice((c) => ({ ...c, [cat.id]: v }))
              }
            />
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-line pt-[15px]">
          <button type="button" className="link" onClick={back}>
            Cerrar
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => save(choice)}
          >
            Guardar preferencias
          </button>
        </div>
      </div>
    </div>
  );
}

function Category({
  category,
  checked,
  onChange,
}: {
  category: CookieCategory;
  checked: boolean;
  onChange?: (value: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState(false);

  return (
    <div className="border-b border-line pb-3 last:border-b-0 last:pb-0">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex flex-1 items-center gap-2 text-left"
        >
          <svg
            viewBox="0 0 12 12"
            width="10"
            height="10"
            aria-hidden="true"
            className={`shrink-0 transition-transform ${open ? "" : "-rotate-90"}`}
          >
            <path
              d="M2 4l4 4 4-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </svg>
          {category.title}
        </button>
        {onChange ? (
          <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={category.title}
            onClick={() => onChange(!checked)}
            className={`relative h-4 w-8 shrink-0 rounded-full transition-colors ${checked ? "bg-foreground" : "bg-line"}`}
          >
            <span
              className={`absolute top-0.5 size-3 rounded-full bg-background transition-[left] ${checked ? "left-[18px]" : "left-0.5"}`}
            />
          </button>
        ) : (
          <span className="shrink-0 text-sm text-muted">Siempre activas</span>
        )}
      </div>

      {open && (
        <div className="grid gap-2 pl-5 pt-3">
          <p className="max-w-3xl text-muted">
            {category.description}
          </p>
          <button
            type="button"
            className={`justify-self-start ${link}`}
            onClick={() => setDetails((v) => !v)}
            aria-expanded={details}
          >
            {details
              ? "Ocultar detalle de las cookies"
              : "Ver detalle de las cookies"}
          </button>
          {details && (
            <ul className="grid gap-2">
              {category.cookies.map((c) => (
                <li key={c.name} className="border border-line p-3">
                  <dl className="grid grid-cols-[6rem_1fr] gap-x-3 gap-y-0.5 text-sm">
                    <dt className="text-muted">Nombre</dt>
                    <dd>{c.name}</dd>
                    <dt className="text-muted">Proveedor</dt>
                    <dd>{c.provider}</dd>
                    <dt className="text-muted">Tipo</dt>
                    <dd>{c.type}</dd>
                    <dt className="text-muted">Duración</dt>
                    <dd>{c.retention}</dd>
                    <dt className="text-muted">Finalidad</dt>
                    <dd>{c.purpose}</dd>
                  </dl>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
