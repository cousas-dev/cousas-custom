"use client";

import { Children, useEffect, useState } from "react";

/**
 * Pone sus hijos en orden aleatorio, distinto en cada visita. La página se genera de antemano (en
 * el mismo orden para todos) y el orden se mezcla en el navegador, nada más cargar: así no hace
 * falta generar la página en cada visita.
 */
export function Shuffle({ children, enabled = true }: { children: React.ReactNode; enabled?: boolean }) {
  const items = Children.toArray(children);
  const [order, setOrder] = useState<number[] | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const idx = items.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el orden al azar solo puede decidirse en el navegador
    setOrder(idx);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- una vez, al cargar
  }, []);

  return <>{order ? order.map((i) => items[i]) : items}</>;
}
