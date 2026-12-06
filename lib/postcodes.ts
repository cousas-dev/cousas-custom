// Formato del código postal de cada país de envío (lib/countries.ts). Se comprueba en el carrito
// (al escribir) y en el servidor (precio del envío y pago), antes de preguntar a Packlink: así un
// código mal escrito se dice enseguida («Revisa el código postal.») en vez de dejarlo pasar.
// Países que no están aquí: cualquier código de 2 a 10 letras y números.

const FORMATS: Record<string, RegExp> = {
  ES: /^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/,
  PT: /^\d{4}-?\d{3}$/,
  FR: /^\d{5}$/,
  IT: /^\d{5}$/,
  DE: /^\d{5}$/,
  NL: /^\d{4} ?[A-Z]{2}$/,
  BE: /^\d{4}$/,
  LU: /^(L-?)?\d{4}$/,
  AT: /^\d{4}$/,
  IE: /^[A-Z]\d[\dW] ?[A-Z\d]{4}$/,
  DK: /^\d{4}$/,
  SE: /^\d{3} ?\d{2}$/,
  FI: /^\d{5}$/,
  PL: /^\d{2}-?\d{3}$/,
  CZ: /^\d{3} ?\d{2}$/,
  SK: /^\d{3} ?\d{2}$/,
  SI: /^\d{4}$/,
  HR: /^\d{5}$/,
  HU: /^\d{4}$/,
  RO: /^\d{6}$/,
  BG: /^\d{4}$/,
  GR: /^\d{3} ?\d{2}$/,
  CY: /^\d{4}$/,
  MT: /^[A-Z]{3} ?\d{4}$/,
  EE: /^\d{5}$/,
  LV: /^(LV-?)?\d{4}$/,
  LT: /^(LT-?)?\d{5}$/,
  GB: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/,
  CH: /^\d{4}$/,
  NO: /^\d{4}$/,
  AD: /^(AD)?\d{3}$/,
  US: /^\d{5}(-\d{4})?$/,
};

/** Código postal en mayúsculas y con los espacios justos. */
export const normalizeZip = (zip: string) => zip.trim().toUpperCase().replace(/\s+/g, " ");

/** ¿El código postal tiene el formato de ese país? */
export function validZip(country: string, zip: string) {
  const z = normalizeZip(zip);
  return (FORMATS[country.toUpperCase()] ?? /^[A-Z0-9][A-Z0-9 -]{1,9}$/).test(z);
}
