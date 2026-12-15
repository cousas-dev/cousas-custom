import { getShopEmail } from "@/lib/content";
import { escapeHtml, sendEmail, shopBcc } from "@/lib/email";
import { verifyTurnstile } from "@/lib/turnstile";

/**
 * Formulario de encargos (components/EncargoForm.tsx). Comprueba lo básico y lo envía por correo
 * (Resend, lib/email.ts) con los adjuntos al correo de encargos (Studio → Páginas → Encargos; si
 * está vacío, SHOP_EMAIL). Responder al correo contesta directamente al cliente.
 */
const MAX_FILES = 5;
// En Netlify, una petición a una función puede llevar como mucho unos 4,5 MB de archivos.
const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_TOTAL_BYTES = 4 * 1024 * 1024;

/*
 * Protección contra robots y spam (sin captchas que molesten a las personas):
 * 1. Campo trampa oculto («web»): las personas no lo ven; muchos robots lo rellenan.
 * 2. Tiempo mínimo: el formulario guarda cuándo se abrió («t»); enviarlo en menos de 3 s es de robot.
 * 3. Límite de envíos por dirección IP: 5 por hora (en la memoria del servidor).
 * 4. Descripciones con muchos enlaces (típico del spam) no se envían.
 * 5. Cloudflare Turnstile (lib/turnstile.ts): comprueba que quien envía es una persona.
 * En 1, 2 y 4 se responde «enviado» igualmente, para no dar pistas al robot.
 */
const RATE_LIMIT = 5;
const RATE_WINDOW = 60 * 60 * 1000;
const recent = new Map<string, number[]>();

function tooMany(ip: string): boolean {
  const now = Date.now();
  const list = (recent.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW);
  if (list.length >= RATE_LIMIT) return true;
  list.push(now);
  recent.set(ip, list);
  if (recent.size > 5000) recent.clear(); // que no crezca sin límite
  return false;
}

const reply = (status: number, message: string) =>
  Response.json({ message }, { status });

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply(400, "No se ha podido leer el formulario.");
  }

  // Robots: campo trampa rellenado o enviado demasiado rápido. Se responde como si todo fuera bien.
  const openedAt = Number(form.get("t") ?? 0);
  if (
    String(form.get("web") ?? "").trim() ||
    !openedAt ||
    Date.now() - openedAt < 3000
  ) {
    return Response.json({ ok: true });
  }

  const nombre = String(form.get("nombre") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  if (!nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return reply(400, "Escribe tu nombre y un email válido.");
  }
  const descripcion = String(form.get("descripcion") ?? "");
  if (!descripcion.trim())
    return reply(400, "Cuéntanos qué pieza te gustaría en la descripción.");
  if ((descripcion.match(/https?:\/\/|www\./gi) ?? []).length > 2)
    return Response.json({ ok: true });
  const ip =
    (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() ||
    "local";
  if (!(await verifyTurnstile(form.get("cf-turnstile-response"), ip)))
    return reply(
      400,
      "No hemos podido comprobar que no eres un robot. Recarga la página y vuelve a intentarlo.",
    );
  if (tooMany(ip))
    return reply(
      429,
      "Has enviado varios encargos seguidos. Inténtalo de nuevo más tarde.",
    );

  const files = form
    .getAll("adjuntos")
    .filter((f): f is File => f instanceof File && f.size > 0);
  // Solo fotos y PDF (lo que pide el formulario): nada de ejecutables ni documentos con macros en
  // el correo de la tienda.
  const allowed = (f: File) =>
    /^(image\/(jpeg|png|webp|gif|heic|heif)|application\/pdf)$/.test(f.type) &&
    /\.(jpe?g|png|webp|gif|heic|heif|pdf)$/i.test(f.name);
  if (files.some((f) => !allowed(f))) return reply(400, "Solo se pueden adjuntar fotos (JPG, PNG, WEBP, HEIC) o PDF.");
  if (files.length > MAX_FILES)
    return reply(400, `Puedes adjuntar hasta ${MAX_FILES} archivos.`);
  if (files.some((f) => f.size > MAX_FILE_BYTES))
    return reply(400, "Cada archivo puede ocupar como mucho 4 MB.");
  if (files.reduce((n, f) => n + f.size, 0) > MAX_TOTAL_BYTES)
    return reply(
      400,
      "Entre todos, los archivos pueden ocupar como mucho 4 MB.",
    );

  const to = await getShopEmail();
  if (!to) return reply(500, "El formulario no está configurado.");

  const tipo = String(form.get("tipo") ?? "").trim().slice(0, 100);
  const safe = {
    nombre: escapeHtml(nombre.slice(0, 200)),
    email: escapeHtml(email.slice(0, 200)),
    tipo: escapeHtml(tipo),
    descripcion: escapeHtml(descripcion.slice(0, 5000)).replace(/\n/g, "<br>"),
  };
  const attachments = await Promise.all(
    files.map(async (f) => ({
      filename: f.name.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "adjunto",
      content: Buffer.from(await f.arrayBuffer()).toString("base64"),
    })),
  );

  const sent = await sendEmail({
    to,
    bcc: shopBcc(),
    replyTo: email,
    subject: `Nuevo encargo de ${nombre.slice(0, 80)}${tipo ? ` · ${tipo}` : ""}`,
    // Correo interno para la tienda: sin diseño, como un aviso de Stripe (fondo blanco y la letra
    // del sistema). El correo del cliente, en negro (si no, Gmail lo pinta azul).
    // Cada dato con el nombre de su campo delante («Nombre: …»).
    html: plainEmail([
      `Nombre: ${safe.nombre}`,
      `Email: <a href="mailto:${safe.email}" style="color:#000000;text-decoration:none;">${safe.email}</a>`,
      safe.tipo ? `Tipo de pieza: ${safe.tipo}` : "",
      `Descripción: ${safe.descripcion}`,
      attachments.length ? `Archivos adjuntos: ${attachments.length}` : "",
    ]),
    attachments,
  });
  if (!sent) return reply(502, "No se ha podido enviar. Inténtalo de nuevo en unos minutos.");
  return Response.json({ ok: true });
}

/** Correo sin diseño: fondo blanco, la letra del sistema y un párrafo por bloque (los vacíos se quitan). */
function plainEmail(blocks: string[]) {
  const font = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
  const body = blocks
    .filter(Boolean)
    .map((b) => `<p style="margin:0 0 16px;font-family:${font};font-size:14px;line-height:21px;color:#000000;">${b}</p>`)
    .join("");
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="color-scheme" content="light only"></head>
<body style="margin:0;padding:0;background:#ffffff;">${body}</body></html>`;
}
