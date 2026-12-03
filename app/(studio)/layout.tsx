import { StudioTitle } from "./StudioTitle";

/** Layout propio del Studio (/studio): sin la cabecera, el pie ni los estilos de la web. */
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body style={{ margin: 0 }}>
        <StudioTitle />
        {children}
      </body>
    </html>
  );
}
