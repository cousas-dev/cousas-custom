import { escapeHtml } from "@/lib/email";
import { formatMoney } from "@/lib/format";
import { siteUrl } from "@/lib/seo";
import { SOCIAL_LINKS } from "@/lib/navigation";
import type { OrderView } from "@/lib/shop/orders";

/*
 * Diseño de los correos: la estructura de los de Shopify (cabecera centrada, secciones con título,
 * piezas con su foto, resumen de importes, datos del cliente en dos columnas y un botón para la
 * acción principal) con la estética de Cousas:
 * - Fondo crema de la web, texto negro, gris (--muted) para lo secundario y líneas finas #e2ded1.
 * - Logo centrado (public/logo-email.png, a 3x) de 120 px; título a 24 px centrado.
 * - Lora, la tipografía de la web (la cargan Apple Mail, iOS y casi todas las apps; Gmail no:
 *   Georgia, un poco más pequeña para que ocupe parecido).
 * - Siempre en claro, también con el modo oscuro del programa de correo. Sin subrayados.
 * Todo con estilos en línea y tablas: es lo único que respetan todos los programas de correo.
 */
const TEXT = "#030804";
const MUTED = "#696969";
const LINE = "#e2ded1";
const BG = "#f3f0e7";
const FONT = "Lora, Georgia, 'Times New Roman', serif";
const ADJUST = "0.47"; // altura de la «x» de Lora: Georgia se ajusta a ella (font-size-adjust)

const font = `font-family:${FONT};font-size-adjust:${ADJUST};`;
const base = `${font}color:${TEXT};font-size:14px;line-height:22px;font-weight:400;`;
export const p = (html: string, extra = "") => `<p style="${base}margin:0;${extra}">${html}</p>`;
export const muted = (html: string, extra = "") => p(html, `color:${MUTED};${extra}`);
export const link = (href: string, label: string) =>
  `<a href="${escapeHtml(href)}" style="${base}color:${TEXT};text-decoration:none;">${escapeHtml(label)}</a>`;

/** Botón negro con el texto crema (como «.btn» de la web), centrado. */
export function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto;">
  <tr><td style="background:${TEXT};">
    <a href="${escapeHtml(href)}" style="${font}display:inline-block;padding:14px 28px;color:${BG};font-size:14px;line-height:20px;text-decoration:none;">${escapeHtml(label)}</a>
  </td></tr>
</table>`;
}

/** Sección con su título y una línea fina debajo (como «Resumen del pedido» de Shopify). */
export function section(title: string, html: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:48px 0 0;">
  <tr><td style="padding:0 0 14px;border-bottom:1px solid ${LINE};">${p(escapeHtml(title), "font-size:16px;line-height:24px;")}</td></tr>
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
  const social = SOCIAL_LINKS.map((l) => link(l.href, l.label)).join(`<span style="color:${MUTED};"> &nbsp;·&nbsp; </span>`);
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@400&display=swap" rel="stylesheet" type="text/css">
<style>
:root { color-scheme: light only; supported-color-schemes: light; }
body, table, td, p, a, span, h1 { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; text-size-adjust: 100%; }
a { text-decoration: none !important; }
/* Solo Gmail (no carga Lora ni respeta font-size-adjust): Georgia un poco más pequeña. */
u + .body td, u + .body p, u + .body a, u + .body span { font-size: 13px !important; line-height: 21px !important; }
u + .body h1 { font-size: 22px !important; line-height: 28px !important; }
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
        <a href="${site}" style="display:inline-block;text-decoration:none;"><img src="${site}/logo-email.png" width="120" alt="Cousas" style="display:block;margin:0 auto;width:120px;height:auto;border:0;"></a>
      </td></tr>
      ${number ? `<tr><td align="center" style="padding:0 0 12px;">${muted(`Pedido nº ${escapeHtml(number)}`, "text-align:center;font-size:13px;")}</td></tr>` : ""}
      <tr><td align="center" style="padding:0 0 16px;">
        <h1 style="${font}color:${TEXT};font-size:24px;line-height:30px;font-weight:400;letter-spacing:-0.2px;margin:0;text-align:center;">${escapeHtml(title)}</h1>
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

/**
 * «Resumen del pedido»: cada pieza con su foto (64 px, en su proporción), el nombre y las unidades
 * centrados en vertical con la foto y el precio a la derecha; debajo, subtotal, envío y total.
 */
export function orderTable(order: OrderView) {
  const row = `padding:18px 0;border-bottom:1px solid ${LINE};vertical-align:middle;`;
  const rows = order.items
    .map(
      (i) => `<tr>
  <td width="80" style="${row}">${i.image ? `<img src="${escapeHtml(i.image)}" width="64" alt="" style="display:block;width:64px;height:auto;border:0;">` : ""}</td>
  <td style="${row}">${p(escapeHtml(i.name))}${muted(`Cantidad: ${i.quantity}`, "font-size:13px;")}</td>
  <td align="right" style="${row}text-align:right;white-space:nowrap;">${p(formatMoney(i.total, "EUR"))}</td>
</tr>`,
    )
    .join("");
  const subtotal = order.items.reduce((n, i) => n + i.total, 0);
  const line = (label: string, value: string, opts: { top?: boolean; strong?: boolean } = {}) => `<tr>
  <td colspan="2" style="padding:${opts.top ? "20px" : "6px"} 0 6px;${opts.strong ? `border-top:1px solid ${LINE};padding-top:16px;` : ""}">${opts.strong ? p(label, "font-size:16px;") : muted(label)}</td>
  <td align="right" style="padding:${opts.top ? "20px" : "6px"} 0 6px;text-align:right;white-space:nowrap;${opts.strong ? `border-top:1px solid ${LINE};padding-top:16px;` : ""}">${p(value, opts.strong ? "font-size:16px;" : "")}</td>
</tr>`;
  const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${rows}
${line("Subtotal", formatMoney(subtotal, "EUR"), { top: true })}
${line(`Envío${order.shippingName ? ` (${escapeHtml(order.shippingName)})` : ""}`, order.shippingTotal ? formatMoney(order.shippingTotal, "EUR") : "Gratis")}
<tr><td colspan="3" style="padding:10px 0 0;"></td></tr>
${line("Total", formatMoney(order.total, "EUR"), { strong: true })}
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
