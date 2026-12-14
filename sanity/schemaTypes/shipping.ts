import { TrolleyIcon } from "@sanity/icons/Trolley";
import { defineArrayMember, defineField, defineType } from "sanity";
import { COUNTRIES, EU_UK } from "@/lib/countries";
import { CountriesInput } from "../components/CountriesInput";

/**
 * Métodos de envío (documento único «shipping»): todo con Packlink PRO. Dirección de recogida, caja
 * por defecto (para los productos sin caja propia), países de envío y cómo se calcula el precio en la
 * web (el de Packlink más el embalaje).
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
    { name: "free", title: "Envío gratis", options: { collapsible: false } },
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
    // más el embalaje (redondeado al euro siguiente, si se marca).
    defineField({ name: "packagingExtra", title: "Embalaje (€)", type: "number", fieldset: "price", initialValue: 1.5, validation: (r) => r.min(0) }),
    defineField({ name: "roundUp", title: "Redondear al euro siguiente", type: "boolean", fieldset: "price", initialValue: true }),
    // Códigos que el cliente escribe en el carrito para no pagar el envío (la etiqueta la sigue
    // pagando la tienda). Sin mayúsculas ni espacios que importen: «enviogratis» = «ENVIOGRATIS».
    defineField({
      name: "freeShippingCodes",
      title: "Códigos de envío gratis",
      type: "array",
      fieldset: "free",
      of: [
        defineArrayMember({
          type: "object",
          name: "freeShippingCode",
          title: "Código",
          options: { columns: 3 },
          fields: [
            defineField({ name: "code", title: "Código", type: "string", validation: (r) => r.required() }),
            defineField({ name: "expires", title: "Caduca (incluido)", type: "date" }),
            defineField({ name: "active", title: "Activo", type: "boolean", initialValue: true }),
          ],
          preview: {
            select: { code: "code", expires: "expires", active: "active" },
            prepare: ({ code, expires, active }) => ({
              title: String(code ?? "").toUpperCase(),
              subtitle: [active === false ? "Desactivado" : "Activo", expires ? `hasta el ${expires}` : ""].filter(Boolean).join(" · "),
            }),
          },
        }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Métodos de envío" }) },
});
