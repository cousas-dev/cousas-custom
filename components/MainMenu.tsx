"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { lockPageScroll } from "@/lib/scroll-lock";
import { setCartOpen } from "@/lib/cart-store";
import { SOCIAL_LINKS, type NavLink } from "@/lib/navigation";

const noopSubscribe = () => () => {};

/**
 * Menú de la cabecera (sin caja propia: cada pieza es un elemento de su fila).
 * - Escritorio: «Menu», junto al carrito; al pasar el ratón, las páginas en su sitio, una debajo de otra.
 * - Móvil: «Menu» junto al carrito; al pulsarlo pasa a «Cerrar» (sin cambiar de ancho) y se abre a
 *   pantalla completa, por debajo de la cabecera: las páginas a 18 px, a la izquierda y centradas
 *   en vertical, y las redes sociales abajo a la izquierda.
 * La página en la que se está no sale. Se cierra con Esc y al cambiar de página (en el móvil, al
 * pulsar una página no se cierra hasta que la nueva ha cargado).
 */
export function MainMenu({ links }: { links: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  // Al cambiar de página, cerrado.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    // Con el menú abierto, en el móvil no se ve el carrito de la cabecera (globals.css).
    document.documentElement.setAttribute("data-menu-open", "");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    // En móvil (pantalla completa), la página de detrás no se mueve.
    const unlock = window.matchMedia("(max-width: 1023px)").matches ? lockPageScroll({ touch: true }) : () => {};
    return () => {
      document.removeEventListener("keydown", onKey);
      unlock();
      document.documentElement.removeAttribute("data-menu-open");
    };
  }, [open]);

  const current = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  // La página en la que se está no sale en la navegación.
  const visible = links.filter((item) => !current(item.href));
  const fade = open ? "visible opacity-100" : "pointer-events-none invisible opacity-0";
  const toggle = (
    <button
      type="button"
      onClick={() => {
        setCartOpen(false); // si el carrito estaba abierto, se cierra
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
      {/* Móvil: «Menu». */}
      <div className="lg:hidden">{toggle}</div>

      {/* Escritorio: «Menu»; al pasar el ratón (o al llegar con el teclado), en su sitio aparecen las
          páginas, una debajo de otra (la primera a la altura de «Menu», 5 px entre ellas), alineadas
          a la derecha: no se salen de la pantalla. */}
      <div className="group relative max-lg:hidden">
        <span className="group-focus-within:invisible group-hover:invisible">Menu</span>
        <nav
          aria-label="Principal"
          className="invisible absolute left-0 top-0 flex flex-col items-start gap-[5px] whitespace-nowrap group-focus-within:visible group-hover:visible"
        >
          {visible.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Móvil: pantalla completa. */}
      {mounted &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menú"
            inert={!open}
            // Por debajo de la cabecera (z-20 < z-30): el logo, el carrito y «Cerrar» son los de la
            // propia cabecera, que no se mueven al abrir.
            className={`fixed inset-0 z-20 touch-none bg-[var(--bg)] transition-[opacity,visibility] duration-300 lg:hidden ${fade}`}
          >
            <nav aria-label="Principal" className="page-grid absolute inset-x-0 top-1/2 -translate-y-1/2">
              <ul className="col-span-6 grid justify-items-start gap-[10px] text-[15px]">
                {visible.map((item) => (
                  <li key={item.href}>
                    {/* Sin cerrar al pulsar: el menú se cierra cuando ya ha cargado la página nueva (al
                        cambiar la dirección, arriba), así no se ve la página de antes mientras carga. */}
                    <Link
                      href={item.href}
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
