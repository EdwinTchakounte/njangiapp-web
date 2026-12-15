"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useI18n } from "@/i18n/provider";

/** Fenêtre modale (feuille en bas sur mobile) : Échap ou clic sur le voile la ferment. */
export function Modal({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const { t } = useI18n();
  return open ? (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-0 backdrop-blur-[3px] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="ui-dialog max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-sheet border border-line bg-white p-5 shadow-float animate-page-in sm:rounded-sheet sm:p-6"
        onKeyDown={(e) => e.key === "Escape" && onClose()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t.common.close} className="-mr-2 -mt-1 inline-flex size-11 items-center justify-center rounded-full text-muted transition hover:bg-subtle hover:text-ink">
            <X className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
        </div>
        {children}
        {footer && <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>}
      </div>
    </div>
  ) : null;
}
