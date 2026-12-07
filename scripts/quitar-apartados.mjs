// Términos y condiciones: quita apartados enteros (su título y el texto hasta el siguiente título).
// Primero enseña qué quitará; con «--quitar», lo quita (en lo publicado y, si hay, el borrador).
// Uso, desde cousas-custom:
//   npx sanity exec scripts/quitar-apartados.mjs --with-user-token            (solo enseña)
//   npx sanity exec scripts/quitar-apartados.mjs --with-user-token -- --quitar (quita)
import { getCliClient } from "sanity/cli";

// Apartados a quitar (se compara sin números, tildes ni mayúsculas, y basta con que el título lo contenga).
const QUITAR = ["derecho de desistimiento", "garantia", "atencion al cliente", "legislacion"];

const client = getCliClient({ apiVersion: "2025-10-01", perspective: "raw" });
const docs = await client.fetch(`*[_type == "page" && slug.current == "terminos-y-condiciones"]`);
if (!docs.length) {
  console.log("No se encuentra la página «terminos-y-condiciones».");
  process.exit(1);
}

const text = (b) => (b.children ?? []).map((c) => c.text ?? "").join("");
const norm = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/^[\d.\s]+/, "").trim();
const isTitle = (b) =>
  b._type === "block" &&
  (b.style?.startsWith("h") ||
    (!b.listItem && text(b).trim().length > 0 && text(b).length < 90 && (b.children ?? []).every((c) => !c.text?.trim() || c.marks?.includes("strong"))) ||
    // Títulos numerados cortos («5. Envíos»).
    (!b.listItem && /^\d+\.\s/.test(text(b)) && text(b).length < 60));

for (const doc of docs) {
  console.log(`\n${doc._id.startsWith("drafts.") ? "Borrador" : "Publicado"}: ${doc.title}`);
  let removing = false;
  const body = [];
  for (const b of doc.body ?? []) {
    if (isTitle(b)) {
      removing = QUITAR.some((q) => norm(text(b)).includes(q));
      console.log(`  ${removing ? "QUITAR " : "dejar  "} ${text(b).slice(0, 70)}`);
    }
    if (!removing) body.push(b);
  }
  if (process.argv.includes("--quitar")) {
    await client.patch(doc._id).set({ body }).commit();
    console.log("  ✓ quitado");
  }
}
if (!process.argv.includes("--quitar")) console.log("\nPara quitarlos, vuelve a ejecutarlo con «-- --quitar» al final.");
