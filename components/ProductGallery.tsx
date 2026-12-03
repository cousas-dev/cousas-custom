import { Picture } from "./Picture";
import type { ProductImage } from "@/lib/shop/types";

/** Una foto de la ficha, recortada a la proporción del diseño. */
export function GalleryImage({
  image,
  name,
  ratio,
  sizes,
  className = "",
  priority = false,
}: {
  image: ProductImage | undefined;
  name: string;
  ratio: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  if (!image) return null;
  return (
    <div
      className={`relative overflow-hidden bg-background-dark ${className}`}
      style={{ aspectRatio: ratio }}
    >
      <Picture
        src={image.src}
        srcSet={image.srcset}
        focal={image.focal}
        crop={image.crop}
        alt={image.alt || name}
        sizes={sizes}
        className="object-cover"
        priority={priority}
      />
    </div>
  );
}
