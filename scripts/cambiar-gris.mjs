// Cambia las fotos de producto que son un gris liso (las de prueba, #F5F5F5) por el gris nuevo
// (#EAEAEA), con las mismas medidas. Busca las fotos usadas en productos (también en borradores y
// en las variantes), mira si son de un solo color gris claro y, si lo son, sube la nueva y la pone
// en su lugar en todos los documentos que la usan. Las viejas quedan sin usar
// (scripts/limpiar-medios.mjs las borra).
// Uso, desde cousas-custom:
//   npx sanity exec scripts/cambiar-gris.mjs --with-user-token            (solo cuenta)
//   npx sanity exec scripts/cambiar-gris.mjs --with-user-token -- --cambiar (cambia)
import { getCliClient } from "sanity/cli";
import sharp from "sharp";

const NEW = { r: 0xea, g: 0xea, b: 0xea };
const client = getCliClient({ apiVersion: "2025-10-01", perspective: "raw" });

const assets = await client.fetch(
  `*[_type == "sanity.imageAsset" && count(*[_type == "product" && references(^._id)]) > 0]{ _id, url, originalFilename, "w": metadata.dimensions.width, "h": metadata.dimensions.height }`,
);

// ¿Es un gris liso (todos los píxeles casi iguales y claros, pero no el gris nuevo)?
async function isFlatGrey(url) {
  const res = await fetch(`${url}?w=24&h=24&fit=crop&fm=png`);
  const { channels } = await sharp(Buffer.from(await res.arrayBuffer())).removeAlpha().stats();
  const flat = channels.every((c) => c.max - c.min <= 6 && c.mean > 225);
  const alreadyNew = channels.every((c) => Math.abs(c.mean - 0xea) <= 2);
  return flat && !alreadyNew;
}

const grey = [];
for (const a of assets) if (await isFlatGrey(a.url)) grey.push(a);
console.log(`Fotos de producto: ${assets.length}. Grises lisas que cambiar: ${grey.length}.`);
for (const a of grey) console.log(`  · ${a.originalFilename ?? a._id} (${a.w}×${a.h})`);

if (!process.argv.includes("--cambiar")) {
  if (grey.length) console.log("Para cambiarlas, vuelve a ejecutarlo con «-- --cambiar» al final.");
  process.exit(0);
}

// Cambia una referencia por otra en todo el documento.
const swap = (node, from, to) => {
  if (Array.isArray(node)) return node.map((n) => swap(n, from, to));
  if (node && typeof node === "object") {
    const out = {};
    for (const [k, v] of Object.entries(node)) out[k] = k === "_ref" && v === from ? to : swap(v, from, to);
    return out;
  }
  return node;
};

for (const a of grey) {
  const png = await sharp({ create: { width: a.w, height: a.h, channels: 3, background: NEW } }).png().toBuffer();
  const uploaded = await client.assets.upload("image", png, { filename: `gris-eaeaea-${a.w}x${a.h}.png` });
  const docs = await client.fetch(`*[references($id)]`, { id: a._id });
  const tx = client.transaction();
  for (const d of docs) {
    const { _rev, _updatedAt, _createdAt, ...rest } = d;
    tx.createOrReplace(swap(rest, a._id, uploaded._id));
  }
  await tx.commit();
  console.log(`  ✓ ${a.originalFilename ?? a._id} → ${docs.length} documento(s)`);
}
console.log("Hecho. Para borrar las grises viejas: npx sanity exec scripts/limpiar-medios.mjs --with-user-token -- --borrar");
