import { BasketIcon } from "@sanity/icons/Basket";
import { ComposeIcon } from "@sanity/icons/Compose";
import { DocumentTextIcon } from "@sanity/icons/DocumentText";
import { HomeIcon } from "@sanity/icons/Home";
import { UserIcon } from "@sanity/icons/User";
import { defineArrayMember, defineField, defineType } from "sanity";
import { photo, photos, simpleText } from "./blocks";

/** Texto de una página: párrafos, títulos, listas, enlaces, negrita, cursiva y fotos. */
const body = defineField({
  name: "body",
  title: "Contenido",
  type: "array",
  of: [
    defineArrayMember({
      type: "block",
      styles: [
        { title: "Párrafo", value: "normal" },
        { title: "Título", value: "h2" },
      ],
      lists: [
        { title: "Lista", value: "bullet" },
        { title: "Lista numerada", value: "number" },
      ],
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
            fields: [{ name: "href", type: "string", title: "Dirección", validation: (r) => r.required().uri({ scheme: ["http", "https", "mailto", "tel"], allowRelative: true }) }],
          },
        ],
      },
    }),
    defineArrayMember({
      type: "image",
      title: "Foto",
      options: { hotspot: true },
      fields: [defineField({ name: "alt", title: "Descripción de la foto", type: "string", hidden: true })],
    }),
  ],
});
const title = defineField({ name: "title", title: "Título", type: "string", validation: (r) => r.required() });
const seo = photo("seoImage", "SEO");

/** Sobre mí (documento único «sobre-mi»): el título, el texto y una foto. */
export const aboutPage = defineType({
  name: "aboutPage",
  title: "Sobre mí",
  icon: UserIcon,
  type: "document",
  fields: [title, simpleText("text", "Texto"), photo("photo", "Foto"), seo],
  preview: { prepare: () => ({ title: "Sobre mí" }) },
});

/**
 * Páginas de texto: las legales. Cada una es un documento fijo (sanity/structure.ts);
 * la web la busca por su identificador (slug), que no se ve en el Studio.
 */
export const page = defineType({
  name: "page",
  title: "Página",
  icon: DocumentTextIcon,
  type: "document",
  fields: [title, defineField({ name: "slug", title: "Identificador", type: "slug", hidden: true, readOnly: true }), body, seo],
  preview: { select: { title: "title" } },
});

/** Home (documento único «home»): fotos del scroll infinito, el próximo drop y SEO. */
export const homePage = defineType({
  name: "homePage",
  title: "Home",
  icon: HomeIcon,
  type: "document",
  fields: [
    photos("images", "Fotos"),
    defineField({
      name: "drop",
      title: "Próximo drop",
      type: "object",
      options: { collapsible: false },
      fields: [
        defineField({ name: "active", title: "Activo", type: "boolean", initialValue: false }),
        defineField({ name: "name", title: "Nombre", type: "string" }),
        defineField({ name: "date", title: "Apertura", type: "datetime" }),
        defineField({ name: "description", title: "Descripción", type: "text", rows: 3 }),
      ],
    }),
    seo,
  ],
  preview: { prepare: () => ({ title: "Home" }) },
});

/** Tienda (documento único «tienda»): el banner de encargos del final de las fichas y SEO. */
export const shopPage = defineType({
  name: "shopPage",
  title: "Tienda",
  icon: BasketIcon,
  type: "document",
  // El banner, en su propio apartado (fieldset): los campos se llaman solo «Foto» y «Texto».
  fieldsets: [{ name: "banner", title: "Banner de encargos" }],
  fields: [{ ...photo("bannerImage", "Foto"), fieldset: "banner" }, { ...simpleText("bannerText", "Texto"), fieldset: "banner" }, seo],
  preview: { prepare: () => ({ title: "Tienda" }) },
});

/** Encargos (documento único «encargos»): texto, fotos, formulario y SEO. */
export const encargosPage = defineType({
  name: "encargosPage",
  title: "Encargos",
  icon: ComposeIcon,
  type: "document",
  fields: [
    title,
    body,
    photos("images", "Fotos"),
    defineField({ name: "types", title: "Tipos de encargo", type: "array", of: [defineArrayMember({ type: "string" })] }),
    defineField({ name: "email", title: "Correo de la tienda", type: "string", validation: (r) => r.email() }),
    seo,
  ],
  preview: { prepare: () => ({ title: "Encargos" }) },
});
