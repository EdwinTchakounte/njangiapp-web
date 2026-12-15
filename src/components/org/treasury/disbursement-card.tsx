"use client";

import { useState } from "react";
import { CheckCircle2, ThumbsDown, ThumbsUp, XCircle } from "lucide-react";
import { fmt, localized } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import { type Disbursement } from "@/lib/api/types";
import { formatAmount } from "@/lib/format";
import { useActiveOrg } from "../org-context";
import { ProofPreview } from "../bits";
import { Alert, Badge, Button, cx } from "@/components/ui";
import { useAsk } from "@/components/ui/ask";
import { useSubstitute } from "./hooks";

// ---------------------------------------------------------------------------------------------------------------
// Sortie de caisse : fiche, approbations, paiement

const DISB_TONE: Record<string, "gold" | "blue" | "green" | "red" | "neutral"> = {
  REQUESTED: "gold",
  APPROVED: "blue",
  PAID: "green",
  REJECTED: "red",
  CANCELLED: "neutral",
};

export function DisbursementCard({ d, myIds, onChanged }: { d: Disbursement; myIds: string[]; onChanged: (d: Disbursement, done: string, entry?: { fundId: string; fundName: string; amount: number }) => void }) {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { api, can, readOnly, ctx } = useActiveOrg();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ask, dialog] = useAsk();
  // Le bénéficiaire d'une sortie (lot, prêt, aide, part de cassation) ne peut pas l'approuver.
  const forMe = !!d.beneficiary && d.beneficiary.id === ctx.my_membership_id;
  // Suppléance : un rôle désigné par la règle treasury.substitute_approvers (le censeur par défaut) approuve à la place
  // des approbateurs habituels qui manquent parce qu'ils sont demandeur ou bénéficiaire de la sortie.
  const substitute = useSubstitute(!can("cash.approve") && d.status === "REQUESTED");
  const canSubstitute = substitute.canApprove(d);
  const fundName = localized({ name_fr: d.fund_name_fr ?? undefined, name_en: d.fund_name_en ?? undefined }, locale);
  const mine = !!d.requested_by && myIds.includes(d.requested_by);
  const approvedByMe = d.approvals.some((a) => a.by && myIds.includes(a.by));
  const amount = d.net_amount ?? d.amount;

  const run = async (key: string, fn: () => Promise<Disbursement>, done: string, entry?: boolean) => {
    setBusy(key);
    setError(null);
    try {
      const r = await fn();
      onChanged(r, done, entry ? { fundId: r.fund_id, fundName, amount: -(r.net_amount ?? r.amount) } : undefined);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  };

  const canAct = !readOnly;
  return (
    <li className="rounded-card border border-line bg-white p-5 shadow-soft">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={DISB_TONE[d.status] ?? "neutral"}>{t.treasury.disbStatuses[d.status] ?? d.status}</Badge>
            <span className="text-[15px] font-semibold text-muted">{t.treasury.disbKinds[d.kind] ?? d.kind}</span>
          </div>
          <p className="mt-2 text-[18px] font-bold text-ink">{d.label}</p>
          <p className="mt-1 text-[16px] text-muted">
            {t.treasury.disbFund} : <strong>{fundName}</strong>
            {d.beneficiary && (
              <>
                {" "}
                · {t.treasury.disbBeneficiary.replace(/ \(.*\)$/, "")} : <strong>{d.beneficiary.full_name}</strong>
              </>
            )}
            {d.session && <> · {fmt(t.sessions.number, { n: d.session.number })}</>}
          </p>
          <p className="mt-1 text-[15px] text-muted">
            {d.requested_by_name && fmt(t.treasury.requestedBy, { name: d.requested_by_name, date: formatDate(d.created_at, locale) })}
            {d.approvals.length > 0 &&
              ` · ${fmt(t.treasury.approvedBy, { names: d.approvals.map((a) => (a.as_substitute ? `${a.by_name} ${t.treasury.asSubstitute}` : a.by_name)).join(", ") })}`}
            {d.paid_at && ` · ${fmt(t.treasury.paidOn, { date: formatDate(d.paid_at, locale) })}`}
          </p>
          {d.vote_reference && <p className="mt-1 text-[15px] text-muted">{t.treasury.disbVote} : {d.vote_reference}</p>}
          {d.reject_reason && <p className="mt-1 text-[16px] font-medium text-red-ink">{d.reject_reason}</p>}
        </div>
        <div className="shrink-0 md:text-right">
          <p className="num font-display text-[28px] font-extrabold text-ink">{formatAmount(amount, locale)}</p>
          {d.auction_amount ? (
            <p className="num text-[15px] text-muted">
              {t.treasury.lotAuction.replace(/ \(.*\)$/, "")} : {formatAmount(d.auction_amount, locale)}
            </p>
          ) : null}
          {(d.status === "REQUESTED" || d.status === "APPROVED") && (
            <p className="mt-1 text-[15.5px] font-semibold text-muted">{fmt(t.treasury.approvals, { n: d.approvals.length, total: d.required_approvals })}</p>
          )}
          {(d.status === "REQUESTED" || d.status === "APPROVED") && (
            <div className="mt-2 flex justify-end gap-1" aria-hidden>
              {Array.from({ length: d.required_approvals }).map((_, i) => (
                <span key={i} className={cx("h-2 w-8 rounded-full", i < d.approvals.length ? "bg-green" : "bg-line")} />
              ))}
            </div>
          )}
        </div>
      </div>

      {(d.file_id || (canAct && (d.status === "REQUESTED" || d.status === "APPROVED") && (can("cash.approve") || can("cash.request") || can("org.manage") || mine || canSubstitute))) && (
        <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 md:flex-row md:items-center md:justify-between">
          <div>{d.file_id ? <ProofPreview load={() => api.file(d.file_id as string)} /> : null}</div>
          <div className="flex flex-wrap gap-2">
            {canAct && d.status === "REQUESTED" && !can("cash.approve") && canSubstitute && !mine && !forMe && !approvedByMe && (
              <Button
                busy={busy === "a"}
                onClick={async () => {
                  if (!(await ask({ title: t.treasury.confirmApproveTitle, message: `${fmt(t.treasury.confirmApprove, { amount: formatAmount(amount, locale), label: d.label })} ${t.treasury.substituteHint}`, confirmLabel: t.treasury.approve })))
                    return;
                  void run("a", () => api.approveDisbursement(d.id), t.treasury.disbApproved);
                }}
              >
                <ThumbsUp className="size-5" aria-hidden /> {t.treasury.approve} {t.treasury.asSubstitute}
              </Button>
            )}
            {canAct && d.status === "REQUESTED" && can("cash.approve") && !mine && !forMe && !approvedByMe && (
              <>
                <Button
                  busy={busy === "a"}
                  onClick={async () => {
                    if (!(await ask({ title: t.treasury.confirmApproveTitle, message: fmt(t.treasury.confirmApprove, { amount: formatAmount(amount, locale), label: d.label }), confirmLabel: t.treasury.approve })))
                      return;
                    void run("a", () => api.approveDisbursement(d.id), t.treasury.disbApproved);
                  }}
                >
                  <ThumbsUp className="size-5" aria-hidden /> {t.treasury.approve}
                </Button>
                <Button
                  variant="secondary"
                  busy={busy === "r"}
                  onClick={async () => {
                    const reason = await ask({ title: t.treasury.reject, reason: true, reasonLabel: t.treasury.rejectReason, danger: true, confirmLabel: t.treasury.reject });
                    if (typeof reason === "string") void run("r", () => api.rejectDisbursement(d.id, reason), t.treasury.disbRejected);
                  }}
                >
                  <ThumbsDown className="size-5" aria-hidden /> {t.treasury.reject}
                </Button>
              </>
            )}
            {canAct && d.status === "REQUESTED" && can("cash.approve") && mine && <p className="text-[15.5px] text-muted">{t.treasury.ownRequest}</p>}
            {canAct && d.status === "REQUESTED" && can("cash.approve") && !mine && forMe && <p className="text-[15.5px] text-muted">{t.treasury.forMe}</p>}
            {canAct && d.status === "REQUESTED" && approvedByMe && <p className="text-[15.5px] text-muted">{t.treasury.alreadyApproved}</p>}
            {canAct && d.status === "APPROVED" && can("cash.request") && (
              <Button
                busy={busy === "p"}
                onClick={async () => {
                  if (!(await ask({ title: t.treasury.confirmPayTitle, message: fmt(t.treasury.confirmPay, { amount: formatAmount(amount, locale), fund: fundName }), confirmLabel: t.treasury.pay })))
                    return;
                  void run("p", () => api.payDisbursement(d.id), t.treasury.disbPaid, true);
                }}
              >
                <CheckCircle2 className="size-5" aria-hidden /> {t.treasury.pay}
              </Button>
            )}
            {canAct && (d.status === "REQUESTED" || d.status === "APPROVED") && (mine || can("org.manage")) && (
              <Button
                variant="ghost"
                busy={busy === "c"}
                onClick={async () => {
                  if (!(await ask({ title: t.treasury.cancel, confirmLabel: t.treasury.cancel, danger: true }))) return;
                  void run("c", () => api.cancelDisbursement(d.id), t.treasury.disbCancelled);
                }}
              >
                <XCircle className="size-5" aria-hidden /> {t.treasury.cancel}
              </Button>
            )}
          </div>
        </div>
      )}
      {error && (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      {dialog}
    </li>
  );
}
