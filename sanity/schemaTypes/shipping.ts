import { TrolleyIcon } from "@sanity/icons/Trolley";
import { defineArrayMember, defineField, defineType } from "sanity";
import { COUNTRIES, EU_UK } from "@/lib/countries";
import { CountriesInput } from "../components/CountriesInput";

/**
 * Métodos de envío (documento único «shipping»), como las zonas de envío de WooCommerce: cada zona
 * con sus países y su tabla de precios por peso. El peso del pedido es la suma de los pesos de las
 * piezas (Producto → Envío → «Peso con embalaje»). En el pago, el cliente ve las zonas cuyo último
 * tramo admite el peso de su carrito, con su precio (hasta 5 zonas, límite de Stripe).
 */
export const shipping = defineType({
  name: "shipping",
  title: "Métodos de envío",
  icon: TrolleyIcon,
  type: "document",
  // Datos para crear los envíos en Packlink PRO al pagar un pedido (lib/packlink.ts).
  fieldsets: [
    { name: "sender", title: "Packlink: dirección de recogida", options: { collapsible: false } },
    { name: "box", title: "Packlink: paquete", options: { collapsible: false, columns: 3 } },
    { name: "price", title: "Packlink: envío en la web", options: { collapsible: false } },
  ],
  fields: [
    defineField({ name: "senderName", title: "Nombre", type: "string", fieldset: "sender" }),
    defineField({ name: "senderSurname", title: "Apellidos", type: "string", fieldset: "sender" }),
    defineField({ name: "senderCompany", title: "Empresa", type: "string", fieldset: "sender" }),
    defineField({ name: "senderStreet", title: "Dirección", type: "string", fieldset: "sender" }),
    defineField({ name: "senderZip", title: "Código postal", type: "string", fieldset: "sender" }),
    defineField({ name: "senderCity", title: "Ciudad", type: "string", fieldset: "sender" }),
    defineField({ name: "senderPhone", title: "Teléfono", type: "string", fieldset: "sender" }),
    defineField({ name: "senderEmail", title: "Correo", type: "string", fieldset: "sender", validation: (r) => r.email() }),
    defineField({ name: "boxLength", title: "Largo (cm)", type: "number", fieldset: "box" }),
    defineField({ name: "boxWidth", title: "Ancho (cm)", type: "number", fieldset: "box" }),
    defineField({ name: "boxHeight", title: "Alto (cm)", type: "number", fieldset: "box" }),
    defineField({ name: "boxContent", title: "Contenido", type: "string", fieldset: "box", initialValue: "Cerámica artesanal" }),
    // Países que salen en el carrito (y los únicos que admite el pago). Vacío: toda la UE y Reino Unido.
    defineField({
      name: "countries",
      title: "Países de envío",
      type: "array",
      fieldset: "price",
      of: [defineArrayMember({ type: "string" })],
      options: { list: COUNTRIES, layout: "grid" },
      components: { input: CountriesInput },
      initialValue: EU_UK,
    }),
    // En el carrito, el cliente pone su país y código postal y ve el precio a domicilio de Packlink
    // más el embalaje (redondeado al euro siguiente, si se marca). Sin Packlink, las zonas de abajo.
    defineField({ name: "packagingExtra", title: "Embalaje (€)", type: "number", fieldset: "price", initialValue: 1.5, validation: (r) => r.min(0) }),
    defineField({ name: "roundUp", title: "Redondear al euro siguiente", type: "boolean", fieldset: "price", initialValue: true }),
    defineField({
      name: "zones",
      title: "Zonas de envío",
      type: "array",
      validation: (r) => r.max(5),
      of: [
        defineArrayMember({
          type: "object",
          name: "zone",
          title: "Zona",
          fields: [
            defineField({ name: "name", title: "Nombre", type: "string", validation: (r) => r.required() }),
            defineField({
              name: "countries",
              title: "Países",
              type: "array",
              // Se eligen de la lista (se guarda el código de dos letras que pide Stripe: ES, PT…).
              of: [defineArrayMember({ type: "string" })],
              options: { list: COUNTRIES, layout: "grid" },
              components: { input: CountriesInput },
              validation: (r) => r.required().min(1),
            }),
            defineField({
              name: "rates",
              title: "Tarifas por peso",
              type: "array",
              validation: (r) => r.required().min(1),
              of: [
                defineArrayMember({
                  type: "object",
                  name: "rate",
                  title: "Tramo",
                  options: { columns: 2 },
                  fields: [
                    defineField({ name: "upTo", title: "Hasta (kg)", type: "number", validation: (r) => r.required().positive() }),
                    defineField({ name: "price", title: "Precio (€)", type: "number", validation: (r) => r.required().min(0) }),
                  ],
                  preview: {
                    select: { upTo: "upTo", price: "price" },
                    prepare: ({ upTo, price }) => ({ title: `Hasta ${upTo ?? "?"} kg`, subtitle: `${price ?? "?"} €` }),
                  },
                }),
              ],
            }),
            defineField({ name: "freeFrom", title: "Envío gratis a partir de (€)", type: "number" }),
          ],
          preview: {
            select: { title: "name", countries: "countries", rates: "rates" },
            prepare: ({ title, countries, rates }) => ({
              title,
              subtitle: `${(countries ?? []).join(", ")} · ${(rates ?? []).length} tramos`,
            }),
          },
        }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Métodos de envío" }) },
});
