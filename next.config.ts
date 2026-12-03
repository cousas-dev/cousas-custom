import type { NextConfig } from "next";

// Imágenes: las sirve el CDN de Sanity ya en el tamaño y formato justos (lib/sanity/image.ts y
// components/Picture.tsx). Next.js no redimensiona nada: el hosting no gasta CPU ni tráfico en
// fotos y no se vuelven a generar con cada despliegue.

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Direcciones de la web anterior que pueden estar enlazadas por ahí.
      { source: "/about", destination: "/sobre-mi", permanent: true },
      { source: "/sobre-mi-2", destination: "/sobre-mi", permanent: true },
      { source: "/wp-admin", destination: "/studio", permanent: false },
      { source: "/wp-admin/:path*", destination: "/studio", permanent: false },
    ];
  },
  // Cabeceras de seguridad en todas las páginas: que no se pueda meter la web en un <iframe> de
  // otro sitio (clickjacking), que el navegador no adivine tipos de archivo, que al salir a otra
  // web solo se mande el dominio (no la dirección completa, que puede llevar el id del pago), que
  // siempre se use HTTPS y sin acceso a cámara, micrófono ni ubicación. El panel y el Studio,
  // además, fuera de los buscadores.
  async headers() {
    const security = [
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
    ];
    // Qué puede cargar la web (CSP): solo de aquí y de los servicios que usa (fotos de Sanity,
    // anti-robots de Cloudflare, Google Fonts y, con consentimiento, Google Analytics y Meta). Si
    // alguien colara un script de otro sitio, el navegador no lo carga. El Studio, aparte (/studio
    // carga cosas de Sanity).
    const dev = process.env.NODE_ENV !== "production";
    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com https://www.googletagmanager.com https://connect.facebook.net`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob: https://cdn.sanity.io https://*.google-analytics.com https://www.googletagmanager.com https://www.facebook.com",
      `connect-src 'self'${dev ? " ws: wss:" : ""} https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.facebook.com https://challenges.cloudflare.com`,
      "frame-src https://challenges.cloudflare.com https://www.facebook.com",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      ...(dev ? [] : ["upgrade-insecure-requests"]),
    ].join("; ");
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/:path*", headers: security },
      { source: "/:path((?!studio).*)", headers: [{ key: "Content-Security-Policy", value: csp }] },
      { source: "/admin/:path*", headers: noindex },
      { source: "/admin", headers: noindex },
      { source: "/studio/:path*", headers: noindex },
      { source: "/pedido/:path*", headers: noindex },
    ];
  },
  // Para ver la web en desarrollo desde el móvil u otro ordenador de la misma red (wifi de casa:
  // http://192.168.x.x:3000). Solo afecta a «npm run dev».
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Página 404 propia para direcciones que no existen (app/global-not-found.tsx): la web tiene
    // dos partes con su propio <html> (la tienda y el Studio), así que no hay un layout común.
    globalNotFound: true,
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
