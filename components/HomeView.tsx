import Link from "next/link";
import { connection } from "next/server";
import { DropBanner } from "@/components/DropBanner";
import { HomeGallery, type HomeGalleryItem } from "@/components/HomeGallery";
import { AutoScroll } from "@/components/AutoScroll";
import { InfiniteGallery } from "@/components/InfiniteGallery";
import { getHome, isDropClosing, type Photo } from "@/lib/content";
import { getProducts } from "@/lib/shop/catalog";

/* Contenido de la home (app/(site)/page.tsx): las fotos que bajan solas, infinitas, y el drop. */

/**
 * Si el drop está anunciado depende de la hora de ahora: se decide en cada visita (connection()),
 * no al generar la página.
 */
export async function HomeContent() {
  await connection();
  const home = await getHome().catch(() => null);
  const drop = home?.drop ?? { active: false, name: "", date: null, description: "" };
  const closed = isDropClosing(drop);
  return (
    <div className="page-top">
      <h1 className="sr-only">Cousas</h1>
      {closed && drop.date ? (
        // Drop anunciado (tienda cerrada): las fotos siguen pasando detrás, sin enlace, y encima,
        // el anuncio en el centro de la pantalla. Por debajo de la cabecera (z-30).
        <>
          <div aria-hidden="true" inert className="drop-gallery">
            <Gallery items={shuffle(await galleryItems(home?.images ?? []))} />
          </div>
          <section aria-label="Próximo drop" className="group/drop pointer-events-none fixed inset-0 z-20">
            {/* Escritorio: al pasar el ratón por el anuncio, como el velo del menú: toda la galería
                desenfocada (15 px, .drop-gallery en globals.css) y encima un poco del crema de la web
                (30 %), con un fundido. */}
            <div
              aria-hidden="true"
              className="invisible absolute inset-0 bg-[color-mix(in_srgb,var(--bg)_30%,transparent)] opacity-0 transition-[opacity,visibility] duration-300 lg:group-hover/drop:visible lg:group-hover/drop:opacity-100"
            />
            {/* El anuncio, en el centro de la pantalla. */}
            <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center px-[var(--margin)] text-center [&>*]:pointer-events-auto">
              <DropBanner name={drop.name} date={drop.date} description={drop.description} />
            </div>
          </section>
        </>
      ) : (
        // Fotos también hacia arriba y bajando sola (ver Gallery, más abajo). Un clic en cualquier
        // sitio (salvo la cabecera) lleva a la tienda: toda la galería es un enlace.
        <Link href="/tienda" aria-label="Ir a la tienda" className="block">
          <Gallery items={shuffle(await galleryItems(home?.images ?? []))} />
        </Link>
      )}
    </div>
  );
}

/**
 * La galería con dos copias encima y dos debajo (components/InfiniteGallery.tsx: al entrar se coloca
 * en la de verdad y, al alejarse, salta una copia: infinita hacia arriba y hacia abajo) y bajando
 * sola (components/AutoScroll.tsx).
 */
function Gallery({ items: list }: { items: HomeGalleryItem[] }) {
  if (!list.length) return null;
  // En escritorio van de dos en dos, con dos tipos de fila que se alternan. Para que al pasar de una
  // copia a la siguiente no quede una foto sola en su fila ni se repita el mismo tipo de fila, el
  // número de fotos tiene que ser múltiplo de 4: si no lo es, se completa repitiendo las primeras.
  const items = [...list];
  for (let i = 0; items.length % 4 !== 0; i++) items.push({ ...list[i % list.length], key: `${list[i % list.length].key}-r${i}` });
  return (
    <AutoScroll>
      <InfiniteGallery>
        <HomeGallery items={items} copy />
        <HomeGallery items={items} copy />
        <HomeGallery items={items} />
        <HomeGallery items={items} copy />
        <HomeGallery items={items} copy />
      </InfiniteGallery>
    </AutoScroll>
  );
}

/**
 * En orden aleatorio, distinto en cada visita (la home se genera en cada visita: connection()).
 */
function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Las fotos de la home o, si no hay, la foto principal de cada producto. */
async function galleryItems(images: Photo[]): Promise<HomeGalleryItem[]> {
  if (images.length) {
    return images.map((img, i) => ({ key: `${img.id}-${i}`, src: img.url, srcset: img.srcset, focal: img.focal, alt: img.alt || "Cousas", landscape: img.width > img.height }));
  }
  const products = await getProducts({ perPage: 48 }).catch(() => []);
  return products
    .filter((p) => p.images[0])
    .map((p) => {
      const img = p.images[0];
      return { key: p.id, src: img.src, srcset: img.srcset, focal: img.focal, alt: p.name, landscape: !!(img.width && img.height && img.width > img.height) };
    });
}
