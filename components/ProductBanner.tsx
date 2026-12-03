import Link from "next/link";
import { Picture } from "./Picture";
import { getEncargos, type Photo } from "@/lib/content";

/**
 * Banner de encargos del final de la ficha de producto (Studio → Páginas → Tienda): la foto, a todo el ancho entre los márgenes, y debajo el texto con su enlace a la
 * página de encargos.
 */
export async function ProductBanner() {
  const { text, images } = await getEncargos().catch(() => ({ text: "", images: [] as Photo[] }));
  const img = images[0];
  return (
    <section aria-label="Encargos">
      {/* La foto, a todo el ancho entre los márgenes de la web (todas las columnas), recortada para
          llenar su caja: móvil, en 3 / 4 (como las fotos de los productos); escritorio, del 80 % del alto de la pantalla. */}
      <div className="page-grid">
        <div className="relative col-span-full aspect-[3/4] overflow-hidden bg-background-dark lg:aspect-auto lg:h-[80svh]">
        {img && (
          <Picture
            src={img.url}
            srcSet={img.srcset}
            focal={img.focal}
            crop={img.crop}
            alt={img.alt}
            sizes="100vw"
            // Escritorio: la foto, a 50 % 85 % dentro de la máscara (en móvil, el centro de interés de
            // la foto). Con !important: gana al object-position que pone Picture.
            className="object-cover lg:![object-position:50%_85%]"
          />
        )}
        </div>
      </div>
      {/* Debajo de la foto, el texto (móvil: a todo el ancho; escritorio: columnas 2-5) y, debajo,
          «Hacer encargo», alineado a la izquierda con el texto (móvil: columna 1; escritorio: 2). */}
      <div className="page-grid mt-[15px]">
        {text && (
          <div
            className="wp-content col-span-6 col-start-1 lg:col-span-4 lg:col-start-2"
            dangerouslySetInnerHTML={{ __html: text }}
          />
        )}
        <div className="col-span-6 col-start-1 mt-[20px] lg:col-span-3 lg:col-start-2">
          <Link href="/encargos" className="link group inline-block">
            {/* Al pasar el ratón, la flecha y el texto se desplazan un poco a la derecha. */}
            <span className="inline-block transition-transform duration-300 ease-out group-hover:translate-x-[5px]">
              <svg
                aria-hidden="true"
                viewBox="0 0 9 10"
                width="9"
                height="10"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.7"
                className="mr-[6px] inline-block align-[-1px]"
              >
                <path d="M0 5h8.3M4 1l4.3 4L4 9" />
              </svg>
              Hacer encargo
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
