// Pasa «Sobre mí» a su propio documento («sobre-mi»: título, texto y una foto) desde la página de
// antes («page-sobre-mi», con el texto y las fotos mezclados). Se puede ejecutar más de una vez.
// Uso, desde cousas-custom:  npx sanity exec scripts/sobre-mi.mjs --with-user-token
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2025-10-01" });
const old = await client.fetch(`*[_id == "page-sobre-mi"][0]{ title, body, seoImage }`);
// Solo se da por hecho si el nuevo ya tiene texto publicado (abrirlo en el Studio no lo crea).
const exists = await client.fetch(`defined(*[_id == "sobre-mi"][0].text)`);

if (old && !exists) {
  const body = old.body ?? [];
  const blocks = body.filter((b) => b._type === "block");
  const image = body.find((b) => b._type === "image");
  // En la web, los dos primeros párrafos salían juntos («Detrás de Cousas está Claudia.» + el
  // siguiente): se dejan así, en uno.
  if (blocks.length > 1) {
    const [a, b, ...rest] = blocks;
    blocks.splice(0, blocks.length, { ...a, children: [...a.children, { _type: "span", _key: "join", text: " ", marks: [] }, ...b.children], markDefs: [...(a.markDefs ?? []), ...(b.markDefs ?? [])] }, ...rest);
  }
  const photo = image ? (({ _key, ...rest }) => rest)(image) : undefined;
  await client.createOrReplace({
    _id: "sobre-mi",
    _type: "aboutPage",
    title: old.title || "Sobre mí",
    text: blocks,
    ...(photo ? { photo } : {}),
    ...(old.seoImage ? { seoImage: old.seoImage } : {}),
  });
  console.log(`«Sobre mí» creado: ${blocks.length} párrafos${photo ? " y la foto" : ", sin foto"}.`);
} else if (exists) {
  console.log("«Sobre mí» ya tiene texto: no se toca.");
} else {
  console.log("No está la página de antes («page-sobre-mi»).");
}

// La página de antes ya no se usa (solo se borra con el nuevo ya creado).
const done = await client.fetch(`defined(*[_id == "sobre-mi"][0].text)`);
if (old && done) {
  await client.delete("drafts.page-sobre-mi").catch(() => null);
  await client.delete("page-sobre-mi");
  console.log("Borrada la página de antes («page-sobre-mi»).");
}
