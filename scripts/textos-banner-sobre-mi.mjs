// Cambia el texto del banner de encargos (Studio → Páginas → Tienda) y el de «Sobre mí» (Studio →
// Páginas → Sobre mí). También en los borradores, si los hay. Se puede ejecutar más de una vez.
// Uso, desde cousas-custom:  npx sanity exec scripts/textos-banner-sobre-mi.mjs --with-user-token
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2025-10-01" }).withConfig({ perspective: "raw" });

const BANNER = [
  "Si quieres proponerme un encargo a medida o realizar alguna modificación sobre una de las piezas del catálogo, puedes hacerlo desde la página de encargos y me pondré en contacto contigo lo antes posible.",
];
const SOBRE_MI = [
  "Detrás de Cousas está Claudia. Desde pequeña he sentido fascinación por lo artesanal: por las piezas únicas que perduran de generación en generación y que conservan la historia y la memoria de quienes convivieron con ellas. Esa es la esencia que mueve Cousas.",
  "Diseño y elaboro a mano cada una de las piezas, objetos funcionales pensados para formar parte de tu día a día. Creo en los procesos con calma y en un consumo consciente. Me gusta pensar que parte del cariño y la dedicación con los que fue creada cada pieza permanecen en ella y la acompañan mientras continúa su historia en un nuevo hogar.",
];

const key = () => Math.random().toString(36).slice(2, 10);
/** Párrafos de texto de Sanity (Portable Text). */
const parrafos = (texts) =>
  texts.map((text) => ({
    _type: "block",
    _key: key(),
    style: "normal",
    markDefs: [],
    children: [{ _type: "span", _key: key(), text, marks: [] }],
  }));

const tienda = await client.fetch(`*[_id in ["tienda", "drafts.tienda"]]._id`);
const sobreMi = await client.fetch(`*[_id in ["sobre-mi", "drafts.sobre-mi"]]._id`);

const tx = client.transaction();
for (const id of tienda) tx.patch(id, (x) => x.set({ bannerText: parrafos(BANNER) }));
for (const id of sobreMi) tx.patch(id, (x) => x.set({ text: parrafos(SOBRE_MI) }));
await tx.commit();

console.log(tienda.length ? "Texto del banner de encargos cambiado." : "No está la página Tienda en Sanity.");
console.log(sobreMi.length ? "Texto de «Sobre mí» cambiado." : "No está la página «Sobre mí» en Sanity.");
