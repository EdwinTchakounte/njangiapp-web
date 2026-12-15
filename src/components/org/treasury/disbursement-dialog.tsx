"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Wallet } from "lucide-react";
import { fmt, localized } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import { DISBURSEMENT_KINDS, type Disbursement, type DisbursementKind, type FundBalance, type Member } from "@/lib/api/types";
import { formatAmount, parseAmount } from "@/lib/format";
import { useActiveOrg } from "../org-context";
import { Alert, Button, Field, Input, Modal, Select } from "@/components/ui";
import { AmountInput, FileField, MAX_BYTES } from "./fields";

// ---------------------------------------------------------------------------------------------------------------
// Sortie de caisse : demande

export function DisbursementDialog({
  open,
  onClose,
  balances,
  members,
  cap,
  fundId,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  balances: FundBalance[];
  members: Member[];
  /** Plafond sans vote de l'assemblée (rules.treasury.disbursement_cap_without_vote). */
  cap?: number | null;
  fundId?: string | null;
  onDone: (d: Disbursement) => void;
}) {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const [fund, setFund] = useState("");
  const [kind, setKind] = useState<DisbursementKind>("expense");
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [beneficiary, setBeneficiary] = useState("");
  const [vote, setVote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // L'épargne des membres et la caisse d'une tontine ne sortent que par leurs circuits (fund_reserved) ; seul un
  // remboursement nominatif est admis sur l'épargne. Les caisses interdites ne sont pas proposées pour la nature
  // choisie ; sur une caisse imposée, ce sont les natures interdites qui disparaissent.
  const forbidden = (b: FundBalance | undefined, k: DisbursementKind) => !!b && (b.kind === "tontine" || (b.kind === "savings" && k !== "refund"));
  const isReserved = (b: FundBalance) => b.kind === "savings" || b.kind === "tontine";
  const fixed = fundId ? balances.find((b) => b.fund_id === fundId) : undefined;
  const kinds = DISBURSEMENT_KINDS.filter((k) => !forbidden(fixed, k));
  const funds = fixed ? balances : balances.filter((b) => !forbidden(b, kind));
  // Une aide ou un remboursement est versé à un membre (beneficiary_required).
  const needsBeneficiary = kind === "aid" || kind === "refund";

  useEffect(() => {
    if (!open) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    const usable = balances.filter((b) => !isReserved(b));
    setFund(fundId ?? usable.find((b) => b.balance > 0)?.fund_id ?? usable[0]?.fund_id ?? "");
    const preset = fundId ? balances.find((b) => b.fund_id === fundId) : undefined;
    setKind(preset && isReserved(preset) ? "refund" : "expense");
    setAmount("");
    setLabel("");
    setBeneficiary("");
    setVote("");
    setFile(null);
    setError(null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [open, fundId, balances]);

  const available = balances.find((b) => b.fund_id === fund)?.balance ?? null;
  const n = parseAmount(amount);
  const needsVote = cap != null && n != null && n > cap;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!n || n <= 0) return setError(t.errors.amount_invalid);
    if (available != null && n > available) return setError(t.treasury.overBalance);
    if (file && file.size > MAX_BYTES) return setError(t.errors.file_too_large);
    setBusy(true);
    setError(null);
    try {
      const fileId = file ? (await api.upload(file)).id : undefined;
      const d = await api.requestDisbursement({
        fund_id: fund,
        kind,
        amount: n,
        label: label.trim(),
        beneficiary_membership_id: beneficiary || undefined,
        file_id: fileId,
        vote_reference: needsVote ? vote.trim() : undefined,
      });
      onDone(d);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={t.treasury.disbNewTitle}>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <Field label={t.treasury.disbFund} htmlFor="disb-fund" hint={available != null ? fmt(t.treasury.available, { amount: formatAmount(available, locale) }) : undefined}>
          <Select id="disb-fund" value={fund} onChange={(e) => setFund(e.target.value)} disabled={!!fundId}>
            {funds.map((b) => (
              <option key={b.fund_id} value={b.fund_id}>
                {localized(b, locale)} · {formatAmount(b.balance, locale)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.treasury.disbKind} htmlFor="disb-kind">
          <Select
            id="disb-kind"
            value={kind}
            onChange={(e) => {
              const k = e.target.value as DisbursementKind;
              setKind(k);
              // Nature réservée : la caisse choisie doit rester parmi celles proposées.
              const cur = balances.find((b) => b.fund_id === fund);
              if (!fixed && forbidden(cur, k)) setFund(balances.find((b) => !forbidden(b, k))?.fund_id ?? "");
            }}
          >
            {kinds.map((k) => (
              <option key={k} value={k}>
                {t.treasury.disbKinds[k]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.treasury.disbAmount} htmlFor="disb-amount">
          <AmountInput id="disb-amount" value={amount} onChange={setAmount} required />
        </Field>
        <Field label={t.treasury.disbLabel} htmlFor="disb-label">
          <Input id="disb-label" required maxLength={140} value={label} onChange={(e) => setLabel(e.target.value)} />
        </Field>
        <Field label={needsBeneficiary ? t.treasury.disbBeneficiary.replace(/ \(.*\)$/, "") : t.treasury.disbBeneficiary} hint={needsBeneficiary ? t.treasury.beneficiaryRequired : undefined} htmlFor="disb-benef">
          <Select id="disb-benef" value={beneficiary} onChange={(e) => setBeneficiary(e.target.value)} required={needsBeneficiary}>
            <option value="">—</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name}
              </option>
            ))}
          </Select>
        </Field>
        {needsVote && (
          <Field label={t.treasury.disbVote} htmlFor="disb-vote" hint={fmt(t.treasury.disbVoteHint, { cap: formatAmount(cap ?? 0, locale) })}>
            <Input id="disb-vote" required maxLength={120} value={vote} onChange={(e) => setVote(e.target.value)} />
          </Field>
        )}
        <FileField id="disb-file" label={t.treasury.disbProof} file={file} onChange={setFile} />
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" busy={busy}>
            <Wallet className="size-5" aria-hidden /> {t.treasury.disbNew}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
