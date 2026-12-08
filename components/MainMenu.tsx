"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { lockPageScroll } from "@/lib/scroll-lock";
import { setCartOpen } from "@/lib/cart-store";
import { SOCIAL_LINKS, type NavLink } from "@/lib/navigation";

const noopSubscribe = () => () => {};

/**
 * Menú de la cabecera: «Menu», junto al carrito; al pulsarlo pasa a «Cerrar» (sin cambiar de ancho)
 * y se abre a pantalla completa, por debajo de la cabecera: las páginas a 14 px, a la izquierda y
 * centradas en vertical, y las redes sociales abajo a la izquierda. Fondo: un poco de crema y la página
 * desenfocada detrás.
 * La página en la que se está no sale. Se cierra con Esc y al cambiar de página (en el móvil, al
 * pulsar una página no se cierra hasta que la nueva ha cargado).
 */
export function MainMenu({ links }: { links: NavLink[] }) {
  const [open, setOpen] = useState(false);
  // Cerrado al llegar a la página nueva: sin fundido (con él, las páginas del menú se veían un momento
  // encima de la página ya cargada). Al cerrarlo a mano («Cerrar», Esc, pulsando fuera), con fundido.
  const [closedByNav, setClosedByNav] = useState(false);
  const pathname = usePathname();
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  // Al cambiar de página, cerrado (se ajusta al renderizar, sin efecto: así se cierra en el mismo
  // momento en que se pinta la página nueva).
  const [shownPath, setShownPath] = useState(pathname);
  // Al llegar a una página desde el menú, arriba del todo. Next.js no siempre la subía: con el menú
  // abierto la página de detrás está bloqueada (lib/scroll-lock.ts) y se quedaba con el scroll de la
  // anterior. Se sube después de desbloquearla (React deshace el bloqueo antes de este efecto).
  const fromMenu = useRef(false);
  useEffect(() => {
    if (!fromMenu.current) return;
    fromMenu.current = false;
    // La home se coloca sola en su galería (components/InfiniteGallery.tsx).
    if (pathname !== "/" && pathname !== "/home-2") window.scrollTo(0, 0);
  }, [pathname]);
  if (pathname !== shownPath) {
    setShownPath(pathname);
    setClosedByNav(true);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    // Con el menú abierto, en el móvil no se ve el carrito de la cabecera (globals.css).
    document.documentElement.setAttribute("data-menu-open", "");
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setClosedByNav(false);
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    // Con el menú a pantalla completa, la página de detrás no se mueve.
    const unlock = lockPageScroll({ touch: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      unlock();
      document.documentElement.removeAttribute("data-menu-open");
    };
  }, [open]);

  const current = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  // La página en la que se está no sale en la navegación.
  const visible = links.filter((item) => !current(item.href));
  const fade = open
    ? "visible opacity-100 duration-300"
    : `pointer-events-none invisible opacity-0 ${closedByNav ? "duration-0" : "duration-300"}`;
  const toggle = (
    <button
      type="button"
      onClick={() => {
        setCartOpen(false); // si el carrito estaba abierto, se cierra
        setClosedByNav(false);
        setOpen((v) => !v);
      }}
      aria-expanded={open}
      aria-label={open ? "Cerrar el menú" : "Abrir el menú"}
      className="grid justify-items-start"
    >
      {/* Las dos palabras en la misma celda: el botón mide siempre lo que «Cerrar» y no empuja al
          carrito al cambiar. */}
      <span className={`col-start-1 row-start-1 ${open ? "invisible" : ""}`}>Menu</span>
      <span className={`col-start-1 row-start-1 ${open ? "" : "invisible"}`}>Cerrar</span>
    </button>
  );

  return (
    <>
      {/* «Menu» (pasa a «Cerrar» con el menú abierto), en el móvil y en escritorio. */}
      {toggle}

      {/* Pantalla completa, con un poco de crema (30 %) y la página desenfocada detrás (15 px), en el
          móvil y en escritorio. */}
      {mounted &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menú"
            inert={!open}
            // Al pulsar en cualquier sitio del menú que no sea un enlace, se cierra. (Los enlaces no lo
            // cierran: se cierra al cargar la página nueva.)
            onClick={(e) => {
              if (!(e.target as Element).closest("a")) {
                setClosedByNav(false);
                setOpen(false);
              }
            }}
            // Por debajo de la cabecera (z-20 < z-30): el logo, el carrito y «Cerrar» son los de la
            // propia cabecera, que no se mueven al abrir.
            className={`fixed inset-0 z-20 touch-none bg-[color-mix(in_srgb,var(--bg)_30%,transparent)] backdrop-blur-[15px] transition-[opacity,visibility] ${fade}`}
          >
            <nav aria-label="Principal" className="page-grid absolute inset-x-0 top-1/2 -translate-y-1/2">
              <ul className="col-span-6 grid justify-items-start gap-[10px] text-[14px]">
                {visible.map((item) => (
                  <li key={item.href}>
                    {/* Sin cerrar al pulsar: el menú se cierra cuando ya ha cargado la página nueva (al
                        cambiar la dirección, arriba), así no se ve la página de antes mientras carga. */}
                    <Link
                      href={item.href}
                      onClick={() => {
                        fromMenu.current = true;
                      }}
                      aria-current={current(item.href) ? "page" : undefined}
                      className={current(item.href) ? "opacity-40" : ""}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <ul className="absolute bottom-[calc(var(--margin)+env(safe-area-inset-bottom))] left-[var(--margin)] grid gap-[5px]">
              {SOCIAL_LINKS.map((l) => (
                <li key={l.href}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>,
          document.body,
        )}
    </>
  );
}
