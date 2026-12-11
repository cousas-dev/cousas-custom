// Revisa todo el contenido de Sanity: dice qué falta y rellena solo lo que se puede deducir sin
// inventar nada (URL desde el nombre, foto principal y foto al pasar el ratón desde la galería, títulos fijos de las
// páginas, valores por defecto de envíos). Lo que necesita un dato real (peso, precio, correo…)
// solo lo avisa. Se puede ejecutar las veces que haga falta.
//
// Uso, desde cousas-custom:
//   npx sanity exec scripts/revisar-sanity.mjs --with-user-token              (solo revisar)
//   npx sanity exec scripts/revisar-sanity.mjs --with-user-token -- --arreglar (revisar y rellenar)
import { getCliClient } from "sanity/cli";

const fix = process.argv.includes("--arreglar");
const client = getCliClient({ apiVersion: "2025-10-01" }).withConfig({ perspective: "raw" });

const EU_UK = ["ES", "PT", "FR", "IT", "DE", "NL", "BE", "LU", "AT", "IE", "DK", "SE", "FI", "PL", "CZ", "SK", "SI", "HR", "HU", "RO", "BG", "GR", "CY", "MT", "EE", "LV", "LT", "GB"];
const PAGES = { "page-aviso-legal": ["Aviso legal", "aviso-legal"], "page-politica-de-cookies": ["Política de cookies", "politica-de-cookies"], "page-terminos-y-condiciones": ["Términos y condiciones", "terminos-y-condiciones"] };

const avisos = [];
const arreglos = [];
const falta = (doc, what) => avisos.push(`  · ${label(doc)}: falta ${what}`);
const label = (d) => `${d._id.startsWith("drafts.") ? "[borrador] " : ""}${d.name || d.title || d._id}`;
const empty = (v) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);
const text = (blocks) => (blocks ?? []).some((b) => b._type === "block" && (b.children ?? []).some((c) => (c.text ?? "").trim()));
const slugify = (s) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const isLorem = (blocks) => (blocks ?? []).some((b) => (b.children ?? []).some((c) => /lorem ipsum/i.test(c.text ?? "")));

const docs = await client.fetch(`*[_type in ["product","homePage","shopPage","encargosPage","aboutPage","page","shipping"]]`);
const patches = new Map(); // id → { set, unset }
const patch = (doc, set, why) => {
  const p = patches.get(doc._id) ?? {};
  Object.assign(p, set);
  patches.set(doc._id, p);
  arreglos.push(`  · ${label(doc)}: ${why}`);
};

// ---------- Productos ----------
const usedSlugs = new Set(docs.filter((d) => d._type === "product" && d.slug?.current).map((d) => d.slug.current));
for (const d of docs.filter((x) => x._type === "product")) {
  if (empty(d.name)) falta(d, "el nombre");
  if (!d.slug?.current && d.name) {
    let s = slugify(d.name);
    for (let i = 2; usedSlugs.has(s); i++) s = `${slugify(d.name)}-${i}`;
    usedSlugs.add(s);
    patch(d, { slug: { _type: "slug", current: s } }, `URL creada desde el nombre (${s})`);
  } else if (!d.slug?.current) falta(d, "la URL");
  if (typeof d.price !== "number") falta(d, "el precio");
  if (!d.mainImage?.asset && d.images?.length) {
    const [first, ...rest] = d.images;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- se quita la clave de la galería
    const { _key, ...main } = first;
    patch(d, { mainImage: main, images: rest }, "foto principal = la primera de la galería");
  } else if (!d.mainImage?.asset) falta(d, "la foto principal");
  // Foto al pasar el ratón: la segunda foto (la que la tienda ya enseña al pasar el ratón si no hay).
  if (!d.hoverImage?.asset) {
    const second = d.mainImage?.asset ? d.images?.[0] : d.images?.[1];
    if (second?.asset) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- se quita la clave de la galería
      const { _key, ...hover } = second;
      patch(d, { hoverImage: hover }, "foto al pasar el ratón = la segunda foto");
    } else falta(d, "la foto al pasar el ratón (solo tiene una foto)");
  }
  if (!text(d.description)) falta(d, "la descripción");
  if (typeof d.weight !== "number" || d.weight <= 0) falta(d, "el peso con embalaje (sin él, Packlink calcula el envío como si pesara 100 g)");
  if (d.variants?.length) {
    for (const v of d.variants) {
      if (empty(v.name)) falta(d, "el nombre de un color");
      if (typeof v.stock !== "number") falta(d, `las unidades del color «${v.name ?? "?"}»`);
    }
  } else if (typeof d.stock !== "number") falta(d, "las unidades");
  if (d.measures && !Object.values(d.measures).some(Boolean)) avisos.push(`  · ${label(d)}: medidas vacías (no salen en la ficha)`);
}

// ---------- Páginas ----------
for (const d of docs.filter((x) => x._type === "page")) {
  const id = d._id.replace(/^drafts\./, "");
  const fixed = PAGES[id];
  if (empty(d.title) && fixed) patch(d, { title: fixed[0] }, `título «${fixed[0]}»`);
  if (!d.slug?.current && fixed) patch(d, { slug: { _type: "slug", current: fixed[1] } }, "identificador de la página");
  if (!text(d.body)) falta(d, "el texto");
  else if (isLorem(d.body)) avisos.push(`  · ${label(d)}: el texto aún tiene Lorem ipsum (datos legales de Claudia)`);
}
for (const id of Object.keys(PAGES)) if (!docs.some((d) => d._id === id)) avisos.push(`  · Falta la página ${PAGES[id][0]} (${id})`);

const one = (id) => docs.find((d) => d._id === id);
const home = one("home");
if (!home) avisos.push("  · Falta la Home");
else {
  if (empty(home.images)) falta(home, "las fotos");
  if (typeof home.drop?.active !== "boolean") patch(home, { drop: { ...(home.drop ?? {}), active: false } }, "próximo drop: no activo");
}
const tienda = one("tienda");
if (!tienda) avisos.push("  · Falta la página Tienda");
else {
  if (!tienda.bannerImage?.asset) falta(tienda, "la foto del banner de encargos");
  if (!text(tienda.bannerText)) falta(tienda, "el texto del banner de encargos");
}
const encargos = one("encargos");
if (!encargos) avisos.push("  · Falta la página Encargos");
else {
  if (empty(encargos.title)) patch(encargos, { title: "Encargos" }, "título «Encargos»");
  if (!text(encargos.body)) falta(encargos, "el texto");
  if (empty(encargos.images)) falta(encargos, "las fotos");
  if (empty(encargos.types)) falta(encargos, "los tipos de encargo del formulario");
  if (empty(encargos.email)) falta(encargos, "el correo de la tienda (se usa SHOP_EMAIL)");
}
const about = one("sobre-mi");
if (!about) avisos.push("  · Falta «Sobre mí»: ejecuta scripts/sobre-mi.mjs");
else {
  if (empty(about.title)) patch(about, { title: "Sobre mí" }, "título «Sobre mí»");
  if (!text(about.text)) falta(about, "el texto");
  if (!about.photo?.asset) falta(about, "la foto");
}

// ---------- Métodos de envío ----------
const ship = one("shipping");
if (!ship) avisos.push("  · Faltan los Métodos de envío");
else {
  for (const [k, what] of [["senderName", "el nombre"], ["senderStreet", "la dirección"], ["senderZip", "el código postal"], ["senderCity", "la ciudad"], ["senderPhone", "el teléfono"], ["senderEmail", "el correo"]])
    if (empty(ship[k])) falta(ship, `${what} de recogida (Packlink)`);
  for (const [k, what] of [["boxLength", "el largo"], ["boxWidth", "el ancho"], ["boxHeight", "el alto"]])
    if (typeof ship[k] !== "number") falta(ship, `${what} de la caja (Packlink)`);
  if (empty(ship.boxContent)) patch(ship, { boxContent: "Cerámica artesanal" }, "contenido del paquete «Cerámica artesanal»");
  if (empty(ship.countries)) patch(ship, { countries: EU_UK }, "países de envío: UE + Reino Unido");
  if (typeof ship.roundUp !== "boolean") patch(ship, { roundUp: true }, "redondear el envío al euro siguiente");
  if (typeof ship.packagingExtra !== "number") falta(ship, "el precio del embalaje (ahora no se suma nada al de Packlink)");
  if (empty(ship.zones)) avisos.push("  · Métodos de envío: no hay zonas (solo se usan si Packlink falla)");
}

// ---------- Campos que sobran y valores que dan error ----------
// Campos de cada tipo (los que se ven en el Studio). Lo demás sobra (restos de la importación de
// WordPress o de versiones anteriores) y, con --arreglar, se borra.
const SENDER = ["senderName", "senderSurname", "senderCompany", "senderStreet", "senderZip", "senderCity", "senderPhone", "senderEmail"];
const FIELDS = {
  product: ["name", "slug", "price", "compareAtPrice", "stock", "variants", "measures", "weight", "description", "notice", "mainImage", "hoverImage", "images", "orderRank"],
  page: ["title", "slug", "body", "seoImage"],
  aboutPage: ["title", "text", "photo", "seoImage"],
  homePage: ["images", "drop", "seoImage"],
  shopPage: ["bannerImage", "bannerText", "seoImage"],
  encargosPage: ["title", "body", "images", "types", "email", "seoImage"],
  shipping: [...SENDER, "boxLength", "boxWidth", "boxHeight", "boxContent", "countries", "packagingExtra", "roundUp", "zones"],
};
const unsets = new Map(); // id → [campos]
// Fotos: solo la foto y su recorte (la «descripción de la foto» ya no se usa).
const IMAGE_KEYS = new Set(["_type", "_key", "asset", "crop", "hotspot", "media"]);
const cleanImages = (v) => {
  if (Array.isArray(v)) return v.map(cleanImages);
  if (v && typeof v === "object") {
    if (v._type === "image" || (v.asset && v.asset._ref)) {
      return Object.fromEntries(Object.entries(v).filter(([k]) => IMAGE_KEYS.has(k)));
    }
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, cleanImages(x)]));
  }
  return v;
};
const hrefOk = (h) => /^(https?:|mailto:|tel:)/i.test(h) || /^\/(?!\/)/.test(h) || h.startsWith("#");
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

for (const d of docs) {
  const allowed = FIELDS[d._type];
  if (!allowed) continue;
  const extra = Object.keys(d).filter((k) => !k.startsWith("_") && !allowed.includes(k));
  if (extra.length) {
    unsets.set(d._id, extra);
    arreglos.push(`  · ${label(d)}: borrar campos que sobran (${extra.join(", ")})`);
  }
  // Descripciones de foto y otros datos dentro de las fotos que ya no se usan.
  for (const k of allowed) {
    if (d[k] === undefined) continue;
    const cleaned = cleanImages(d[k]);
    if (JSON.stringify(cleaned) !== JSON.stringify(d[k])) patch(d, { [k]: cleaned }, `quitar datos de foto que sobran en «${k}»`);
  }
  // Enlaces no válidos en los textos (la web los enseña como texto sin enlace).
  for (const k of ["description", "body", "text", "bannerText"]) {
    for (const b of d[k] ?? []) for (const m of b.markDefs ?? []) {
      if (m._type === "link" && !hrefOk(String(m.href ?? ""))) avisos.push(`  · ${label(d)}: enlace no válido en «${k}»: ${m.href ?? "(vacío)"}`);
    }
  }
  // Valores con formato incorrecto.
  if (d._type === "product") {
    if (typeof d.compareAtPrice === "number" && typeof d.price === "number" && d.compareAtPrice <= d.price)
      avisos.push(`  · ${label(d)}: el precio «antes, tachado» no es mayor que el precio (no saldrá como oferta)`);
    // Cada color: sus campos (lo demás sobra) y valores válidos.
    const VARIANT = ["_type", "_key", "name", "stock", "swatch", "images"];
    let variantsChanged = false;
    const variants = (d.variants ?? []).map((v) => {
      const extra = Object.keys(v).filter((k) => !VARIANT.includes(k));
      if (extra.length) {
        variantsChanged = true;
        arreglos.push(`  · ${label(d)}: color «${v.name ?? "?"}»: borrar campos que sobran (${extra.join(", ")})`);
      }
      const clean = Object.fromEntries(Object.entries(v).filter(([k]) => VARIANT.includes(k)));
      // Muestra vacía («»): el Studio la da por mal escrita. Mejor sin muestra.
      if (typeof v.swatch === "string" && !v.swatch.trim()) {
        delete clean.swatch;
        variantsChanged = true;
        arreglos.push(`  · ${label(d)}: color «${v.name ?? "?"}»: quitar la muestra vacía`);
      }
      if (clean._type !== "variant") {
        variantsChanged = true;
        clean._type = "variant";
        arreglos.push(`  · ${label(d)}: color «${v.name ?? "?"}»: tipo de elemento corregido (${v._type ?? "sin tipo"} → variant)`);
      }
      if (v.swatch?.trim() && !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.swatch)) avisos.push(`  · ${label(d)}: la muestra del color «${v.name}» no es un color válido (${v.swatch})`);
      if (typeof v.stock === "number" && (!Number.isInteger(v.stock) || v.stock < 0)) avisos.push(`  · ${label(d)}: las unidades del color «${v.name}» no son un número entero (${v.stock})`);
      if (typeof v.swatch !== "undefined" && typeof v.swatch !== "string") avisos.push(`  · ${label(d)}: la muestra del color «${v.name}» no es texto`);
      return cleanImages(clean);
    });
    if (variantsChanged) patch(d, { variants }, "colores corregidos");
  }
  if (d._type === "shipping") {
    if (d.senderEmail && !emailOk(d.senderEmail)) avisos.push(`  · Métodos de envío: el correo de recogida no es válido (${d.senderEmail})`);
    if ((d.zones ?? []).length > 5) avisos.push("  · Métodos de envío: hay más de 5 zonas (Stripe admite 5)");
    for (const z of d.zones ?? []) if (!(z.rates ?? []).length) avisos.push(`  · Métodos de envío: la zona «${z.name ?? "?"}» no tiene tramos de precio`);
  }
  if (d._type === "encargosPage" && d.email && !emailOk(d.email)) avisos.push(`  · Encargos: el correo de la tienda no es válido (${d.email})`);
}
// Documentos que ya no se usan (versiones anteriores).
const stray = await client.fetch(`*[_id in ["page-sobre-mi", "drafts.page-sobre-mi"] || _type in ["order", "settings"]]{ _id, _type }`);
for (const d of stray) arreglos.push(`  · Documento que ya no se usa: ${d._id} (${d._type}) → borrar`);

// ---------- Resultado ----------
console.log(`\nRevisados ${docs.length} documentos.\n`);
console.log(arreglos.length ? `${fix ? "Rellenado" : "Se puede rellenar solo (con --arreglar)"}:\n${arreglos.join("\n")}\n` : "Nada que rellenar solo.\n");
console.log(avisos.length ? `Falta poner a mano (necesita datos reales):\n${avisos.join("\n")}\n` : "Todo lo demás está completo.\n");

if (fix && (patches.size || unsets.size || stray.length)) {
  const tx = client.transaction();
  for (const [id, set] of patches) tx.patch(id, (p) => p.set(set));
  for (const [id, keys] of unsets) tx.patch(id, (p) => p.unset(keys));
  for (const d of stray) tx.delete(d._id);
  await tx.commit();
  console.log(`Guardado: ${new Set([...patches.keys(), ...unsets.keys()]).size} documentos cambiados, ${stray.length} borrados.`);
}
