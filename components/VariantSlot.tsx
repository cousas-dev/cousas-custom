"use client";

import { useSyncExternalStore } from "react";
import { getSelectedVariant, subscribeVariant } from "@/lib/variant-store";

/**
 * Hueco de la ficha que cambia con la variación elegida (p. ej. las fotos de cada color). Recibe
 * ya pintado (en el servidor) lo de cada variación y enseña solo lo de la elegida; mientras no se
 * ha elegido ninguna, la de por defecto.
 */
export function VariantSlot({
  productId,
  defaultId,
  views,
}: {
  productId: string;
  defaultId: string;
  views: Record<string, React.ReactNode>;
}) {
  const selected = useSyncExternalStore(
    subscribeVariant,
    () => getSelectedVariant(productId),
    () => null,
  );
  const id = selected != null && selected in views ? selected : defaultId;
  return <>{views[id] ?? null}</>;
}
