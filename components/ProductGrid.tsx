import type { Product } from "@/lib/shop/types";
import { ProductCard } from "./ProductCard";

/**
 * Las tarjetas de la tienda (y de la home). Va en la rejilla de la página:
 * escritorio, 3 por fila, de 2 columnas cada una y una columna vacía entre ellas (de la 2 a la 9); móvil, una por fila
 * a todo el ancho.
 */
export function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return <p className="col-span-6 lg:col-span-9 lg:col-start-2">Todavía no hay productos publicados.</p>;
  }
  return (
    <div className="col-span-6 grid gap-y-[50px] lg:col-span-8 lg:col-start-2 lg:grid-cols-3 lg:gap-x-[calc(var(--col)+2*var(--gutter))] lg:gap-y-[100px]">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 3} sizes="(min-width: 1024px) 20vw, 100vw" />
      ))}
    </div>
  );
}
