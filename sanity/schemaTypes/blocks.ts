import { defineArrayMember, defineField } from "sanity";

/**
 * Texto con formato sencillo: párrafos, negrita, cursiva y enlaces (sin títulos ni listas: la web
 * no los usa en los textos cortos).
 */
export const simpleText = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: "array",
    of: [
      defineArrayMember({
        type: "block",
        styles: [{ title: "Párrafo", value: "normal" }],
        lists: [],
        marks: {
          decorators: [
            { title: "Negrita", value: "strong" },
            { title: "Cursiva", value: "em" },
          ],
          annotations: [
            {
              name: "link",
              type: "object",
              title: "Enlace",
              fields: [
                {
                  name: "href",
                  type: "string",
                  title: "Dirección",
                  validation: (r) => r.required().uri({ scheme: ["http", "https", "mailto", "tel"], allowRelative: true }),
                },
              ],
            },
          ],
        },
      }),
    ],
  });

/**
 * Foto con el recorte y centro de interés de Sanity (hotspot). La descripción de la foto (alt) no
 * se enseña en el Studio: la web usa el nombre de la pieza o de la página. Sigue en el esquema,
 * oculta, para que las fotos que ya la tienen no den el aviso de «campo desconocido».
 */
export const photo = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: "image",
    options: { hotspot: true },
    fields: [
      defineField({ name: "alt", title: "Descripción de la foto", type: "string", hidden: true }),
    ],
  });

/** Lista de fotos (se ordenan arrastrando; la primera es la principal). */
export const photos = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: "array",
    of: [
      defineArrayMember({
        type: "image",
        options: { hotspot: true },
        fields: [defineField({ name: "alt", title: "Descripción de la foto", type: "string", hidden: true })],
      }),
    ],
    options: { layout: "grid" },
  });
