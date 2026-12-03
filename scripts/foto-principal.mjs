// Pasa la primera foto de cada producto al campo nuevo «Foto principal» y deja el resto en la
// «Galería». Se puede ejecutar más de una vez: solo toca los productos sin foto principal.
// Uso, desde cousas-custom:  npx sanity exec scripts/foto-principal.mjs --with-user-token
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2025-10-01" });
const docs = await client.fetch(`*[_type == "product" && !defined(mainImage) && count(images) > 0]{ _id, name, images }`);

for (const d of docs) {
  const [first, ...rest] = d.images;
  const { _key, ...main } = first;
  await client.patch(d._id).set({ mainImage: main, images: rest }).commit();
  console.log(`${d.name} (${d._id}): foto principal + ${rest.length} en la galería.`);
}
console.log(docs.length ? `Hecho: ${docs.length} productos.` : "Nada que cambiar: todos tienen foto principal.");
