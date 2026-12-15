"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CircleDollarSign } from "lucide-react";
import { localized } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import { INCOME_KINDS, type Fund, type FundBalance, type IncomeKind, type Member } from "@/lib/api/types";
import { parseAmount, todayIso } from "@/lib/format";
import { useActiveOrg } from "../org-context";
import { Alert, Button, Field, Input, Modal, Select } from "@/components/ui";
import { AmountInput } from "./fields";

// ---------------------------------------------------------------------------------------------------------------
// Revenu (intérêts, enchère, don)

export function IncomeDialog({
  open,
  onClose,
  funds,
  fundId,
  members,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  funds: (Fund | FundBalance)[];
  fundId?: string | null;
  members?: Member[];
  onDone: (r: { fundId: string; fundName: string; amount: number }) => void;
}) {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const [fund, setFund] = useState("");
  const [kind, setKind] = useState<IncomeKind>("loan_interest");
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [date, setDate] = useState(todayIso());
  const [member, setMember] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const idOf = (f: Fund | FundBalance) => ("fund_id" in f ? f.fund_id : f.id);

  useEffect(() => {
    if (!open) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setFund(fundId ?? (funds[0] ? idOf(funds[0]) : ""));
    setKind("loan_interest");
    setAmount("");
    setLabel("");
    setDate(todayIso());
    setMember("");
    setError(null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [open, fundId, funds]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = parseAmount(amount);
    if (!n || n <= 0) return setError(t.errors.amount_invalid);
    setBusy(true);
    setError(null);
    try {
      await api.recordIncome(fund, { kind, amount: n, label: label.trim() || (t.treasury.incomeKinds[kind] ?? kind), occurred_on: date, membership_id: member || undefined });
      const f = funds.find((x) => idOf(x) === fund);
      onDone({ fundId: fund, fundName: f ? localized(f, locale) : "", amount: n });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={t.treasury.incomeTitle}>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <p className="text-[16px] leading-relaxed text-muted">{t.treasury.incomeLead}</p>
        <Field label={t.treasury.incomeFund} htmlFor="inc-fund">
          <Select id="inc-fund" value={fund} onChange={(e) => setFund(e.target.value)} disabled={!!fundId}>
            {funds.map((f) => (
              <option key={idOf(f)} value={idOf(f)}>
                {localized(f, locale)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.treasury.incomeKind} htmlFor="inc-kind">
          <Select id="inc-kind" value={kind} onChange={(e) => setKind(e.target.value as IncomeKind)}>
            {INCOME_KINDS.map((k) => (
              <option key={k} value={k}>
                {t.treasury.incomeKinds[k]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.treasury.disbAmount} htmlFor="inc-amount">
          <AmountInput id="inc-amount" value={amount} onChange={setAmount} required />
        </Field>
        <Field label={t.treasury.incomeLabel} htmlFor="inc-label">
          <Input id="inc-label" maxLength={140} value={label} onChange={(e) => setLabel(e.target.value)} placeholder={t.treasury.incomeKinds[kind]} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t.treasury.incomeDate} htmlFor="inc-date">
            <Input id="inc-date" type="date" required value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} />
          </Field>
          {members && members.length > 0 && (
            <Field label={t.treasury.incomeMember} htmlFor="inc-member">
              <Select id="inc-member" value={member} onChange={(e) => setMember(e.target.value)}>
                <option value="">—</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </div>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" busy={busy}>
            <CircleDollarSign className="size-5" aria-hidden /> {t.treasury.incomeNew}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
