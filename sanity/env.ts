// Datos del proyecto de Sanity (sanity.io/manage). Van con NEXT_PUBLIC_ porque el Studio (/studio)
// los necesita también en el navegador; no son secretos.
export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "sin-proyecto";
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
// Versión de la API de Sanity con la que se escribió esta web (no cambiarla sin probar).
export const apiVersion = "2025-10-01";
