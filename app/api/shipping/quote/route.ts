import { getHomeQuote, packlinkEnabled, PacklinkError } from "@/lib/packlink";
import { clientIp, createRateLimit } from "@/lib/rate-limit";
import { getShipCountries, normalizeCode, validFreeShippingCode } from "@/lib/content";
import { cartPackage, cleanDestination } from "@/lib/shop/destination";

/**
 * Precio del envío a domicilio del carrito para un país y código postal (Packlink PRO + embalaje).
 * Respuestas: { quote } con el precio; { closed: true } si no se envía a ese país; { none: true }
 * si Packlink no llega a ese destino; error 400 «Revisa el código postal.» si el código no tiene el
 * formato del país o Packlink no lo acepta; o un error 503 si Packlink no está conectado o no responde.
 */
const allow = createRateLimit(40, 10 * 60 * 1000);

export async function POST(request: Request) {
  if (!allow(clientIp(request))) return Response.json({ error: "Demasiadas consultas seguidas. Espera un momento." }, { status: 429 });
  const body = (await request.json().catch(() => ({}))) as { country?: unknown; zip?: unknown; items?: unknown; code?: unknown };
  // País sin envío (Studio → Métodos de envío → «Países de envío»).
  const country = typeof body.country === "string" ? body.country.toUpperCase() : "";
  if (!(await getShipCountries()).includes(country)) return Response.json({ closed: true });
  const dest = await cleanDestination(body.country, body.zip);
  if (!dest) return Response.json({ error: "Revisa el código postal." }, { status: 400 });
  const unavailable = () => Response.json({ error: "No se ha podido calcular el envío. Inténtalo de nuevo en unos minutos." }, { status: 503 });
  if (!packlinkEnabled()) return unavailable();
  try {
    const pkg = await cartPackage(body.items);
    const quote = await getHomeQuote(dest.country, dest.zip, pkg.weightKg, pkg.units);
    if (!quote) return Response.json({ none: true });
    // Código de envío gratis (Studio → Métodos de envío): si vale, el envío sale a 0 €; si no,
    // se avisa (codeInvalid) y se enseña el precio normal.
    const asked = normalizeCode(body.code);
    const code = asked ? await validFreeShippingCode(asked) : "";
    return Response.json({ quote: code ? { ...quote, price: 0, free: true } : quote, ...(asked && !code ? { codeInvalid: true } : {}) });
  } catch (e) {
    // Packlink rechaza el destino (4xx, salvo clave o demasiadas consultas): el código no existe.
    if (e instanceof PacklinkError && e.status >= 400 && e.status < 500 && ![401, 403, 429].includes(e.status)) {
      console.warn("[envío] Packlink no acepta el destino:", dest, e.message);
      return Response.json({ error: "Revisa el código postal." }, { status: 400 });
    }
    console.error("[envío] Packlink no ha dado precio:", e);
    return unavailable();
  }
}
