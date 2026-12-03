"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Copia de la lista en orden aleatorio (Fisher-Yates). */
function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Card = { id: string; node: ReactNode };

/**
 * «Productos relacionados» en orden aleatorio, distinto en cada visita (como en Tatsmood): primero
 * los de la misma categoría (mezclados entre sí) y, si no llegan, otros de la tienda (también
 * mezclados).
 *
 * La ficha se sirve ya generada desde la caché (igual para todos), así que la mezcla se hace en
 * el navegador al cargar. El primer pintado usa el orden que llega del servidor, para que el HTML
 * coincida con el del servidor; justo después se mezcla. El bloque está al final de la página,
 * así que el cambio no se llega a ver.
 * `itemClassName(i)`: clases de cada hueco (p. ej. el tercero, oculto en móvil).
 */
export function RelatedShuffle({
  same,
  others,
  count,
  itemClassName,
}: {
  same: Card[];
  others: Card[];
  count: number;
  itemClassName: string[];
}) {
  const [cards, setCards] = useState(() => [...same, ...others].slice(0, count));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mezcla solo en el navegador (ver arriba)
    setCards([...shuffle(same), ...shuffle(others)].slice(0, count));
  }, [same, others, count]);

  return cards.map((c, i) => (
    <div key={c.id} className={itemClassName[i]}>
      {c.node}
    </div>
  ));
}
