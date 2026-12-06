import { getShipCountries } from "@/lib/content";
import { normalizeZip, validZip } from "@/lib/postcodes";
import { getSellable } from "@/lib/shop/availability";

/** País (de los de envío del Studio) y código postal limpios, o null si no son válidos. */
export async function cleanDestination(country: unknown, zip: unknown) {
  const c = typeof country === "string" ? country.toUpperCase() : "";
  const z = typeof zip === "string" ? normalizeZip(zip) : "";
  if (!(await getShipCountries()).includes(c) || !validZip(c, z)) return null;
  return { country: c, zip: z };
}

/** Peso del carrito en kg, con los pesos de Sanity (no los del navegador). */
export async function cartWeight(items: unknown) {
  const list = (Array.isArray(items) ? items : [])
    .filter((i): i is { key: string; quantity?: number } => typeof i?.key === "string")
    .slice(0, 30)
    .map((i) => ({ key: i.key, quantity: Math.min(20, Math.max(1, Math.floor(Number(i.quantity) || 1))) }));
  const sellable = await getSellable(list.map((i) => i.key));
  let grams = 0;
  for (const i of list) grams += (sellable.get(i.key)?.weight ?? 0) * i.quantity;
  return grams / 1000;
}
