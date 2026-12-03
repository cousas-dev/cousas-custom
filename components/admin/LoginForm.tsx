"use client";

import { useActionState, useState } from "react";
import { login } from "@/lib/admin/actions";
import { turnstileSiteKey } from "@/lib/turnstile-key";
import { Turnstile, type TurnstileState } from "../Turnstile";
import { ui } from "./ui";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  // Sin clave de Turnstile (no configurado), no hay que esperar a la comprobación.
  const [check, setCheck] = useState<TurnstileState>(turnstileSiteKey ? "loading" : "ready");
  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1.5">
        <span className={ui.label}>Contraseña</span>
        <input type="password" name="password" required autoFocus autoComplete="current-password" className={ui.input} />
      </label>
      {/* Anti-robots (invisible salvo que Cloudflare necesite un clic); otra comprobación tras cada error. */}
      <Turnstile siteKey={turnstileSiteKey} resetSignal={state?.attempt ?? 0} onState={setCheck} />
      {check === "error" && (
        <p className="text-[13px] text-[#df1b41]">No se ha podido hacer la comprobación anti-robots. Recarga la página.</p>
      )}
      {state?.error && <p className="text-[13px] text-[#df1b41]">{state.error}</p>}
      <button type="submit" className={`${ui.btnPrimary} w-full py-2`} disabled={pending || check !== "ready"}>
        {pending ? "Entrando…" : check === "loading" ? "Comprobando…" : "Entrar"}
      </button>
    </form>
  );
}
