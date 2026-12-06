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
 * Foto con el recorte y centro de interés de Sanity (hotspot). Sin descripción de la foto: la web
 * usa el nombre de la pieza o de la página como texto alternativo.
 */
export const photo = (name: string, title: string) =>
  defineField({ name, title, type: "image", options: { hotspot: true } });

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
      }),
    ],
    options: { layout: "grid" },
  });
