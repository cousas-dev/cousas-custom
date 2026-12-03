import { Picture } from "./Picture";
import Link from "next/link";
import type { ProductImage, Product } from "@/lib/shop/types";
import { Price } from "./Price";
import { CardImages } from "./CardImages";

/**
 * Tarjeta de producto (Figma): foto vertical en 3:4, nombre y precio en gris debajo.
 * Con ratón, al pasar por encima se ve su segunda foto; los productos con
 * colores llevan sus casillas debajo (CardImages).
 */
export function ProductCard({
  product,
  variant = "shop",
}: {
  product: Product;
  /** shop: la tarjeta de la tienda (solo la foto es enlace); related: productos relacionados. */
  variant?: "shop" | "related";
}) {
  const soldOut = product.stock_status === "outofstock";
  const photo = (image: ProductImage) => (
    <Picture
      key={image.id}
      src={image.src}
      srcSet={image.srcset}
      focal={image.focal}
      crop={image.crop}
      alt={image.alt || product.name}
      sizes="(min-width: 1024px) 22vw, 50vw"
      className="object-cover"
    />
  );
  const variations = (product.variations ?? []).filter((v) => v.images.length > 0);
  const swatches = variations.map((v) => ({
    id: v.id,
    label: Object.values(v.attributes).join(" · "),
    swatch: v.swatch,
    soldOut: v.stock_status === "outofstock",
  }));

  // Fotos del producto (la 1.ª, la de la tarjeta; la 2.ª, la que sale al pasar el ratón si en el Studio no se ha
  // elegido otra en «Foto al pasar el ratón»): las suyas o, si tiene colores, la principal del producto,
  // las del color que sale primero en la ficha (el primero con stock) y las generales.
  const variantIds = new Set(variations.flatMap((v) => v.images.map((i) => i.id)));
  const first = variations.find((v) => v.stock_status !== "outofstock") ?? variations[0];
  const all = first
    ? [product.images[0], ...first.images, ...product.images.filter((i) => !variantIds.has(i.id))]
    : product.images;
  const images = all.filter((i, n) => i && all.findIndex((j) => j?.id === i.id) === n);

  const card = (
    <CardImages
      productId={product.id}
      slides={[images[0], product.hover ?? images[1]].filter(Boolean).map((i) => photo(i!))}
      swatches={swatches}
      href={variant === "shop" ? `/producto/${product.slug}` : undefined}
      swatchesBeside={variant === "related"}
      name={<p>{product.name}</p>}
      price={
        <p className="text-muted">
          <Price product={product} />
          {soldOut && " · Vendido"}
        </p>
      }
    />
  );

  // Tienda: en escritorio solo la foto lleva a la ficha; en móvil, la tarjeta entera (un enlace
  // transparente por encima de todo). Relacionados: la tarjeta entera.
  return variant === "shop" ? (
    <div className="product-card group relative">
      {card}
      <Link
        href={`/producto/${product.slug}`}
        aria-hidden="true"
        tabIndex={-1}
        className="absolute inset-0 lg:hidden"
      />
    </div>
  ) : (
    <Link href={`/producto/${product.slug}`} className="product-card group block">
      {card}
    </Link>
  );
}
