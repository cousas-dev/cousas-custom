const CURRENCY = "EUR";

export function formatMoney(amount: number, currency: string = CURRENCY): string {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency }).format(amount);
}

/** Precio en texto ("45.00") → número. */
export function parsePrice(value: string | undefined | null): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
  laquo: "«",
  raquo: "»",
  hellip: "…",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  iexcl: "¡",
  iquest: "¿",
  middot: "·",
  euro: "€",
  deg: "°",
  times: "×",
  ordm: "º",
  ordf: "ª",
  copy: "©",
  reg: "®",
};

// Letras con tilde, diéresis y eñe (&aacute; → á, &Ntilde; → Ñ…).
for (const [base, accents] of Object.entries({ a: "áàâä", e: "éèêë", i: "íìîï", o: "óòôö", u: "úùûü" })) {
  ["acute", "grave", "circ", "uml"].forEach((name, i) => {
    NAMED_ENTITIES[`${base}${name}`] = accents[i];
    NAMED_ENTITIES[`${base.toUpperCase()}${name}`] = accents[i].toUpperCase();
  });
}
NAMED_ENTITIES.ntilde = "ñ";
NAMED_ENTITIES.Ntilde = "Ñ";
NAMED_ENTITIES.ccedil = "ç";
NAMED_ENTITIES.Ccedil = "Ç";

/** Convierte entidades HTML (&quot;, &#039;, &#8220;…) en caracteres. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : match;
    }
    return NAMED_ENTITIES[code] ?? NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

/**
 * Versión pequeña de una foto del Studio para miniaturas (carrito, resumen del pedido): del
 * srcset, la más pequeña de al menos 400 px de ancho (nítida también en pantallas retina) o, si no
 * hay ninguna, la más grande; sin srcset, `src`. Las del srcset tienen la proporción de la foto
 * (3:4).
 */
export function thumbnailSrc(src: string | null | undefined, srcset?: string | null): string | null {
  const candidates = (srcset ?? "")
    .split(",")
    .map((c) => c.trim().split(/\s+/))
    .map(([url, w]) => ({ url, w: parseInt(w ?? "", 10) }))
    .filter((c) => c.url && Number.isFinite(c.w))
    .sort((a, b) => a.w - b.w);
  if (!candidates.length) return src || null;
  return (candidates.find((c) => c.w >= 400) ?? candidates[candidates.length - 1]).url;
}
