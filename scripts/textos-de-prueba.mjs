// Pone la misma descripción y las mismas medidas (16 cm x 18 cm: alto 16, ancho 18) en todos los
// productos, y el texto del banner de encargos (Studio → Páginas → Tienda). También en los
// borradores, si los hay. Se puede ejecutar más de una vez.
// Uso, desde cousas-custom:  npx sanity exec scripts/textos-de-prueba.mjs --with-user-token
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2025-10-01" }).withConfig({ perspective: "raw" });

const DESCRIPCION =
  "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse.";
const BANNER =
  "Si quieres proponerme un encargo a medida o realizar alguna modificación sobre una de las piezas del catálogo, puedes escribirme a través de Encargos y me pondré en contacto contigo lo antes posible.";

/** Un párrafo de texto de Sanity (Portable Text). */
const parrafo = (text) => [
  {
    _type: "block",
    _key: Math.random().toString(36).slice(2, 10),
    style: "normal",
    markDefs: [],
    children: [{ _type: "span", _key: Math.random().toString(36).slice(2, 10), text, marks: [] }],
  },
];

const productos = await client.fetch(`*[_type == "product"]{ _id, name }`);
const tienda = await client.fetch(`*[_id in ["tienda", "drafts.tienda"]]{ _id }`);

const tx = client.transaction();
for (const p of productos)
  tx.patch(p._id, (x) => x.set({ description: parrafo(DESCRIPCION), measures: { alto: "16", ancho: "18" } }));
for (const t of tienda) tx.patch(t._id, (x) => x.set({ bannerText: parrafo(BANNER) }));
await tx.commit();

console.log(`Descripción y medidas (16 cm x 18 cm) cambiadas en ${productos.length} productos (con borradores).`);
console.log(tienda.length ? "Texto del banner de encargos cambiado." : "No está la página Tienda en Sanity.");
