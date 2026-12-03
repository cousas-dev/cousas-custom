"use client";

import { useState, useSyncExternalStore } from "react";
import {
  addToCart,
  getCartSnapshot,
  subscribeCart,
  type OptimisticProduct,
} from "@/lib/cart-store";
import { getSelectedVariant, setSelectedVariant, subscribeVariant } from "@/lib/variant-store";

/** Una variación (p. ej. un color) para el selector: su casilla y lo que se añade al carrito. */
export type CartVariant = {
  id: string;
  label: string;
  /** Color de la casilla («#8fa2b6»); vacío: casilla con el nombre en texto. */
  swatch: string;
  soldOut: boolean;
  cart: OptimisticProduct;
};

/**
 * Producto con variaciones (colores): las casillas de color y, al lado, «Añadir al carrito» de
 * la elegida. La elección se comparte con las fotos de la ficha (components/VariantSlot.tsx) y
 * con la otra copia del selector (escritorio y barra de móvil).
 */
export function VariantAddToCart({
  productId,
  defaultId,
  variants,
  info,
  row = false,
}: {
  productId: string;
  defaultId: string;
  variants: CartVariant[];
  /** Barra del móvil: las casillas a la izquierda y «Añadir al carrito» a la derecha, en la misma fila. */
  row?: boolean;
  /** Barra del móvil: nombre y precio a la izquierda, las casillas en el centro y «Añadir al carrito» a la derecha. */
  info?: React.ReactNode;
}) {
  const selected = useSyncExternalStore(
    subscribeVariant,
    () => getSelectedVariant(productId),
    () => null,
  );
  const current = variants.find((v) => v.id === selected) ?? variants.find((v) => v.id === defaultId) ?? variants[0];
  const button = current && <AddToCartForm product={current.cart} disabled={current.soldOut} />;
  const swatches = (
    <div role="radiogroup" aria-label="Color" className="flex items-center gap-[8px]">
      {variants.map((v) => {
        const active = v.id === current?.id;
        return (
          <button
            key={v.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={v.soldOut ? `${v.label} (vendido)` : v.label}
            title={v.soldOut ? `${v.label} · vendido` : v.label}
            onClick={() => {
              if (v.id === current?.id) return;
              setSelectedVariant(productId, v.id);
              // Arriba del todo, de golpe (con animación se veían pasar todos los bloques), para ver
              // desde la primera foto el color elegido.
              window.scrollTo({ top: 0, behavior: "instant" });
              // En el móvil, además, la página aparece con un fundido (si no, el cambio es muy brusco).
              const mobile = !window.matchMedia("(min-width: 1024px)").matches;
              const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              if (mobile && !reduce) {
                document.querySelector("main")?.animate([{ opacity: 0 }, { opacity: 1 }], {
                  duration: 450,
                  easing: "ease-out",
                });
              }
            }}
            className={`relative size-[14px] shrink-0 touch-manipulation outline-offset-2 transition-[outline-color] duration-200 before:absolute before:-inset-[6px] before:content-[''] ${active ? "outline outline-1 outline-foreground" : "outline outline-1 outline-transparent hover:outline-line"} ${v.soldOut ? "opacity-35" : ""}`}
            style={{ backgroundColor: v.swatch || undefined }}
          >
            {!v.swatch && <span className="text-[9px]">{v.label.slice(0, 1)}</span>}
            {v.soldOut && (
              <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-px w-[20px] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-foreground" />
            )}
          </button>
        );
      })}
    </div>
  );
  if (info) {
    return (
      <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-[16px]">
        <div>{info}</div>
        {swatches}
        <div className="justify-self-end text-sm">{button}</div>
      </div>
    );
  }
  if (row) {
    return (
      <div className="flex w-full items-center justify-between gap-[15px]">
        {swatches}
        {button}
      </div>
    );
  }
  // Primero el color y debajo «Añadir al carrito»: se elige y luego se añade.
  return (
    <div className="flex flex-col items-end gap-[12px]">
      {swatches}
      {button}
    </div>
  );
}

/**
 * «Añadir al carrito» (en el Figma, «Add to Cart»): un enlace de texto. La pieza aparece al
 * instante en el carrito (versión optimista, lib/cart-store.ts) y el carrito lateral se abre
 * medio segundo después. Sin más unidades libres, sale el aviso debajo.
 * Cada pieza es única: si ya está en el carrito, sale «En tu carrito» en gris y no se puede pulsar.
 */
export function AddToCartForm({
  product,
  disabled,
}: {
  product: OptimisticProduct;
  disabled: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const cart = useSyncExternalStore(subscribeCart, getCartSnapshot, () => null);
  const inCart = !!cart?.items.some((i) => i.productId === product.productId);

  if (disabled) {
    return (
      <div className="text-right">
        <span className="text-muted">Vendido</span>
      </div>
    );
  }

  if (inCart) {
    return (
      <div className="text-right">
        <span
          className="cursor-default text-soft"
          aria-disabled="true"
          title="Ya está en tu carrito"
        >
          {/* Ya en el carrito: el mismo texto, en un gris más claro (--soft) y sin poder pulsarlo. */}
          Añadir al carrito
          <span className="sr-only"> (ya está en tu carrito)</span>
        </span>
      </div>
    );
  }

  return (
    <div className="relative text-right">
      <button
        type="button"
        className="link"
        onClick={async () => {
          setError(null);
          const result = await addToCart(product);
          if (result?.status !== "success")
            setError(result?.message || "No se ha podido añadir al carrito.");
        }}
      >
        Añadir al carrito
      </button>
      {/* El aviso va por encima del resto (absolute), así «Añadir al carrito» no se mueve: en móvil
          sale encima del botón (la barra va pegada abajo) y en escritorio, debajo. */}
      {error && (
        <p className="absolute bottom-full right-0 mb-1 w-[200px] text-sm text-red-700 lg:bottom-auto lg:top-full lg:mb-0 lg:mt-1">
          {error}
        </p>
      )}
    </div>
  );
}
