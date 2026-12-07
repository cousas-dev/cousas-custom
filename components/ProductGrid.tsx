import type { Product } from "@/lib/shop/types";
import { ProductCard } from "./ProductCard";

/**
 * Las tarjetas de la tienda (y de la home). Va en la rejilla de la página:
 * escritorio, una por fila, de 4 columnas (de la 4 a la 7); móvil, una por fila
 * a todo el ancho.
 */
export function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return <p className="col-span-6 lg:col-span-9 lg:col-start-2">Todavía no hay productos publicados.</p>;
  }
  return (
    <div className="col-span-6 grid gap-y-[100px] lg:col-span-4 lg:col-start-4 lg:gap-y-[200px]">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 2} sizes="(min-width: 1024px) 40vw, 100vw" />
      ))}
    </div>
  );
}
