"use client";

import { useState, type FormEvent } from "react";
import { fmt } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import type { Installment, Loan, LoanStatus } from "@/lib/api/types";
import { bpToPercent, loanSchedule } from "@/lib/bami";
import { formatAmount, parseAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { AmountInput } from "@/components/org/treasury";
import { Alert, Badge, Button, Field, Input, Modal, Spinner } from "@/components/ui";
import { LoadError, MemberSelect, SumRow, useDirectory } from "./common";

export const LOAN_TONE: Record<LoanStatus, "gold" | "blue" | "green" | "red" | "neutral"> = {
  REQUESTED: "gold",
  APPROVED: "blue",
  DISBURSED: "blue",
  REPAID: "green",
  DEFAULTED: "red",
  REJECTED: "neutral",
};

export function LoanBadge({ status }: { status: LoanStatus }) {
  const { t } = useI18n();
  return <Badge tone={LOAN_TONE[status]}>{t.bami.loans.statuses[status]}</Badge>;
}

/** Tableau d'échéancier (aperçu avant validation, ou échéancier réel d'un prêt regroupé par date). */
export function ScheduleTable({ rows }: { rows: Installment[] }) {
  const { t, locale } = useI18n();
  const l = t.bami.loans;
  const showPaid = rows.some((r) => r.paid !== undefined);
  const label = (r: Installment) => {
    const base = fmt(l.installment, { n: r.index });
    if (r.session_number) return `${base} · n° ${r.session_number}`;
    if (r.due_on) return `${base} · ${new Date(r.due_on).toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR")}`;
    return base;
  };
  return (
    <div className="overflow-x-auto rounded-control border border-line bg-white">
      <table className="data-table min-w-[420px]">
        <thead>
          <tr>
            <th>{t.bami.common.date}</th>
            <th className="text-right">{l.principalPart}</th>
            <th className="text-right">{l.interestPart}</th>
            {showPaid && <th className="text-right">{l.paid}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.index}>
              <td>{label(r)}</td>
              <td className="num text-right">{formatAmount(r.principal, locale)}</td>
              <td className="num text-right">{formatAmount(r.interest, locale)}</td>
              {showPaid && <td className="num text-right font-semibold">{formatAmount(r.paid ?? 0, locale)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Demande de prêt : possibilités du membre (épargne, plafond, reste dû), montant, durée, avaliseur au-delà du seuil des
 * règles, objet ; l'échéancier prévu s'affiche avant l'envoi, selon le taux et le mode d'intérêt des règles de la
 * réunion. Sans droit cash.request, un membre ne demande que pour lui-même.
 */
export function LoanDialog({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (l: Loan) => void }) {
  const { t, locale } = useI18n();
  const l = t.bami.loans;
  const errorText = useErrorText();
  const { api, can, ctx } = useActiveOrg();
  const forOthers = can("cash.request");
  const directory = useDirectory(open);
  const [member, setMember] = useState(forOthers ? "" : ctx.my_membership_id ?? "");
  const [amount, setAmount] = useState("");
  const [months, setMonths] = useState("3");
  const [guarantor, setGuarantor] = useState("");
  const [purpose, setPurpose] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const elig = useLoad(() => api.loanEligibility(member), [api, member], { enabled: open && !!member });

  const e = elig.data;
  const principal = parseAmount(amount) ?? 0;
  const m = Math.max(1, Number(months) || 1);
  const preview = e && principal > 0 ? loanSchedule(principal, e.monthly_rate_bp, m, e.interest_mode) : null;
  const needsGuarantor = !!e && e.guarantor_required_above !== null && principal > e.guarantor_required_above;
  const tooHigh = !!e && principal > e.ceiling;
  const tooLong = !!e && m > e.max_months;
  const disabled = e?.enabled === false;

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const loan = await api.requestLoan({
        membership_id: member,
        principal,
        months: m,
        guarantor_membership_id: guarantor || undefined,
        purpose: purpose.trim() || undefined,
      });
      setAmount("");
      setGuarantor("");
      setPurpose("");
      onDone(loan);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={forOthers ? l.requestFor : l.request}>
      <form onSubmit={submit} className="space-y-4">
        {forOthers && (
          <Field label={t.bami.common.member} htmlFor="ln-member">
            <MemberSelect id="ln-member" value={member} onChange={setMember} members={directory} placeholder="—" required />
          </Field>
        )}
        {member && elig.error && !e && <LoadError error={elig.error} />}
        {member && !e && !elig.error && <Spinner label={t.common.loading} />}
        {disabled && <Alert tone="warning">{l.disabled}</Alert>}
        {e && !disabled && (
          <>
            <div className="rounded-control border border-line bg-white px-4 py-2">
              <p className="pt-1 text-sm font-semibold uppercase tracking-[0.06em] text-muted">{l.eligibility}</p>
              <SumRow label={l.savings} value={e.savings} />
              <SumRow label={l.outstanding} value={e.outstanding} />
              <SumRow label={<span>{l.max} <span className="text-[14px] text-muted">({fmt(l.maxHint, { multiple: e.multiple })})</span></span>} value={e.ceiling} strong />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={l.principal} htmlFor="ln-amount">
                <AmountInput id="ln-amount" value={amount} onChange={setAmount} required />
              </Field>
              <Field label={l.months} hint={fmt(l.monthsHint, { max: e.max_months })} htmlFor="ln-months">
                <Input id="ln-months" type="number" min={1} max={e.max_months} value={months} onChange={(x) => setMonths(x.target.value)} required />
              </Field>
            </div>
            <p className="text-[16px] text-ink">
              {l.rate} : <b>{bpToPercent(e.monthly_rate_bp, locale)}</b> · {l.mode} : <b>{l.modes[e.interest_mode]}</b>
            </p>
            {needsGuarantor && (
              <Field label={l.guarantor} hint={l.guarantorNeeded} htmlFor="ln-guar">
                <MemberSelect id="ln-guar" value={guarantor} onChange={setGuarantor} members={directory} exclude={[member]} placeholder="—" required />
              </Field>
            )}
            <Field label={l.purpose} htmlFor="ln-purpose">
              <Input id="ln-purpose" value={purpose} onChange={(x) => setPurpose(x.target.value)} placeholder={l.purposePlaceholder} />
            </Field>
            {tooHigh && <Alert tone="error">{fmt(l.tooHigh, { max: formatAmount(e.ceiling, locale) })}</Alert>}
            {tooLong && <Alert tone="error">{fmt(l.tooLong, { max: e.max_months })}</Alert>}
            {preview && !tooHigh && !tooLong && (
              <div className="space-y-3">
                <p className="font-display text-base font-bold text-ink">{l.preview}</p>
                <div className="rounded-control border border-line bg-white px-4 py-1">
                  <SumRow label={l.handedOver} value={preview.handedOver} />
                  <SumRow label={l.totalInterest} value={preview.totalInterest} />
                  <SumRow label={l.toRepay} value={preview.toRepay} strong />
                </div>
                <ScheduleTable rows={preview.installments} />
              </div>
            )}
          </>
        )}
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" busy={busy} disabled={!e || disabled || !principal || tooHigh || tooLong || (needsGuarantor && !guarantor)}>
            {l.submit}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
