import { escapeHtml } from "@/lib/email";
import { formatMoney } from "@/lib/format";
import { siteUrl } from "@/lib/seo";
import { SOCIAL_LINKS } from "@/lib/navigation";
import type { OrderView } from "@/lib/shop/orders";

/*
 * Diseño de los correos, con la estética de la web: fondo blanco, texto negro, gris para lo
 * secundario, líneas finas y letra de palo seco (Geist, la de la web, en los programas que la cargan;
 * si no, la del sistema). Estructura clásica de tienda: logo, número de pedido, título e
 * introducción, botón de la acción principal, piezas con su foto, importes y datos del envío.
 * - Siempre en claro, también con el modo oscuro del programa de correo. Sin subrayados.
 * Todo con estilos en línea y tablas: es lo único que respetan todos los programas de correo.
 */
const TEXT = "#000000";
const MUTED = "#777777";
const LINE = "#e5e5e5";
const BG = "#ffffff";
const FONT = "Geist, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, Arial, sans-serif";

const font = `font-family:${FONT};`;
const base = `${font}color:${TEXT};font-size:13px;line-height:20px;font-weight:400;`;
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

/** Botón negro con el texto blanco, centrado. */
export function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto;">
  <tr><td style="background:${TEXT};">
    <a href="${escapeHtml(href)}" style="${font}display:inline-block;padding:12px 24px;color:${BG};font-size:13px;line-height:20px;text-decoration:none;">${escapeHtml(label)}</a>
  </td></tr>
</table>`;
}

/** Sección con su título y una línea fina debajo. */
export function section(title: string, html: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:48px 0 0;">
  <tr><td style="padding:0 0 12px;border-bottom:1px solid ${LINE};">${p(escapeHtml(title))}</td></tr>
  <tr><td style="padding:0;">${html}</td></tr>
</table>`;
}

/**
 * Página entera del correo: logo, número de pedido, título e introducción centrados, el botón de
 * la acción principal (si la hay) y las secciones; abajo, «responde a este correo» y las redes.
 */
export function layout({
  title,
  intro,
  content = "",
  preheader,
  number,
  action,
}: {
  title: string;
  intro: string;
  content?: string;
  preheader?: string;
  number?: string;
  action?: { href: string; label: string };
}) {
  const site = siteUrl();
  const logo = `${assetsUrl(site)}/logo-email.png`;
  const social = SOCIAL_LINKS.map((l) => link(l.href, l.label)).join(`<span style="color:${MUTED};"> &nbsp;·&nbsp; </span>`);
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400&display=swap" rel="stylesheet" type="text/css">
<style>
:root { color-scheme: light only; supported-color-schemes: light; }
body, table, td, p, a, span, h1 { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; text-size-adjust: 100%; }
a { text-decoration: none !important; }
/* Móvil: las dos columnas de «Cliente» una debajo de otra. */
@media (max-width: 480px) { .col { display: block !important; width: 100% !important; padding: 0 0 24px !important; } }
</style>
</head>
<body class="body" style="margin:0;padding:0;background:${BG};">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};">
  <tr><td align="center" style="padding:56px 20px 48px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      <tr><td align="center" style="padding:0 0 56px;">
        <a href="${site}" style="display:inline-block;text-decoration:none;"><img src="${logo}" width="90" alt="Cousas" style="display:block;margin:0 auto;width:90px;height:auto;border:0;"></a>
      </td></tr>
      ${number ? `<tr><td align="center" style="padding:0 0 12px;">${muted(`Pedido nº ${escapeHtml(number)}`, "text-align:center;")}</td></tr>` : ""}
      <tr><td align="center" style="padding:0 0 16px;">
        <h1 style="${font}color:${TEXT};font-size:18px;line-height:24px;font-weight:400;margin:0;text-align:center;">${escapeHtml(title)}</h1>
      </td></tr>
      <tr><td align="center" style="padding:0 24px;">${p(intro, "text-align:center;")}</td></tr>
      ${action ? `<tr><td align="center" style="padding:32px 0 0;">${button(action.href, action.label)}</td></tr>` : ""}
      <tr><td style="padding:0;">${content}</td></tr>
      <tr><td align="center" style="padding:56px 0 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 0 0;border-top:1px solid ${LINE};">
          ${p(social, "text-align:center;")}
        </td></tr></table>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

/** IVA de los precios (ya incluido en los precios de la web y del envío). */
const VAT_RATE = 21;
/** Parte de IVA de un importe con el IVA incluido (redondeada al céntimo). */
const vatIncluded = (total: number) => Math.round((total - total / (1 + VAT_RATE / 100)) * 100) / 100;

/**
 * «Resumen del pedido»: cada pieza con su foto (64 px, en su proporción), el nombre, el color y las
 * unidades centrados en vertical con la foto y el precio a la derecha; debajo, subtotal, envío, total y el IVA que lleva incluido (solo en los correos; en la web no se muestra).
 */
export function orderTable(order: OrderView) {
  const row = `padding:18px 0;border-bottom:1px solid ${LINE};vertical-align:middle;`;
  const rows = order.items
    .map(
      (i) => `<tr>
  <td width="80" style="${row}">${i.image ? `<img src="${escapeHtml(i.image)}" width="64" alt="" style="display:block;width:64px;height:auto;border:0;">` : ""}</td>
  <td style="${row}">${p(escapeHtml(i.name))}${i.variant ? muted(escapeHtml(i.variant)) : ""}${i.quantity > 1 ? muted(`Cantidad: ${i.quantity}`) : ""}</td>
  <td align="right" style="${row}text-align:right;white-space:nowrap;">${p(formatMoney(i.total, "EUR"))}</td>
</tr>`,
    )
    .join("");
  const subtotal = order.items.reduce((n, i) => n + i.total, 0);
  const line = (label: string, value: string, opts: { top?: boolean; strong?: boolean } = {}) => `<tr>
  <td colspan="2" style="padding:${opts.top ? "20px" : "6px"} 0 6px;${opts.strong ? `border-top:1px solid ${LINE};padding-top:16px;` : ""}">${opts.strong ? p(label) : muted(label)}</td>
  <td align="right" style="padding:${opts.top ? "20px" : "6px"} 0 6px;text-align:right;white-space:nowrap;${opts.strong ? `border-top:1px solid ${LINE};padding-top:16px;` : ""}">${p(value)}</td>
</tr>`;
  const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${rows}
${line("Subtotal", formatMoney(subtotal, "EUR"), { top: true })}
${line(`Envío${order.shippingName ? ` (${escapeHtml(order.shippingName)})` : ""}`, order.shippingTotal ? formatMoney(order.shippingTotal, "EUR") : "Gratis")}
<tr><td colspan="3" style="padding:10px 0 0;"></td></tr>
${line("Total", formatMoney(order.total, "EUR"), { strong: true })}
${line(`IVA incluido (${VAT_RATE} %)`, formatMoney(vatIncluded(order.total), "EUR"))}
</table>`;
  return section("Resumen del pedido", table);
}

/** «Cliente»: dirección de envío y método de envío, en dos columnas (en móvil, una debajo de otra). */
export function customerBlock(order: OrderView, extra: { phone?: string; email?: string } = {}) {
  const a = order.address;
  const address = a
    ? [a.name, a.line1, a.line2, `${a.postalCode} ${a.city}`.trim(), extra.phone, extra.email].filter(Boolean).map((l) => escapeHtml(String(l))).join("<br>")
    : "";
  const shipping = [order.shippingName || "Envío", order.tracking?.carrier, order.tracking?.number ? `Seguimiento: ${order.tracking.number}` : ""]
    .filter(Boolean)
    .map((l) => escapeHtml(String(l)))
    .join("<br>");
  const col = (title: string, html: string) =>
    `<td class="col" width="50%" style="padding:20px 16px 0 0;vertical-align:top;">${p(title, "padding-bottom:6px;")}${muted(html)}</td>`;
  return section(
    "Datos del envío",
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${address ? col("Dirección de envío", address) : ""}${col("Método de envío", shipping)}</tr></table>`,
  );
}
