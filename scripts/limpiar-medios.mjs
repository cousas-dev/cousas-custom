// Borra de Sanity las fotos y archivos que no usa ningún documento (pruebas, importaciones
// repetidas…). Primero los cuenta; con «--borrar», los borra.
// Uso, desde cousas-custom:
//   npx sanity exec scripts/limpiar-medios.mjs --with-user-token            (solo cuenta)
//   npx sanity exec scripts/limpiar-medios.mjs --with-user-token -- --borrar (borra)
import { getCliClient } from "sanity/cli";

// perspective «raw»: cuenta también los borradores (sin publicar). Con la de por defecto
// (solo lo publicado), una foto puesta en un producto aún sin publicar parecía sin usar y se borraba.
const client = getCliClient({ apiVersion: "2025-10-01", perspective: "raw" });
const orphans = await client.fetch(
  `*[_type in ["sanity.imageAsset", "sanity.fileAsset"] && count(*[references(^._id)]) == 0]{ _id, originalFilename, size }`,
);
const mb = (orphans.reduce((n, a) => n + (a.size ?? 0), 0) / 1024 / 1024).toFixed(1);
console.log(`Sin usar: ${orphans.length} archivos (${mb} MB).`);
for (const a of orphans.slice(0, 20)) console.log(`  · ${a.originalFilename ?? a._id}`);
if (orphans.length > 20) console.log(`  … y ${orphans.length - 20} más`);

if (process.argv.includes("--borrar") && orphans.length) {
  for (let i = 0; i < orphans.length; i += 50) {
    const tx = client.transaction();
    for (const a of orphans.slice(i, i + 50)) tx.delete(a._id);
    await tx.commit();
  }
  console.log(`Borrados: ${orphans.length}.`);
} else if (orphans.length) {
  console.log("Para borrarlos, vuelve a ejecutarlo con «-- --borrar» al final.");
}
