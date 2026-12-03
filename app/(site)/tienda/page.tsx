import { DropGate } from "@/components/DropGate";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { ProductGrid } from "@/components/ProductGrid";
import { getProducts } from "@/lib/shop/catalog";
import { pageMetadata } from "@/lib/seo";
import { getSiteSeo } from "@/lib/content";

// El SEO elegido en Studio → Páginas → Tienda.
export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSiteSeo().catch(() => null);
  return pageMetadata({
    title: "Tienda",
    description: "Todas las piezas de Cousas: cerámica hecha a mano.",
    path: "/tienda",
    seo: seo?.tienda,
  });
}

async function AllProducts() {
  const products = await getProducts({ perPage: 48 });
  return <ProductGrid products={products} />;
}

/**
 * Tienda (Figma «shop»).
 * Escritorio (10 columnas): 2 productos por fila (columnas 3-6 y 7-10): la foto de 2 columnas y, a
 * su derecha, el nombre y el precio, centrados con ella (globals.css, «.product-grid»). La primera
 * fila, con las fotos centradas en vertical en la pantalla; entre filas, lo justo para que la
 * segunda asome como el bloque 2 de la ficha ((1 col + gutter) × 2/3 + 90 px). El título
 * «Tienda» (columna 1, al tamaño de título), fijo en el centro de la pantalla. Después, el pie.
 * Móvil (6 columnas): el título arriba y un producto por fila, con la foto en la 1-3 y el nombre y el
 * precio a su derecha (como en escritorio); después, el pie.
 */
export default function ShopPage() {
  // Con pocas piezas (o ninguna), el pie queda abajo del todo de la pantalla, como en las páginas
  // cortas (WithFooter): todo mide al menos la pantalla y el bloque de productos ocupa lo que sobra.
  return (
    <div className="flex min-h-svh flex-col">
      <Suspense fallback={null}>
        <DropGate />
      </Suspense>
      <div
        className="page-grid flex-1 content-start items-start pt-[var(--content-top)] lg:pt-[max(var(--ficha-arriba),calc((100svh-(2*var(--col)+var(--gutter))*4/3)/2))]"
      >
        {/* Escritorio: el título (columna 1, al tamaño de título), a la altura del centro de las
            fotos de la primera fila; se queda fijo en el centro de la pantalla al bajar y se para a
            la altura del centro de las fotos de la última fila (su celda acaba media foto antes). */}
        <h1
          className="page-title col-span-6 mb-[25px] text-lg lg:col-span-1 lg:mb-[calc((2*var(--col)+var(--gutter))*2/3)] lg:self-stretch lg:text-lg"
        >
          {/* Alto de la foto (2 columnas, 3 / 4): (2 col + gutter) × 4/3; su mitad, × 2/3. */}
          <span className="block lg:sticky lg:top-[50svh] lg:mt-[calc((2*var(--col)+var(--gutter))*2/3)] lg:-translate-y-1/2">
            Tienda
          </span>
        </h1>
        <div className="product-grid col-span-6 grid grid-cols-subgrid gap-y-[50px] lg:col-span-8 lg:col-start-3 lg:gap-y-[calc((var(--col)+var(--gutter))*2/3+90px)]">
          <Suspense fallback={null}>
            <AllProducts />
          </Suspense>
        </div>
      </div>
      <div className="lg:mt-[200px]">
        <Footer />
      </div>
    </div>
  );
}
