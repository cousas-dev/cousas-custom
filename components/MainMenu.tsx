"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { lockPageScroll } from "@/lib/scroll-lock";
import { setCartOpen } from "@/lib/cart-store";
import type { NavLink } from "@/lib/navigation";

const noopSubscribe = () => () => {};

/**
 * Menú de la cabecera (sin caja propia: cada pieza es un elemento de su fila).
 * - Escritorio: «Menu» a la izquierda; al pasar el ratón, las páginas en su sitio, una debajo de otra.
 * - Móvil: «Menu» a la izquierda; al pulsarlo se abre a pantalla completa, en blanco (como el
 *   carrito): arriba «Cerrar» (en el sitio de «Menu») y el logo en el centro, y las páginas en la columna 1, a 120 px del borde de arriba y separadas 5 px.
 * La página en la que se está no sale. Se cierra al pulsar una página, con Esc y al cambiar de página.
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
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    // En móvil (pantalla completa), la página de detrás no se mueve.
    const unlock = window.matchMedia("(max-width: 1023px)").matches ? lockPageScroll({ touch: true }) : () => {};
    return () => {
      document.removeEventListener("keydown", onKey);
      unlock();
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
    >
      {open ? "Cerrar" : "Menu"}
    </button>
  );

  return (
    <>
      {/* Móvil: «Menu». */}
      <div className="lg:hidden">{toggle}</div>

      {/* Escritorio: «Menu»; al pasar el ratón (o al llegar con el teclado), en su sitio aparecen las
          páginas, una debajo de otra (la primera a la altura de «Menu», 5 px entre ellas). */}
      <div className="group relative max-lg:hidden">
        <span className="group-focus-within:invisible group-hover:invisible">Menu</span>
        <nav
          aria-label="Principal"
          className="invisible absolute left-0 top-0 flex flex-col gap-[5px] whitespace-nowrap group-focus-within:visible group-hover:visible"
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
            className={`fixed inset-0 z-50 touch-none bg-white transition-[opacity,visibility] duration-300 lg:hidden ${fade}`}
          >
            {/* Como la cabecera: «Cerrar» en el sitio de «Menu» (izquierda) y el logo en el centro. */}
            <div className="page-grid relative h-[var(--header-h)] items-center">
              <button type="button" onClick={() => setOpen(false)} className="col-span-3 justify-self-start">
                Cerrar
              </button>
              <Link href="/" aria-label="Cousas – inicio" onClick={() => setOpen(false)} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                {/* eslint-disable-next-line @next/next/no-img-element -- SVG del logo */}
                <img src="/logo-cousas-negro.svg" alt="Cousas" width={90} height={33} className="block h-auto w-[90px]" />
              </Link>
            </div>
            <nav aria-label="Principal" className="page-grid absolute inset-x-0 top-[120px]">
              <ul className="col-span-3 grid gap-[5px]">
                {visible.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={current(item.href) ? "page" : undefined}
                      className={current(item.href) ? "opacity-40" : ""}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>,
          document.body,
        )}
    </>
  );
}
