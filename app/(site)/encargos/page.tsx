import { EncargoForm } from "@/components/EncargoForm";
import { EncargoPhotos } from "@/components/EncargoPhotos";
import { Picture } from "@/components/Picture";
import { decodeEntities } from "@/lib/format";
import { pageContentMetadata } from "@/components/PageContent";
import { Suspense } from "react";
import { connection } from "next/server";
import { getEncargosPage, getHome, getPage, isDropClosing } from "@/lib/content";
import { getProducts } from "@/lib/shop/catalog";
import { ProductRow } from "@/components/ProductRow";

export function generateMetadata() {
  return pageContentMetadata("encargos", "/encargos", "Encargos");
}

/**
 * Encargos (Studio → Páginas → «Encargos»). Escritorio: el título (columna 1) y el texto con el
 * formulario (7-9) a media altura de la pantalla, quietos al bajar, y las fotos una debajo de otra en
 * la 2-5. Debajo, «Productos destacados». Móvil: el texto y el formulario y debajo las fotos.
 */
async function EncargosContent() {
  const [page, { images, types }] = await Promise.all([
    getPage("encargos").catch(() => null),
    getEncargosPage().catch(() => ({ images: [], types: [] })),
  ]);
  const title = page?.title ?? "Encargos";
  const html = page?.html ?? "";
  return (
    <>
      <div className="page-grid page-top">
        <div className="col-span-6 mb-[30px] lg:col-span-1 lg:mb-0">
          <h1 className="center-sticky">{decodeEntities(title)}</h1>
        </div>
        <div className="col-span-6 lg:col-span-3 lg:col-start-7 lg:row-start-1">
          <div className="center-sticky">
            <div className="grid gap-[15px]" dangerouslySetInnerHTML={{ __html: html }} />
            <div className="mt-[50px]">
              <EncargoForm types={types} />
            </div>
          </div>
        </div>
        {/* Las fotos de Studio → Páginas → Encargos. Móvil: una sola foto en el centro con una flecha a
            cada lado (components/EncargoPhotos.tsx). Escritorio: una debajo de otra en las columnas 2-5. */}
        <EncargoPhotos images={images} />
        {images.length > 0 && (
          <div className="col-span-4 col-start-2 row-start-1 hidden gap-[var(--gutter)] lg:grid">
            {images.map((img, i) => (
              <div key={`${img.url}-${i}`} className="photo-bg relative aspect-[3/4] overflow-hidden">
                <Picture
                  src={img.url}
                  srcSet={img.srcset}
                  focal={img.focal}
                  crop={img.crop}
                  alt={img.alt}
                  sizes="40vw"
                  className="object-cover"
                  priority={i === 0}
                  only="desktop"
                />
              </div>
            ))}
          </div>
        )}
      </div>
      <Suspense fallback={null}>
        <FeaturedProducts />
      </Suspense>
    </>
  );
}

/**
 * «Productos destacados». Con un drop anunciado (tienda cerrada) no sale: depende de la hora, así
 * que se comprueba en cada visita (connection) y va en su propio <Suspense> (al final de la página:
 * si llega un instante después, no mueve nada de lo de arriba).
 */
async function FeaturedProducts() {
  await connection();
  const home = await getHome().catch(() => null);
  if (home && isDropClosing(home.drop)) return null;
  const products = await getProducts({ perPage: 48 }).catch(() => []);
  return <ProductRow title="Productos destacados" products={products} shuffle />;
}

// Sin <Suspense> (salvo los destacados, abajo del todo): todo lo que pide está en caché, así que la página entera sale ya en el primer
// HTML. Si no, al recargar con el scroll abajo se veía un instante el principio de la página
// (el navegador no podía volver a la posición hasta que llegaba el resto).
export default function EncargosPage() {
  return <EncargosContent />;
}
