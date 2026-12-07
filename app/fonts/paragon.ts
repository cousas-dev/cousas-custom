import localFont from "next/font/local";

/**
 * Paragon (Cédric Rossignol-Brunet, fonderiz.fr, vía uncut.wtf), servida desde la propia web. Solo
 * la regular: su cursiva no tiene ñ, ¿, ¡, € ni algunas tildes (í, ó), así que la cursiva de los
 * textos la dibuja el navegador inclinando la regular.
 */
export const paragon = localFont({
  src: [{ path: "./Paragon-Regular.woff2", weight: "400", style: "normal" }],
  display: "swap",
});
