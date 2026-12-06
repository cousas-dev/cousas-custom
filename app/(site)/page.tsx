import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { DropBanner } from "@/components/DropBanner";
import { ProductGrid } from "@/components/ProductGrid";
import { EncargosBanner } from "@/components/EncargosBanner";
import { getHome, getSiteSeo, isDropClosing } from "@/lib/content";
import { getProducts } from "@/lib/shop/catalog";
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";

// Como en Tatsmood: título solo «Cousas» e imagen para redes la primera foto de la home.
// El SEO elegido en Studio → Páginas → Home manda sobre la imagen automática.
export async function generateMetadata(): Promise<Metadata> {
  const [home, seo] = await Promise.all([
    getHome().catch(() => null),
    getSiteSeo().catch(() => null),
  ]);
  return {
    ...pageMetadata({
      description: SITE_DESCRIPTION,
      path: "/",
      image: home?.images[0],
      seo: seo?.home,
    }),
    title: { absolute: SITE_NAME },
  };
}

/**
 * Home, como la tienda: el título (columna 1, a media altura, quieto al bajar), el anuncio del
 * próximo drop (si lo hay; mientras dura, la tienda está cerrada) o las piezas, y el banner de
 * encargos.
 */
export default function HomePage() {
  return (
    // Mientras llega, un hueco del alto de la pantalla (que no asome el pie).
    <Suspense fallback={<div className="min-h-svh" />}>
      <HomeContent />
    </Suspense>
  );
}

/**
 * Si el drop está anunciado depende de la hora de ahora: se decide en cada visita (connection()),
 * no al generar la página. Sin esto, Next.js avisaba de que se leía la hora (Date.now) al
 * prerenderizar.
 */
async function HomeContent() {
  await connection();
  const { drop } = await getHome().catch(() => ({ drop: { active: false, name: "", date: null, description: "" } }));
  const closed = isDropClosing(drop);
  return (
    <>
      <div className="page-grid page-top">
        <div className="col-span-6 mb-[40px] lg:col-span-1 lg:mb-0">
          {/* La home es la tienda: el mismo título. */}
          <h1 className="center-sticky">Tienda</h1>
        </div>
        {closed && drop.date ? (
          <section className="col-span-6 lg:col-span-9 lg:col-start-2">
            <DropBanner name={drop.name} date={drop.date} description={drop.description} />
          </section>
        ) : (
          <Latest />
        )}
      </div>
      {!closed && <EncargosBanner />}
    </>
  );
}

/** Las piezas, en el orden de la tienda. */
async function Latest() {
  const products = await getProducts({ perPage: 48 }).catch(() => []);
  return <ProductGrid products={products} />;
}
