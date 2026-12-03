"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { ConfirmDialog } from "./ConfirmDialog";
import { ui } from "./ui";

type Confirm = { title: string; message?: React.ReactNode; label?: string; danger?: boolean };

/**
 * Botón de un formulario del panel: se desactiva mientras se envía y, si se indica `confirm`,
 * antes pide confirmación en una ventana del panel (ConfirmDialog).
 */
export function SubmitButton({
  children,
  confirm,
  className = ui.btnPrimary,
  formAction,
}: {
  children: React.ReactNode;
  confirm?: Confirm;
  className?: string;
  /** Acción propia del botón (cuando un formulario tiene dos botones con acciones distintas). */
  formAction?: (form: FormData) => void | Promise<void>;
}) {
  const { pending } = useFormStatus();
  const [open, setOpen] = useState(false);
  // Con confirmación, el botón visible solo abre la ventana; al confirmar, el formulario se envía
  // con este botón oculto (así se usa su `formAction`, si tiene).
  const submitter = useRef<HTMLButtonElement>(null);

  if (!confirm) {
    return (
      <button type="submit" className={className} disabled={pending} formAction={formAction}>
        {pending ? "Un momento…" : children}
      </button>
    );
  }
  return (
    <>
      <button type="button" className={className} disabled={pending} onClick={() => setOpen(true)}>
        {pending ? "Un momento…" : children}
      </button>
      <button ref={submitter} type="submit" formAction={formAction} hidden tabIndex={-1} aria-hidden />
      <ConfirmDialog
        open={open}
        title={confirm.title}
        message={confirm.message}
        confirmLabel={confirm.label}
        danger={confirm.danger}
        onClose={() => setOpen(false)}
        onConfirm={() => submitter.current?.form?.requestSubmit(submitter.current)}
      />
    </>
  );
}
