"use client";

import { useState, type FormEvent } from "react";
import { Landmark } from "lucide-react";
import { fmt } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import { formatAmount, todayIso } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { ProofPreview } from "@/components/org/bits";
import { Alert, Button, EmptyState, Field, Input, Modal, PageTitle, Select, Spinner } from "@/components/ui";

export default function DepositsPage() {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { api, can, readOnly } = useActiveOrg();
  const list = useLoad(() => api.deposits(), [api]);
  const sessions = useLoad(() => api.sessions(), [api]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ amount: "", bank: "", date: todayIso(), reference: "", session: "" });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const canAdd = can("deposits.record") && !readOnly;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!Number.isInteger(amount) || amount <= 0) return setError(t.payments.amountInvalid);
    setBusy(true);
    setError(null);
    try {
      const uploaded = file ? await api.upload(file) : null;
      await api.recordDeposit({
        amount,
        bank: form.bank.trim(),
        deposited_on: form.date,
        reference: form.reference.trim() || undefined,
        session_id: form.session || undefined,
        file_id: uploaded?.id,
      });
      setOpen(false);
      setNotice(t.deposits.added);
      setForm({ amount: "", bank: "", date: todayIso(), reference: "", session: "" });
      setFile(null);
      await list.reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageTitle
        title={t.deposits.title}
        lead={t.deposits.lead}
        actions={
          canAdd && (
            <Button onClick={() => setOpen(true)}>
              <Landmark className="size-4" aria-hidden /> {t.deposits.add}
            </Button>
          )
        }
      />
      <div className="space-y-4">
        {notice && <Alert tone="success">{notice}</Alert>}
        {list.error ? <Alert tone="error">{errorText(list.error)}</Alert> : null}
        {!list.data ? (
          !list.error && <Spinner label={t.common.loading} />
        ) : list.data.length === 0 ? (
          <EmptyState icon={Landmark} title={t.deposits.empty} text={t.deposits.lead} />
        ) : (
          <ul className="grid gap-3">
            {list.data.map((d) => (
              <li key={d.id} className="flex flex-col gap-3 rounded-card border border-line bg-white p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div>
                  <p className="font-display text-[16px] font-bold text-ink">{d.bank}</p>
                  <p className="text-sm text-muted">
                    {formatDate(d.deposited_on, locale)}
                    {d.reference ? ` · ${d.reference}` : ""}
                    {d.recorded_by_name ? ` · ${fmt(t.payments.recordedBy, { name: d.recorded_by_name })}` : ""}
                  </p>
                  {d.file_id && (
                    <div className="mt-2">
                      <ProofPreview load={() => api.file(d.file_id as string)} />
                    </div>
                  )}
                </div>
                <span className="num font-display text-xl font-extrabold text-ink">{formatAmount(d.amount, locale)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={t.deposits.add}>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <Field label={t.payments.amount} htmlFor="dep-amount">
            <Input id="dep-amount" inputMode="numeric" autoFocus value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/[^0-9]/g, "") })} className="num text-lg font-semibold" required />
          </Field>
          <Field label={t.deposits.bank} htmlFor="dep-bank">
            <Input id="dep-bank" value={form.bank} onChange={(e) => setForm({ ...form, bank: e.target.value })} maxLength={80} required />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.deposits.date} htmlFor="dep-date">
              <Input id="dep-date" type="date" value={form.date} max={todayIso()} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </Field>
            <Field label={t.deposits.reference} htmlFor="dep-ref">
              <Input id="dep-ref" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} maxLength={80} />
            </Field>
          </div>
          <Field label={t.deposits.session} htmlFor="dep-session">
            <Select id="dep-session" value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value })}>
              <option value="">—</option>
              {(sessions.data?.items ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {fmt(t.sessions.number, { n: s.number })} · {formatDate(s.scheduled_on, locale)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.deposits.slip} htmlFor="dep-slip" hint={t.payments.proofHint}>
            <input id="dep-slip" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" capture="environment" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full rounded-control border border-dashed border-line bg-white px-3 py-3 text-sm file:mr-3 file:rounded-control file:border-0 file:bg-green-soft file:px-4 file:py-2 file:font-semibold file:text-green-strong" />
          </Field>
          {error && <Alert tone="error">{error}</Alert>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" busy={busy}>
              {t.common.save}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
