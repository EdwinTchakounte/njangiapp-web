"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Banknote, CircleDollarSign, Landmark, Pencil, PiggyBank, Plus, Smartphone, Wallet, type LucideIcon } from "lucide-react";
import type { Tone } from "@/components/ui/tone";
import { fmt, localized } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import type { Fund } from "@/lib/api/types";
import { formatAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { useOrgBase } from "@/components/org/org-base";
import { DisbursementDialog, EntryNotice, FundDialog, IncomeDialog } from "@/components/org/treasury";
import { Alert, Badge, Button, EmptyState, IconBubble, KeyFigure, PageTitle, Stat, buttonClass, cx } from "@/components/ui";
import { fundKind } from "@/components/org/fund-kind";


/** Caisses : soldes (rafraîchis toutes les 30 s quand la page est visible), création, revenus et sorties. */
export default function FundsPage() {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { orgId, api, can, readOnly } = useActiveOrg();
  const { href } = useOrgBase();
  const balances = useLoad(() => api.balances(), [api], { pollMs: 30_000, cacheKey: `balances:${orgId}` });
  const funds = useLoad(() => api.funds(), [api], { cacheKey: `funds:${orgId}` });
  const members = useLoad(() => api.members(), [api], { enabled: can("cash.request") || can("funds.manage"), cacheKey: `members:${orgId}` });
  const rules = useLoad(() => api.rules(), [api], { enabled: can("cash.request"), cacheKey: `rules:${orgId}` });
  const [dialog, setDialog] = useState<null | "new" | "income" | "disb" | Fund>(null);
  const [notice, setNotice] = useState<React.ReactNode>(null);
  const byFund = new Map((balances.data?.funds ?? []).map((b) => [b.fund_id, b.balance]));
  const manage = can("funds.manage") && !readOnly;
  const request = can("cash.request") && !readOnly;
  const cap = ((rules.data?.data as { treasury?: { disbursement_cap_without_vote?: number } } | undefined)?.treasury?.disbursement_cap_without_vote) ?? null;
  const refresh = () => Promise.all([balances.reload(), funds.reload()]);
  const sorted = [...(funds.data ?? [])].sort((a, b) => Number(b.active !== false) - Number(a.active !== false) || (a.sort_order ?? 0) - (b.sort_order ?? 0));

  return (
    <>
      <PageTitle
        photo="marche"
        title={t.funds.title}
        lead={t.treasury.ledgerLead}
        actions={
          <>
            {manage && (
              <Button variant="secondary" onClick={() => setDialog("income")}>
                <CircleDollarSign className="size-5" aria-hidden /> {t.treasury.incomeNew}
              </Button>
            )}
            {request && (
              <Button variant="secondary" onClick={() => setDialog("disb")}>
                <Wallet className="size-5" aria-hidden /> {t.treasury.disbNew}
              </Button>
            )}
            {manage && (
              <Button onClick={() => setDialog("new")}>
                <Plus className="size-5" aria-hidden /> {t.treasury.fundNew}
              </Button>
            )}
          </>
        }
      />
      <div className="space-y-6">
        {notice}
        {balances.error && !balances.data ? <Alert tone="warning">{errorText(balances.error)}</Alert> : null}

        {balances.data && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KeyFigure label={t.dash.totalAll} icon={Wallet} value={formatAmount(balances.data.total, locale)} />
            {(
              [
                [t.dash.cash, balances.data.cash_on_hand, Banknote, "teal"],
                [t.dash.bank, balances.data.banked, Landmark, "teal"],
                [t.dash.mobile, balances.data.electronic, Smartphone, "blue"],
              ] as [string, number | undefined, LucideIcon, Tone][]
            )
              .filter(([, v]) => v != null)
              .map(([label, v, icon, tone]) => (
                <Stat key={label} label={label} icon={icon} tone={tone} value={formatAmount(v ?? 0, locale)} />
              ))}
          </div>
        )}

        {funds.error && !funds.data ? <Alert tone="error">{errorText(funds.error)}</Alert> : null}
        {!funds.data ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-52 rounded-card" aria-hidden />
            ))}
          </div>
        ) : funds.data.length === 0 ? (
          <EmptyState icon={PiggyBank} title={t.funds.empty} />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {sorted.map((f) => {
              const balance = byFund.get(f.id);
              const inactive = f.active === false;
              return (
                <li key={f.id} className={cx("flex flex-col rounded-card border border-line bg-white p-5 shadow-soft", inactive && "opacity-70")}>
                  <div className="flex items-start gap-3">
                    <IconBubble icon={fundKind(f.kind).icon} tone={fundKind(f.kind).tone} size="md" />
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-[20px] font-bold leading-tight text-ink">{localized(f, locale)}</h2>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-[15.5px] text-muted">
                        {(t.funds.kinds[f.kind] ?? f.kind) !== localized(f, locale) && <span>{t.funds.kinds[f.kind] ?? f.kind}</span>}
                        {inactive ? <Badge>{t.treasury.fundInactive}</Badge> : f.mandatory ? <Badge tone="orange">{t.funds.mandatory}</Badge> : null}
                      </p>
                    </div>
                  </div>
                  <p className="mt-5 text-[15px] font-semibold text-muted">{t.treasury.balance}</p>
                  <p className="num font-display text-[30px] font-extrabold leading-tight text-ink">{balance != null ? formatAmount(balance, locale) : "—"}</p>
                  <p className="mt-2 text-[16px] text-muted">
                    {f.amount ? fmt(t.treasury.fixed, { amount: formatAmount(f.amount, locale) }) : t.treasury.free}
                    {f.min_amount ? ` · ${t.funds.minAmount} ${formatAmount(f.min_amount, locale)}` : ""}
                  </p>
                  <div className="mt-auto flex flex-col gap-2 pt-5">
                    <Link href={href(`/caisses/${f.id}`)} className={buttonClass("primary")}>
                      {t.treasury.openLedger} <ArrowRight className="size-[18px]" aria-hidden />
                    </Link>
                    {manage && (
                      <Button variant="secondary" onClick={() => setDialog(f)} aria-label={`${t.treasury.fundEdit} : ${localized(f, locale)}`}>
                        <Pencil className="size-[18px]" aria-hidden /> {t.treasury.fundEdit}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <FundDialog
        open={dialog === "new" || (typeof dialog === "object" && dialog !== null)}
        fund={typeof dialog === "object" ? dialog : null}
        onClose={() => setDialog(null)}
        onDone={(f, created) => {
          setDialog(null);
          setNotice(<Alert tone="success">{created ? fmt(t.treasury.fundCreated, { name: localized(f, locale) }) : t.treasury.fundSaved}</Alert>);
          void refresh();
        }}
      />
      <IncomeDialog
        open={dialog === "income"}
        onClose={() => setDialog(null)}
        funds={(funds.data ?? []).filter((f) => f.active !== false)}
        members={members.data ?? []}
        onDone={async (r) => {
          setDialog(null);
          const [b] = await refresh();
          const after = b?.funds.find((x) => x.fund_id === r.fundId)?.balance;
          setNotice(<EntryNotice fundId={r.fundId} fundName={r.fundName} amount={r.amount} balance={after} />);
        }}
      />
      <DisbursementDialog
        open={dialog === "disb"}
        onClose={() => setDialog(null)}
        balances={balances.data?.funds ?? []}
        members={members.data ?? []}
        cap={cap}
        onDone={() => {
          setDialog(null);
          setNotice(
            <Alert tone="success">
              {t.treasury.disbRequested}{" "}
              <Link href={href("/sorties")} className="font-semibold underline">
                {t.treasury.disbTitle}
              </Link>
            </Alert>,
          );
        }}
      />
    </>
  );
}
