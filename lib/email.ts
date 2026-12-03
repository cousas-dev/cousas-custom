/**
 * Correos de la web (avisos de pedidos y encargos) con Resend (resend.com: plan gratuito para pocos
 * correos al día). Hace falta RESEND_API_KEY y un remitente de un dominio verificado en Resend
 * (EMAIL_FROM, p. ej. «Cousas <hola@cousas.es>»). Sin ellas, el correo no se envía y se avisa en
 * los registros del servidor (lo demás sigue funcionando).
 */
export type Attachment = { filename: string; content: string /* base64 */ };

export async function sendEmail(msg: {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: Attachment[];
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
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
      subject: msg.subject,
      html: msg.html,
      reply_to: msg.replyTo,
      attachments: msg.attachments,
    }),
    signal: AbortSignal.timeout(8_000), // las funciones de Netlify cortan a los 10 s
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
