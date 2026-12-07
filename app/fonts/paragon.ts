import localFont from "next/font/local";

/**
 * Paragon (Cédric Rossignol-Brunet, fonderiz.fr, vía uncut.wtf), servida desde la propia web. Solo
 * la regular: su cursiva no tiene ñ, ¿, ¡, € ni algunas tildes (í, ó), así que la cursiva de los
 * textos la dibuja el navegador inclinando la regular.
 */
export const paragon = localFont({
  src: [{ path: "./Paragon-Regular.woff2", weight: "400", style: "normal" }],
  // «block»: mientras carga (es pequeña, 13 KB, y se pide la primera), el texto espera invisible en
  // vez de salir un instante con otra letra (con «swap», al recargar se veía otra fuente medio segundo).
  display: "block",
  preload: true,
});
