"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useErrorText, useI18n } from "@/i18n/provider";
import { FUND_KINDS, type Fund } from "@/lib/api/types";
import { parseAmount } from "@/lib/format";
import { useActiveOrg } from "../org-context";
import { Alert, Button, Field, Input, Modal, Select } from "@/components/ui";
import { AmountInput } from "./fields";

// ---------------------------------------------------------------------------------------------------------------
// Caisse : création et modification

export function FundDialog({ open, onClose, fund, onDone }: { open: boolean; onClose: () => void; fund: Fund | null; onDone: (f: Fund, created: boolean) => void }) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const [code, setCode] = useState("");
  const [nameFr, setNameFr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [kind, setKind] = useState("operating");
  const [amount, setAmount] = useState("");
  const [min, setMin] = useState("");
  const [mandatory, setMandatory] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setCode(fund?.code ?? "");
    setNameFr(fund?.name_fr ?? "");
    setNameEn(fund?.name_en ?? "");
    setKind(fund?.kind ?? "operating");
    setAmount(fund?.amount != null ? String(fund.amount) : "");
    setMin(fund?.min_amount != null ? String(fund.min_amount) : "");
    setMandatory(fund?.mandatory ?? true);
    setError(null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [open, fund]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (fund) {
        const f = await api.updateFund(fund.id, { name_fr: nameFr.trim(), name_en: nameEn.trim() || undefined, amount: parseAmount(amount), min_amount: parseAmount(min), mandatory });
        onDone(f, false);
      } else {
        const f = await api.createFund({
          code: code.trim().toLowerCase(),
          name_fr: nameFr.trim(),
          name_en: nameEn.trim() || undefined,
          kind,
          amount: parseAmount(amount),
          min_amount: parseAmount(min),
          mandatory,
        });
        onDone(f, true);
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={fund ? t.treasury.fundEditTitle : t.treasury.fundNew}>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <Field label={t.treasury.nameFr} htmlFor="fund-name">
          <Input id="fund-name" required maxLength={80} value={nameFr} onChange={(e) => setNameFr(e.target.value)} />
        </Field>
        {!fund && (
          <Field label={t.treasury.code} htmlFor="fund-code" hint={t.treasury.codeHint}>
            <Input id="fund-code" required pattern="[a-z0-9-]{2,30}" maxLength={30} value={code} onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} />
          </Field>
        )}
        {!fund && (
          <Field label={t.treasury.kind} htmlFor="fund-kind">
            <Select id="fund-kind" value={kind} onChange={(e) => setKind(e.target.value)}>
              {FUND_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t.funds.kinds[k] ?? k}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label={t.treasury.amount} htmlFor="fund-amount" hint={t.treasury.amountHint}>
          <AmountInput id="fund-amount" value={amount} onChange={setAmount} />
        </Field>
        {kind === "savings" && (
          <Field label={t.treasury.minAmount} htmlFor="fund-min">
            <AmountInput id="fund-min" value={min} onChange={setMin} />
          </Field>
        )}
        <label className="flex min-h-12 cursor-pointer items-center gap-3 text-[16.5px] font-medium text-ink">
          <input type="checkbox" checked={mandatory} onChange={(e) => setMandatory(e.target.checked)} className="size-6 accent-[var(--color-green)]" />
          {t.treasury.mandatory}
        </label>
        <Field label={t.treasury.nameEn} htmlFor="fund-name-en">
          <Input id="fund-name-en" maxLength={80} value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
        </Field>
        {fund && <Alert tone="info">{t.treasury.amountChangeNote}</Alert>}
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" busy={busy}>
            {t.common.save}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
