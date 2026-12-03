/** Países a los que se puede enviar (código de dos letras de Stripe y Packlink, y nombre). */
export const COUNTRIES: { value: string; title: string }[] = [
  ["ES", "España"], ["PT", "Portugal"], ["FR", "Francia"], ["IT", "Italia"], ["DE", "Alemania"],
  ["NL", "Países Bajos"], ["BE", "Bélgica"], ["LU", "Luxemburgo"], ["AT", "Austria"], ["IE", "Irlanda"],
  ["DK", "Dinamarca"], ["SE", "Suecia"], ["FI", "Finlandia"], ["PL", "Polonia"], ["CZ", "Chequia"],
  ["SK", "Eslovaquia"], ["SI", "Eslovenia"], ["HR", "Croacia"], ["HU", "Hungría"], ["RO", "Rumanía"],
  ["BG", "Bulgaria"], ["GR", "Grecia"], ["CY", "Chipre"], ["MT", "Malta"], ["EE", "Estonia"],
  ["LV", "Letonia"], ["LT", "Lituania"], ["GB", "Reino Unido"], ["CH", "Suiza"], ["NO", "Noruega"],
  ["AD", "Andorra"], ["US", "Estados Unidos"],
].map(([value, title]) => ({ value, title }));

/** Los 27 países de la Unión Europea y Reino Unido (la opción «de golpe» del Studio). */
export const EU_UK = [
  "ES", "PT", "FR", "IT", "DE", "NL", "BE", "LU", "AT", "IE", "DK", "SE", "FI", "PL", "CZ", "SK", "SI", "HR", "HU",
  "RO", "BG", "GR", "CY", "MT", "EE", "LV", "LT", "GB",
];

export const countryName = (code: string) => COUNTRIES.find((c) => c.value === code)?.title ?? code;
