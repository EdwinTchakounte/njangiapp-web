"use client";

/** Champs et lignes communs de la trésorerie : montant, pièce jointe, ligne d'écriture, avis d'écriture. */
import Link from "next/link";
import { type ReactNode } from "react";
import { ArrowRight, CheckCircle2, Paperclip } from "lucide-react";
import { fmt, localized } from "@/i18n";
import { formatDate, useI18n } from "@/i18n/provider";
import { type LedgerEntry } from "@/lib/api/types";
import { formatAmount, parseAmount } from "@/lib/format";
import { useOrgBase } from "../org-base";
import { Field, IconBubble, Input, cx } from "@/components/ui";

export const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

/** Ligne d'un mouvement : montant signé en couleur (vert : entrée, brique : sortie), jamais la couleur seule. */
export function MovementRow({ e, showFund = true, showBalance = false }: { e: LedgerEntry; showFund?: boolean; showBalance?: boolean }) {
  const { locale, t } = useI18n();
  const fundName = e.fund ? localized({ name_fr: e.fund.name_fr ?? undefined, name_en: e.fund.name_en ?? undefined }, locale) : localized({ name_fr: e.fund_name_fr ?? undefined, name_en: e.fund_name_en ?? undefined }, locale);
  const inflow = e.amount >= 0;
  return (
    <tr>
      <td className="num whitespace-nowrap">{formatDate(e.occurred_at, locale)}</td>
      {showFund && <td className="font-semibold text-ink">{fundName || "—"}</td>}
      <td>
        <span className="block font-medium text-ink">{e.label}</span>
        <span className="text-[15px] text-muted">
          {e.source?.type ? (t.treasury.sources[e.source.type] ?? e.source.type) : (t.treasury.sources[e.kind] ?? "")}
          {e.session ? ` · ${fmt(t.sessions.number, { n: e.session.number })}` : ""}
        </span>
      </td>
      <td>{e.member?.full_name ?? "—"}</td>
      <td className={cx("num text-right font-bold", inflow ? "text-green-strong" : "text-red-ink")}>{formatAmount(e.amount, locale, { sign: true })}</td>
      {showBalance && <td className="num text-right font-semibold text-ink">{e.balance_after != null ? formatAmount(e.balance_after, locale) : "—"}</td>}
    </tr>
  );
}

/** Avis « écriture enregistrée » après une action d'argent. */
export function EntryNotice({ fundId, fundName, amount, balance, extra }: { fundId: string; fundName: string; amount: number; balance?: number | null; extra?: ReactNode }) {
  const { locale, t } = useI18n();
  const { href } = useOrgBase();
  return (
    <div role="status" className="flex flex-col gap-3 rounded-card border border-green/25 bg-green-soft px-5 py-4 text-[16.5px] text-green-strong sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-2.5">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden />
        <span>
          {fmt(t.treasury.entryProduced, { fund: fundName, amount: formatAmount(amount, locale, { sign: true }) })}
          {balance != null && <> {fmt(t.treasury.entryBalance, { amount: formatAmount(balance, locale) })}</>}
          {extra}
        </span>
      </p>
      <Link href={href(`/caisses/${fundId}`)} className="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-control bg-white px-4 font-semibold text-green-strong hover:bg-white">
        {t.treasury.seeLedger} <ArrowRight className="size-[18px]" aria-hidden />
      </Link>
    </div>
  );
}

/** Champ de montant en FCFA : chiffres seulement, regroupés par milliers à l'affichage. */
export function AmountInput({ id, value, onChange, required }: { id: string; value: string; onChange: (v: string) => void; required?: boolean }) {
  const { locale } = useI18n();
  const n = parseAmount(value);
  return (
    <div className="relative">
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        required={required}
        value={n === null ? value.replace(/[^\d]/g, "") : formatAmount(n, locale, { currency: false })}
        onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ""))}
        className="num pr-16 text-[19px] font-semibold"
      />
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[16px] font-semibold text-muted">FCFA</span>
    </div>
  );
}

export function FileField({ id, label, file, onChange }: { id: string; label: string; file: File | null; onChange: (f: File | null) => void }) {
  return (
    <Field label={label} htmlFor={id}>
      <label
        htmlFor={id}
        className="flex min-h-14 cursor-pointer items-center gap-3 rounded-control border border-dashed border-line bg-white px-4 text-[16px] text-ink hover:border-green/40"
      >
        <IconBubble icon={Paperclip} tone="gold" size="sm" />
        <span className="truncate">{file ? file.name : "JPEG, PNG, WEBP, PDF · 10 Mo"}</span>
      </label>
      <input id={id} type="file" accept={ACCEPT} className="sr-only" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
    </Field>
  );
}
