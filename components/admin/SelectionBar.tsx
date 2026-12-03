"use client";

import { useEffect, useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog";
import { useFormStatus } from "react-dom";
import { ui } from "./ui";

/**
 * Barra de la lista de pedidos: «Seleccionar todos» y «Eliminar del panel (n)». Cuenta las
 * casillas marcadas del formulario `formId` (name="ids").
 */
export function SelectionBar({ formId, total }: { formId: string; total: number }) {
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const { pending } = useFormStatus();

  useEffect(() => {
    const form = document.getElementById(formId) as HTMLFormElement | null;
    if (!form) return;
    const update = () => setCount(form.querySelectorAll<HTMLInputElement>('input[name="ids"]:checked').length);
    form.addEventListener("change", update);
    update();
    return () => form.removeEventListener("change", update);
  }, [formId]);

  const toggleAll = (checked: boolean) => {
    const form = document.getElementById(formId) as HTMLFormElement | null;
    form?.querySelectorAll<HTMLInputElement>('input[name="ids"]').forEach((i) => (i.checked = checked));
    setCount(checked ? total : 0);
  };

  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#e5e5e5] px-5 py-2.5">
      <label className="flex items-center gap-2 text-[13px] text-[#404040]">
        <input
          type="checkbox"
          className="accent-[#111111]"
          checked={total > 0 && count === total}
          onChange={(e) => toggleAll(e.target.checked)}
        />
        {count ? `${count} seleccionado${count > 1 ? "s" : ""}` : "Seleccionar todos"}
      </label>
      {count > 0 && (
        <button type="button" disabled={pending} className={`${ui.btnDanger} py-1 text-[13px]`} onClick={() => setOpen(true)}>
          {pending ? "Un momento…" : `Eliminar del panel (${count})`}
        </button>
      )}
      <ConfirmDialog
        open={open}
        danger
        title={`Eliminar ${count} pedido${count === 1 ? "" : "s"} del panel`}
        message="Dejarán de salir aquí, pero seguirán en Stripe con todos sus datos. No se toca el stock ni se avisa a nadie."
        confirmLabel="Eliminar del panel"
        onClose={() => setOpen(false)}
        onConfirm={() => (document.getElementById(formId) as HTMLFormElement | null)?.requestSubmit()}
      />
    </div>
  );
}
