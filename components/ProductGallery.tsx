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
  only,
}: {
  image: ProductImage | undefined;
  name: string;
  ratio: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  /** Solo en escritorio o solo en el móvil: en la otra pantalla no se descarga. */
  only?: "desktop" | "mobile";
}) {
  if (!image) return null;
  return (
    <div
      className={`relative overflow-hidden ${className}`}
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
        only={only}
      />
    </div>
  );
}
