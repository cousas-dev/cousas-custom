import { EncargoForm } from "@/components/EncargoForm";
import { Picture } from "@/components/Picture";
import { Footer } from "@/components/Footer";
import { decodeEntities } from "@/lib/format";
import { pageContentMetadata } from "@/components/PageContent";
import { getEncargosPage, getPage } from "@/lib/content";

export function generateMetadata() {
  return pageContentMetadata("encargos", "/encargos", "Encargos");
}

/**
 * Encargos (Figma «encargos»): título, el texto (Studio → Páginas → «Encargos»), el formulario
 * y, en escritorio, fotos del proceso (detalle abajo, en el código).
 * Móvil: lo mismo, uno debajo de otro.
 */

async function EncargosContent() {
  const [page, { images, types }] = await Promise.all([
    getPage("encargos").catch(() => null),
    getEncargosPage().catch(() => ({ images: [], types: [] })),
  ]);
  const title = page?.title ?? "Encargos";
  // Sin la frase «Te contestaré en cuanto me sea posible.» del final del texto del Studio (se
  // quitó del diseño). Lo ideal es borrarla también en Studio → Páginas → «Encargos».
  const html = (page?.html ?? "").replace(/\s*Te contestaré en cuanto me sea posible\.?/g, "");
  const paragraphs = html.match(/<p\b[^>]*>[\s\S]*?<\/p>/g) ?? [];
  return (
    <>
      {/* Móvil (6 columnas): lo mismo que en escritorio, uno debajo de otro: el título, los
          párrafos y el formulario, a todo el ancho (en una sola columna), y las
          fotos, en una fila con scroll horizontal. Después, el pie. */}
      <div className="lg:hidden">
        <div className="page-grid items-start pt-[var(--content-top)]">
          <h1 className="page-title col-span-6 mb-[25px]">{decodeEntities(title)}</h1>
          <div
            className="wp-content col-span-6 [&>p+p]:!mt-[1em]"
            dangerouslySetInnerHTML={{ __html: paragraphs.join("") }}
          />
          <div className="col-span-6 mt-[70px] grid grid-cols-subgrid">
            <EncargoForm types={types} split />
          </div>
          {/* Las fotos, en una fila con scroll horizontal de borde a borde de la pantalla (como los
              productos relacionados de la ficha): de 4 columnas cada una (se ve una entera y asoma la siguiente), con scroll libre (sin encajar). */}
          <div className="no-scrollbar col-span-6 -mx-[var(--pad-x)] mt-[120px] flex gap-[var(--gutter)] overflow-x-auto overflow-y-hidden overscroll-x-contain px-[var(--pad-x)]">
            {images.map((img, i) => (
              <div key={`${img.url}-${i}`} className="relative aspect-[3/4] w-[calc(4*var(--col)+3*var(--gutter))] shrink-0 overflow-hidden bg-background-dark">
                <Picture
                  src={img.url}
                  srcSet={img.srcset}
                  focal={img.focal}
                  crop={img.crop}
                  alt={img.alt}
                  sizes="66vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>
        <Footer />
      </div>
      {/* Escritorio (10 columnas, Figma «encargos»):
          - A la izquierda (2-4), las fotos de Studio → Páginas → Encargos, una debajo de
            otra, en 3 / 4.
          - El título en la columna 1, fijo en el centro de la pantalla.
          - A la derecha (6-10): los párrafos (el
            el primero en la 6-7 y el segundo en la 8-9), y 70 px por debajo el formulario (6-9, con «Enviar»):
            todo el bloque, fijo y centrado en vertical en la pantalla mientras pasan las fotos.
          Después, el pie. */}
      <div className="max-lg:hidden">
        <div className="page-grid items-start pt-[calc(var(--header-h)+40px)]">
          {/* El título (columna 1, al tamaño de título), centrado en vertical en una caja sticky de
              la altura de la pantalla: se queda en el centro mientras pasan las fotos. */}
          <div className="col-span-1 col-start-1 row-start-1 self-stretch">
            <div className="sticky top-0 -mt-[calc(var(--header-h)+40px)] flex h-svh items-center">
              <h1 className="page-title text-lg">{decodeEntities(title)}</h1>
            </div>
          </div>
          <div className="col-span-3 col-start-2 row-start-1 grid gap-[var(--gutter)]">
            {/* Las fotos de Studio → Páginas → Encargos (en su orden), en 3 / 4. */}
            {images.map((img, i) => (
              <div key={`${img.url}-${i}`} className="relative aspect-[3/4] overflow-hidden bg-background-dark">
                <Picture
                  src={img.url}
                  srcSet={img.srcset}
                  focal={img.focal}
                  crop={img.crop}
                  alt={img.alt}
                  sizes="30vw"
                  className="object-cover"
                  priority={i === 0}
                />
              </div>
            ))}
          </div>
          <div className="col-span-5 col-start-6 row-start-1 grid grid-cols-subgrid self-stretch">
            {/* Los párrafos y, 70 px más abajo, el formulario: juntos, centrados en vertical en la
                pantalla (en una caja que va del borde de arriba de la pantalla al de abajo: sube el
                espacio de arriba de la rejilla y mide 100svh). La caja es sticky (arriba del todo):
                el bloque se queda centrado en la pantalla mientras pasan las fotos. */}
            <div className="sticky top-0 col-span-5 -mt-[calc(var(--header-h)+40px)] grid h-svh grid-cols-subgrid content-center items-start gap-y-[70px] self-start">
              {/* Los párrafos, uno al lado de otro: el primero en la 6-7 y el
                  segundo (y los siguientes) en la 8-9, un 5 % más estrechos por la derecha (15 % en pantallas grandes). */}
              <div className="col-span-4 col-start-1 row-start-1 grid grid-cols-subgrid items-start">
                <div
                  className="wp-content col-span-2 col-start-1 pr-[5%] 2xl:pr-[15%]"
                  dangerouslySetInnerHTML={{ __html: paragraphs[0] ?? "" }}
                />
                <div
                  className="wp-content col-span-2 col-start-3 pr-[5%] 2xl:pr-[15%] [&>p+p]:!mt-[1em]"
                  dangerouslySetInnerHTML={{ __html: paragraphs.slice(1).join("") }}
                />
              </div>
              <EncargoForm types={types} split />
            </div>
          </div>
        </div>
        <div className="mt-[200px]">
          <Footer />
        </div>
      </div>
    </>
  );
}

// Sin <Suspense>: todo lo que pide está en caché, así que la página entera sale ya en el primer
// HTML. Si no, al recargar con el scroll abajo se veía un instante el principio de la página
// (el navegador no podía volver a la posición hasta que llegaba el resto).
export default function EncargosPage() {
  return <EncargosContent />;
}
