import Stripe from "stripe";

/** Stripe en el servidor (clave secreta STRIPE_SECRET_KEY; en pruebas, la que empieza por sk_test_). */
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Falta STRIPE_SECRET_KEY (ver .env.example).");
  return new Stripe(key);
}

/** Euros → céntimos (lo que pide Stripe). */
export const toCents = (euros: number) => Math.round(euros * 100);
