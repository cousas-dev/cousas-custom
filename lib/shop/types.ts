// Tipos de la tienda (los datos salen de Sanity: lib/shop/catalog.ts). Se mantienen los nombres de
// campo de la versión con WooCommerce para que los componentes no cambien.

/** Foto de un producto. */
export interface ProductImage {
  id: string;
  src: string;
  alt: string;
  srcset?: string;
  /** Centro de interés [x, y] en %. */
  focal?: [number, number];
  /** (Sin uso con Sanity: el recorte ya viene hecho en la dirección de la foto.) */
  crop?: null;
  /** Medidas de la foto (ya recortada), para saber si es vertical u horizontal. */
  width?: number;
  height?: number;
}

export type StockStatus = "instock" | "outofstock";

export type Measures = Partial<Record<"alto" | "ancho" | "fondo" | "diametro" | "boca" | "nota", string>>;

export interface Product {
  id: string;
  name: string;
  slug: string;
  /** Descripción en HTML (párrafos). */
  description: string;
  /** Aviso de debajo de las fotos (Studio → «Texto adicional»); "" si no tiene. */
  notice: string;
  /** Precio actual como texto decimal ("45.00"). */
  price: string;
  /** Precio sin rebaja ("55.00"); igual que price si no está rebajado. */
  regular_price: string;
  on_sale: boolean;
  purchasable: boolean;
  stock_status: StockStatus;
  /** Unidades que se pueden comprar ahora (las reservadas en un pago a medias no cuentan). */
  stock_quantity: number;
  images: ProductImage[];
  /** Solo con colores: cada color con sus fotos y sus unidades. */
  variations?: Variation[];
  /** Foto de la tarjeta de la tienda al pasar el ratón; null: la segunda. */
  hover?: ProductImage | null;
  /** Medidas de la pieza, en cm; null si no tiene ninguna. */
  measures?: Measures | null;
  /** Imagen para redes (vacía: la foto principal). */
}

/** Un color de un producto. */
export interface Variation {
  /** «idDelProducto~claveDelColor»: identifica el color en el carrito y en el pago. */
  id: string;
  /** Atributo → valor, p. ej. { Color: "Azul" }. */
  attributes: Record<string, string>;
  price: string;
  regular_price: string;
  stock_status: StockStatus;
  stock_quantity: number;
  purchasable: boolean;
  /** Color de la casilla («#8fa2b6»), vacío si no tiene. */
  swatch: string;
  images: ProductImage[];
}

/** Imagen para redes de una página (vacía = automática). */
export type SeoFields = { image: { url: string; width: number; height: number; alt: string } | null };
