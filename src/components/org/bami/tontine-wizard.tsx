"use client";

import { useMemo, useState, type FormEvent } from "react";
import { fmt } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import { AUCTION_PROCEEDS, DEFAULT_TONTINE_SETTINGS, GUARANTOR_RULES, TONTINE_ORDERS, WITHDRAWAL_REFUNDS, type Tontine, type TontineSettings } from "@/lib/api/types";
import { bpToPercent } from "@/lib/bami";
import { parseAmount } from "@/lib/format";
import { useActiveOrg } from "@/components/org/org-context";
import { AmountInput } from "@/components/org/treasury";
import { Alert, Button, Field, Input, Modal, Spinner, cx } from "@/components/ui";
import { CheckRow, ChoiceCards, useDirectory } from "./common";

type Row = { names: number; half: boolean };

/**
 * Assistant « Créer une tontine », en quatre étapes courtes : la tontine (nom, mise, demi-noms), l'ordre de passage et
 * l'enchère, les garanties et retenues, puis les noms de départ. Chaque réglage porte son explication et sa valeur
 * par défaut ; le serveur valide l'ensemble.
 */
export function TontineWizard({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (t: Tontine) => void }) {
  const { t, locale } = useI18n();
  const w = t.bami.tontines.wizard;
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const members = useDirectory(open);
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [stake, setStake] = useState("");
  const [s, setS] = useState<TontineSettings>(DEFAULT_TONTINE_SETTINGS);
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const total = 4;
  const set = <K extends keyof TontineSettings>(k: K, v: TontineSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  const setAuction = (patch: Partial<TontineSettings["auction"]>) => setS((x) => ({ ...x, auction: { ...x.auction, ...patch } }));
  const row = (id: string): Row => rows[id] ?? { names: 1, half: false };
  const turns = useMemo(
    // Un demi-nom s'ajoute aux noms entiers du membre et compte pour un demi-tour.
    () => members.reduce((a, m) => a + row(m.id).names + (s.half_names && row(m.id).half ? 0.5 : 0), 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [members, rows, s.half_names],
  );

  const reset = () => {
    setStep(0);
    setName("");
    setStake("");
    setS(DEFAULT_TONTINE_SETTINGS);
    setRows({});
    setError(null);
  };
  const close = () => {
    reset();
    onClose();
  };

  const oddStake = s.half_names && (parseAmount(stake) ?? 0) % 2 === 1;
  const canNext = step === 0 ? !!name.trim() && (parseAmount(stake) ?? 0) > 0 && !oddStake : true;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (step < total - 1) {
      if (canNext) setStep(step + 1);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await api.createTontine({
        name: name.trim(),
        stake: parseAmount(stake) ?? 0,
        settings: { ...s, auction: { ...s.auction, enabled: s.order === "auction" || s.auction.enabled } },
        members: members
          .map((m) => ({ membership_id: m.id, names: row(m.id).names, half: s.half_names && row(m.id).half }))
          .filter((x) => x.names > 0 || x.half),
      });
      reset();
      onCreated(created);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title={w.title}>
      <form onSubmit={submit} className="space-y-5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted">{fmt(w.step, { n: step + 1, total })}</p>
          <p className="mt-1 font-display text-lg font-bold text-ink">{w.stepNames[step]}</p>
          <div className="mt-3 flex gap-1.5" aria-hidden>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={cx("h-1.5 flex-1 rounded-full", i <= step ? "bg-green" : "bg-line")} />
            ))}
          </div>
        </div>

        {step === 0 && (
          <div className="space-y-4">
            <Field label={w.name} hint={w.nameHint} htmlFor="tw-name">
              <Input id="tw-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={w.namePlaceholder} required autoFocus />
            </Field>
            <Field label={w.stake} hint={w.stakeHint} htmlFor="tw-stake">
              <AmountInput id="tw-stake" value={stake} onChange={setStake} required />
            </Field>
            <CheckRow id="tw-half" label={w.halfNames} hint={w.halfNamesHint} checked={s.half_names} onChange={(v) => set("half_names", v)} />
            {oddStake && <Alert tone="warning">{w.oddStake}</Alert>}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-ink">{t.bami.tontines.order}</legend>
              <ChoiceCards
                name="tw-order"
                value={s.order}
                onChange={(v) => set("order", v)}
                options={TONTINE_ORDERS.map((o) => ({ id: o, label: t.bami.tontines.orders[o], hint: t.bami.tontines.ordersHint[o] }))}
              />
            </fieldset>
            <Field label={w.beneficiaries} hint={w.beneficiariesHint} htmlFor="tw-benef">
              <Input id="tw-benef" type="number" min={1} max={20} value={s.beneficiaries_per_session} onChange={(e) => set("beneficiaries_per_session", Math.max(1, Number(e.target.value) || 1))} className="max-w-32" />
            </Field>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-ink">{w.lotMode}</legend>
              <ChoiceCards name="tw-lot" value={s.lot_mode} onChange={(v) => set("lot_mode", v)} options={(["actual", "theoretical"] as const).map((m) => ({ id: m, label: w.lotModes[m] }))} />
            </fieldset>
            {s.order !== "auction" && <CheckRow id="tw-auc" label={w.auctionEnabled} hint={w.auctionHint} checked={s.auction.enabled} onChange={(v) => setAuction({ enabled: v })} />}
            {(s.order === "auction" || s.auction.enabled) && (
              <div className="space-y-4 rounded-control border border-line bg-white p-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={w.minBid} htmlFor="tw-min">
                    <AmountInput id="tw-min" value={String(s.auction.min_bid || "")} onChange={(v) => setAuction({ min_bid: parseAmount(v) ?? 0 })} />
                  </Field>
                  <Field label={w.increment} htmlFor="tw-inc">
                    <AmountInput id="tw-inc" value={String(s.auction.increment || "")} onChange={(v) => setAuction({ increment: parseAmount(v) ?? 0 })} />
                  </Field>
                </div>
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold text-ink">{w.proceeds}</legend>
                  <ChoiceCards name="tw-proc" value={s.auction.proceeds} onChange={(v) => setAuction({ proceeds: v })} options={AUCTION_PROCEEDS.map((p) => ({ id: p, label: t.bami.tontines.proceeds[p] }))} />
                </fieldset>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-ink">{w.guarantor}</legend>
              <ChoiceCards name="tw-guar" value={s.guarantor} onChange={(v) => set("guarantor", v)} options={GUARANTOR_RULES.map((g) => ({ id: g, label: t.bami.tontines.guarantorRules[g] }))} />
            </fieldset>
            {s.guarantor !== "none" && (
              <CheckRow id="tw-guar-eaten" label={w.guarantorMustNotHaveEaten} checked={s.guarantor_must_not_have_eaten} onChange={(v) => set("guarantor_must_not_have_eaten", v)} />
            )}
            <fieldset>
              <legend className="mb-1 text-sm font-semibold text-ink">{t.bami.tontines.withdrawalRefund}</legend>
              <p className="mb-2 text-sm text-muted">{t.bami.tontines.withdrawalRefundHint}</p>
              <ChoiceCards
                name="tw-refund"
                value={s.withdrawal_refund ?? "next_collection"}
                onChange={(v) => set("withdrawal_refund", v)}
                options={WITHDRAWAL_REFUNDS.map((m) => ({ id: m, label: t.bami.tontines.withdrawalRefunds[m], hint: t.bami.tontines.withdrawalRefundsHint[m] }))}
              />
            </fieldset>
            <Field label={w.discount} hint={w.discountHint} htmlFor="tw-disc">
              <div className="flex items-center gap-3">
                <Input id="tw-disc" type="number" min={0} max={2000} value={s.early_discount_bp_per_remaining_turn} onChange={(e) => set("early_discount_bp_per_remaining_turn", Math.max(0, Number(e.target.value) || 0))} className="max-w-32" />
                {s.early_discount_bp_per_remaining_turn > 0 && <span className="text-[15px] font-semibold text-green-strong">{bpToPercent(s.early_discount_bp_per_remaining_turn, locale)}</span>}
              </div>
            </Field>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <p className="text-[15px] text-muted">{w.membersHint}</p>
            {/* Une réunion a toujours au moins un membre actif : une liste vide est l'annuaire en cours de chargement. */}
            {members.length === 0 && <Spinner label={t.common.loading} />}
            <ul className="max-h-[44vh] divide-y divide-line overflow-y-auto rounded-control border border-line bg-white">
              {members.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <span className="text-[16px] font-semibold text-ink">{m.full_name}</span>
                  <span className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-sm text-muted">
                      {w.namesCount}
                      <Input
                        type="number"
                        min={0}
                        max={10}
                        value={row(m.id).names}
                        onChange={(e) => setRows((r) => ({ ...r, [m.id]: { ...row(m.id), names: Math.max(0, Math.min(10, Number(e.target.value) || 0)) } }))}
                        className="w-20 text-center"
                        aria-label={`${w.namesCount} · ${m.full_name}`}
                      />
                    </label>
                    {s.half_names && (
                      <CheckRow id={`tw-h-${m.id}`} label={w.half} checked={row(m.id).half} onChange={(v) => setRows((r) => ({ ...r, [m.id]: { ...row(m.id), half: v } }))} />
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <p className="font-display text-[17px] font-bold text-ink">{fmt(w.totalTurns, { n: turns.toLocaleString(locale === "fr" ? "fr-FR" : "en-GB") })}</p>
          </div>
        )}

        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button type="button" variant="secondary" onClick={() => (step === 0 ? close() : setStep(step - 1))}>
            {step === 0 ? t.common.cancel : w.previous}
          </Button>
          <Button type="submit" busy={busy} disabled={!canNext || (step === total - 1 && members.length === 0)}>
            {step < total - 1 ? w.next : w.submit}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
