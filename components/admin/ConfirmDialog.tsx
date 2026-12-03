"use client";

import { useEffect, useRef } from "react";
import { ui } from "./ui";

/**
 * Ventana de confirmación del panel (en lugar del aviso del navegador). <dialog> nativo: se
 * centra sola, oscurece el fondo, se cierra con Esc y mantiene el foco dentro mientras está abierta.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirmar",
  danger = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message?: React.ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // Clic en el fondo oscuro (fuera de la ventana): se cierra.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto w-[min(440px,calc(100vw-32px))] rounded-xl border border-[#e5e5e5] bg-white p-0 text-[14px] leading-[20px] text-[#111111] shadow-[0_20px_50px_rgba(0,0,0,0.18)] backdrop:bg-black/40 backdrop:backdrop-blur-[2px]"
    >
      <div className="px-6 pb-5 pt-6">
        <h2 className="text-[17px] font-semibold leading-[24px]">{title}</h2>
        {message && <div className={`mt-2 ${ui.muted}`}>{message}</div>}
      </div>
      <div className="flex justify-end gap-2 border-t border-[#e5e5e5] bg-[#f7f7f7] px-6 py-3.5">
        <button type="button" className={ui.btnSecondary} onClick={onClose} autoFocus>
          Volver
        </button>
        <button
          type="button"
          className={danger ? "inline-flex items-center justify-center rounded-md bg-[#df1b41] px-3.5 py-1.5 text-[14px] font-medium text-white transition hover:bg-[#c0123a]" : ui.btnPrimary}
          onClick={() => {
            onClose();
            onConfirm();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
