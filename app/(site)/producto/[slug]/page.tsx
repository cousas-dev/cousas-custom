import Link from "next/link";
import { Arrow } from "@/components/Arrow";
import { DropGate } from "@/components/DropGate";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCartForm, VariantAddToCart, type CartVariant } from "@/components/AddToCartForm";
import { VariantSlot } from "@/components/VariantSlot";
import { MobileBuyBar } from "@/components/MobileBuyBar";
import { smallestImageSrc } from "@/components/Picture";
import { Price } from "@/components/Price";
import { ProductRow } from "@/components/ProductRow";
import { EncargosBanner } from "@/components/EncargosBanner";
import { GalleryImage } from "@/components/ProductGallery";
import { getAllProductSlugs, getProductBySlug, getProducts } from "@/lib/shop/catalog";
import type { ProductImage, Product } from "@/lib/shop/types";
import { decodeEntities } from "@/lib/format";
import { pageMetadata, plainText, SITE_NAME, siteUrl } from "@/lib/seo";

/** «← Volver a la tienda»: la flecha fina de la web («→ Encargos»…), girada hacia atrás. */
function Breadcrumb({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Miga de pan" className={className}>
      <Link href="/tienda" className="inline-flex items-center gap-[6px]">
        <span className="inline-flex rotate-180">
          <Arrow />
        </span>
        Volver a la tienda
      </Link>
    </nav>
  );
}

/** Descripción para Google: la del producto o, si no tiene, una a partir del nombre. */
function productDescription(product: Product) {
  const text = plainText(product.description);
  if (text) return text;
  return `${product.name}. Cerámica hecha a mano – ${SITE_NAME}.`;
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
  ["ancho", false],
  ["alto", false],
  ["fondo", false],
  ["diametro", true],
  ["boca", true],
] as const;

/**
 * Medidas en una línea (Studio → «Medidas (cm)»): «18 cm x 16 cm» (ancho x alto…) o, si hay diámetros,
 * «7 cm - 8,5 cm - ⌀ 5 cm». La nota, en la línea de abajo.
 */
function Measures({ product }: { product: Product }) {
  const m = product.measures ?? {};
  const values = MEASURES.filter(([key]) => m[key]?.trim()).map(
    ([key, diameter]) => `${diameter ? "⌀ " : ""}${m[key]!.trim().replace(".", ",")} cm`,
  );
  if (!values.length && !m.nota) return null;
  const round = MEASURES.some(([key, diameter]) => diameter && m[key]?.trim());
  return (
    <p>
      {values.join(round ? " - " : " x ")}
      {m.nota && (
        <>
          <br />
          {m.nota}
        </>
      )}
    </p>
  );
}

/** Aviso de debajo de las fotos, si el producto no tiene uno propio. */
const HANDMADE_NOTE =
  "Ten en cuenta que cada pieza se hace de forma artesanal y por tanto puede haber pequeñas variaciones en cuanto color, tamaño y forma.";

/** Proporción de todas las fotos de la ficha: 3:4, como en el resto de la web (se recortan centradas
 * en su punto de interés del Studio). */
const RATIO = "3 / 4";

/** «Productos relacionados»: los demás productos, en orden aleatorio (fila que se desliza). */
async function RelatedProducts({ product }: { product: Product }) {
  const all = (await getProducts({ perPage: 48 }).catch(() => [])).filter((p) => p.id !== product.id);
  // Todos los demás (hasta 12), en orden aleatorio en cada visita (components/Shuffle.tsx).
  return <ProductRow title="Productos relacionados" products={all.slice(0, 12)} shuffle />;
}

/**
 * Ficha de producto (rejilla de 10 columnas en escritorio y 6 en móvil).
 * - Escritorio: las fotos una debajo de otra en el centro (verticales, columnas 4-7; horizontales,
 *   3-8), y fijos en la pantalla mientras pasan las fotos: el nombre y debajo el precio (columna 1)
 *   a media altura; las casillas de color y «Añadir al carrito» a la misma altura, a la derecha; y la
 *   descripción con las medidas abajo a la izquierda (columnas 1-2). El aviso de pieza artesanal, en
 *   la 9-10, a la altura del final de la última foto.
 * - Móvil: la descripción y las medidas, las fotos y el aviso; el nombre, el precio y «Añadir al
 *   carrito» (con las casillas), en una barra fija abajo.
 * Debajo: productos relacionados y el banner de encargos.
 */
async function ProductContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  // Segundo texto de la ficha (Studio → producto → «Texto adicional»); vacío: el de pieza hecha a mano.
  const note = product.notice || HANDMADE_NOTE;

  const soldOut = product.stock_status === "outofstock" || !product.purchasable;
  const { name } = product;

  // Producto con colores (Studio → «Colores»): cada color con sus fotos; las fotos que no son de
  // ningún color van detrás, con cualquier color. Un color sin fotos propias enseña las generales.
  // Al cambiar de color cambian las fotos (VariantSlot).
  const variations = product.variations ?? [];
  const variantImageIds = new Set(variations.flatMap((v) => v.images.map((i) => i.id)));
  const common = product.images.filter((i, n, all) => !variantImageIds.has(i.id) && all.findIndex((j) => j.id === i.id) === n);
  // Siempre sale elegido el primer color (el primero de la lista del Studio).
  const defaultVariation = variations[0] ?? null;
  /** Lo que depende de las fotos: las del producto o las del color elegido. */
  const slot = (render: (images: ProductImage[]) => React.ReactNode) =>
    defaultVariation ? (
      <VariantSlot
        productId={product.id}
        defaultId={defaultVariation.id}
        views={Object.fromEntries(variations.map((v) => [v.id, render([...v.images, ...common])]))}
      />
    ) : (
      render(product.images)
    );

  const cartProduct = {
    productId: product.id,
    name: decodeEntities(name),
    slug: product.slug,
    image: smallestImageSrc(product.images[0]),
    unitPrice: Number(product.price) || 0,
    maxQuantity: product.stock_quantity,
  };
  const variants: CartVariant[] = variations.map((v) => ({
    id: v.id,
    label: Object.values(v.attributes).join(" · "),
    swatch: v.swatch,
    soldOut: v.stock_status === "outofstock" || !v.purchasable,
    cart: {
      productId: v.id,
      name: decodeEntities(name),
      slug: product.slug,
      image: smallestImageSrc(v.images[0] ?? product.images[0]),
      unitPrice: Number(v.price) || 0,
      variation: Object.entries(v.attributes).map(([k, val]) => `${k}: ${val}`).join(" · "),
      maxQuantity: v.stock_quantity,
    },
  }));
  const buy = (align: "end" | "stack") =>
    defaultVariation ? (
      <VariantAddToCart productId={product.id} defaultId={defaultVariation.id} variants={variants} align={align} />
    ) : (
      <AddToCartForm product={cartProduct} disabled={soldOut} />
    );
  // La descripción y las medidas: 15 px entre cada bloque de texto (párrafos y medidas).
  const description = (
    <div className="grid gap-[15px]">
      {product.description && <div className="grid gap-[15px]" dangerouslySetInnerHTML={{ __html: product.description }} />}
      <Measures product={product} />
    </div>
  );
  const price = <Price product={product} />;

  return (
    <>
      <ProductJsonLd product={product} />
      {/* Un solo título de la página (para buscadores y lectores de pantalla): el nombre se ve dos
          veces en el diseño (escritorio y la barra del móvil, una de las dos oculta), como texto. */}
      <h1 className="sr-only">{name}</h1>

      {/* ---------- Escritorio ---------- */}
      <section className="relative max-lg:hidden">
        {/* Lo fijo: una capa del alto de las fotos con una caja de la altura de la pantalla, pegada
            arriba (sticky) mientras pasan las fotos. Solo recogen clics el texto y los botones. */}
        {/* La capa empieza 50 px más arriba (el alto de la cabecera, que va por encima): así la caja
            mide justo la pantalla y empieza en su borde de arriba desde el principio, y lo de abajo
            (la descripción) no queda fuera de la pantalla. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 top-[calc(-1*var(--header-h))] z-10">
          <div className="sticky top-0 h-svh">
            {/* Nombre, precio y «Añadir al carrito»: una fila de alto 0 en el centro de la pantalla;
                cada texto, centrado en esa línea (las casillas de color, encima, no cuentan). */}
            <div className="page-grid absolute inset-x-0 top-1/2 h-0 items-center">
              {/* Nombre, precio y «Añadir al carrito», a 13 px (el tamaño de los títulos). */}
              <div className="pointer-events-auto col-span-2 text-[13px]">
                <p aria-hidden="true">{name}</p>
                <p>{price}</p>
              </div>
              <div className="pointer-events-auto col-span-2 col-start-9 justify-self-end text-right text-[13px]">{buy("end")}</div>
            </div>
            {/* «← Volver a la tienda», también fijo, arriba a la izquierda: 30 px por debajo de la cabecera (como el
                principio de las demás páginas). */}
            <Breadcrumb className="pointer-events-auto absolute left-[var(--margin)] top-[calc(var(--header-h)+30px)]" />
            <div className="pointer-events-auto absolute bottom-[var(--margin)] left-[var(--margin)] w-[var(--w2)]">
              {description}
            </div>
            {/* El aviso de pieza artesanal, también fijo, abajo a la derecha (columnas 9-10). */}
            <p className="pointer-events-auto absolute bottom-[var(--margin)] right-[var(--margin)] w-[var(--w2)]">{note}</p>
          </div>
        </div>
        {/* La primera foto, 30 px por debajo de la cabecera (como las demás páginas); por abajo sale
            de la pantalla (a propósito). */}
        {slot((imgs) => (
          <div className="page-grid gap-y-[var(--gutter)] pt-[30px]">
            {imgs.map((img, i) => (
              <GalleryImage
                key={img.id}
                image={img}
                name={name}
                ratio={RATIO}
                sizes="40vw"
                priority={i === 0}
                only="desktop"
                className="photo-bg col-span-4 col-start-4"
              />
            ))}
          </div>
        ))}
      </section>

      {/* ---------- Móvil ---------- */}
      {/* «← Volver a la tienda» y la primera foto arriba (móvil: a 120 px del borde, .page-top), la descripción, y a
          150 px las demás fotos y el aviso. */}
      <section className="page-grid page-top lg:hidden">
        <Breadcrumb className="col-span-6 mb-[15px]" />
        {slot((imgs) => (
          <>
            {imgs[0] && (
              <GalleryImage image={imgs[0]} name={name} ratio={RATIO} sizes="100vw" priority only="mobile" className="photo-bg col-span-6" />
            )}
            <div className="col-span-6 mt-[40px]">{description}</div>
            {imgs.length > 1 && (
              <div className="col-span-6 mt-[100px] grid gap-[var(--gutter)]">
                {imgs.slice(1).map((img) => (
                  <GalleryImage key={img.id} image={img} name={name} ratio={RATIO} sizes="100vw" only="mobile" className="photo-bg" />
                ))}
              </div>
            )}
          </>
        ))}
        <p className="col-span-6 mt-[40px]">{note}</p>
      </section>
      {/* Barra fija abajo: el nombre y el precio a la izquierda y «Añadir al carrito» (con las
          casillas encima) a la derecha; al llegar al final de la ficha, desaparece. */}
      <MobileBuyBar
        center={!defaultVariation}
        info={
          <>
            <p aria-hidden="true">{name}</p>
            <p>{price}</p>
          </>
        }
      >
        {buy("stack")}
      </MobileBuyBar>

      <Suspense fallback={null}>
        <RelatedProducts product={product} />
      </Suspense>
      <Suspense fallback={null}>
        <EncargosBanner />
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
      {/* Mientras llega la ficha, un hueco del alto de la pantalla: así el pie no asoma arriba
          durante ese instante (al cargar o recargar). */}
      <Suspense fallback={<div className="min-h-svh" />}>
        <ProductContent params={params} />
      </Suspense>
    </>
  );
}
