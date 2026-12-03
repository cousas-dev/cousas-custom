"use client";

// Carrito en el navegador (como Dimanche): se guarda en localStorage y no hay que pedir nada al
// servidor para añadir o quitar. Los precios y la disponibilidad de verdad se comprueban al pagar
// (app/api/checkout), con lo que hay en Sanity en ese momento.
// La cabecera, el carrito lateral y «Añadir al carrito» comparten este estado.

export interface CartItem {
  /** Lo que se compra: el id del producto o, con colores, «idDelProducto~claveDelColor». */
  key: string;
  productId: string;
  name: string;
  slug: string;
  quantity: number;
  /** Unidades que había disponibles al añadirlo (cada pieza única: 1). */
  maxQuantity: number | null;
  unitPrice: number;
  lineSubtotal: number;
  image: string | null;
  /** Color, si el producto tiene («Azul»). */
  variation?: string;
}

export interface Cart {
  itemCount: number;
  currency: string;
  items: CartItem[];
  subtotal: number;
}

const STORAGE_KEY = "cousas-carrito";
const empty: Cart = { itemCount: 0, currency: "EUR", items: [], subtotal: 0 };

let cart: Cart | null = null; // null hasta leer localStorage (en el navegador)
let isOpen = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function totals(items: CartItem[]): Cart {
  return {
    currency: "EUR",
    items,
    itemCount: items.reduce((n, i) => n + i.quantity, 0),
    subtotal: items.reduce((n, i) => n + i.lineSubtotal, 0),
  };
}

function load(): Cart {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const items = raw ? (JSON.parse(raw) as CartItem[]) : [];
    return totals(Array.isArray(items) ? items.filter((i) => i && typeof i.key === "string") : []);
  } catch {
    return empty;
  }
}

function save(next: Cart) {
  cart = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next.items));
  } catch {
    // Navegación privada o almacenamiento lleno: el carrito sigue funcionando en esta página.
  }
  emit();
}

export function subscribeCart(listener: () => void) {
  listeners.add(listener);
  // Otra pestaña ha cambiado el carrito: se pinta aquí también.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    cart = load();
    emit();
  };
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export const getCartSnapshot = (): Cart => {
  if (cart === null) cart = load();
  return cart;
};
/** En el servidor (y en el primer pintado) el carrito aún no se conoce. */
export const getServerCartSnapshot = (): Cart | null => null;
export const getOpenSnapshot = () => isOpen;

export function setCartOpen(value: boolean) {
  isOpen = value;
  emit();
}

/**
 * Tienda cerrada por un drop (lo marca el anuncio de la home, components/DropBanner.tsx): el
 * carrito no se enseña.
 */
let shopClosed = false;
export const getShopClosedSnapshot = () => shopClosed;
export function setShopClosed(value: boolean) {
  if (shopClosed === value) return;
  shopClosed = value;
  if (value) isOpen = false;
  emit();
}

/** Cambia las unidades de una línea (0 la quita). */
export function setQuantity(key: string, quantity: number) {
  const items = getCartSnapshot().items.flatMap((i) =>
    i.key !== key
      ? [i]
      : quantity <= 0
        ? []
        : [{ ...i, quantity: Math.min(quantity, i.maxQuantity ?? quantity), lineSubtotal: i.unitPrice * Math.min(quantity, i.maxQuantity ?? quantity) }],
  );
  save(totals(items));
}

export const removeFromCart = (key: string) => setQuantity(key, 0);

/** Vacía el carrito (después de pagar). */
export function clearCart() {
  save(empty);
}

/** Lo que «Añadir al carrito» sabe del producto. */
export type OptimisticProduct = {
  /** Id del producto o, con colores, del color. */
  productId: string;
  name: string;
  slug: string;
  image: string | null;
  unitPrice: number;
  variation?: string;
  /** Unidades disponibles (sin dato: 1). */
  maxQuantity?: number;
};

export type AddResult = { status: "success" | "error"; message: string };

/** Añade una unidad y abre el carrito lateral. */
export async function addToCart(p: OptimisticProduct): Promise<AddResult> {
  const current = getCartSnapshot();
  const max = Math.max(1, p.maxQuantity ?? 1);
  const existing = current.items.find((i) => i.key === p.productId);
  if (existing && existing.quantity >= max) {
    setCartOpen(true);
    return { status: "error", message: "No quedan más unidades." };
  }
  const items = existing
    ? current.items.map((i) => (i.key === p.productId ? { ...i, quantity: i.quantity + 1, lineSubtotal: i.unitPrice * (i.quantity + 1) } : i))
    : [
        ...current.items,
        {
          key: p.productId,
          productId: p.productId,
          name: p.name,
          slug: p.slug,
          quantity: 1,
          maxQuantity: max,
          unitPrice: p.unitPrice,
          lineSubtotal: p.unitPrice,
          image: p.image,
          variation: p.variation,
        },
      ];
  save(totals(items));
  setCartOpen(true);
  return { status: "success", message: "Añadido al carrito." };
}
