// Tailwind v4 con PostCSS: lo usan tanto Turbopack (npm run dev) como Webpack (npm run build).
// En un hosting compartido (Tatsmood, Hostinger) el build con Turbopack no puede lanzar los
// procesos aparte que necesita para el CSS, así que el build va con Webpack.
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
