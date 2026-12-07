import type { Product } from "@/lib/shop/types";
import { ProductCard } from "./ProductCard";

/**
 * Las tarjetas de la tienda (y de la home). Va en la rejilla de la página, de la columna 2 a la 10:
 * escritorio, 3 por fila (3 columnas cada una); móvil, 2 por fila (3 columnas cada una).
 */
export function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return <p className="col-span-6 lg:col-span-9 lg:col-start-2">Todavía no hay productos publicados.</p>;
  }
  return (
    <div className="product-grid col-span-6 grid grid-cols-2 gap-x-[var(--gutter)] gap-y-[50px] lg:col-span-9 lg:col-start-2 lg:grid-cols-3">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 3} />
      ))}
    </div>
  );
}
