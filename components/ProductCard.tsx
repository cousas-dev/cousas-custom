import { Picture } from "./Picture";
import Link from "next/link";
import type { ProductImage, Product } from "@/lib/shop/types";
import { Price } from "./Price";
import { CardImages } from "./CardImages";

/**
 * Tarjeta de producto: foto vertical en 3:4 y debajo el nombre y el precio en la misma fila.
 * Con ratón, al pasar por encima se ve su segunda foto; los productos con
 * colores llevan sus casillas debajo (CardImages).
 */
export function ProductCard({
  product,
  variant = "shop",
  priority = false,
  lazyOnMobile = false,
  sizes = "(min-width: 1024px) 30vw, 70vw",
}: {
  product: Product;
  /** shop: la tarjeta de la tienda (solo la foto es enlace); related: productos relacionados. */
  variant?: "shop" | "related";
  /** Las de arriba del todo: su foto se pide primero. */
  priority?: boolean;
  /** Lejos del principio de la página (filas de productos): en el móvil, la foto se pide al acercarse. */
  lazyOnMobile?: boolean;
  /** Ancho de la foto en pantalla (para pedir el tamaño justo): depende de dónde va la tarjeta. */
  sizes?: string;
}) {
  const soldOut = product.stock_status === "outofstock";
  const photo = (image: ProductImage, first = false) => (
    <Picture
      // Cada foto, por su puesto (1.ª o 2.ª): la misma foto puede ir en los dos (p. ej. si la
      // «Foto al pasar el ratón» es la principal) y su id se repetiría.
      key={first ? "first" : "second"}
      src={image.src}
      srcSet={image.srcset}
      focal={image.focal}
      crop={image.crop}
      alt={image.alt || product.name}
      sizes={sizes}
      priority={first && priority}
      lazyOnMobile={lazyOnMobile}
      className="object-cover"
    />
  );
  // Todos los colores, tengan o no fotos propias (sin fotos, la tarjeta usa las del producto).
  const variations = product.variations ?? [];
  const swatches = variations.map((v) => ({
    id: v.id,
    label: Object.values(v.attributes).join(" · "),
    swatch: v.swatch,
    soldOut: v.stock_status === "outofstock",
  }));

  // Fotos del producto (la 1.ª, la de la tarjeta; la 2.ª, la que sale al pasar el ratón si en el Studio no se ha
  // elegido otra en «Foto al pasar el ratón»): las suyas o, si tiene colores, la principal del producto,
  // las del color que sale elegido en la ficha (el primero) y las generales.
  const variantIds = new Set(variations.flatMap((v) => v.images.map((i) => i.id)));
  const first = variations[0];
  const all = first
    ? [product.images[0], ...first.images, ...product.images.filter((i) => !variantIds.has(i.id))]
    : product.images;
  const images = all.filter((i, n) => i && all.findIndex((j) => j?.id === i.id) === n);

  const card = (
    <CardImages
      productId={product.id}
      slides={[images[0], product.hover ?? images[1]].filter(Boolean).map((i, n) => photo(i!, n === 0))}
      swatches={swatches}
      href={variant === "shop" ? `/producto/${product.slug}` : undefined}
      // Con key: llegan del servidor y CardImages las pone junto a otros elementos; sin key, React
      // avisaba en desarrollo («Each child in a list should have a unique "key"»).
      name={<p key="name">{product.name}</p>}
      price={
        <p key="price">
          <Price product={product} />
        </p>
      }
      soldOut={soldOut}
    />
  );

  // Tienda: en escritorio solo la foto lleva a la ficha; en móvil, la tarjeta entera (un enlace
  // transparente por encima de todo). Relacionados: la tarjeta entera.
  return variant === "shop" ? (
    <div className="group relative">
      {card}
      <Link
        href={`/producto/${product.slug}`}
        aria-hidden="true"
        tabIndex={-1}
        className="absolute inset-0 lg:hidden"
      />
    </div>
  ) : (
    <Link href={`/producto/${product.slug}`} className="group">
      {card}
    </Link>
  );
}
