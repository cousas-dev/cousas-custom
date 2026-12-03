"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import {
  getCartSnapshot,
  getOpenSnapshot,
  getServerCartSnapshot,
  getShopClosedSnapshot,
  removeFromCart,
  setCartOpen,
  subscribeCart,
} from "@/lib/cart-store";
import { formatMoney } from "@/lib/format";
import { Picture } from "./Picture";
import { lockPageScroll } from "@/lib/scroll-lock";
import { ShippingQuote, type ShippingState } from "./ShippingQuote";

const noopSubscribe = () => () => {};
/** Espera para quitar data-cart-open al cerrar el carrito (ver más abajo). */
let cartOpenTimer = 0;


/** Abre el carrito lateral desde cualquier parte. */
export function openCart() {
  setCartOpen(true);
}

/**
 * Carrito lateral (Figma «carrito», igual en móvil y escritorio): «Carrito» arriba a la izquierda y
 * «Cerrar» a la derecha; cada pieza con su foto a la izquierda y el nombre y el precio a su
 * derecha («Eliminar» abajo a la derecha), separadas por una línea fina; abajo, el
 * subtotal y «Checkout» con su flecha. La fila de arriba
 * mide y se separa de los lados igual que la cabecera de la página (--header-h y --margin), así
 * «Cerrar» queda en el mismo sitio que «Carrito (n)».
 * Ocupa la pantalla entera (móvil y escritorio). Aparece y desaparece con
 * un fundido, sin deslizarse. Cerrado queda oculto del todo (visibility: hidden): si no, Safari
 * del iPhone seguía tiñendo la zona de la Dynamic Island con su color de fondo. El carrito se guarda
 * en el navegador (lib/cart-store.ts). Abajo, el subtotal, el envío (país y código postal, con el
 * precio de Packlink PRO), el total y «Checkout», que lleva al pago de Stripe.
 */
const PENDING_KEY = "cousas-pago";

export function CartDrawer({ countries }: { countries: string[] }) {
  const cart = useSyncExternalStore(subscribeCart, getCartSnapshot, getServerCartSnapshot);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [shipping, setShipping] = useState<ShippingState>(null);
  const onShipping = useCallback((s: ShippingState) => setShipping(s), []);
  const open = useSyncExternalStore(
    subscribeCart,
    getOpenSnapshot,
    () => false,
  );
  const close = () => setCartOpen(false);

  // «Atrás» / «Adelante» del navegador: el carrito se cierra. También al cambiar de página y al
  // volver con «Atrás» desde el pago de Stripe (Safari y Chrome restauran la página tal
  // cual estaba, con el carrito abierto).
  const pathname = usePathname();
  useEffect(() => {
    setCartOpen(false);
  }, [pathname]);
  // Si se ha ido al pago de Stripe y vuelve a la web sin pagar (con «Atrás» del navegador), ese
  // pago se cierra y las piezas vuelven a estar a la venta enseguida (si no, se verían vendidas
  // hasta 30 min). El pago a medias se guarda solo en esta pestaña (sessionStorage): abrir la web
  // en otra mientras se paga no lo cierra.
  useEffect(() => {
    const releasePending = () => {
      let id: string | null = null;
      try {
        id = sessionStorage.getItem(PENDING_KEY);
        if (id) sessionStorage.removeItem(PENDING_KEY);
      } catch {}
      if (!id || location.pathname.startsWith("/pedido/gracias")) return;
      void fetch("/api/checkout/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session: id }),
        keepalive: true,
      }).catch(() => {});
    };
    releasePending();
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setPaying(false);
      releasePending();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
  useEffect(() => {
    const onHistory = () => setCartOpen(false);
    const onShow = (e: PageTransitionEvent) => e.persisted && setCartOpen(false);
    window.addEventListener("popstate", onHistory);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("popstate", onHistory);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);
  // El panel se pinta en <body> (portal), fuera de la cabecera fija, para que tape toda la página.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    const unlock = lockPageScroll({ touch: true });
    // Con el carrito abierto, el logo de la cabecera sigue a la vista, por encima del panel
    // (globals.css, data-cart-open). Al cerrar, en escritorio, la cabecera sigue por encima hasta
    // que el panel termina de desvanecerse (0,6 s): si bajara enseguida, el logo quedaría un momento
    // detrás del panel y parpadearía.
    window.clearTimeout(cartOpenTimer);
    document.documentElement.setAttribute("data-cart-open", "");
    return () => {
      document.removeEventListener("keydown", onKey);
      unlock();
      // Solo en escritorio se espera; en móvil, la cabecera vuelve enseguida (sus elementos
      // aparecen con su fundido a la vez que se va el panel).
      const desktop = window.matchMedia("(min-width: 1024px)").matches;
      cartOpenTimer = window.setTimeout(
        () => document.documentElement.removeAttribute("data-cart-open"),
        desktop ? 600 : 0,
      );
    };
  }, [open]);

  const shopClosed = useSyncExternalStore(
    subscribeCart,
    getShopClosedSnapshot,
    () => false,
  );

  const count = cart?.itemCount ?? 0;
  // Con un drop anunciado (tienda cerrada), ni «Carrito» ni su panel.
  if (shopClosed) return null;

  return (
    <>
      <button
        type="button"
        onClick={openCart}
        aria-haspopup="dialog"
        aria-controls="cart-drawer"
        className="link"
      >
        <span className="max-lg:hidden">Carrito </span>({count})
      </button>

      {mounted &&
        createPortal(
          <>
            {/* Fondo debajo del panel: recoge el clic para cerrar. Móvil, transparente (el panel ocupa
                toda la pantalla); escritorio, oscurece un poco la página. */}
            <div
              onClick={close}
              aria-hidden="true"
              className={`fixed inset-0 z-40 touch-none transition-[opacity,visibility] duration-300 lg:bg-[rgba(3,8,4,0.12)] ${open ? "visible opacity-100" : "pointer-events-none invisible opacity-0"}`}
            />

            {/* El panel. Móvil: a todo el ancho, crema con un poco de transparencia y desenfoque (crema
                al 90 % y 14 px). Escritorio: un panel lateral a la derecha, del 30 % del ancho de la pantalla (30vw; en pantallas grandes, desde 1536 px, el 24 %),
                crema, con una línea fina a la izquierda; entra deslizándose desde el borde. Dentro, su
                propia rejilla (6 columnas en móvil, 4 en escritorio). Cada pieza: la foto (3 / 4; móvil,
                de 2 columnas; escritorio, de 1) y, a su derecha, el nombre y el precio, centrados con la
                foto; «Eliminar» abajo a la derecha, a la altura del pie de la foto. Una línea fina entre
                piezas. Abajo, el subtotal y «Checkout», cada uno en su fila entre líneas (el envío se elige
                en la página de pago). */}
            <aside
              id="cart-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Carrito"
              inert={!open}
              // Entrada como la del menú: el panel aparece con un fundido (0,6 s) y su contenido, un poco
              // después (0,15 s), también con un fundido.
              className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-[rgba(243,240,231,0.9)] backdrop-blur-[14px] text-sm transition-[opacity,visibility,translate] duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:w-[30vw] 2xl:w-[24vw] lg:border-l lg:border-line lg:bg-background lg:backdrop-blur-none lg:[--cols:4] [&>*]:transition-opacity [&>*]:duration-500 ${open ? "visible opacity-100 lg:translate-x-0 [&>*]:opacity-100 [&>*]:delay-150" : "pointer-events-none invisible opacity-0 lg:translate-x-full [&>*]:opacity-0"}`}
            >
              {/* Todo en la rejilla de la web (page-grid), sin título (el panel se llama «Carrito» para
                  los lectores de pantalla: aria-label). «Cerrar», arriba a la derecha. */}
              <div className="mt-[var(--header-top)] flex h-[var(--header-h)] shrink-0 items-center justify-between px-[var(--margin)] pt-[var(--safe-top)] text-md">
                {/* «Carrito» a la izquierda del panel y «Cerrar» a la derecha. */}
                <h2>Carrito</h2>
                <button type="button" onClick={close} className="link">
                  Cerrar
                </button>
              </div>

              {!cart || cart.items.length === 0 ? (
                // Avisos en la rejilla, en las columnas del contenido (escritorio: desde la 3).
                <div className="page-grid pt-[60px]">
                  <p className="col-span-6 text-muted lg:col-span-4 lg:col-start-1">Tu carrito está vacío.</p>
                </div>
              ) : (
                <>
                  <ul data-scroll-allow className="page-grid flex-1 content-start overflow-y-auto overscroll-contain pt-[60px] lg:pt-[15px]">
                    {cart.items.map((item) => (
                      <li
                        key={item.key}
                        className="relative col-span-6 grid grid-cols-subgrid items-center border-b border-line py-[30px] first:pt-0 last:border-b-0 lg:col-span-4 lg:col-start-1"
                      >
                        <Link
                          href={`/producto/${item.slug}`}
                          onClick={close}
                          className="relative col-span-2 aspect-[3/4] overflow-hidden bg-background-dark lg:col-span-1"
                        >
                          {item.image && (
                            <Picture
                              src={item.image}
                              alt={item.name}
                              className="object-cover"
                            />
                          )}
                        </Link>
                        <div className="col-span-4 min-w-0 lg:col-span-3">
                          <Link
                            href={`/producto/${item.slug}`}
                            onClick={close}
                            className="link"
                          >
                            {item.name}
                          </Link>
                          {/* Variación en la misma línea, solo el valor: «Marco de fotos | Azul». */}
                          {item.variation && (
                            <span>
                              {" | "}
                              {item.variation
                                .split(" · ")
                                .map((part) => part.split(": ").slice(1).join(": ") || part)
                                .join(" | ")}
                            </span>
                          )}
                          {item.quantity > 1 && (
                            <span className="text-muted">
                              {" "}
                              × {item.quantity}
                            </span>
                          )}
                          <p className="text-muted">
                            {formatMoney(item.lineSubtotal, cart.currency)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          className="link absolute bottom-[30px] right-0 text-xs disabled:opacity-40"
                        >
                          Eliminar
                        </button>
                      </li>
                    ))}
                  </ul>

                  <div className="page-grid shrink-0 pb-[calc(var(--margin)+var(--safe-bottom))] text-md">
                    <div className="col-span-6 flex items-baseline justify-between border-y border-line py-[15px] lg:col-span-4 lg:col-start-1">
                      <p>Subtotal</p>
                      <p>{formatMoney(cart.subtotal, cart.currency)}</p>
                    </div>
                    {/* Envío a domicilio con el precio de Packlink PRO para el país y código postal. */}
                    <ShippingQuote
                      items={cart.items.map((i) => ({ key: i.key, quantity: i.quantity }))}
                      currency={cart.currency}
                      countries={countries}
                      onChange={onShipping}
                    />
                    {shipping?.kind === "quote" && (
                      <div className="col-span-6 flex items-baseline justify-between border-b border-line py-[15px] lg:col-span-4 lg:col-start-1">
                        <p>Total</p>
                        <p>{formatMoney(cart.subtotal + shipping.price, cart.currency)}</p>
                      </div>
                    )}
                    <div className="col-span-6 flex items-baseline justify-between gap-[15px] border-b border-line py-[15px] lg:col-span-4 lg:col-start-1">
                      <p role="alert" className="min-w-0 text-xs text-red-700">{payError}</p>
                      <button
                        type="button"
                        disabled={paying || !shipping}
                        onClick={async () => {
                          setPaying(true);
                          setPayError(null);
                          try {
                            const res = await fetch("/api/checkout", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                items: cart.items.map((i) => ({ key: i.key, quantity: i.quantity })),
                                shipping: shipping?.kind === "quote" ? { country: shipping.country, zip: shipping.zip } : undefined,
                              }),
                            });
                            const data = (await res.json().catch(() => ({}))) as { url?: string; session?: string; error?: string };
                            if (data.url) {
                              try {
                                if (data.session) sessionStorage.setItem(PENDING_KEY, data.session);
                              } catch {}
                              // Al pago de Stripe (fuera de la web).
                              window.location.assign(data.url);
                              return;
                            }
                            setPayError(data.error || "No se ha podido iniciar el pago. Inténtalo de nuevo.");
                          } catch {
                            setPayError("No se ha podido iniciar el pago. Inténtalo de nuevo.");
                          }
                          setPaying(false);
                        }}
                        className="link group shrink-0 disabled:opacity-40"
                      >
                        {/* Al pasar el ratón, la flecha y el texto se desplazan un poco a la derecha. */}
                        <span className="inline-block transition-transform duration-300 ease-out group-hover:translate-x-[5px]">
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 9 10"
                            width="9"
                            height="10"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="0.7"
                            className="mr-[6px] inline-block align-[-1px]"
                          >
                            <path d="M0 5h8.3M4 1l4.3 4L4 9" />
                          </svg>
                          {paying ? "Un momento…" : "Checkout"}
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </aside>
          </>,
          document.body,
        )}
    </>
  );
}

/** Lo que cuesta el envío de una zona (gratis a partir de su importe, si tiene). */
