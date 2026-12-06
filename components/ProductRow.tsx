import Link from "next/link";
import type { Product } from "@/lib/shop/types";
import { ProductCard } from "./ProductCard";
import { Shuffle } from "./Shuffle";

/**
 * Fila de productos que se desliza de lado («Productos relacionados», «Productos destacados»):
 * el título a la izquierda y «Ver todo» (la tienda) a la derecha; debajo, las tarjetas, de 3
 * columnas en escritorio y de 4 en móvil (la siguiente asoma por la derecha).
 */
export function ProductRow({ title, products, shuffle = false }: { title: string; products: Product[]; shuffle?: boolean }) {
  if (!products.length) return null;
  return (
    <section className="block-gap">
      <div className="flex items-baseline justify-between px-[var(--margin)]">
        <h2>{title}</h2>
        <Link href="/tienda">Ver todo</Link>
      </div>
      {/* El deslizamiento queda dentro de la fila (overflow): la página no se ensancha. */}
      <div className="no-scrollbar mt-[30px] flex gap-[var(--gutter)] overflow-x-auto px-[var(--margin)]">
        {/* shuffle: en orden aleatorio en cada visita. */}
        <Shuffle enabled={shuffle}>
          {products.map((p) => (
            <div key={p.id} className="w-[var(--w4)] shrink-0 lg:w-[var(--w3)]">
              <ProductCard product={p} variant="related" />
            </div>
          ))}
        </Shuffle>
      </div>
    </section>
  );
}
