"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { MAIN_MENU } from "@/lib/navigation";
import { getOpenSnapshot, subscribeCart } from "@/lib/cart-store";
import { lockPageScroll } from "@/lib/scroll-lock";

const noopSubscribe = () => () => {};

/**
 * Botón «Menu» (icono en móvil) y menú a pantalla completa (Figma «menu»): la página se ve
 * tapada por un fondo crema con un poco de transparencia (90 % y desenfoque de 14 px; el desenfoque, como el velo de la home al pasar por el anuncio del drop). «Menu» pasa a
 * «Cerrar», los enlaces en la columna 1 centrados en vertical y, abajo, el pie de la web. Se cierra pulsando en cualquier parte (también «Cerrar» o un
 * enlace) o con Escape.
 * Entra y sale con animación (fundido del fondo; enlaces de borrosos a nítidos, uno
 * tras otro): ver «Menú» en globals.css. Al cerrar, se quita cuando termina la animación de salida.
 */
export function MainMenu({
  hideShop = false,
  footer,
}: {
  hideShop?: boolean;
  /** El pie de la web (components/Footer.tsx, sin el espacio de arriba), abajo del menú. */
  footer?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const close = () => setClosing(true);
  // El menú se pinta en <body> (portal), fuera de la cabecera fija, para que tape toda la página.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  // El menú se cierra si se abre el carrito con el menú abierto (p. ej. pulsando «Carrito») o si se
  // cambia de página (p. ej. con un enlace del menú o con «Atrás»). Se decide al pintar, no en un
  // efecto (así React no tiene que pintar dos veces; ver «You might not need an effect»).
  const cartOpen = useSyncExternalStore(subscribeCart, getOpenSnapshot, () => false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  const pathChanged = pathname !== lastPath;
  if (pathChanged) setLastPath(pathname);
  if (open && !closing && (cartOpen || pathChanged)) setClosing(true);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setClosing(true);
    document.addEventListener("keydown", onKey);
    const unlock = lockPageScroll();
    // Zona del notch / Dynamic Island (móvil): que tome el color del menú mientras está abierto
    // (navegadores que usan theme-color; Safari lo toma de la franja fija de arriba del menú).
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = "#f3f0e7";
    document.head.appendChild(meta);
    // Con el menú abierto, el logo y el carrito de la cabecera se ocultan (globals.css,
    // data-menu-open).
    document.documentElement.setAttribute("data-menu-open", "");
    return () => {
      document.removeEventListener("keydown", onKey);
      unlock();
      meta.remove();
      document.documentElement.removeAttribute("data-menu-open");
    };
  }, [open]);

  // Al empezar a cerrar, la cabecera vuelve ya a la normalidad («Carrito» aparece con su fundido a la
  // vez que se va el menú), en vez de esperar al final de la animación de salida: si no, «Carrito»
  // aparecía de golpe cuando el menú ya no estaba.
  useEffect(() => {
    if (closing) document.documentElement.removeAttribute("data-menu-open");
  }, [closing]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (open && !closing) {
            close();
            return;
          }
          setClosing(false);
          setOpen(true);
        }}
        aria-expanded={open && !closing}
        aria-controls="main-menu"
        // El mismo botón abre y cierra: con el menú abierto dice «Cerrar» (la cabecera va por
        // encima del menú y este botón se puede pulsar: globals.css, data-menu-open).
        className="link grid items-center justify-items-start lg:justify-items-end"
      >
        {/* «Menu» (o el icono) y «Cerrar», uno encima de otro en la misma celda: el botón mide
            siempre lo que el más ancho, así «Carrito», a su izquierda, no se mueve al cambiar. Alineados
            a la izquierda en móvil (el botón va a la izquierda) y a la derecha en escritorio. */}
        <span
          aria-hidden={open && !closing}
          className={`flex items-center [grid-area:1/1] ${open && !closing ? "invisible" : ""}`}
        >
          <span className="max-lg:hidden">Menu</span>
          <svg
            viewBox="0 0 20 9"
            width="20"
            height="9"
            aria-hidden="true"
            className="lg:hidden"
          >
            {/* Dos líneas finas (0,7 px), a 7 px una de otra. */}
            <path d="M0 1h20M0 8h20" stroke="currentColor" strokeWidth="0.7" />
          </svg>
          <span className="sr-only lg:hidden">Menu</span>
        </span>
        <span
          aria-hidden={!(open && !closing)}
          className={`[grid-area:1/1] ${open && !closing ? "" : "invisible"}`}
        >
          Cerrar
        </span>
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            id="main-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menú"
            data-state={closing ? "closed" : "open"}
            // Pulsar en cualquier parte del menú lo cierra (también los enlaces y «Cerrar»).
            onClick={close}
            onAnimationEnd={(e) => {
              // Fin de la animación de salida del panel: ya se puede quitar.
              if (closing && e.target === e.currentTarget) {
                setOpen(false);
                setClosing(false);
              }
            }}
            className="menu-panel fixed inset-0 z-40 touch-none bg-[rgba(243,240,231,0.9)] backdrop-blur-[14px]"
          >
            {/* Franja fija arriba, del color del menú: Safari (iOS) pinta con ella la zona del notch. */}
            <div
              aria-hidden="true"
              className="fixed inset-x-0 top-0 h-px bg-background lg:hidden"
            />
            {/* Los enlaces («Cerrar» es el propio botón «Menu» de la cabecera): uno debajo de otro, en
                escritorio en la columna 9; siempre centrados en vertical en la pantalla. */}
            <nav className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-[var(--margin)] lg:grid lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))] lg:gap-x-[var(--gutter)]">
              <div className="lg:col-span-2 lg:col-start-9">
                <MenuLinks onNavigate={close} hideShop={hideShop} />
              </div>
            </nav>
            {/* Abajo, el pie de la web (redes, legales y firma), en las mismas columnas que el pie. */}
            {footer && <div className="menu-footer absolute inset-x-0 bottom-0">{footer}</div>}
          </div>,
          document.body,
        )}
    </>
  );
}

/** Enlaces del menú; el de la página actual va subrayado. (Solo se monta con el menú abierto:
 *  así leer la ruta no obliga a renderizar en cada visita las páginas que se prerenderizan.) */
function MenuLinks({
  onNavigate,
  hideShop,
}: {
  onNavigate: () => void;
  hideShop: boolean;
}) {
  const pathname = usePathname();
  return (
    <ul className="grid gap-[10px] text-sub leading-[1.5] lg:gap-[4px]">
      {/* Sin el enlace de la página en la que se está. */}
      {MAIN_MENU.filter(
        (item) =>
          !(hideShop && item.href === "/tienda") &&
          pathname !== item.href &&
          !pathname.startsWith(`${item.href}/`),
      ).map((item, i) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <li
            key={item.href}
            className="menu-item"
            style={{ "--i": i } as React.CSSProperties}
          >
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "text-muted"
                  : "link"
              }
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
