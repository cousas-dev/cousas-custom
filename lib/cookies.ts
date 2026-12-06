// Catálogo de cookies que enseña el banner (components/CookieBanner.tsx) en «Preferencias».
// Las categorías opcionales solo aparecen si su herramienta está configurada en las variables
// de entorno; mientras no haya ninguna, el panel solo enseña las necesarias.
// Si se añade otra herramienta: su categoría aquí + su script en components/ConsentScripts.tsx.

export type CookieInfo = {
  name: string;
  provider: string;
  type: "Propia" | "De terceros";
  retention: string;
  purpose: string;
};

export type OptionalCategory = "performance" | "targeting";

export type CookieCategory = {
  id: "necessary" | OptionalCategory;
  title: string;
  description: string;
  cookies: CookieInfo[];
};

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";

// Lo que la web guarda de verdad (revisado en el código). Además de cookies, el navegador guarda
// algunos datos en su almacenamiento (localStorage / sessionStorage): también se enumeran, porque la
// normativa los trata igual que las cookies.
const necessary: CookieCategory = {
  id: "necessary",
  title: "Cookies necesarias",
  description:
    "Son imprescindibles para que la tienda funcione: guardan tu carrito, el destino del envío y tus preferencias de cookies, y permiten a la pasarela de pago (Stripe) procesar tu pedido de forma segura. No se usan para seguirte ni para publicidad, y por eso no se pueden desactivar.",
  cookies: [
    { name: "cousas_consent", provider: "Cousas", type: "Propia", retention: "1 año", purpose: "Cookie que recuerda tus preferencias de cookies." },
    { name: "cousas_pago", provider: "Cousas", type: "Propia", retention: "36 minutos", purpose: "Cookie que identifica el pago que tienes a medias, para cancelarlo si vuelves a la tienda sin pagar y que las piezas no queden reservadas." },
    { name: "cousas-carrito", provider: "Cousas", type: "Propia", retention: "Hasta que vacíes el carrito o hagas el pedido", purpose: "Almacenamiento del navegador (localStorage) con los productos de tu carrito." },
    { name: "cousas-envio", provider: "Cousas", type: "Propia", retention: "Hasta que borres los datos del navegador", purpose: "Almacenamiento del navegador (localStorage) con el país y el código postal que escribiste, para calcular el envío." },
    { name: "cousas-pago", provider: "Cousas", type: "Propia", retention: "Hasta que cierres la pestaña", purpose: "Almacenamiento de la pestaña (sessionStorage) con el pago en curso, para cancelarlo si vuelves atrás desde la página de pago." },
    { name: "cousas-reload:*", provider: "Cousas", type: "Propia", retention: "Hasta que cierres la pestaña", purpose: "Almacenamiento de la pestaña (sessionStorage) que evita recargar una página una y otra vez si falla al cargar." },
    { name: "Cookies de Stripe", provider: "Stripe", type: "De terceros", retention: "Variable", purpose: "Solo en la página de pago de Stripe (checkout.stripe.com), no en esta web: seguridad y prevención del fraude." },
  ],
};

const performance: CookieCategory = {
  id: "performance",
  title: "Cookies de análisis",
  description:
    "Nos permiten contar las visitas y ver cómo se usa la web (qué páginas se visitan más, de dónde llegan los visitantes) para mejorarla. Toda la información es agregada.",
  cookies: [
    { name: "_ga", provider: "Google Analytics", type: "Propia", retention: "2 años", purpose: "Distingue a los visitantes para contar las visitas." },
    { name: "_ga_*", provider: "Google Analytics", type: "Propia", retention: "2 años", purpose: "Mantiene el estado de la visita." },
  ],
};

const targeting: CookieCategory = {
  id: "targeting",
  title: "Cookies de publicidad",
  description:
    "Las ponen nuestros socios publicitarios para medir nuestras campañas y mostrarte anuncios relevantes en otras plataformas, como Instagram y Facebook.",
  cookies: [{ name: "_fbp", provider: "Meta", type: "Propia", retention: "3 meses", purpose: "Mide y muestra anuncios en las plataformas de Meta." }],
};

export const COOKIE_CATEGORIES: CookieCategory[] = [
  necessary,
  ...(GA_ID ? [performance] : []),
  ...(META_PIXEL_ID ? [targeting] : []),
];

export const OPTIONAL_CATEGORIES = COOKIE_CATEGORIES.filter((c) => c.id !== "necessary").map((c) => c.id as OptionalCategory);

/** Cookies a borrar si el visitante retira el permiso de una categoría. */
export const CATEGORY_COOKIE_PREFIXES: Record<OptionalCategory, string[]> = {
  performance: ["_ga", "_gid"],
  targeting: ["_fbp", "_fbc"],
};
