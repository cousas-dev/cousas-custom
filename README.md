# Cousas – tienda (Next.js + Sanity + Stripe + Packlink)

- **Next.js 16** (App Router, Cache Components). Producción en **Vercel** (rama `main`), en
  **https://www.cousas.eu** (`cousas.eu` redirige a `www`). Pruebas en **Netlify** (rama `dev`).
- **Sanity**: productos, páginas y envíos. Claudia lo gestiona en `/studio`.
- **Stripe Checkout** para cobrar. **Packlink PRO**: precio del envío en el carrito y borrador del envío al pagar.
- **Resend** para los correos (desde `@cousas.eu`). **Cloudflare Turnstile** (modo invisible) contra
  robots (encargos y panel).
- **Panel de pedidos** propio en `/admin` (los pedidos viven en Stripe, no en Sanity).

## Producción (Vercel + cousas.eu)

- **Dominio**: en GoDaddy (cuenta de Claudia). DNS: A `@` y CNAME `www` de Vercel; registros de
  Resend (`resend._domainkey`, `send`, `rsend`) y el `_dmarc` que ya traía.
- **Variables de entorno** (Vercel → Settings → Environment Variables → Production): todas las de
  `.env.example`. `SITE_URL` = `https://www.cousas.eu` (con `www`: los webhooks no siguen
  redirecciones). Tras cambiar una variable, **Redeploy** (las `NEXT_PUBLIC_…` se meten al construir).
- **Web en privado** mientras se prueba: `SITE_PASSWORD` con una contraseña (se pide en la página
  `/acceso`, con la estética de la web; se recuerda 30 días) y nada se indexa (ver `proxy.ts` y `app/robots.ts`). Para abrir la web al
  público: borrar `SITE_PASSWORD` y Redeploy. Después, dar de alta la web en Google Search Console.
- **Facturas de Stripe**: `STRIPE_INVOICES=1` (0,4 % por compra). Sin la variable, no se generan.
- **Webhooks** (siempre con `www`):
  - **Stripe** (Developers → Webhooks): `https://www.cousas.eu/api/stripe/webhook`, eventos
    `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
    `checkout.session.expired`, `checkout.session.async_payment_failed`. Su «Signing secret» va a
    `STRIPE_WEBHOOK_SECRET`.
  - **Sanity** (sanity.io/manage → API → Webhooks): `https://www.cousas.eu/api/revalidate`,
    triggers Create/Update/Delete, secreto = `SANITY_WEBHOOK_SECRET`, filtro:
    `_type in ["product", "page", "homePage", "shopPage", "encargosPage", "aboutPage", "shipping"]`.
    En CORS origins: `https://www.cousas.eu` y `https://cousas.eu`.
- **Turnstile**: widget invisible con los dominios `cousas.eu` y `www.cousas.eu`.
- **Resend**: clave con permiso «Sending access» solo para `cousas.eu`.
- **Pasar a real**: claves `sk_live_…` de Stripe y su webhook en modo real. Prueba completa antes:
  compra con tarjeta de prueba, correos, pedido en `/admin`, borrador en Packlink (borrarlo después)
  y un cambio en el Studio que se vea en la web.
- **Plan de Vercel**: el Hobby no admite webs comerciales; pasar a Pro (o producción a Netlify)
  antes de abrir la tienda.

## Ramas

- **`dev`**: pruebas. Cada push publica `https://dev--cousas-custom-dev.netlify.app` (no gasta créditos).
- **`main`**: producción en Vercel. Cada push despliega `www.cousas.eu`.

## En local

`cp .env.example .env.local`, rellenar y `npm run dev`. Studio en `http://localhost:3000/studio`.
Pagos: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

## Cómo funciona una compra

1. El carrito se guarda en el navegador. El cliente pone país y código postal y ve el precio a
   domicilio de Packlink (+ embalaje). Si Packlink no responde, se avisa y no se puede pagar.
2. «Checkout» (`app/api/checkout`): vuelve a leer precios, stock y envío, crea el pago en Stripe y
   aparta las piezas mientras se paga (solo cuenta si otra persona intenta pagar la misma pieza).
3. Pagado → `app/api/stripe/webhook`: resta stock, crea el borrador en Packlink y manda los correos.
4. Sin pagar → al volver atrás, o al caducar el pago, las piezas se liberan.

## Scripts (`npx sanity exec scripts/<nombre>.mjs --with-user-token`)

- `borrar-reservas.mjs`: borra las piezas apartadas en pagos a medias (tras pruebas).
- `revisar-sanity.mjs`: revisa que los campos del Studio estén bien rellenados (`-- --arreglar` corrige lo que puede).
- `limpiar-medios.mjs`, `probar-packlink.mjs`: utilidades.
