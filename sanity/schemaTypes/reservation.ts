import { defineField, defineType } from "sanity";

/**
 * Reserva: al empezar a pagar, las piezas del carrito quedan apartadas 30 minutos (lo que dura el
 * pago de Stripe). Las crea y las borra la web; no salen en el Studio.
 */
export const reservation = defineType({
  name: "reservation",
  title: "Reserva",
  type: "document",
  fields: [
    defineField({ name: "product", type: "reference", to: [{ type: "product" }], weak: true }),
    defineField({ name: "variantKey", type: "string" }),
    defineField({ name: "quantity", type: "number" }),
    defineField({ name: "sessionKey", type: "string" }), // huella del pago (lib/shop/reservations.ts)
    defineField({ name: "expiresAt", type: "datetime" }),
  ],
});
