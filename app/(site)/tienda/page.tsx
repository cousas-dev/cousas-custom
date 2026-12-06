import { DropGate } from "@/components/DropGate";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductGrid } from "@/components/ProductGrid";
import { EncargosBanner } from "@/components/EncargosBanner";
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
 * Tienda: el título en la columna 1, a media altura de la pantalla y quieto al bajar (escritorio;
 * en móvil, arriba), las piezas de 3 en 3 en la 2-10 y el banner de encargos.
 */
export default function ShopPage() {
  return (
    <>
      <Suspense fallback={null}>
        <DropGate />
      </Suspense>
      <div className="page-grid page-top">
        <div className="col-span-6 mb-[40px] lg:col-span-1 lg:mb-0">
          <h1 className="center-sticky max-lg:text-[14px]">Tienda</h1>
        </div>
        {/* Mientras llegan las piezas, un hueco del alto de la pantalla (que no asome el pie). */}
        <Suspense fallback={<div className="col-span-6 min-h-svh lg:col-span-9 lg:col-start-2" />}>
          <AllProducts />
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <EncargosBanner />
      </Suspense>
    </>
  );
}
