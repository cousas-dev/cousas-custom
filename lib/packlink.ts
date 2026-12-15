import { getPacklinkSettings, type PacklinkSettings } from "@/lib/content";
import { orderBoxUnits, orderWeightKg } from "@/lib/shop/stock";
import { orderBoxFor, type BoxUnits } from "@/lib/shop/availability";
import type { OrderView } from "@/lib/shop/orders";

/**
 * Packlink PRO: al pagar un pedido se crea su envío como borrador en la cuenta de Packlink
 * (Envíos → «Pendientes»). Allí Claudia elige el transportista, paga y descarga la etiqueta.
 *
 * Packlink no publica documentación oficial de esta API: se usa como la usan sus propias
 * integraciones (WooCommerce, PrestaShop…). Clave en PACKLINK_API_KEY (Packlink PRO →
 * Configuración → «Packlink PRO clave de API»); se manda tal cual en la cabecera Authorization.
 */
const API = "https://api.packlink.com/v1";

export const packlinkEnabled = () => Boolean(process.env.PACKLINK_API_KEY);

/** Error de Packlink con su código HTTP (4xx: Packlink no acepta los datos, p. ej. el destino). */
export class PacklinkError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const key = process.env.PACKLINK_API_KEY;
  if (!key) throw new Error("Falta PACKLINK_API_KEY.");
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: key, Accept: "application/json", "Content-Type": "application/json", ...init.headers },
    signal: AbortSignal.timeout(8_000), // que no se quede colgada la petición (la función tiene un tiempo máximo)
  });
  const text = await res.text();
  if (!res.ok) throw new PacklinkError(`Packlink ${res.status}: ${text.slice(0, 300)}`, res.status);
  return (text ? JSON.parse(text) : {}) as T;
}

/* ----------------------------------------------------------------------------------------------
   Precio del envío a domicilio para el carrito
   ---------------------------------------------------------------------------------------------- */

/** Envío a domicilio para un destino, con el precio que paga el cliente. */
export type HomeQuote = { serviceId: string; carrier: string; price: number; transitHours: number | null };
type PacklinkService = {
  id: number | string;
  carrier_name: string;
  delivery_to_parcelshop: boolean;
  transit_hours?: number | string;
  price?: { total_price?: number };
};

/** El precio de Packlink más el embalaje y, si se pide, al euro siguiente. */
function customerPrice(packlink: number, settings: PacklinkSettings) {
  const price = packlink + settings.packagingExtra;
  return settings.roundUp ? Math.ceil(price - 0.001) : Math.round(price * 100) / 100;
}

/**
 * El envío a domicilio más barato de Packlink para un país y código postal, con la caja del Studio
 * y el peso de las piezas. null si Packlink no tiene ninguno para ese destino.
 */
export async function getHomeQuote(country: string, zip: string, weightKg: number, units: BoxUnits = []): Promise<HomeQuote | null> {
  const settings = await getPacklinkSettings();
  if (!settings) throw new Error("Packlink no está configurado (Studio → Métodos de envío).");
  const b = orderBoxFor(units, settings.box);
  const q = new URLSearchParams({
    "from[country]": settings.sender.country,
    "from[zip]": settings.sender.zip_code,
    "to[country]": country,
    "to[zip]": zip,
    "packages[0][width]": String(b.width),
    "packages[0][height]": String(b.height),
    "packages[0][length]": String(b.length),
    "packages[0][weight]": String(Math.max(0.1, weightKg)),
  });
  const services = await call<PacklinkService[]>(`/services?${q}`);
  const best = (Array.isArray(services) ? services : [])
    .filter((s) => !s.delivery_to_parcelshop && typeof s.price?.total_price === "number")
    .sort((a, b) => (a.price!.total_price as number) - (b.price!.total_price as number))[0];
  if (!best) return null;
  return {
    serviceId: String(best.id),
    carrier: best.carrier_name,
    price: customerPrice(best.price!.total_price as number, settings),
    transitHours: Number(best.transit_hours) || null,
  };
}

/** Nombre completo → nombre y apellidos (Packlink los pide por separado). */
function splitName(full: string) {
  const [name, ...rest] = full.trim().split(/\s+/);
  return { name: name ?? "", surname: rest.join(" ") || name || "" };
}

/**
 * Crea el envío del pedido como borrador en Packlink PRO. Devuelve su referencia (p. ej.
 * «ES2026PRO0000123456»). Necesita la dirección de recogida y las medidas del paquete
 * (Studio → Métodos de envío) y el peso de las piezas.
 */
export async function createPacklinkDraft(order: OrderView): Promise<string> {
  const settings = await getPacklinkSettings();
  if (!settings) throw new Error("Faltan la dirección de recogida o las medidas del paquete (Studio → Métodos de envío).");
  const a = order.address;
  if (!a) throw new Error("El pedido no tiene dirección de envío.");
  const weight = Math.max(0.1, await orderWeightKg(order.itemKeys));
  const box = orderBoxFor(await orderBoxUnits(order.itemKeys), settings.box);
  const { name, surname } = splitName(a.name);

  const body = {
    shipment_custom_reference: order.number,
    source: "cousas-web",
    from: settings.sender,
    to: {
      name,
      surname,
      street1: [a.line1, a.line2].filter(Boolean).join(", "),
      zip_code: a.postalCode,
      city: a.city,
      state: a.state,
      country: a.country,
      phone: order.phone,
      email: order.email,
    },
    packages: [{ weight, ...box }],
    content: settings.content,
    contentvalue: Math.round((order.total - order.shippingTotal) * 100) / 100,
    // El servicio con el que se calculó el precio en el carrito (si lo hay).
    ...(order.packlinkService ? { service_id: Number(order.packlinkService) || order.packlinkService } : {}),
  };
  const res = await call<{ reference?: string; shipment_reference?: string }>("/shipments", {
    method: "POST",
    body: JSON.stringify(body),
  });
  const ref = res.reference ?? res.shipment_reference;
  if (!ref) throw new Error(`Packlink no ha devuelto la referencia del envío: ${JSON.stringify(res).slice(0, 200)}`);
  return ref;
}

/** Packlink PRO en la web (los envíos creados aquí salen en su lista de envíos). */
export const PACKLINK_PRO_URL = "https://pro.packlink.es/private/shipments/all";
