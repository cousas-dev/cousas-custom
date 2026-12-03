import { DropGate } from "@/components/DropGate";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCartForm, VariantAddToCart, type CartVariant } from "@/components/AddToCartForm";
import { VariantSlot } from "@/components/VariantSlot";
import { smallestImageSrc } from "@/components/Picture";
import { Footer } from "@/components/Footer";
import { ProductBanner } from "@/components/ProductBanner";
import { Price } from "@/components/Price";
import { ProductCard } from "@/components/ProductCard";
import { RelatedShuffle } from "@/components/RelatedShuffle";
import { GalleryImage } from "@/components/ProductGallery";
import { MobileGallery } from "@/components/MobileGallery";
import { MobileProductBar } from "@/components/MobileProductBar";
import { getAllProductSlugs, getProductBySlug, getProducts } from "@/lib/shop/catalog";
import type { ProductImage, Product } from "@/lib/shop/types";
import { decodeEntities } from "@/lib/format";
import { pageMetadata, plainText, SITE_NAME, siteUrl } from "@/lib/seo";

/** Descripción para Google: la del producto o, si no tiene, una a partir del nombre. */
function productDescription(product: Product) {
  const text = plainText(product.description);
  if (text) return text;
  const category = product.categories[0]?.name;
  return `${product.name}${category ? ` · ${category}` : ""}. Cerámica hecha a mano – ${SITE_NAME}.`;
}

/**
 * Las fichas se generan al hacer el build (como en Tatsmood), con todo lo que sale de la caché: las
 * fotos, los textos y los relacionados llegan ya en el primer HTML. Sin esto, cada ficha se
 * generaba en cada visita y los relacionados llegaban después y aparecían de golpe. Los productos
 * nuevos se generan en su primera visita; los cambios llegan con el aviso de Sanity al publicar
 * (app/api/revalidate).
 */
export async function generateStaticParams() {
  const slugs = await getAllProductSlugs();
  // Con Cache Components hace falta al menos una; sin productos aún (proyecto recién creado), una
  // que no existe y da «No encontrada».
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: "sin-productos" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/producto/[slug]">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  return pageMetadata({
    title: product.name,
    description: productDescription(product),
    path: `/producto/${product.slug}`,
    image: product.images[0],
  });
}

/** Datos estructurados de producto (Google: precio, disponibilidad y fotos en los resultados). */
function ProductJsonLd({ product }: { product: Product }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: plainText(product.description, 500) || productDescription(product),
    image: product.images.map((i) => i.src),
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: {
      "@type": "Offer",
      url: `${siteUrl()}/producto/${product.slug}`,
      priceCurrency: "EUR",
      price: product.price,
      availability:
        product.stock_status === "outofstock" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
    },
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

/** Medidas de la ficha, en este orden: etiqueta y si van con «⌀» (diámetros). */
const MEASURES = [
  ["alto", "Alto", false],
  ["ancho", "Ancho", false],
  ["fondo", "Fondo", false],
  ["diametro", "Diámetro", true],
  ["boca", "Boca", true],
] as const;

/**
 * Detalles (bloque 2): las medidas, sin título, como una pequeña ficha técnica: cada medida en su fila, la
 * etiqueta a la izquierda, en negro como el título, y el valor a la derecha, en gris (muted), en
 * una columna (cifras alineadas); debajo, la nota («Para una foto de 7 × 6 cm»). Las medidas, del
 * producto en el Studio («Medidas (cm)»), con coma decimal («9,5»).
 */
function Details({ product, inline = false }: { product: Product; inline?: boolean }) {
  const dec = (v?: string) => v?.trim().replace(".", ",");
  const raw = product.measures ?? {};
  const m: NonNullable<Product["measures"]> = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, k === "nota" ? v : dec(v)]),
  );
  const rows = MEASURES.filter(([key]) => m[key]).map(([key, label, diameter]) => ({
    label,
    value: `${diameter ? "⌀ " : ""}${m[key]} cm`,
  }));
  if (rows.length || m.nota) {
    return (
      <div>
        {/* inline: dos medidas por fila como mucho, cada una en su columna de la web («Alto 16 cm»
            en la 8, «Ancho 20 cm» en la 9); si hay más, siguen en la fila de abajo. Si no, una
            medida por línea, con los números alineados. */}
        <dl
          className={
            inline
              ? "grid grid-cols-2 gap-x-[var(--gutter)] gap-y-[4px] tabular-nums"
              : "grid grid-cols-[auto_1fr] gap-x-[1.5em] gap-y-[4px] tabular-nums"
          }
        >
          {rows.map((r) => (
            <div key={r.label} className={inline ? "flex gap-x-[0.5em]" : "contents"}>
              <dt>{r.label}</dt>
              <dd className="text-muted">{r.value}</dd>
            </div>
          ))}
        </dl>
        {m.nota && <p className="mt-[14px]">{m.nota}</p>}
      </div>
    );
  }
  return null;
}


function NameAndPrice({ product }: { product: Product }) {
  return (
    <div>
      <h1 className="text-sm">{product.name}</h1>
      <p className="text-sm text-muted">
        <Price product={product} />
      </p>
    </div>
  );
}

/**
 * «Productos relacionados»: productos de la tienda (sin el que se está viendo), al azar en cada
 * visita, como en Tatsmood. Aquí (servidor, desde la caché, con el resto de la ficha) se prepara
 * la lista de candidatos: hasta 12 de la misma categoría y hasta 12 más del resto de la tienda; el
 * navegador mezcla cada grupo y elige (components/RelatedShuffle.tsx). Así sale al instante, sin
 * esperar a una petición aparte.
 * Cada producto, del ancho de 4 columnas en móvil y 2 en escritorio.
 * Escritorio: 4 productos (columnas 2-9) y el título encima, alineado con el primero.
 * Móvil: 6 en una fila con scroll horizontal (4 columnas cada uno: se ve uno entero y asoma el siguiente).
 */
async function RelatedProducts({ product }: { product: Product }) {
  const all = (await getProducts({ perPage: 48 }).catch(() => [])).filter((p) => p.id !== product.id);
  const categories = new Set(product.categories.map((c) => c.id));
  const inCategory = (p: Product) => p.categories.some((c) => categories.has(c.id));
  const same = all.filter(inCategory).slice(0, 12);
  const others = all.filter((p) => !inCategory(p)).slice(0, 12);
  if (same.length + others.length === 0) return null;
  const card = "w-[calc(4*var(--col)+3*var(--gutter))] shrink-0 lg:w-[calc(2*var(--col)+var(--gutter))]";
  const desktopHidden = `${card} lg:hidden`;
  const toCard = (p: Product) => ({ id: p.id, node: <ProductCard product={p} variant="related" /> });

  // Móvil: 50 px por arriba, que se suman al hueco de la barra fija (50 px + su alto, ~56 px).
  return (
    <section data-related className="page-grid gap-y-[18px] max-lg:mb-[var(--before-closing)] max-lg:mt-[50px] lg:mt-[240px] lg:gap-y-0">
      <h2 className="col-span-6 text-sub lg:col-span-4 lg:col-start-2 lg:mb-[30px]">
        Productos relacionados
      </h2>
      <div className="no-scrollbar col-span-6 -mx-[var(--pad-x)] flex gap-[var(--gutter)] overflow-x-auto overflow-y-hidden overscroll-x-contain px-[var(--pad-x)] lg:col-span-8 lg:col-start-2 lg:mx-0 lg:overflow-visible lg:px-0">
        {/* Escritorio: 4, de 2 columnas cada uno (2-9), con el título encima (desde la 2). Móvil: 6,
            de 4 columnas cada uno, en una fila con scroll horizontal de borde a borde de la
            pantalla (scroll libre, sin encajar). */}
        <RelatedShuffle
          same={same.map(toCard)}
          others={others.map(toCard)}
          count={6}
          itemClassName={[card, card, card, card, desktopHidden, desktopHidden]}
        />
      </div>
    </section>
  );
}

/** Móvil: dónde va la barra fija de nombre, precio y «Añadir al carrito» («bottom», abajo; «top», de
 *  prueba, arriba, debajo de la cabecera; «none», sin barra: van debajo de la galería). */
const MOBILE_BAR: "top" | "bottom" | "none" = "bottom";

/**
 * Un bloque de la ficha en móvil: van seguidos, con las separaciones del diseño (las pasa cada
 * uno en `className`). (En escritorio, los bloques van sobre la rejilla de 18: ver más abajo.)
 */
function Block({
  className = "",
  children,
}: {
  /** Su número en la ficha (solo informativo). */
  index?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`page-grid ${className}`}>
      {children}
    </section>
  );
}

/**
 * Ficha de producto (Figma). Fotos por orden de la galería del Studio. Escritorio: tres bloques
 * (detalle más abajo) con el nombre y el precio (izquierda) y «Añadir al carrito» (derecha) fijos
 * en el centro de la pantalla. Móvil: la galería, los textos y una barra pegada abajo con
 * «Añadir al carrito».
 */
async function ProductContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const soldOut = product.stock_status === "outofstock" || !product.purchasable;
  // Texto de la ficha: la descripción del producto (Studio → «Descripción»).
  const text = product.description;
  const { name } = product;

  // Producto con colores (Studio → «Colores»): cada color con sus fotos.
  // Las fotos del producto que no son de ningún color (p. ej. todos juntos) van al final, con
  // cualquier color. Al cambiar de color, la ficha enseña las fotos de ese color (VariantSlot).
  const variations = (product.variations ?? []).filter((v) => v.images.length > 0);
  const isVariable = variations.length > 0;
  const variantImageIds = new Set(variations.flatMap((v) => v.images.map((i) => i.id)));
  // Sin repetidas (p. ej. si la foto principal también está en la galería).
  const common = product.images.filter(
    (i, n, all) => !variantImageIds.has(i.id) && all.findIndex((j) => j.id === i.id) === n,
  );
  const defaultVariation = isVariable
    ? (variations.find((v) => v.stock_status !== "outofstock") ?? variations[0])
    : null;
  const galleries = isVariable
    ? variations.map((v) => ({ id: v.id, images: [...v.images, ...common] }))
    : [{ id: "", images: product.images }];
  /** Lo que depende de las fotos: en un producto simple, sus fotos; en uno variable, las del color elegido. */
  const slot = (render: (images: ProductImage[]) => React.ReactNode) =>
    defaultVariation ? (
      <VariantSlot
        productId={product.id}
        defaultId={defaultVariation.id}
        views={Object.fromEntries(galleries.map((g) => [g.id, render(g.images)]))}
      />
    ) : (
      render(product.images)
    );
  // Lo que se guarda en el carrito al añadir (la foto, en su versión de 600 px).
  const cartProduct = {
    productId: product.id,
    name: decodeEntities(name),
    slug: product.slug,
    image: smallestImageSrc(product.images[0]),
    unitPrice: Number(product.price) || 0,
    maxQuantity: product.stock_quantity,
  };
  const variants: CartVariant[] = variations.map((v) => {
    const label = Object.values(v.attributes).join(" · ");
    return {
      id: v.id,
      label,
      swatch: v.swatch,
      soldOut: v.stock_status === "outofstock" || !v.purchasable,
      cart: {
        productId: v.id,
        name: decodeEntities(name),
        slug: product.slug,
        image: smallestImageSrc(v.images[0]),
        unitPrice: Number(v.price) || 0,
        variation: Object.entries(v.attributes).map(([k, val]) => `${k}: ${val}`).join(" · "),
        maxQuantity: v.stock_quantity,
      },
    };
  });
  // Número de fotos (la galería más corta, si hay colores): con 4 o más, el bloque 3.
  const photoCount = Math.min(...galleries.map((g) => g.images.length));
  // La descripción, por párrafos: el primero en el bloque 1 (con las medidas) y el
  // segundo en el bloque 2 (en móvil, debajo de las dos últimas fotos).
  const paragraphs = text.match(/<p\b[^>]*>[\s\S]*?<\/p>/g) ?? (text ? [text] : []);
  const html = (list: string[]) => list.join("");
  // Solo los dos primeros párrafos (el 3.º y los siguientes, p. ej. el del tamaño, no se usan).
  const text1 = html(paragraphs.slice(0, 1));
  const text2 = html(paragraphs.slice(1, 2));
  const prose = (h: string, className = "") =>
    h ? <div className={`wp-content [&>p+p]:!mt-[1em] ${className}`} dangerouslySetInnerHTML={{ __html: h }} /> : null;

  const addToCart = defaultVariation ? (
    <VariantAddToCart productId={product.id} defaultId={defaultVariation.id} variants={variants} />
  ) : (
    <AddToCartForm product={cartProduct} disabled={soldOut} />
  );

  // Barra de móvil: nombre, precio y «Añadir al carrito», pegada abajo (o arriba, de prueba:
  // MOBILE_BAR) mientras se ve el producto; se desvanece al llegar al final, antes de los relacionados.
  // Nombre, precio y «Añadir al carrito» en móvil (en la barra fija o debajo de la galería).
  const mobileBuy = defaultVariation ? (
    // Con colores: las casillas en el centro.
    <VariantAddToCart
      productId={product.id}
      defaultId={defaultVariation.id}
      variants={variants}
      info={<NameAndPrice product={product} />}
    />
  ) : (
    <>
      <NameAndPrice product={product} />
      <div className="text-sm">{addToCart}</div>
    </>
  );
  // En la barra fija, solo «Añadir al carrito», centrado (con colores, las casillas encima, también
  // centradas). El nombre y el precio van debajo de la galería.
  const mobileBar = MOBILE_BAR !== "none" && (
    <MobileProductBar position={MOBILE_BAR} tall={!!defaultVariation}>
      <div className="flex w-full justify-center text-sub [&>div]:items-center">{addToCart}</div>
    </MobileProductBar>
  );

  return (
    <>
      <ProductJsonLd product={product} />
      {/* Móvil: debajo de la ficha, el hueco de la barra fija (que se queda ahí al final), sin margen
          de más antes de los relacionados. */}
      <div className="relative">
        {MOBILE_BAR === "top" && mobileBar}
        {/* Bloques normales, uno debajo de otro. */}
        <div className="relative">
          {/* Escritorio: nombre y precio · «Añadir al carrito», pegados a los bordes de la ventana y
              fijos en el centro vertical de la pantalla mientras duran los bloques del producto. La
              capa acaba a media altura de las fotos del último bloque y la fila mide 0 de alto (el
              texto, centrado sobre esa línea): así se para en el centro vertical del último bloque.
              Las fotos del último bloque (3 / 4): de 2 columnas (bloques 2 y 3) o de 3 (si solo hay
              el 1). */}
          <div
            className="pointer-events-none absolute inset-x-[var(--margin)] top-0 z-10 max-lg:hidden"
            style={{
              bottom:
                photoCount >= 2
                  ? "calc((2 * var(--col) + var(--gutter)) * 2 / 3)"
                  : "calc((3 * var(--col) + 2 * var(--gutter)) * 2 / 3)",
            }}
          >
            {/* Fija en el centro vertical de la pantalla. */}
            <div
              className="sticky flex h-0 items-center justify-between"
              style={{ top: "50svh" }}
            >
              <div className="pointer-events-auto">
                <NameAndPrice product={product} />
              </div>
              <div className="pointer-events-auto text-sm">
                {addToCart}
              </div>
            </div>
          </div>

          {/* Móvil (6 columnas): la foto grande y, debajo, todas las fotos en pequeño en una fila con
              scroll horizontal (al pulsar una, pasa a la grande: components/MobileGallery.tsx).
              Después, a todo el ancho, el 1.er párrafo de la descripción y las medidas; el 2.º, debajo
              de las dos últimas fotos. Nombre,
              precio y «Añadir al carrito», en la barra fija de abajo. */}
          <div className="lg:hidden">
            <Block index={0} className={`items-start ${MOBILE_BAR === "top" ? "pt-[15px]" : "pt-[calc(var(--header-h)+50px)]"}`}>
              {slot((imgs) => (
                <MobileGallery images={imgs.length >= 3 ? imgs.slice(0, -2) : imgs} name={name} className="col-span-6 col-start-1 row-start-1" />
              ))}
              {/* Sin barra fija: nombre, precio y «Añadir al carrito», debajo de la galería. */}
              {/* Debajo de la galería, el nombre y el precio, al tamaño del texto (1-2), y a la derecha el
                  1.er párrafo de la descripción (3-6), con las medidas debajo. (Sin barra fija, en su lugar, también «Añadir al
                  carrito», y el párrafo debajo.) */}
              {MOBILE_BAR === "none" ? (
                <div className="col-span-6 col-start-1 row-start-2 mt-[15px] flex items-center justify-between gap-[15px]">
                  {mobileBuy}
                </div>
              ) : (
                <div className="col-span-2 col-start-1 row-start-2 mt-[15px] text-sm">
                  <h1>{product.name}</h1>
                  <p className="text-muted">
                    <Price product={product} />
                  </p>
                </div>
              )}
              {prose(photoCount >= 3 ? text1 : text1 + text2, MOBILE_BAR === "none" ? "col-span-6 col-start-1 row-start-3 mt-[30px]" : "col-span-4 col-start-3 row-start-2 mt-[15px]")}
              {/* Las medidas, debajo del párrafo (sin barra fija, a todo el ancho). */}
              <div className={MOBILE_BAR === "none" ? "col-span-6 col-start-1 row-start-4 mt-[24px]" : "col-span-4 col-start-3 row-start-3 mt-[40px]"}>
                <Details product={product} />
              </div>
            </Block>

            {/* Debajo, como un bloque normal, las dos últimas fotos (que ya no salen en la galería de
                arriba), a todo el ancho, una debajo de otra. Con menos de 3 fotos no hay bloque:
                van todas en la galería. */}
            {photoCount >= 3 && (
              <Block index={1} className="mt-[90px] items-start">
                {slot((imgs) => imgs.length >= 3 && (
                  <>
                    <GalleryImage image={imgs[imgs.length - 2]} name={name} ratio="3 / 4" sizes="100vw" className="col-span-6 col-start-1 row-start-1" />
                    <GalleryImage image={imgs[imgs.length - 1]} name={name} ratio="3 / 4" sizes="100vw" className="col-span-6 col-start-1 row-start-2 mt-[var(--gutter)]" />
                  </>
                ))}
                {/* Debajo de las fotos, el 2.º párrafo de la descripción (el 1.º va arriba, debajo de
                    la galería). */}
                {prose(text2, "col-span-6 col-start-1 row-start-3 mt-[15px]")}
              </Block>
            )}
          </div>

          {/* Escritorio (rejilla de 10 columnas, diseño de Figma «ficha»). Nombre y precio
              (izquierda, columna 1) y «Añadir al carrito» (derecha), en la fila fija.
              1 · Foto principal (2-4), centrada en vertical en la primera pantalla; a su altura,
                  la descripción (6-7, un 30 %
                  más estrecha por la derecha, para separarla de las medidas) y las medidas (8-9, una por línea).
              2 · El 2.º párrafo de la descripción (2-3) y dos fotos (6-7 y 8-9).
              3 · Dos fotos (4-5 y 6-7), sin texto.
              (El 1.º párrafo de la descripción va en el bloque 1.)
              Los textos, centrados en vertical con las fotos de su fila. */}
          <div className="max-lg:hidden">
            <section
              className="page-grid items-center pt-[max(var(--ficha-arriba),calc((100svh-(3*var(--col)+2*var(--gutter))*4/3)/2))]"
            >
              {slot((imgs) => (
                <GalleryImage
                  image={imgs[0]}
                  name={name}
                  ratio="3 / 4"
                  sizes="30vw"
                  className="col-span-3 col-start-2 row-start-1"
                  priority
                />
              ))}
              {/* Descripción y medidas, cada una centrada en vertical con la foto. */}
              {/* h-0 + content-center: la caja no cuenta en el alto de la fila (que es el de la
                  foto, centrada en la pantalla) y lo de dentro se centra en esa línea aunque sea
                  más alto (más medidas o una descripción larga): siempre en el centro vertical. */}
              <div className="col-span-4 col-start-6 row-start-1 grid h-0 grid-cols-subgrid content-center items-center self-center">
                {prose(text1, "col-span-2 pr-[30%]")}
                {/* Escritorio: las medidas en las columnas 8-9, una por línea. */}
                <div className="col-span-2 col-start-3">
                  <Details product={product} />
                </div>
              </div>
            </section>

            <section className="page-grid mt-[90px] items-center">
              <div className="col-span-2 col-start-2 row-start-1 grid h-0 content-center self-center">
                {prose(text2)}
              </div>
              {slot((imgs) => (
                <>
                  <GalleryImage image={imgs[1]} name={name} ratio="3 / 4" sizes="20vw" className="col-span-2 col-start-6 row-start-1" />
                  <GalleryImage image={imgs[2]} name={name} ratio="3 / 4" sizes="20vw" className="col-span-2 col-start-8 row-start-1" />
                </>
              ))}
            </section>

            {photoCount >= 4 && (
              <section className="page-grid mt-[200px] items-center">
                {slot((imgs) => (
                  <>
                    {/* Las dos fotos en la 4-5 y la 6-7; con una sola (4 en total), en el sitio de la
                        segunda (6-7). */}
                    <GalleryImage image={imgs[3]} name={name} ratio="3 / 4" sizes="20vw" className={`col-span-2 row-start-1 ${imgs[4] ? "col-start-4" : "col-start-6"}`} />
                    <GalleryImage image={imgs[4]} name={name} ratio="3 / 4" sizes="20vw" className="col-span-2 col-start-6 row-start-1" />
                  </>
                ))}
              </section>
            )}
          </div>
        </div>

        {MOBILE_BAR === "bottom" && mobileBar}
      </div>

      <Suspense fallback={null}>
        <RelatedProducts product={product} />
      </Suspense>
    </>
  );
}

export default function ProductPage({ params }: PageProps<"/producto/[slug]">) {
  return (
    <>
      <Suspense fallback={null}>
        <DropGate />
      </Suspense>
      {/* Fotos y relacionados ocupan al menos el alto de la pantalla, antes del bloque de encargos.
          La ficha empieza arriba del todo, por detrás de la cabecera fija: en escritorio, para que
          cada bloque mida justo una pantalla; en móvil, el primer bloque deja su hueco. */}
      <div className="min-h-svh">
        {/* Mientras carga, el hueco vacío (sin cajas grises): el pie no salta. */}
        <Suspense fallback={null}>
          <ProductContent params={params} />
        </Suspense>
      </div>
      {/* Al final, el bloque de encargos (foto y texto) y el pie (móvil y escritorio). */}
      <div className="mt-[90px] lg:mt-[200px]">
        <Suspense fallback={null}>
          <ProductBanner />
        </Suspense>
      </div>
      <div className="lg:mt-[200px]">
        <Footer />
      </div>
    </>
  );
}
