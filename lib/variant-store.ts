"use client";

// Variación elegida (p. ej. el color) en la ficha de un producto variable. La comparten el
// selector de colores y «Añadir al carrito» (que salen dos veces: escritorio y barra de móvil) y
// los huecos de fotos de la ficha (components/VariantSlot.tsx), que cambian con el color.
// Se guarda por producto: al volver a una ficha, sigue elegido el color de antes.

const selected = new Map<string, string>();
const listeners = new Set<() => void>();

export function subscribeVariant(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getSelectedVariant = (productId: string) => selected.get(productId) ?? null;

export function setSelectedVariant(productId: string, variationId: string) {
  if (selected.get(productId) === variationId) return;
  selected.set(productId, variationId);
  listeners.forEach((l) => l());
}
