import { defineField, defineType } from "sanity";

/**
 * Reserva: al empezar a pagar, las piezas del carrito quedan apartadas 10 minutos. Las crea y las borra la web; no salen en el Studio.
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
    defineField({ name: "session", type: "string" }), // id del pago, cifrado
    defineField({ name: "expiresAt", type: "datetime" }),
  ],
});
