# Cousas – tienda (Next.js + Sanity + Stripe + Packlink)

- **Next.js 16** (App Router, Cache Components), alojado en **Netlify** (`netlify.toml`).
- **Sanity**: productos, páginas y envíos. Claudia lo gestiona en `/studio`.
- **Stripe Checkout** para cobrar. **Packlink PRO**: precio del envío en el carrito y borrador del envío al pagar.
- **Resend** para los correos. **Cloudflare Turnstile** contra robots (encargos y panel).
- **Panel de pedidos** propio en `/admin` (los pedidos viven en Stripe, no en Sanity).

## Lanzamiento en Netlify

1. **Comprobar en local** que compila: `npm run build`.
2. **Netlify** → Add new project → Import from GitHub → el repositorio. Detecta Next.js solo.
3. **Variables de entorno** (Project configuration → Environment variables): todas las de
   `.env.example`, con los valores de producción. `SITE_URL` = el dominio público
   (p. ej. `https://cousas.netlify.app`, sin barra al final).
4. **Deploy**. Después, con el dominio ya conocido:
   - **Sanity** (sanity.io/manage → API):
     - CORS origins: añadir el dominio, con «Allow credentials».
     - Webhooks: `https://<dominio>/api/revalidate`, triggers Create/Update/Delete, secreto =
       `SANITY_WEBHOOK_SECRET`, filtro:
       `_type in ["product", "page", "homePage", "shopPage", "encargosPage", "aboutPage", "shipping"]`
       Ya creado para Vercel: webhook «Cousas» → `https://cousas-custom.vercel.app/api/revalidate`.
   - **Stripe** (Developers → Webhooks → Add endpoint): `https://<dominio>/api/stripe/webhook`,
     eventos `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
     `checkout.session.expired`, `checkout.session.async_payment_failed`. Su «Signing secret» va
     a `STRIPE_WEBHOOK_SECRET` en Netlify (y volver a desplegar).
   - **Cloudflare Turnstile**: añadir el dominio al widget.
   - **Resend**: dominio del remitente verificado (`EMAIL_FROM`).
5. **Prueba completa** en la web publicada: compra con tarjeta de prueba, correos, pedido en
   `/admin`, borrador en Packlink, y un cambio en el Studio que se vea en la web.
6. **Pasar a real**: claves `sk_live_…` de Stripe y su webhook en modo real.

## Ramas y deploys (créditos de Netlify)

- **`dev`**: pruebas. Cada push publica `https://dev--cousas-custom-dev.netlify.app` (no gasta créditos).
  El webhook de Stripe de pruebas apunta aquí.
- **`main`**: producción. Cada push son 15 créditos (300 al mes en el plan Free): juntar cambios
  en `dev` y pasarlos a `main` (merge) solo para publicar.

## En local

`cp .env.example .env.local`, rellenar y `npm run dev`. Studio en `http://localhost:3000/studio`.
Pagos: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

## Cómo funciona una compra

1. El carrito se guarda en el navegador. El cliente pone país y código postal y ve el precio a
   domicilio de Packlink (+ embalaje). Sin Packlink, el envío se elige en Stripe por zonas y peso.
2. «Checkout» (`app/api/checkout`): vuelve a leer precios, stock y envío, crea el pago en Stripe y
   aparta las piezas mientras se paga (solo cuenta si otra persona intenta pagar la misma pieza).
3. Pagado → `app/api/stripe/webhook`: resta stock, crea el borrador en Packlink y manda los correos.
4. Sin pagar → al volver atrás, o al caducar el pago, las piezas se liberan.

## Scripts (`npx sanity exec scripts/<nombre>.mjs --with-user-token`)

- `borrar-reservas.mjs`: borra las piezas apartadas en pagos a medias (tras pruebas).
- `revisar-sanity.mjs`: revisa que los campos del Studio estén bien rellenados (`-- --arreglar` corrige lo que puede).
- `limpiar-medios.mjs`, `probar-packlink.mjs`: utilidades.
