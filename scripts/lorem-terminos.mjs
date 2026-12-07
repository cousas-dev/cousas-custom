// Términos y condiciones: cambia el texto de cada apartado por «lorem ipsum» y deja los títulos de
// los bloques (estilo «Título» o párrafos cortos enteros en negrita). Cambia lo publicado y, si hay,
// el borrador. Primero enseña qué es título y qué se cambiará; con «--cambiar», lo cambia.
// Uso, desde cousas-custom:
//   npx sanity exec scripts/lorem-terminos.mjs --with-user-token            (solo enseña)
//   npx sanity exec scripts/lorem-terminos.mjs --with-user-token -- --cambiar (cambia)
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2025-10-01", perspective: "raw" });
const LOREM =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.";

const docs = await client.fetch(`*[_type == "page" && slug.current == "terminos-y-condiciones"]`);
if (!docs.length) {
  console.log("No se encuentra la página «terminos-y-condiciones».");
  process.exit(1);
}

const text = (b) => (b.children ?? []).map((c) => c.text ?? "").join("");
const isTitle = (b) =>
  b._type === "block" &&
  (b.style?.startsWith("h") ||
    (!b.listItem && text(b).trim().length > 0 && text(b).length < 90 && (b.children ?? []).every((c) => !c.text?.trim() || c.marks?.includes("strong"))));

for (const doc of docs) {
  console.log(`\n${doc._id.startsWith("drafts.") ? "Borrador" : "Publicado"}: ${doc.title}`);
  const body = (doc.body ?? []).map((b) => {
    if (b._type !== "block") return b;
    if (isTitle(b)) {
      console.log(`  TÍTULO  ${text(b).slice(0, 70)}`);
      return b;
    }
    if (!text(b).trim()) return b;
    console.log(`  texto   ${text(b).slice(0, 70)}`);
    return { ...b, markDefs: [], children: [{ _type: "span", _key: `${b._key}-lorem`, text: LOREM, marks: [] }] };
  });
  if (process.argv.includes("--cambiar")) {
    await client.patch(doc._id).set({ body }).commit();
    console.log("  ✓ cambiado");
  }
}
if (!process.argv.includes("--cambiar")) console.log("\nPara cambiarlo, vuelve a ejecutarlo con «-- --cambiar» al final.");
