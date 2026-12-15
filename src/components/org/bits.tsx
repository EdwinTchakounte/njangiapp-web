"use client";

import { useEffect, useState } from "react";
import { Download, FileText, ImageIcon, Loader2 } from "lucide-react";
import { fmt } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import type { Due, DueStatus, SessionStatus } from "@/lib/api/types";
import { saveBlob } from "@/lib/download";
import { dueTone, formatAmount, paidPercent, sessionTone } from "@/lib/format";
import { Alert, Badge, Button, Progress, cx } from "@/components/ui";

export function DueBadge({ status }: { status: DueStatus }) {
  const { t } = useI18n();
  return <Badge tone={dueTone(status)}>{t.dues.statuses[status] ?? status}</Badge>;
}

export function SessionBadge({ status }: { status: SessionStatus }) {
  const { t } = useI18n();
  return <Badge tone={sessionTone(status)}>{t.sessions.statuses[status] ?? status}</Badge>;
}

/** Échéance : badge d'état et, quand elle est partielle, la part payée sur une barre. */
export function DueProgress({ due, compact }: { due: Pick<Due, "amount" | "paid" | "status">; compact?: boolean }) {
  const { locale, t } = useI18n();
  const pct = paidPercent(due.paid, due.amount);
  const tone = due.status === "PAID" ? "green" : due.status === "DEFAULTED" ? "red" : due.status === "LATE" ? "orange" : "gold";
  return (
    <div className={cx("flex flex-col gap-1.5", compact ? "min-w-28" : "min-w-40")}>
      <div className="flex items-center justify-between gap-2">
        <DueBadge status={due.status} />
        {!compact && <span className="num text-xs text-muted">{pct} %</span>}
      </div>
      {(due.status === "PARTIAL" || (!compact && due.status !== "WAIVED")) && (
        <Progress value={pct} tone={tone} label={fmt(t.dues.progress, { paid: formatAmount(due.paid, locale), amount: formatAmount(due.amount, locale) })} />
      )}
    </div>
  );
}

/** Bouton « Télécharger le PDF » : appelle la route .pdf avec le jeton, puis propose le fichier. */
export function PdfButton({ load, filename, variant = "secondary" }: { load: () => Promise<{ blob: Blob; filename: string | null }>; filename: string; variant?: "primary" | "secondary" }) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <Button
        type="button"
        variant={variant}
        busy={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const { blob, filename: served } = await load();
            saveBlob(blob, served ?? `${filename}.pdf`);
          } catch (e) {
            setError(errorText(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {!busy && <Download className="size-4" aria-hidden />}
        {busy ? t.reports.pdfBusy : t.reports.pdf}
      </Button>
      {error && <Alert tone="error">{error}</Alert>}
    </div>
  );
}

/**
 * Aperçu d'une preuve (photo ou PDF) servie par l'API avec contrôle des droits : téléchargée avec le jeton, affichée
 * depuis une adresse blob: (image) ou ouverte dans un nouvel onglet (PDF).
 */
export function ProofPreview({ load }: { load: () => Promise<{ blob: Blob; filename: string | null }> }) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const [state, setState] = useState<{ url: string; type: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => () => {
    if (state) URL.revokeObjectURL(state.url);
  }, [state]);
  if (error) return <Alert tone="error">{error}</Alert>;
  if (!state)
    return (
      <Button
        type="button"
        variant="ghost"
        busy={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const { blob } = await load();
            setState({ url: URL.createObjectURL(blob), type: blob.type });
          } catch (e) {
            setError(errorText(e));
          } finally {
            setBusy(false);
          }
        }}
        className="min-h-11 px-3"
      >
        {!busy && <ImageIcon className="size-4" aria-hidden />}
        {t.payments.viewProof}
      </Button>
    );
  if (state.type === "application/pdf")
    return (
      <a href={state.url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 rounded-control px-3 font-semibold text-green-strong hover:bg-green-soft">
        <FileText className="size-4" aria-hidden /> {t.payments.viewProof} (PDF)
      </a>
    );
  return (
    <a href={state.url} target="_blank" rel="noopener" className="block">
      {/* Preuve reçue en blob : pas d'optimisation d'image possible. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={state.url} alt={t.payments.proof} className="max-h-72 w-auto rounded-control border border-line object-contain" />
    </a>
  );
}

export function InlineSpinner() {
  return <Loader2 className="size-4 animate-spin text-muted" aria-hidden />;
}
