"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lockPageScroll } from "@/lib/scroll-lock";
import { Arrow } from "./Arrow";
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

/**
 * Banner de cookies (misma lógica que el de Tatsmood), con la estética de la web:
 * - Aviso abajo, blanco, con «Preferencias», «Rechazar» (si hay cookies opcionales) y «Aceptar».
 * - «Preferencias» abre un panel como el carrito con cada categoría, su interruptor y el detalle de
 *   cada cookie (lib/cookies.ts).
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
    // Aviso abajo, blanco, en la rejilla de la web. Escritorio: el texto en las columnas 1-4 y los
    // botones a la derecha, en la misma fila. Móvil: el texto y debajo los botones.
    return (
      <div role="dialog" aria-label="Cookies" className="page-grid fixed inset-x-0 bottom-0 z-[100] gap-y-[20px] pt-[20px] pb-[calc(var(--margin)+env(safe-area-inset-bottom))] lg:items-end">
        <p className="col-span-6 lg:col-span-4">
          {hasOptional
            ? "Usamos cookies para que la tienda funcione y, con tu permiso, para entender cómo se usa la web y medir nuestras campañas. "
            : "Solo usamos las cookies que la tienda necesita para funcionar: tu carrito, el pago y tu sesión. "}
          <Link href={POLICY_URL} className="underline underline-offset-2">
            Más información
          </Link>
        </p>
        <div className="col-span-6 flex gap-[30px] lg:col-span-4 lg:col-start-7 lg:justify-end">
          <button type="button" onClick={() => setView("prefs")}>
            Preferencias
          </button>
          {hasOptional && (
            <button type="button" onClick={() => save(none)}>
              Rechazar
            </button>
          )}
          <button type="button" onClick={() => save(all)}>
            Aceptar
          </button>
        </div>
      </div>
    );
  }

  // Preferencias: un panel como el carrito (blanco, a la derecha; escritorio, del 25 % del ancho;
  // móvil, toda la pantalla), con un velo detrás que lo cierra al pulsar.
  return (
    <>
      <div aria-hidden="true" onClick={back} className="fixed inset-0 z-[100] touch-none bg-black/10" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cookie-prefs-title"
        className="fixed inset-y-0 right-0 z-[101] flex w-full flex-col px-[var(--margin)] lg:w-[25vw]"
      >
        <div className="flex h-[var(--header-h)] shrink-0 items-center justify-between">
          <h2 id="cookie-prefs-title">Cookies</h2>
          <button type="button" onClick={back}>
            Cerrar
          </button>
        </div>

        <div data-scroll-allow className="no-scrollbar grid flex-1 content-start gap-[30px] overflow-y-auto overscroll-contain pt-[50px]">
          <p>
            Usamos cookies para que la web funcione
            {hasOptional ? ", analizar su uso y medir nuestras campañas" : ""}. Algunas son imprescindibles para
            que la tienda funcione y no se pueden desactivar. Aquí puedes ver para qué sirve cada una
            {hasOptional ? " y elegir cuáles permites" : ""}. Más información en nuestra{" "}
            <Link href={POLICY_URL} className="underline underline-offset-2" onClick={back}>
              política de cookies
            </Link>
            .
          </p>
          <div className="grid gap-[20px]">
            {COOKIE_CATEGORIES.map((cat) => (
              <Category
                key={cat.id}
                category={cat}
                checked={cat.id === "necessary" ? true : choice[cat.id]}
                onChange={cat.id === "necessary" ? undefined : (v) => setChoice((c) => ({ ...c, [cat.id]: v }))}
              />
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-[15px] pt-[30px] pb-[calc(var(--margin)+env(safe-area-inset-bottom))]">
          {hasOptional ? (
            <div className="flex gap-[30px]">
              <button type="button" onClick={() => save(none)}>
                Rechazar todas
              </button>
              <button type="button" onClick={() => save(all)}>
                Aceptar todas
              </button>
            </div>
          ) : (
            <span />
          )}
          <button type="button" onClick={() => save(choice)} className="inline-flex items-center gap-[6px]">
            <Arrow />
            Guardar
          </button>
        </div>
      </div>
    </>
  );
}

/**
 * Una categoría: su nombre con una flecha (al pulsarlo se despliega la explicación) y, a la derecha,
 * su interruptor («Activadas» / «Desactivadas», atenuado) o «Siempre activas». Dentro, el detalle de
 * cada cookie, con el dato a la mitad.
 */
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
    <div className="grid gap-[15px] border-b border-current pb-[10px]">
      <div className="flex items-center justify-between gap-[15px]">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="inline-flex items-center gap-[6px]">
          <svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true" className={open ? "rotate-180" : ""}>
            <path d="M.4.4 5 5 9.6.4" fill="none" stroke="currentColor" strokeWidth="0.75" />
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
            className={checked ? "" : "opacity-40"}
          >
            {checked ? "Activadas" : "Desactivadas"}
          </button>
        ) : (
          <span className="opacity-40">Siempre activas</span>
        )}
      </div>

      {open && (
        <div className="grid gap-[15px]">
          <p>{category.description}</p>
          <button type="button" className="justify-self-start underline underline-offset-2" onClick={() => setDetails((v) => !v)} aria-expanded={details}>
            {details ? "Ocultar detalle de las cookies" : "Ver detalle de las cookies"}
          </button>
          {details && (
            <ul className="grid gap-[15px]">
              {category.cookies.map((c) => (
                <li key={c.name}>
                  <dl className="grid gap-[2px]">
                    {[
                      ["Nombre", c.name],
                      ["Proveedor", c.provider],
                      ["Tipo", c.type],
                      ["Duración", c.retention],
                      ["Finalidad", c.purpose],
                    ].map(([k, v]) => (
                      <div key={k} className="card-info">
                        <dt className="opacity-40">{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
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
