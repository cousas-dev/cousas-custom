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
    <section data-lazy-group className="product-row block-gap">
      <div className="flex items-baseline justify-between px-[var(--margin)]">
        <h2>{title}</h2>
        <Link href="/tienda">Ver todo</Link>
      </div>
      {/* El deslizamiento queda dentro de la fila (overflow): la página no se ensancha. «relative»
          hace falta: sin él, lo que va en absolute dentro de las tarjetas (los textos solo para lectores
          de pantalla de las casillas de color, sr-only) no se quedaba dentro de la fila sino que se
          colocaba respecto a la página, fuera de la pantalla, y el móvil la ensanchaba (se veía alejada). */}
      <div className="no-scrollbar relative mt-[30px] flex gap-[var(--gutter)] overflow-x-auto px-[var(--margin)]">
        {/* shuffle: en orden aleatorio en cada visita. */}
        {/* Como mucho 4 tarjetas (al azar entre todas, si se mezclan). */}
        <Shuffle enabled={shuffle} limit={4}>
          {products.map((p) => (
            <div key={p.id} className="product-row-card">
              <ProductCard product={p} variant="related" lazyOnMobile />
            </div>
          ))}
        </Shuffle>
      </div>
    </section>
  );
}
