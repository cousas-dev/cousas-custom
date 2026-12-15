/**
 * Correos de la web (avisos de pedidos y encargos) con Resend (resend.com: plan gratuito para pocos
 * correos al día). Hace falta RESEND_API_KEY y un remitente de un dominio verificado en Resend
 * (EMAIL_FROM, p. ej. «Cousas <hola@cousas.es>»). Sin ellas, el correo no se envía y se avisa en
 * los registros del servidor (lo demás sigue funcionando).
 */
export type Attachment = { filename: string; content: string /* base64 */ };

/** Texto plano a partir del HTML del correo (párrafos y filas en líneas, sin etiquetas). */
function htmlToText(html: string): string {
  return html
    .replace(/<(head|style|title)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<div style="display:none[\s\S]*?<\/div>/i, "") // el texto de vista previa
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href: string, text: string) => {
      const label = text.replace(/<[^>]+>/g, "").trim();
      return /^https?:/.test(href) && !label.includes(href) ? `${label} (${href})` : label;
    })
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|h1|h2|tr|table)>/gi, "\n")
    .replace(/<\/td>/gi, "  ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Copia oculta de los avisos a la tienda, «Nuevo pedido» y «Nuevo encargo» (ORDERS_BCC, uno o varios
 * correos separados por comas): p. ej. quien lleva la web, para enterarse también. La tienda no la ve.
 */
export const shopBcc = () =>
  (process.env.ORDERS_BCC ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);

export async function sendEmail(msg: {
  to: string | string[];
  /** Copia oculta (el destinatario principal no la ve). */
  bcc?: string[];
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: Attachment[];
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  // Sin espacios ni comillas sobrantes alrededor (al pegarlo en el hosting es fácil que se cuelen,
  // y Resend rechaza el remitente).
  const from = process.env.EMAIL_FROM?.trim().replace(/^["']|["']$/g, "").trim();
  if (!key || !from) {
    console.warn("[correo] Sin RESEND_API_KEY o EMAIL_FROM: no se envía «%s».", msg.subject);
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: msg.to,
      ...(msg.bcc?.length ? { bcc: msg.bcc } : {}),
      subject: msg.subject,
      html: msg.html,
      // Versión en texto plano del mismo correo: los correos solo con HTML puntúan peor en los
      // filtros de spam (sobre todo Outlook/Hotmail).
      text: htmlToText(msg.html),
      reply_to: msg.replyTo,
      attachments: msg.attachments,
    }),
    signal: AbortSignal.timeout(8_000), // que no se quede colgada la petición (la función tiene un tiempo máximo)
  }).catch((e) => {
    console.error("[correo] Error:", e);
    return null;
  });
  if (!res?.ok) {
    console.error("[correo] Resend respondió", res?.status, await res?.text().catch(() => ""));
    return false;
  }
  return true;
}

/** Texto a HTML seguro (para meter lo que escribe el cliente en un correo). */
export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
