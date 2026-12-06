import { EncargoForm } from "@/components/EncargoForm";
import { Picture } from "@/components/Picture";
import { decodeEntities } from "@/lib/format";
import { pageContentMetadata } from "@/components/PageContent";
import { getEncargosPage, getPage } from "@/lib/content";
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
  const [page, { images, types }, products] = await Promise.all([
    getPage("encargos").catch(() => null),
    getEncargosPage().catch(() => ({ images: [], types: [] })),
    getProducts({ perPage: 48 }).catch(() => []),
  ]);
  const title = page?.title ?? "Encargos";
  // Sin la frase «Te contestaré en cuanto me sea posible.» del final del texto del Studio (se
  // quitó del diseño). Lo ideal es borrarla también en Studio → Páginas → «Encargos».
  const html = (page?.html ?? "").replace(/\s*Te contestaré en cuanto me sea posible\.?/g, "");
  return (
    <>
      <div className="page-grid page-top">
        <div className="col-span-6 mb-[40px] lg:col-span-1 lg:mb-0">
          <h1 className="center-sticky">{decodeEntities(title)}</h1>
        </div>
        <div className="col-span-6 lg:col-span-3 lg:col-start-7 lg:row-start-1">
          <div className="center-sticky">
            <div className="grid gap-[15px]" dangerouslySetInnerHTML={{ __html: html }} />
            <div className="mt-[50px]">
              <EncargoForm types={types} split />
            </div>
          </div>
        </div>
        {/* Las fotos de Studio → Páginas → Encargos. */}
        {images.length > 0 && (
          <div className="col-span-6 mt-[60px] grid gap-[var(--gutter)] lg:col-span-4 lg:col-start-2 lg:row-start-1 lg:mt-0">
            {images.map((img, i) => (
              <div key={`${img.url}-${i}`} className="photo-bg relative aspect-[3/4] overflow-hidden">
                <Picture
                  src={img.url}
                  srcSet={img.srcset}
                  focal={img.focal}
                  crop={img.crop}
                  alt={img.alt}
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="object-cover"
                  priority={i === 0}
                />
              </div>
            ))}
          </div>
        )}
      </div>
      <ProductRow title="Productos destacados" products={products.slice(0, 8)} />
    </>
  );
}

// Sin <Suspense>: todo lo que pide está en caché, así que la página entera sale ya en el primer
// HTML. Si no, al recargar con el scroll abajo se veía un instante el principio de la página
// (el navegador no podía volver a la posición hasta que llegaba el resto).
export default function EncargosPage() {
  return <EncargosContent />;
}
