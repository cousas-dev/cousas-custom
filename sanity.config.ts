"use client";

/**
 * Configuración del Studio de Sanity (el panel de Claudia), en /studio de la propia web
 * (app/(studio)/studio/[[...tool]]/page.tsx).
 */
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { media, mediaAssetSource } from "sanity-plugin-media";
import { esESLocale } from "@sanity/locale-es-es";
import { dataset, projectId } from "./sanity/env";
import { schemaTypes } from "./sanity/schemaTypes";
import { structure } from "./sanity/structure";
import { withCleanPublish } from "./sanity/actions/clean-publish";

// Documentos fijos (las páginas y los métodos de envío: sanity/structure.ts): no se crean, ni se
// duplican, ni se borran desde el Studio.
const SINGLETONS = new Set(["homePage", "shopPage", "encargosPage", "aboutPage", "page", "shipping"]);
// Documentos que crea la web sola.
const HIDDEN = new Set(["reservation"]);

export default defineConfig({
  name: "cousas",
  title: "Cousas",
  basePath: "/studio",
  projectId,
  dataset,
  schema: {
    types: schemaTypes,
    // «Crear nuevo»: solo productos.
    templates: (templates) => templates.filter(({ schemaType }) => !SINGLETONS.has(schemaType) && !HIDDEN.has(schemaType)),
  },
  document: {
    // «Publicar» quita antes las fotos vacías de las listas (sanity/actions/clean-publish.ts).
    actions: (prev, { schemaType }) => {
      const actions = prev.map((a) => (a.action === "publish" ? withCleanPublish(a) : a));
      return SINGLETONS.has(schemaType)
        ? actions.filter(({ action }) => action && ["publish", "discardChanges", "restore"].includes(action))
        : actions;
    },
  },
  // Barra de arriba: «Contenido» y «Media» (todas las fotos subidas, con búsqueda y etiquetas;
  // sanity-plugin-media). El Studio, en español (@sanity/locale-es-es). Sin «Releases» ni publicaciones programadas (no hacen falta aquí).
  plugins: [structureTool({ structure, title: "Contenido" }), media(), esESLocale()],
  tools: (prev) => prev.map((tool) => (tool.name === "media" ? { ...tool, title: "Media" } : tool)),
  releases: { enabled: false },
  scheduledDrafts: { enabled: false },
  // Al elegir una foto en cualquier campo, solo la biblioteca de «Media» (que también sube fotos
  // nuevas): sin las opciones repetidas de Sanity («Subir» y «Buscar») al lado. Como en An Studio.
  form: {
    image: { assetSources: (prev) => prev.filter((source) => source === mediaAssetSource) },
    file: { assetSources: (prev) => prev.filter((source) => source === mediaAssetSource) },
  },
});
