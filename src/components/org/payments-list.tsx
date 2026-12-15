"use client";

import { useState } from "react";
import { CheckCircle2, Inbox, RotateCcw, XCircle } from "lucide-react";
import { fmt } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import type { Payment, PaymentStatus } from "@/lib/api/types";
import { formatAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { ProofPreview } from "@/components/org/bits";
import { Alert, Badge, Button, EmptyState, Spinner, Tabs } from "@/components/ui";
import { useAsk } from "@/components/ui/ask";

export type Tab = "PENDING" | "VALIDATED" | "REJECTED";
const TONE: Record<PaymentStatus, "gold" | "green" | "red" | "blue"> = { PENDING: "gold", VALIDATED: "green", REJECTED: "red", REVERSED: "blue" };

function PaymentCard({ p, actions }: { p: Payment; actions?: React.ReactNode }) {
  const { locale, t } = useI18n();
  const { api } = useActiveOrg();
  return (
    <li className="rounded-card border border-line bg-white p-4 shadow-soft sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-display text-[18px] font-bold text-ink">{p.full_name}</p>
          <p className="mt-0.5 text-[16px] text-muted">
            {t.payments.channels[p.channel] ?? p.channel}
            {p.reference ? ` · ${p.reference}` : ""} · {formatDate(p.created_at, locale)}
          </p>
          <p className="mt-1 text-[15px] text-muted">
            {p.recorded_by_name && fmt(t.payments.recordedBy, { name: p.recorded_by_name })}
            {p.validated_by_name && ` · ${fmt(t.payments.validatedBy, { name: p.validated_by_name })}`}
          </p>
          {p.reject_reason && <p className="mt-1 text-[16px] font-medium text-red-ink">{p.reject_reason}</p>}
          {p.allocations && p.allocations.length > 0 && (
            <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[14.5px]">
              <span className="text-muted">{t.payments.allocations} :</span>
              {p.allocations.map((a, i) => (
                <span key={i} className="num rounded-chip bg-green-soft px-2 py-0.5 text-green-strong">
                  {a.fund_code} · {formatAmount(a.amount, locale, { currency: false })}
                </span>
              ))}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3 sm:flex-col sm:items-end">
          <span className="num font-display text-[24px] font-extrabold text-ink">{formatAmount(p.amount, locale)}</span>
          <Badge tone={TONE[p.status]}>{t.payments.statuses[p.status] ?? p.status}</Badge>
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
        {p.file_id ? <ProofPreview load={() => api.file(p.file_id as string)} /> : <span className="text-[15.5px] text-muted">{t.payments.noProof}</span>}
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </li>
  );
}

/** Liste des versements par statut : file des pré-versements à valider, historique validé ou rejeté. */
export function PaymentsList({ statuses }: { statuses: Tab[] }) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const { api, can, readOnly } = useActiveOrg();
  const [tab, setTab] = useState<Tab>(statuses[0]);
  const { orgId } = useActiveOrg();
  const { data, error, loading, reload } = useLoad(() => api.payments({ status: tab }), [api, tab], {
    pollMs: tab === "PENDING" ? 30_000 : undefined,
    cacheKey: `payments:${orgId}:${tab}`,
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const canValidate = can("contributions.validate") && !readOnly;

  const act = async (key: string, fn: () => Promise<unknown>, done: string) => {
    setBusy(key);
    setNotice(null);
    setActionError(null);
    try {
      await fn();
      setNotice(done);
      await reload();
    } catch (e) {
      setActionError(errorText(e));
    } finally {
      setBusy(null);
    }
  };
  const [askDialog, dialog] = useAsk();
  const ask = async (title: string, label: string) => {
    const r = await askDialog({ title, reason: true, reasonLabel: label });
    return typeof r === "string" ? r : null;
  };

  return (
    <>
      <div className="space-y-4">
        {tab === "PENDING" && <p className="text-[16.5px] leading-relaxed text-muted">{t.payments.queueLead}</p>}
        {statuses.length > 1 && (
          <Tabs<Tab>
            label={t.payments.title}
            value={tab}
            onChange={setTab}
            tabs={statuses.map((st) => ({ id: st, label: t.payments.statuses[st] }))}
          />
        )}
        {notice && <Alert tone="success">{notice}</Alert>}
        {actionError && <Alert tone="error">{actionError}</Alert>}
        {error ? <Alert tone="error">{errorText(error)}</Alert> : null}
        {loading && !data ? (
          <Spinner label={t.common.loading} />
        ) : !data || data.items.length === 0 ? (
          !error && <EmptyState icon={Inbox} title={tab === "PENDING" ? t.payments.queueEmpty : t.common.none} text={t.empty.payments} />
        ) : (
          <ul className="grid gap-3">
            {data.items.map((p) => (
              <PaymentCard
                key={p.id}
                p={p}
                actions={
                  canValidate &&
                  (p.status === "PENDING" ? (
                    <>
                      <Button className="min-h-11" busy={busy === `v${p.id}`} onClick={() => act(`v${p.id}`, () => api.validatePayment(p.id), t.payments.validated)}>
                        <CheckCircle2 className="size-4" aria-hidden /> {t.payments.validate}
                      </Button>
                      <Button
                        variant="secondary"
                        className="min-h-11"
                        busy={busy === `r${p.id}`}
                        onClick={async () => {
                          const reason = await ask(t.payments.reject, t.payments.rejectReason);
                          if (reason) void act(`r${p.id}`, () => api.rejectPayment(p.id, reason), t.payments.rejected);
                        }}
                      >
                        <XCircle className="size-4" aria-hidden /> {t.payments.reject}
                      </Button>
                    </>
                  ) : p.status === "VALIDATED" ? (
                    <Button
                      variant="ghost"
                      className="min-h-11"
                      busy={busy === `x${p.id}`}
                      onClick={async () => {
                        const reason = await ask(t.payments.reverse, t.payments.reverseReason);
                        if (reason) void act(`x${p.id}`, () => api.reversePayment(p.id, reason), t.payments.reversed);
                      }}
                    >
                      <RotateCcw className="size-4" aria-hidden /> {t.payments.reverse}
                    </Button>
                  ) : null)
                }
              />
            ))}
          </ul>
        )}
      </div>
      {dialog}
    </>
  );
}
