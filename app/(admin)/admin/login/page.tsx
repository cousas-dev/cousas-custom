import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/LoginForm";
import { ui } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Entrar" };

/** Entrada al panel de pedidos (contraseña: ADMIN_PASSWORD). */
export default function LoginPage() {
  return (
    <div className="grid min-h-svh place-items-center px-5">
      <div className="w-full max-w-[380px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG del logo */}
        <img src="/logo-cousas-negro.svg" alt="Cousas" width={73} height={27} className="mx-auto mb-8 block h-[27px] w-[73px]" />
        {/* Sin título visible: el de la pestaña («Entrar – Cousas») basta. */}
        <h1 className="sr-only">Entrar</h1>
        <div className={`${ui.card} p-8`}>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
