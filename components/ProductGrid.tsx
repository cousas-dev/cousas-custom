import type { Product } from "@/lib/shop/types";
import { ProductCard } from "./ProductCard";

/**
 * Productos de la tienda (Figma). Van directamente en la rejilla general de la página (el
 * contenedor es la rejilla de la página con subgrid, app/tienda/page.tsx; reglas en globals.css,
 * «.product-grid»): móvil, 2 por fila (columnas 1-3 y 4-6); escritorio, 3 por fila, de 3
 * columnas cada uno.
 */
export function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return <p className="col-span-full text-muted">Todavía no hay productos publicados.</p>;
  }
  return products.map((p) => <ProductCard key={p.id} product={p} />);
}
