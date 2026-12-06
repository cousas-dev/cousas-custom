// Deja la tienda con 6 productos de prueba iguales: «Jarrón Eter», 0,00 €, todas las fotos lisas
// de color #F5F5F5 y solo uno con colores. Se quedan los 6 primeros en el orden de la tienda (con
// su descripción y medidas); el resto se borra (y sus reservas). Los borradores se descartan.
// Sin --aplicar solo dice qué haría. Las fotos de antes siguen en Media (scripts/limpiar-medios.mjs).
// Uso, desde cousas-custom:
//   npx sanity exec scripts/productos-de-prueba.mjs --with-user-token               (solo ver)
//   npx sanity exec scripts/productos-de-prueba.mjs --with-user-token -- --aplicar  (hacerlo)
import { deflateSync, crc32 } from "node:zlib";
import { getCliClient } from "sanity/cli";

const COUNT = 6;
const NAME = "Jarrón Eter";
const COLOR = [0xf5, 0xf5, 0xf5];
const FILE = "foto-prueba-f5f5f5.png";
const VARIANTS = [
  { name: "Arena", swatch: "#d8c9b0", stock: 2 },
  { name: "Musgo", swatch: "#7d8461", stock: 2 },
  { name: "Bruma", swatch: "#b9c0c4", stock: 2 },
];
const aplicar = process.argv.includes("--aplicar");
const client = getCliClient({ apiVersion: "2025-10-01" }).withConfig({ perspective: "raw" });

/** PNG liso de un color (3:4, 1500 × 2000), sin librerías. */
function png(w, h, [r, g, b]) {
  const row = Buffer.alloc(1 + w * 3);
  for (let x = 0; x < w; x++) row.set([r, g, b], 1 + x * 3);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

const all = await client.fetch(`*[_type == "product" && !(_id in path("drafts.**"))] | order(orderRank asc){ _id, name }`);
const drafts = await client.fetch(`*[_type == "product" && _id in path("drafts.**")]._id`);
const keep = all.slice(0, COUNT);
const remove = all.slice(COUNT);

console.log(`Se quedan (pasan a «${NAME}», 0,00 €, fotos #F5F5F5):`, keep.map((p) => p.name).join(", ") || "ninguno");
console.log("Se borran:", remove.map((p) => p.name).join(", ") || "ninguno");
console.log(`Con colores (${VARIANTS.map((v) => v.name).join(", ")}): el primero.`);
if (keep.length < COUNT) console.log(`Ojo: solo hay ${keep.length} productos publicados.`);

if (!aplicar) {
  console.log("Para hacerlo: -- --aplicar");
  process.exit(0);
}

// La foto, una sola vez (si ya se subió, se reutiliza).
let assetId = await client.fetch(`*[_type == "sanity.imageAsset" && originalFilename == $f][0]._id`, { f: FILE });
if (!assetId) assetId = (await client.assets.upload("image", png(1500, 2000, COLOR), { filename: FILE, contentType: "image/png" }))._id;
const img = () => ({ _type: "image", asset: { _type: "reference", _ref: assetId } });
const list = (n, prefix) => Array.from({ length: n }, (_, i) => ({ _key: `${prefix}${i}`, ...img() }));

const ids = remove.map((p) => p._id);
const reservas = ids.length ? await client.fetch(`*[_type == "reservation" && product._ref in $ids]._id`, { ids }) : [];

const tx = client.transaction();
for (const id of drafts) tx.delete(id);
for (const id of reservas) tx.delete(id);
for (const id of ids) tx.delete(id);
keep.forEach((p, i) => {
  const patch = client
    .patch(p._id)
    .set({
      name: NAME,
      slug: { _type: "slug", current: i === 0 ? "jarron-eter" : `jarron-eter-${i + 1}` },
      price: 0,
      stock: 1,
      mainImage: img(),
      hoverImage: img(),
      images: list(2, "g"),
    })
    .unset(i === 0 ? ["compareAtPrice", "category"] : ["compareAtPrice", "variants", "category"]);
  if (i === 0) patch.set({ variants: VARIANTS.map((v, k) => ({ _key: `v${k}`, _type: "variant", ...v, images: list(2, `v${k}g`) })) });
  tx.patch(patch);
});
await tx.commit();
console.log(`Hecho: ${keep.length} productos actualizados, ${ids.length} borrados (${reservas.length} reservas), ${drafts.length} borradores descartados.`);

// Las categorías ya no existen en el Studio: fuera los documentos que quedaran.
const cats = await client.fetch(`*[_type == "category"]._id`);
if (cats.length) {
  const t = client.transaction();
  for (const id of cats) t.delete(id);
  await t.commit();
  console.log(`Borradas ${cats.length} categorías.`);
}
