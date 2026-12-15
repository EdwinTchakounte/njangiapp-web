"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, HandCoins } from "lucide-react";
import { fmt } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import type { SessionDetail } from "@/lib/api/types";
import { formatAmount, parseAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "./org-context";
import { useOrgBase } from "./org-base";
import { AmountInput } from "./treasury";
import { Alert, Badge, Button, Field, Select, Spinner } from "@/components/ui";

const TONE: Record<string, "gold" | "blue" | "green" | "red" | "neutral"> = { REQUESTED: "gold", APPROVED: "blue", PAID: "green", REJECTED: "red", CANCELLED: "neutral" };

/**
 * Lot de la séance (« bouffer ») : collecté pour la tontine, montant proposé, bénéficiaires désignés, et préparation de
 * la remise. La remise est une sortie de la caisse tontine : elle suit les approbations puis le paiement (Sorties).
 */
export function SessionLot({ session }: { session: SessionDetail }) {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { orgId, api, can, readOnly } = useActiveOrg();
  const { href } = useOrgBase();
  const lot = useLoad(() => api.sessionLot(session.id), [api, session.id], { cacheKey: `lot:${orgId}:${session.id}` });
  const canPay = can("cash.request") && !readOnly;
  const rotation = useLoad(() => api.rotation(), [api], { enabled: canPay, cacheKey: `rotation:${orgId}` });
  const [member, setMember] = useState("");
  const [amount, setAmount] = useState("");
  const [auction, setAuction] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Montant proposé par le serveur (lot réel ou théorique selon les règles), modifiable.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (lot.data && !amount) setAmount(String(lot.data.suggested_amount ?? ""));
  }, [lot.data, amount]);

  if (lot.error && !lot.data) return <Alert tone="error">{errorText(lot.error)}</Alert>;
  if (!lot.data) return <Spinner label={t.common.loading} />;
  const l = lot.data;
  const max = l.beneficiaries_per_session ?? 1;
  const full = l.beneficiaries.filter((b) => b.status !== "REJECTED" && b.status !== "CANCELLED").length >= max;
  const waiting = (rotation.data ?? []).filter((r) => !r.has_received);
  const received = (rotation.data ?? []).filter((r) => r.has_received);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = parseAmount(amount);
    if (!member) return setError(t.treasury.lotPick);
    if (!n || n <= 0) return setError(t.errors.amount_invalid);
    setBusy(true);
    setError(null);
    try {
      await api.payout(session.id, { membership_id: member, amount: n, auction_amount: parseAmount(auction) ?? undefined });
      setDone(true);
      setMember("");
      await Promise.all([lot.reload(), rotation.reload()]);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-card border border-line bg-white p-6 shadow-soft">
      <h2 className="font-display text-[21px] font-bold text-ink">{t.treasury.lotTitle}</h2>
      <p className="mt-1.5 max-w-3xl text-[16.5px] leading-relaxed text-muted">{t.treasury.lotLead}</p>

      <dl className="mt-5 grid gap-4 sm:grid-cols-3">
        {(
          [
            [t.treasury.lotCollected, l.collected],
            [t.treasury.lotTheoretical, l.theoretical],
            [t.treasury.lotSuggested, l.suggested_amount],
          ] as [string, number][]
        ).map(([label, v], i) => (
          <div key={label} className={i === 2 ? "relative overflow-hidden rounded-card border border-green/20 bg-green-soft p-4" : "rounded-card border border-line bg-white p-4"}>
            <dt className="text-[15.5px] font-semibold text-muted">{label}</dt>
            <dd className={i === 2 ? "num mt-1 font-display text-[28px] font-extrabold text-green-strong" : "num mt-1 font-display text-[26px] font-extrabold text-ink"}>{formatAmount(v, locale)}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mt-7 text-[18px] font-bold text-ink">{t.treasury.lotBeneficiaries}</h3>
      {l.beneficiaries.length === 0 ? (
        <p className="mt-2 text-[16.5px] text-muted">{t.treasury.lotNone}</p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-card border border-line">
          {l.beneficiaries.map((b) => (
            <li key={b.membership_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
              <span className="text-[17px] font-semibold text-ink">{b.full_name}</span>
              <span className="flex items-center gap-3">
                <span className="num text-[18px] font-bold">{formatAmount(b.amount, locale)}</span>
                {b.status && <Badge tone={TONE[b.status] ?? "neutral"}>{t.treasury.disbStatuses[b.status] ?? b.status}</Badge>}
              </span>
            </li>
          ))}
        </ul>
      )}

      {done && (
        <div className="mt-5">
          <Alert tone="success">
            {t.treasury.lotCreated}{" "}
            <Link href={href("/sorties")} className="inline-flex items-center gap-1 font-semibold underline">
              {t.treasury.disbTitle} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Alert>
        </div>
      )}

      {canPay &&
        (full ? (
          <p className="mt-5 text-[16.5px] font-medium text-muted">{t.treasury.lotFull}</p>
        ) : (
          <form onSubmit={submit} className="mt-6 grid gap-5 rounded-card border border-line bg-white p-5 md:grid-cols-3">
            <Field label={t.treasury.lotChoose} htmlFor="lot-member">
              <Select id="lot-member" value={member} onChange={(e) => setMember(e.target.value)} required>
                <option value="">{t.treasury.lotPick}</option>
                {waiting.map((r) => (
                  <option key={r.membership_id} value={r.membership_id}>
                    {r.full_name}
                  </option>
                ))}
                {received.map((r) => (
                  <option key={r.membership_id} value={r.membership_id} disabled>
                    {r.full_name} ({t.treasury.alreadyReceived})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.treasury.lotAmount} htmlFor="lot-amount">
              <AmountInput id="lot-amount" value={amount} onChange={setAmount} required />
            </Field>
            <Field label={t.treasury.lotAuction} htmlFor="lot-auction" hint={t.treasury.lotAuctionHint}>
              <AmountInput id="lot-auction" value={auction} onChange={setAuction} />
            </Field>
            {error && (
              <div className="md:col-span-3">
                <Alert tone="error">{error}</Alert>
              </div>
            )}
            <div className="md:col-span-3">
              <Button type="submit" busy={busy}>
                <HandCoins className="size-5" aria-hidden /> {t.treasury.lotCreate}
              </Button>
              {parseAmount(auction) ? (
                <p className="mt-2 text-[15.5px] text-muted">
                  {fmt(t.treasury.entryProduced, {
                    fund: t.funds.kinds.tontine,
                    amount: formatAmount(-((parseAmount(amount) ?? 0) - (parseAmount(auction) ?? 0)), locale, { sign: true }),
                  })}
                </p>
              ) : null}
            </div>
          </form>
        ))}
    </section>
  );
}
