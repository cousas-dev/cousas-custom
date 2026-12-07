import { ArrowLink } from "./Arrow";
import { Picture } from "./Picture";
import { getEncargos, type Photo } from "@/lib/content";

/**
 * Banner de encargos (Studio → Páginas → Tienda → Banner de encargos), en la ficha, la tienda y
 * «Sobre mí». Escritorio: la foto en las columnas 2-6 y el texto en la 8-9, arriba, con
 * «→ Encargos» debajo. Móvil: el texto y debajo la foto.
 */
export async function EncargosBanner() {
  const { text, images } = await getEncargos().catch(() => ({
    text: "",
    images: [] as Photo[],
  }));
  const img = images[0];
  if (!img && !text) return null;
  return (
    <section aria-label="Encargos" className="page-grid block-gap items-start">
      {/* Escritorio: el texto baja con la página mientras pasa la foto (sticky, a 100 px del borde de
          arriba, como el comienzo de las páginas). La columna ocupa todo el alto de la foto
          (self-stretch) para que tenga recorrido. */}
      <div className="col-span-6 lg:col-span-2 lg:col-start-8 lg:row-start-1 lg:self-stretch">
        <div className="lg:sticky lg:top-[calc(var(--header-h)+50px)]">
          {text && (
            <div
              className="grid gap-[15px] min-[1800px]:w-[60%]"
              dangerouslySetInnerHTML={{ __html: text }}
            />
          )}
          <ArrowLink href="/encargos" className="mt-[30px]">
            Encargos
          </ArrowLink>
        </div>
      </div>
      {img && (
        <div className="photo-bg relative col-span-6 mt-[40px] aspect-[3/4] overflow-hidden lg:col-span-5 lg:col-start-2 lg:row-start-1 lg:mt-0">
          <Picture
            src={img.url}
            srcSet={img.srcset}
            focal={img.focal}
            crop={img.crop}
            alt={img.alt}
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      )}
    </section>
  );
}
