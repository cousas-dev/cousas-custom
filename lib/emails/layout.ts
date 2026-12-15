import { escapeHtml } from "@/lib/email";
import { formatMoney } from "@/lib/format";
import { siteUrl } from "@/lib/seo";
import type { OrderView } from "@/lib/shop/orders";

/*
 * Diseño de los correos, con la estructura de los de Shopify y la estética de la web: el fondo crema,
 * Paragon (Georgia donde no se puede cargar), los tamaños de la web (texto a 12 px y títulos a 13 px,
 * sin negritas), texto negro y gris solo para «Pedido nº» y los títulos (subtotal, envío, total, dirección…) y líneas negras al 15 %.
 * - Todo centrado arriba: el logo, el título, el número de pedido, el texto, el botón negro de la
 *   acción principal y «o Visita la tienda».
 * - «Resumen del pedido»: cada pieza con su miniatura, «Nombre × unidades», el color debajo y el
 *   precio a la derecha, separadas por líneas finas grises; debajo, a todo el ancho, subtotal, envío, IVA
 *   y el total.
 * - «Información del cliente»: dirección y método de envío, en dos columnas (en móvil, una debajo de otra).
 * - Abajo, una línea a todo el ancho y «Si tienes cualquier duda, responde a este correo».
 * Siempre en claro, también con el modo oscuro del programa de correo. Sin subrayados. Todo con
 * estilos en línea y tablas: es lo único que respetan todos los programas de correo.
 */
const TEXT = "#000000";
const MUTED = "#777777"; // solo «Pedido nº», «Subtotal», «Envío», «Total»… y los títulos de la dirección y el envío
// Negro al 15 % sobre el crema, ya mezclado (#d2d0cb): Outlook no entiende los colores con transparencia.
const LINE = "1px solid #d2d0cb";
const BG = "#f7f5ef"; // el fondo crema de la web
// Textos centrados (el de arriba y el del pie): como mucho 380 px de ancho, para que no queden líneas muy largas.
const NARROW = "text-align:center;max-width:380px;margin:0 auto;";
// Paragon, la letra de la web, se carga con @font-face (Apple Mail, iPhone y otros que lo permiten).
// Gmail y Outlook no cargan letras propias: ahí sale Georgia, la serif más parecida que tiene todo el mundo.
const FONT = "Paragon, Georgia, 'Times New Roman', Times, serif";

const font = `font-family:${FONT};`;
const base = `${font}color:${TEXT};font-size:12px;line-height:19px;font-weight:400;`;
export const p = (html: string, extra = "") => `<p style="${base}margin:0;${extra}">${html}</p>`;
export const muted = (html: string, extra = "") => p(html, `color:${MUTED};${extra}`);
export const link = (href: string, label: string) =>
  `<a href="${escapeHtml(href)}" style="${base}color:${TEXT};text-decoration:none;">${escapeHtml(label)}</a>`;

/**
 * Dirección pública para las imágenes del correo (el logo). Gmail y los demás programas descargan
 * las imágenes desde internet: desde el ordenador (localhost o la red de casa) no pueden y el logo
 * salía roto en los correos de prueba. En ese caso se usa la web publicada (EMAIL_ASSETS_URL o, si
 * no está, la de pruebas de Netlify), que tiene el mismo public/logo-email.png.
 */
function assetsUrl(site: string) {
  const local = /\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.|\[::1\])/.test(site);
  if (!local) return site;
  return (process.env.EMAIL_ASSETS_URL || "https://cousas-custom-dev.netlify.app").replace(/\/+$/, "");
}

/** Botón negro con el texto blanco. */
function button(href: string, label: string) {
  return `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr><td style="background:${TEXT};vertical-align:middle;">
  <a href="${escapeHtml(href)}" style="${font}display:inline-block;padding:10px 15px;color:#ffffff;font-size:12px;line-height:19px;white-space:nowrap;text-decoration:none;">${escapeHtml(label)}</a>
</td></tr></table>`;
}

/** Bloque del correo (el resumen del pedido, los datos del cliente…), sin título, separado del anterior. */
export function section(html: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:56px 0 0;">
  <tr><td style="padding:0;">${html}</td></tr>
</table>`;
}

/**
 * Página entera del correo: logo y número de pedido, título, texto, botones, una línea extra (p. ej.
 * el número de seguimiento) y las secciones; abajo, el pie con la dirección de contacto.
 */
export function layout({
  title,
  intro,
  content = "",
  preheader,
  number,
  action,
  store = true,
  extra,
  contact,
  footer = true,
  logo: withLogo = true,
}: {
  title: string;
  /** Texto bajo el título (vacío: sin texto). */
  intro?: string;
  content?: string;
  preheader?: string;
  number?: string;
  /** Botón de la acción principal. */
  action?: { href: string; label: string };
  /** «Visita la tienda»: junto al botón («o Visita la tienda») o, sin botón, como botón. */
  store?: boolean;
  /** Línea bajo los botones (HTML ya escapado), p. ej. el número de seguimiento. */
  extra?: string;
  /** Correo de la tienda para el pie («…o escríbenos a …»). */
  contact?: string | null;
  /** Pie con «Si tienes cualquier duda…» (no en los correos que recibe la tienda). */
  footer?: boolean;
  /** Logo arriba (no en el de encargos que recibe la tienda). */
  logo?: boolean;
}) {
  const site = siteUrl();
  const logo = `${assetsUrl(site)}/logo-email.png`;
  const storeLink = `<a href="${site}" style="${font}color:${TEXT};font-size:12px;line-height:19px;text-decoration:none;">Visita la tienda</a>`;
  const buttons = action
    ? `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr>
  <td style="vertical-align:middle;">${button(action.href, action.label)}</td>
  ${store ? `<td style="padding:0 0 0 10px;vertical-align:middle;white-space:nowrap;${font}color:${TEXT};font-size:12px;line-height:19px;">o&nbsp;${storeLink}</td>` : ""}
</tr></table>`
    : store
      ? button(site, "Visita la tienda")
      : "";
  // Todo centrado: el logo arriba; debajo el título, el número de pedido, el texto y los botones.
  const head = withLogo
    ? `<tr><td align="center" style="padding:0 0 40px;"><a href="${site}" style="text-decoration:none;"><img src="${logo}" width="80" alt="Cousas" style="display:block;margin:0 auto;width:80px;height:auto;border:0;"></a></td></tr>`
    : "";
  const contactLine = `Si tienes cualquier duda, responde a este correo${contact ? ` o escríbenos a <a href="mailto:${escapeHtml(contact)}" style="color:${TEXT};text-decoration:none;">${escapeHtml(contact)}</a>` : ""}.`;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(title)}</title>
<style>
@font-face { font-family: "Paragon"; src: url("${assetsUrl(site)}/fonts/paragon-regular.woff2") format("woff2"); font-weight: 400; font-style: normal; }
:root { color-scheme: light only; supported-color-schemes: light; }
body, table, td, p, a, span, h1, h2 { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; text-size-adjust: 100%; }
a { text-decoration: none !important; }
/* Móvil: las dos columnas de «Información del cliente» una debajo de otra. */
@media (max-width: 480px) { .col { display: block !important; width: 100% !important; padding: 0 0 24px !important; } }
</style>
</head>
<body class="body" style="margin:0;padding:0;background:${BG};">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};">
  <tr><td align="center" style="padding:60px 20px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      ${head}
      <tr><td align="center" style="padding:0 0 10px;text-align:center;"><h1 style="${font}color:${TEXT};font-size:13px;line-height:20px;font-weight:400;margin:0;">${escapeHtml(title)}</h1></td></tr>
      ${number ? `<tr><td align="center" style="padding:0 0 10px;">${muted(`Pedido nº ${escapeHtml(number)}`, "text-align:center;")}</td></tr>` : ""}
      ${intro ? `<tr><td align="center">${p(intro, NARROW)}</td></tr>` : ""}
      ${buttons ? `<tr><td align="center" style="padding:28px 0 0;">${buttons}</td></tr>` : ""}
      ${extra ? `<tr><td align="center" style="padding:20px 0 0;text-align:center;"><div style="max-width:380px;margin:0 auto;">${extra}</div></td></tr>` : ""}
      <tr><td style="padding:0 0 60px;">${content}</td></tr>
    </table>
  </td></tr>
  ${
    footer
      ? `<tr><td style="border-top:${LINE};padding:36px 20px 60px;" align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;"><tr><td align="center">${p(contactLine, NARROW)}</td></tr></table>
  </td></tr>`
      : ""
  }
</table>
</body>
</html>`;
}

/** IVA de los precios (ya incluido en los precios de la web y del envío). */
const VAT_RATE = 21;
/** Parte de IVA de un importe con el IVA incluido (redondeada al céntimo). */
const vatIncluded = (total: number) => Math.round((total - total / (1 + VAT_RATE / 100)) * 100) / 100;

/**
 * «Resumen del pedido»: cada pieza con su miniatura (60 × 80, en 3:4), «Nombre × unidades», el color debajo y
 * el precio a la derecha, separadas por líneas finas; debajo, a todo el ancho, subtotal, envío, el IVA
 * que va incluido y el total (el IVA solo en los correos; en la web no se muestra).
 */
/**
 * Miniatura de una pieza en 3:4 (60 × 80). Las fotos de Sanity se piden ya recortadas a esa
 * proporción (fit=crop, centradas): en Gmail no se puede recortar con CSS (object-fit).
 */
function thumb(src: string) {
  try {
    const u = new URL(src);
    if (u.hostname === "cdn.sanity.io") {
      u.search = "";
      u.searchParams.set("w", "120");
      u.searchParams.set("h", "160");
      u.searchParams.set("fit", "crop");
      u.searchParams.set("fm", "jpg");
      u.searchParams.set("q", "85");
      return u.toString();
    }
  } catch {}
  return src;
}

export function orderTable(order: OrderView) {
  const rows = order.items
    .map((i, n) => {
      const cell = `padding:${n === 0 ? "0" : "16px"} 0 16px;${n < order.items.length - 1 ? `border-bottom:${LINE};` : ""}vertical-align:middle;`;
      const name = `${escapeHtml(i.name)} × ${i.quantity}`;
      return `<tr>
  <td width="76" style="${cell}">${i.image ? `<img src="${escapeHtml(thumb(i.image))}" width="60" height="80" alt="" style="display:block;width:60px;height:80px;object-fit:cover;border:1px solid #e3e0d8;">` : ""}</td>
  <td style="${cell}">${p(name)}${i.variant ? p(escapeHtml(i.variant)) : ""}</td>
  <td align="right" style="${cell}text-align:right;white-space:nowrap;">${p(formatMoney(i.total, "EUR"))}</td>
</tr>`;
    })
    .join("");
  const subtotal = order.items.reduce((n, i) => n + i.total, 0);
  const line = (label: string, value: string) => `<tr>
  <td style="padding:4px 0;">${muted(label)}</td>
  <td align="right" style="padding:4px 0;text-align:right;white-space:nowrap;">${p(value)}</td>
</tr>`;
  // Importes: a todo el ancho (el concepto a la izquierda y el importe a la derecha).
  const totals = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:${LINE};"><tr>
  <td style="padding:20px 0 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${line("Subtotal", formatMoney(subtotal, "EUR"))}
      ${order.discountTotal > 0 ? line("Descuento", `−${formatMoney(order.discountTotal, "EUR")}`) : ""}
      ${line("Envío", order.shippingTotal ? formatMoney(order.shippingTotal, "EUR") : "Gratis")}
      ${line(`IVA incluido (${VAT_RATE} %)`, formatMoney(vatIncluded(order.total), "EUR"))}
      <tr><td colspan="2" style="padding:16px 0 0;border-bottom:${LINE};"></td></tr>
      <tr>
        <td style="padding:20px 0 0;">${muted("Total")}</td>
        <td align="right" style="padding:20px 0 0;text-align:right;white-space:nowrap;">${p(`${formatMoney(order.total, "EUR")} EUR`, "font-size:13px;line-height:20px;")}</td>
      </tr>
    </table>
  </td>
</tr></table>`;
  return section(
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>${totals}`,
  );
}

/** «Información del cliente»: dirección y método de envío, en dos columnas (en móvil, una debajo de otra). */
export function customerBlock(order: OrderView, extra: { phone?: string; email?: string } = {}) {
  const a = order.address;
  const address = a
    ? [a.name, a.line1, a.line2, `${a.postalCode} ${a.city}`.trim(), extra.phone, extra.email].filter(Boolean).map((l) => escapeHtml(String(l))).join("<br>")
    : "";
  // La transportista solo si no viene ya en el nombre del envío (p. ej. «A domicilio · Correos»).
  const method = order.shippingName || "Envío";
  const carrier = order.tracking?.carrier;
  const carrierLine = carrier && !method.toLowerCase().includes(carrier.trim().toLowerCase()) ? carrier : "";
  const shipping = [method, carrierLine, order.tracking?.number ? `Seguimiento: ${order.tracking.number}` : ""]
    .filter(Boolean)
    .map((l) => escapeHtml(String(l)))
    .join("<br>");
  const col = (title: string, html: string) =>
    `<td class="col" width="50%" style="padding:0 16px 0 0;vertical-align:top;">${muted(title, "padding-bottom:4px;")}${p(html)}</td>`;
  return section(
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${address ? col("Dirección de envío", address) : ""}${col("Método de envío", shipping)}</tr></table>`,
  );
}
