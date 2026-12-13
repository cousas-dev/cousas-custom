"use client";

import { useSearchParams } from "next/navigation";
import { Arrow } from "@/components/Arrow";

/** Contraseña y «→ Entrar» (envía a app/api/acceso). El aviso, si la contraseña no es buena. */
export function AccessForm() {
  const params = useSearchParams();
  const error = params.get("error");
  const next = params.get("next") ?? "/";
  return (
    <form method="post" action="/api/acceso" className="grid gap-[20px]">
      <input type="hidden" name="next" value={next} />
      <input
        type="password"
        name="password"
        required
        autoFocus
        autoComplete="current-password"
        placeholder="Contraseña"
        aria-label="Contraseña"
        aria-invalid={error ? true : undefined}
        className={`block h-[27px] w-full rounded-none border-b bg-transparent pb-[6px] outline-none placeholder:text-current ${error ? "border-[var(--error)]" : "border-current"}`}
      />
      <div className="flex items-center justify-between gap-[15px]">
        <button type="submit" className="inline-flex items-center gap-[6px]">
          <Arrow />
          Entrar
        </button>
        {error && (
          <p role="alert" className="text-right text-[var(--error)]">
            {error === "espera" ? "Demasiados intentos. Espera unos minutos." : "Contraseña incorrecta."}
          </p>
        )}
      </div>
    </form>
  );
}
