"use client";

import { useEffect, useState, type FormEvent } from "react";
import { fmt } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import { CHANNELS, type Channel, type Payment } from "@/lib/api/types";
import { formatAmount, uuidv7 } from "@/lib/format";
import { Alert, Button, Field, Input, Modal, Select } from "@/components/ui";
import { useActiveOrg } from "./org-context";

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

/**
 * Saisie d'un versement. `record` : le trésorier encaisse pour un membre (espèces par défaut, validé d'emblée).
 * `declare` : le membre déclare son pré-versement (Mobile Money ou banque) avec sa preuve ; il reste en attente.
 * L'identifiant de commande (UUID v7) est tiré à l'ouverture : un double envoi ne crée pas deux versements.
 */
export function PaymentDialog({
  open,
  onClose,
  mode,
  member,
  remaining,
  dues,
  sessionId,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  mode: "record" | "declare";
  member: { id: string; full_name: string } | null;
  remaining?: number | null;
  /** Lignes encore dues de la séance : le trésorier peut encaisser une ligne précise (un nom, une levée…). */
  dues?: { id: string; label: string; remaining: number }[];
  sessionId?: string | null;
  onDone: (p: Payment) => void;
}) {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const channels: Channel[] = mode === "declare" ? CHANNELS.filter((c) => c !== "cash") : CHANNELS;
  const [commandId, setCommandId] = useState("");
  const [amount, setAmount] = useState("");
  const [channel, setChannel] = useState<Channel>(channels[0]);
  const [reference, setReference] = useState("");
  const [dueId, setDueId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    // Nouvelle saisie à chaque ouverture : nouvel identifiant de commande, champs préremplis.
    /* eslint-disable react-hooks/set-state-in-effect */
    setCommandId(uuidv7());
    setAmount(remaining && remaining > 0 ? String(remaining) : "");
    setChannel(mode === "declare" ? "tara_money" : "cash");
    setReference("");
    setDueId("");
    setFile(null);
    setError(null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [open, remaining, mode]);

  if (!member) return null;
  const value = Number(amount);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!member) return;
    if (!Number.isInteger(value) || value <= 0) return setError(t.payments.amountInvalid);
    if (mode === "declare" && !file) return setError(t.payments.proofRequired);
    if (file && file.size > MAX_BYTES) return setError(t.errors.file_too_large);
    setBusy(true);
    setError(null);
    try {
      const uploaded = file ? await api.upload(file) : null;
      const p = await api.recordPayment({
        command_id: commandId,
        membership_id: member.id,
        amount: value,
        channel,
        reference: reference.trim() || undefined,
        file_id: uploaded?.id,
        session_id: sessionId ?? undefined,
        due_id: dueId || undefined,
      });
      onDone(p);
      onClose();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "declare" ? t.mySpace.declare : fmt(t.payments.recordFor, { name: member.full_name });
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {mode === "declare" && <p className="text-sm text-muted">{t.mySpace.declareLead}</p>}
        {remaining != null && remaining > 0 && (
          <p className="rounded-control bg-gold-soft px-3 py-2 text-sm font-semibold text-gold-ink">{fmt(t.payments.remainingDue, { amount: formatAmount(remaining, locale) })}</p>
        )}
        {dues && dues.length > 1 && (
          <Field label={t.payments.dueLine} htmlFor="pay-due">
            <Select
              id="pay-due"
              value={dueId}
              onChange={(e) => {
                const d = dues.find((x) => x.id === e.target.value);
                setDueId(e.target.value);
                setAmount(String(d ? d.remaining : remaining ?? ""));
              }}
            >
              <option value="">{t.payments.dueAll}</option>
              {dues.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label} · {formatAmount(d.remaining, locale)}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label={t.payments.amount} htmlFor="pay-amount">
          <Input id="pay-amount" inputMode="numeric" pattern="[0-9]*" autoFocus value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))} className="num text-lg font-semibold" required />
        </Field>
        <Field label={t.payments.channel} htmlFor="pay-channel">
          <Select id="pay-channel" value={channel} onChange={(e) => setChannel(e.target.value as Channel)}>
            {channels.map((c) => (
              <option key={c} value={c}>
                {t.payments.channels[c]}
              </option>
            ))}
          </Select>
        </Field>
        {channel !== "cash" && (
          <Field label={t.payments.reference} htmlFor="pay-ref">
            <Input id="pay-ref" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={80} autoComplete="off" />
          </Field>
        )}
        {(mode === "declare" || channel !== "cash") && (
          <Field label={t.payments.proof} htmlFor="pay-proof" hint={t.payments.proofHint}>
            <input
              id="pay-proof"
              type="file"
              accept={ACCEPT}
              capture="environment"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full rounded-control border border-dashed border-line bg-white px-3 py-3 text-sm file:mr-3 file:rounded-control file:border-0 file:bg-green-soft file:px-4 file:py-2 file:font-semibold file:text-green-strong"
            />
          </Field>
        )}
        {error && <Alert tone="error">{error}</Alert>}
        <div className="mt-1 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" busy={busy}>
            {t.payments.submit}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
