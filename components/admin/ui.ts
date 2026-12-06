/**
 * Estilo del panel de pedidos (no el de la web): letra del sistema, fondo gris muy claro, tarjetas
 * blancas con borde fino y solo blanco y negro; verde, naranja y rojo para los estados y avisos.
 * En móvil, campos y botones más altos (más fáciles de pulsar).
 */
export const ui = {
  page: "mx-auto w-full max-w-[1120px] px-5 sm:px-8",
  card: "rounded-lg border border-[#e5e5e5] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]",
  cardHead: "flex items-center justify-between gap-4 border-b border-[#e5e5e5] px-5 py-3.5",
  cardTitle: "text-[15px] font-semibold text-[#111111]",
  cardBody: "px-5 py-5 sm:py-4",
  muted: "text-[#6b6b6b]",
  label: "text-[13px] font-medium text-[#404040]",
  input:
    "w-full rounded-md border border-[#d4d4d4] bg-white px-3 py-2.5 text-[14px] text-[#111111] shadow sm:py-1.5-[0_1px_1px_rgba(0,0,0,0.03)] outline-none transition placeholder:text-[#a3a3a3] focus:border-[#111111] focus:ring-3 focus:ring-black/10",
  btnPrimary:
    "inline-flex items-center justify-center gap-2 rounded-md bg-[#111111] px-3.5 py-2.5 text-[14px] sm:py-1.5 font-medium text-white shadow-[0_1px_1px_rgba(0,0,0,0.12)] transition hover:bg-[#333333] disabled:opacity-60",
  btnSecondary:
    "inline-flex items-center justify-center gap-2 rounded-md border border-[#d4d4d4] bg-white px-3.5 py-2.5 text-[14px] sm:py-1.5 font-medium text-[#111111] shadow-[0_1px_1px_rgba(0,0,0,0.03)] transition hover:bg-[#f7f7f7] disabled:opacity-60",
  btnDanger:
    "inline-flex items-center justify-center gap-2 rounded-md border border-[#d4d4d4] bg-white px-3.5 py-2.5 text-[14px] sm:py-1.5 font-medium text-[#df1b41] shadow-[0_1px_1px_rgba(0,0,0,0.03)] transition hover:bg-[#fff5f7] disabled:opacity-60",
  btnLink: "font-medium text-[#111111] transition hover:text-[#6b6b6b] disabled:opacity-60",
  link: "font-medium text-[#111111] transition hover:text-[#6b6b6b]",
} as const;
