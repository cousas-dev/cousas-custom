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
import { Arrow } from "./Arrow";
import { lockPageScroll } from "@/lib/scroll-lock";
import { ShippingQuote, type ShippingState } from "./ShippingQuote";

const noopSubscribe = () => () => {};

/** Abre el carrito lateral desde cualquier parte. */
export function openCart() {
  setCartOpen(true);
}

/**
 * Carrito lateral, blanco. A pantalla completa (escritorio y móvil), con el logo arriba en el centro
 * como en la cabecera. Aparece y se va al instante, sin fundido. Cerrado queda oculto del todo
 * (visibility: hidden): si no, Safari del iPhone seguía tiñendo la zona de la Dynamic Island. El
 * carrito se guarda en el navegador (lib/cart-store.ts). Abajo, el subtotal, el envío (país y código
 * postal, con el precio de Packlink PRO), el total y «Checkout», que lleva al pago de Stripe.
 */
const PENDING_KEY = "cousas-pago";

export function CartDrawer({ countries }: { countries: string[] }) {
  const cart = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    getServerCartSnapshot,
  );
  const [paying, setPaying] = useState(false);
  const [shipping, setShipping] = useState<ShippingState>(null);
  const onShipping = useCallback((s: ShippingState) => setShipping(s), []);
  // El aviso del último intento de pago («Otra persona está pagando…», «ya no está disponible»…)
  // es sobre las piezas de ese momento: se guarda con el carrito de entonces y, si cambia (se quita
  // una pieza o cambian las unidades), deja de enseñarse.
  const cartSignature = cart?.items.map((i) => `${i.key}:${i.quantity}`).join(",") ?? "";
  const [payErrorFor, setPayErrorFor] = useState<{ message: string; cart: string } | null>(null);
  const payError = payErrorFor && payErrorFor.cart === cartSignature ? payErrorFor.message : null;
  const setPayError = (message: string | null) => setPayErrorFor(message ? { message, cart: cartSignature } : null);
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
  // hasta 10 min). El pago a medias se guarda solo en esta pestaña (sessionStorage): abrir la web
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
    const onShow = (e: PageTransitionEvent) =>
      e.persisted && setCartOpen(false);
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
    return () => {
      document.removeEventListener("keydown", onKey);
      unlock();
    };
  }, [open]);

  const shopClosed = useSyncExternalStore(
    subscribeCart,
    getShopClosedSnapshot,
    () => false,
  );

  const count = cart?.itemCount ?? 0;
  // El panel aparece y desaparece al instante (sin fundido).
  const contentFade = open ? "" : "opacity-0";
  // Con un drop anunciado (tienda cerrada), ni «Carrito» ni su panel.
  if (shopClosed) return null;

  return (
    <>
      <button
        type="button"
        onClick={openCart}
        aria-haspopup="dialog"
        aria-controls="cart-drawer"
      >
        Carrito<span className="ml-[5px]">({count})</span>
      </button>

      {mounted &&
        createPortal(
          <>
            {/* Escritorio: capa con un poco de negro (10 %) y la página desenfocada (15 px) debajo del panel; al
                pulsarla, se cierra el carrito. */}
            {open && <div aria-hidden="true" onClick={close} className="fixed inset-0 z-40 hidden bg-black/10 backdrop-blur-[15px] lg:block" />}
            {/* El panel, crema: en el móvil, a pantalla completa; en escritorio, la mitad de arriba. Aparece al
                instante. Arriba, como la cabecera: «Carrito», el logo en el centro
                y «Cerrar» (en el sitio de «Carrito (n)»). Cada pieza: su foto (3 / 4) y, al lado, el
                nombre con el precio a la derecha y «Eliminar» abajo a la derecha (a la altura del pie de la
                foto). Resumen: subtotal, envío (país y código postal), total y «→ Checkout». */}
            <aside
              id="cart-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Carrito"
              inert={!open}
              // Al instante, sin fundido (móvil y escritorio). Se cambia el color
              // del fondo (no el panel entero): así el logo, que está justo encima del de la cabecera,
              // no cambia nada al abrir ni al cerrar.
              style={{
                backgroundColor: open ? "var(--bg)" : "transparent",
              }}
              // Escritorio: un panel que baja desde arriba, del alto de lo que lleva (crece con cada pieza,
              // como mucho hasta la pantalla entera: entonces las piezas hacen scroll); debajo, la
              // página desenfocada (pulsando en ella, se cierra).
              className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col px-[var(--margin)] lg:bottom-auto lg:h-auto lg:max-h-svh ${open ? "visible" : "pointer-events-none invisible"}`}
            >
              {/* Como la cabecera: el logo en el centro (en el mismo sitio, sin fundido) y «Cerrar» a la
                  derecha del todo, donde está «Carrito (n)». */}
              <div className="relative flex h-[var(--header-h)] shrink-0 items-center justify-end">
                <Link href="/" aria-label="Cousas – inicio" onClick={close} className="absolute left-1/2 -translate-x-1/2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- SVG del logo */}
                  <img src="/logo-cousas-negro.svg" alt="Cousas" width={70} height={26} className="block h-auto w-[70px]" />
                </Link>
                {/* Solo «Cerrar», a la derecha del todo (el título, solo para lectores de pantalla). */}
                <h2 className="sr-only">Carrito</h2>
                {/* Sin transición de opacidad (la de los botones, globals.css): al abrir aparecía con un
                    fundido encima de «Carrito» y se veía un parpadeo. Cerrado, el panel ya es invisible. */}
                <button type="button" onClick={close} className="!transition-none">
                  Cerrar
                </button>
              </div>
              <div className={`flex min-h-0 flex-1 flex-col ${contentFade}`}>
                {!cart || cart.items.length === 0 ? (
                  <div className="grid content-start gap-[30px] pt-[50px] pb-[calc(40px+env(safe-area-inset-bottom))] lg:ml-[calc(3*(var(--col)+var(--gutter)))] lg:w-[var(--w4)] lg:pb-[calc(var(--header-h)+50px)]">
                    <p>Tu carrito está vacío.</p>
                    <Link
                      href="/tienda"
                      onClick={close}
                      className="inline-flex items-center gap-[6px] justify-self-start"
                    >
                      <Arrow />
                      Tienda
                    </Link>
                  </div>
                ) : (
                  // Móvil: las piezas (con scroll) y abajo, fijos, el subtotal, el envío y «Checkout».
                  // Escritorio (panel del alto de lo que lleva): igual, en las 4 columnas del medio (4-7);
                  // el resumen, abajo del panel. La lista crece hasta 3 piezas y asoma un poco la cuarta
                  // (un 30 % de su foto), para que se vea que hay más; se hace scroll dentro de la lista.
                  <div className="flex min-h-0 flex-1 flex-col">
                    <ul
                      data-scroll-allow
                      className="no-scrollbar grid flex-1 content-start gap-y-[30px] overflow-y-auto overscroll-contain pt-[50px] lg:ml-[calc(3*(var(--col)+var(--gutter)))] lg:max-h-[calc(50px+3.3*(var(--col)*0.7*4/3)+3*30px)] lg:w-[var(--w4)]"
                    >
                      {cart.items.map((item) => (
                        <li
                          key={item.key}
                          className="grid grid-cols-6 gap-x-[var(--gutter)] lg:grid-cols-[calc(0.7*var(--col))_1fr]"
                        >
                          <Link
                            href={`/producto/${item.slug}`}
                            onClick={close}
                            aria-label={item.name}
                            className="photo-bg relative col-span-2 block aspect-[3/4] overflow-hidden lg:col-span-1"
                          >
                            {item.image && (
                              <Picture
                                src={item.image}
                                alt={item.name}
                                sizes="(min-width: 1024px) 10vw, 33vw"
                                className="object-cover"
                              />
                            )}
                          </Link>
                          <div className="col-span-4 flex flex-col justify-between lg:col-span-1">
                            <div>
                              {/* El nombre y, en la misma fila, el precio a la derecha del todo; debajo, el
                                color y la cantidad. */}
                              <div className="flex justify-between gap-[15px]">
                                <Link
                                  href={`/producto/${item.slug}`}
                                  onClick={close}
                                >
                                  {item.name}
                                </Link>
                                <p className="shrink-0">
                                  {formatMoney(
                                    item.lineSubtotal,
                                    cart.currency,
                                  )}
                                </p>
                              </div>
                              {item.variation && (
                                <p>
                                  {item.variation
                                    .split(" · ")
                                    .map(
                                      (part) =>
                                        part.split(": ").slice(1).join(": ") ||
                                        part,
                                    )
                                    .join(" · ")}
                                </p>
                              )}
                              {item.quantity > 1 && (
                                <p>Cantidad: {item.quantity}</p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.key)}
                              className="self-end text-black/40"
                            >
                              Eliminar
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>

                    <div className="grid shrink-0 gap-[20px] pt-[30px] pb-[calc(40px+env(safe-area-inset-bottom))] lg:ml-[calc(3*(var(--col)+var(--gutter)))] lg:w-[var(--w4)] lg:pb-[calc(var(--header-h)+50px)]">
                      <div className="flex justify-between">
                        <p>Subtotal</p>
                        <p>{formatMoney(cart.subtotal, cart.currency)}</p>
                      </div>
                      {/* Envío a domicilio con el precio de Packlink PRO para el país y código postal. */}
                      <ShippingQuote
                        items={cart.items.map((i) => ({
                          key: i.key,
                          quantity: i.quantity,
                        }))}
                        currency={cart.currency}
                        countries={countries}
                        onChange={onShipping}
                      />
                      <div className="flex justify-between">
                        <p>Total</p>
                        <p>
                          {shipping?.kind === "quote"
                            ? formatMoney(
                                cart.subtotal + shipping.price,
                                cart.currency,
                              )
                            : "–"}
                        </p>
                      </div>
                      {/* «Checkout», más separado del total. */}
                      <div className="mt-[20px] flex items-center justify-between gap-[15px]">
                        <p role="alert" className="text-[var(--error)]">
                          {payError}
                        </p>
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
                                  items: cart.items.map((i) => ({
                                    key: i.key,
                                    quantity: i.quantity,
                                  })),
                                  shipping:
                                    shipping?.kind === "quote"
                                      ? {
                                          country: shipping.country,
                                          zip: shipping.zip,
                                        }
                                      : undefined,
                                }),
                              });
                              const data = (await res
                                .json()
                                .catch(() => ({}))) as {
                                url?: string;
                                session?: string;
                                error?: string;
                              };
                              if (data.url) {
                                try {
                                  if (data.session)
                                    sessionStorage.setItem(
                                      PENDING_KEY,
                                      data.session,
                                    );
                                } catch {}
                                // Al pago de Stripe (fuera de la web).
                                window.location.assign(data.url);
                                return;
                              }
                              setPayError(
                                data.error ||
                                  "No se ha podido iniciar el pago. Inténtalo de nuevo.",
                              );
                            } catch {
                              setPayError(
                                "No se ha podido iniciar el pago. Inténtalo de nuevo.",
                              );
                            }
                            setPaying(false);
                          }}
                          className="inline-flex shrink-0 items-center gap-[6px] disabled:opacity-40"
                        >
                          <Arrow />
                          {paying ? "Un momento…" : "Checkout"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </>,
          document.body,
        )}
    </>
  );
}

/** Lo que cuesta el envío de una zona (gratis a partir de su importe, si tiene). */
