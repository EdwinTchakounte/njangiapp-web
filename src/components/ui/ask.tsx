"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/provider";
import { Alert, Button, Field, Modal, Textarea } from "./index";

interface AskOptions {
  title: string;
  message?: string;
  /** Demande un motif (obligatoire) : la promesse renvoie le texte saisi. */
  reason?: boolean;
  reasonLabel?: string;
  confirmLabel?: string;
  danger?: boolean;
}

/**
 * Confirmation et saisie d'un motif dans une fenêtre modale (à la place de window.confirm / window.prompt).
 * `const [ask, dialog] = useAsk()` ; `await ask({...})` renvoie le motif (ou true sans motif), null si annulé.
 * L'élément `dialog` doit être rendu par le composant.
 */
export function useAsk(): [(o: AskOptions) => Promise<string | true | null>, ReactNode] {
  const { t } = useI18n();
  const [opts, setOpts] = useState<AskOptions | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const resolver = useRef<((v: string | true | null) => void) | null>(null);

  const ask = useCallback((o: AskOptions) => {
    setOpts(o);
    setText("");
    setError(null);
    return new Promise<string | true | null>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = (v: string | true | null) => {
    resolver.current?.(v);
    resolver.current = null;
    setOpts(null);
  };

  const dialog = (
    <Modal open={!!opts} onClose={() => close(null)} title={opts?.title ?? ""}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (opts?.reason) {
            if (!text.trim()) return setError(t.dialog.reasonRequired);
            close(text.trim());
          } else close(true);
        }}
      >
        {opts?.message && <p className="text-[15px] leading-relaxed text-muted">{opts.message}</p>}
        {opts?.reason && (
          <Field label={opts.reasonLabel ?? t.dialog.reason} htmlFor="ask-reason">
            <Textarea id="ask-reason" autoFocus value={text} onChange={(e) => setText(e.target.value)} maxLength={300} className="min-h-24" />
          </Field>
        )}
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={() => close(null)}>
            {t.common.cancel}
          </Button>
          <Button type="submit" variant={opts?.danger ? "danger" : "primary"} autoFocus={!opts?.reason}>
            {opts?.confirmLabel ?? t.dialog.confirm}
          </Button>
        </div>
      </form>
    </Modal>
  );
  return [ask, dialog];
}
