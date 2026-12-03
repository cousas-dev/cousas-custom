/**
 * Flecha de los enlaces de acción («Hacer encargo», «Checkout», «Seguir comprando»…): corta, con
 * la punta ancha. Va dentro de un enlace con la clase `group`: al pasar el ratón, la flecha y el
 * texto se desplazan un poco a la derecha (ArrowLabel).
 */
export function ArrowLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block transition-transform duration-300 ease-out group-hover:translate-x-[5px]">
      <svg
        aria-hidden="true"
        viewBox="0 0 9 10"
        width="9"
        height="10"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.7"
        className="mr-[6px] inline-block align-[-1px]"
      >
        <path d="M0 5h8.3M4 1l4.3 4L4 9" />
      </svg>
      {children}
    </span>
  );
}
