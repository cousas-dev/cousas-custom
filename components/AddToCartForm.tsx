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
 * Producto con variaciones (colores): las casillas de color y, debajo, «Añadir al carrito» de la
 * elegida. La elección se comparte con las fotos de la ficha (components/VariantSlot.tsx) y con
 * la otra copia del selector (escritorio y barra de móvil), a la derecha. `align`: «end»
 * (escritorio): las casillas van por encima, sin ocupar sitio (absolute), así lo que se centra en
 * la pantalla es la línea de «Añadir al carrito»; «stack» (barra de móvil): casillas y botón como un
 * bloque (ocupan sitio), para centrarlo en la barra.
 */
export function VariantAddToCart({
  productId,
  defaultId,
  variants,
  align = "end",
}: {
  productId: string;
  defaultId: string;
  variants: CartVariant[];
  align?: "end" | "stack";
}) {
  const selected = useSyncExternalStore(
    subscribeVariant,
    () => getSelectedVariant(productId),
    () => null,
  );
  const current = variants.find((v) => v.id === selected) ?? variants.find((v) => v.id === defaultId) ?? variants[0];
  return (
    <div className={align === "stack" ? "flex flex-col items-end gap-[5px]" : "relative"}>
      <div role="radiogroup" aria-label="Color" className={`flex gap-[5px] ${align === "stack" ? "" : "absolute bottom-full right-0 mb-[5px]"}`}>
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
                setSelectedVariant(productId, v.id);
                // Las fotos cambian al color elegido: se ven desde el principio de la ficha.
                window.scrollTo({ top: 0 });
              }}
              className={`cursor-pointer size-[15px] ${active ? "" : "opacity-30"}`}
              style={{ backgroundColor: v.swatch || "#d9d4d4" }}
            />
          );
        })}
      </div>
      {current && <AddToCartForm product={current.cart} disabled={current.soldOut} />}
    </div>
  );
}

/**
 * «Añadir al carrito»: texto que se pulsa. Pasa a «Añadiendo…» un momento (0,7 s) y después la
 * pieza se añade al carrito y el panel se abre. Cada pieza es única: si ya está en el carrito, sale en gris y no se puede pulsar; sin
 * unidades, «Vendido».
 */
export function AddToCartForm({
  product,
  disabled,
}: {
  product: OptimisticProduct;
  disabled: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const cart = useSyncExternalStore(subscribeCart, getCartSnapshot, () => null);
  const inCart = !!cart?.items.some((i) => i.productId === product.productId);

  if (disabled) return <span className="opacity-40">Vendido</span>;
  if (inCart && !adding) {
    return (
      <span className="opacity-40" aria-disabled="true" title="Ya está en tu carrito">
        Añadir al carrito
        <span className="sr-only"> (ya está en tu carrito)</span>
      </span>
    );
  }
  return (
    <span className="relative">
      <button
        type="button"
        className="cursor-pointer"
        disabled={adding}
        onClick={async () => {
          setError(null);
          // «Añadiendo…» un momento y después se añade y se abre el carrito.
          setAdding(true);
          await new Promise((r) => setTimeout(r, 700));
          const result = await addToCart(product);
          setAdding(false);
          if (result?.status !== "success") setError(result?.message || "No se ha podido añadir al carrito.");
        }}
      >
        {adding ? "Añadiendo…" : "Añadir al carrito"}
      </button>
      {/* El aviso, por encima del resto (absolute): «Añadir al carrito» no se mueve. */}
      {error && <span className="absolute bottom-full right-0 mb-1 w-[200px] text-right text-red-700">{error}</span>}
    </span>
  );
}
