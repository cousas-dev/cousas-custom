import Stripe from "stripe";

/** Stripe en el servidor (clave secreta STRIPE_SECRET_KEY; en pruebas, la que empieza por sk_test_). */
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Falta STRIPE_SECRET_KEY (ver .env.example).");
  return new Stripe(key);
}

/** Euros → céntimos (lo que pide Stripe). */
export const toCents = (euros: number) => Math.round(euros * 100);

/** Porcentaje de IVA de las piezas y del envío (ya incluido en los precios de la web). */
export const VAT_PERCENT = 21;

let vatRateCache: { key: string; id: string } | null = null;

/**
 * Tipo impositivo «IVA 21 % incluido» de la cuenta de Stripe (lo crea la primera vez). Con él, las
 * facturas de Stripe desglosan el IVA de cada línea (piezas y envío) sin cambiar lo que se cobra.
 * Uno por cuenta y modo (pruebas / real): se recuerda por clave.
 */
export async function vatRateId(): Promise<string> {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  if (vatRateCache?.key === key) return vatRateCache.id;
  const s = stripe();
  const rates = await s.taxRates.list({ active: true, inclusive: true, limit: 100 });
  const found = rates.data.find((r) => r.percentage === VAT_PERCENT && r.metadata?.cousas === "iva");
  const id =
    found?.id ??
    (
      await s.taxRates.create({
        display_name: "IVA",
        description: `IVA ${VAT_PERCENT} % incluido (web cousas)`,
        percentage: VAT_PERCENT,
        inclusive: true,
        country: "ES",
        jurisdiction: "ES",
        tax_type: "vat",
        metadata: { cousas: "iva" },
      })
    ).id;
  vatRateCache = { key, id };
  return id;
}
