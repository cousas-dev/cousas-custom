import { PackageIcon } from "@sanity/icons/Package";
import { orderRankField, orderRankOrdering } from "@sanity/orderable-document-list";
import { defineArrayMember, defineField, defineType } from "sanity";
import { photo, photos, simpleText } from "./blocks";

/** Medidas de la pieza, en cm: solo el número (p. ej. 28,5). Las vacías no salen en la ficha. */
const measures = defineField({
  name: "measures",
  title: "Medidas (cm)",
  type: "object",
  options: { columns: 3 },
  fields: [
    defineField({ name: "alto", title: "Alto", type: "string" }),
    defineField({ name: "ancho", title: "Ancho", type: "string" }),
    defineField({ name: "fondo", title: "Fondo", type: "string" }),
    defineField({ name: "diametro", title: "Diámetro", type: "string" }),
    defineField({ name: "boca", title: "Boca", type: "string" }),
    defineField({ name: "nota", title: "Nota", type: "string" }),
  ],
});

/**
 * Ficha de producto ordenada como en una tienda online (Shopify, WooCommerce): todo en una sola
 * página, de arriba abajo: nombre, descripción, foto principal y galería; precio; inventario (unidades o colores);
 * medidas; envío y categoría. Al compartir el enlace sale la primera foto.
 */
export const product = defineType({
  name: "product",
  title: "Producto",
  icon: PackageIcon,
  type: "document",
  orderings: [orderRankOrdering],
  fieldsets: [
    { name: "price", title: "Precio", options: { columns: 2 } },
    { name: "inventory", title: "Inventario" },
    { name: "shipping", title: "Envío" },
    { name: "organization", title: "Organización" },
  ],
  fields: [
    orderRankField({ type: "product" }),

    // Lo principal
    defineField({ name: "name", title: "Nombre", type: "string", validation: (r) => r.required() }),
    // Dirección de la ficha: se rellena con «Generar» a partir del nombre.
    defineField({
      name: "slug",
      title: "URL",
      type: "slug",
      options: { source: "name", maxLength: 80 },
      validation: (r) => r.required(),
    }),
    simpleText("description", "Descripción"),
    photo("mainImage", "Foto principal"),
    photo("hoverImage", "Foto al pasar el ratón"),
    photos("images", "Galería"),

    // Precio
    defineField({
      name: "price",
      title: "Precio (€)",
      type: "number",
      fieldset: "price",
      validation: (r) => r.required().min(0),
    }),
    defineField({
      name: "compareAtPrice",
      title: "Antes, tachado (€)",
      type: "number",
      fieldset: "price",
      validation: (r) => r.min(0),
    }),

    // Inventario: unidades de la pieza o, si tiene varios colores, las de cada color.
    defineField({
      name: "stock",
      title: "Unidades",
      type: "number",
      fieldset: "inventory",
      initialValue: 1,
      hidden: ({ document }) => Array.isArray(document?.variants) && document.variants.length > 0,
      validation: (r) => r.integer().min(0),
    }),
    defineField({
      name: "variants",
      title: "Colores",
      type: "array",
      fieldset: "inventory",
      of: [
        defineArrayMember({
          type: "object",
          name: "variant",
          title: "Color",
          fields: [
            defineField({ name: "name", title: "Nombre", type: "string", validation: (r) => r.required() }),
    // Dirección de la ficha: se rellena con «Generar» a partir del nombre.
    defineField({
      name: "slug",
      title: "URL",
      type: "slug",
      options: { source: "name", maxLength: 80 },
      validation: (r) => r.required(),
    }),
            defineField({ name: "stock", title: "Unidades", type: "number", initialValue: 1, validation: (r) => r.integer().min(0) }),
            defineField({
              name: "swatch",
              title: "Muestra",
              type: "string",
              placeholder: "#c8b89a",
              validation: (r) => r.regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, { name: "color" }),
            }),
            photos("images", "Fotos"),
          ],
          preview: { select: { title: "name", subtitle: "stock", media: "images.0" }, prepare: ({ title, subtitle, media }) => ({ title, subtitle: `${subtitle ?? 0} disponibles`, media }) },
        }),
      ],
    }),

    // Medidas (salen en la ficha)
    { ...measures, options: { columns: 3, collapsible: false } },

    // Envío
    defineField({ name: "weight", title: "Peso con embalaje (g)", type: "number", fieldset: "shipping" }),

    // Organización
    defineField({ name: "category", title: "Categoría", type: "reference", to: [{ type: "category" }], fieldset: "organization" }),

    // Al compartir el enlace (redes, mensajes) sale siempre la primera foto. Este campo de antes queda
    // oculto para que los productos que lo tienen no den el aviso de «campo desconocido».
    { ...photo("seoImage", "SEO"), hidden: true },
  ],
  preview: {
    select: { title: "name", price: "price", stock: "stock", variants: "variants", media: "mainImage" },
    prepare: ({ title, price, stock, variants, media }) => {
      const units = Array.isArray(variants) && variants.length
        ? variants.reduce((n: number, v: { stock?: number }) => n + (v.stock ?? 0), 0)
        : (stock ?? 0);
      return { title, subtitle: `${price ?? "?"} € · ${units > 0 ? `${units} disponibles` : "Vendido"}`, media };
    },
  },
});
