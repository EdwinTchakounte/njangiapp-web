"use client";

import { use, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CircleDollarSign, Pencil, Power, Wallet } from "lucide-react";
import { fmt, localized } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import type { Fund, Ledger, LedgerEntry } from "@/lib/api/types";
import { formatAmount, todayIso } from "@/lib/format";
import { safeFilename } from "@/lib/download";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { PdfButton } from "@/components/org/bits";
import { DisbursementDialog, EntryNotice, FundDialog, IncomeDialog, MovementRow } from "@/components/org/treasury";
import { Alert, Button, Field, Input, KeyFigure, PageTitle, Spinner, Stat, cx } from "@/components/ui";
import { useAsk } from "@/components/ui/ask";

type Preset = "month" | "year" | "all" | "custom";

function range(p: Preset): { from?: string; to?: string } {
  const now = new Date();
  const iso = (d: Date) => todayIso(d);
  if (p === "month") return { from: iso(new Date(now.getFullYear(), now.getMonth(), 1)), to: iso(now) };
  if (p === "year") return { from: iso(new Date(now.getFullYear(), 0, 1)), to: iso(now) };
  return {};
}

/** Relevé d'une caisse : chaque écriture avec le solde juste après, période au choix, PDF, et les actions d'argent. */
export default function FundLedgerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { orgId, api, can, readOnly } = useActiveOrg();
  const [preset, setPreset] = useState<Preset>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [applied, setApplied] = useState<{ from?: string; to?: string }>({});
  const detail = useLoad(() => api.fund(id), [api, id], { cacheKey: `fund:${orgId}:${id}` });
  const first = useLoad<Ledger>(() => api.ledger(id, applied), [api, id, applied.from, applied.to], { cacheKey: `ledger:${orgId}:${id}:${applied.from ?? ""}:${applied.to ?? ""}` });
  const [more, setMore] = useState<LedgerEntry[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const balances = useLoad(() => api.balances(), [api], { enabled: can("cash.request"), cacheKey: `balances:${orgId}` });
  const members = useLoad(() => api.members(), [api], { enabled: can("cash.request") || can("funds.manage"), cacheKey: `members:${orgId}` });
  const rules = useLoad(() => api.rules(), [api], { enabled: can("cash.request"), cacheKey: `rules:${orgId}` });
  const [dialog, setDialog] = useState<null | "income" | "disb" | "edit">(null);
  const [notice, setNotice] = useState<React.ReactNode>(null);
  const [ask, askDialog] = useAsk();

  useEffect(() => {
    // Nouvelle période : on repart de la première page.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMore([]);
    setCursor(first.data?.next_cursor ?? null);
  }, [first.data]);

  const fund: Fund | null = detail.data?.fund ?? first.data?.fund ?? null;
  const name = fund ? localized(fund, locale) : "";
  const manage = can("funds.manage") && !readOnly;
  const request = can("cash.request") && !readOnly;
  const cap = ((rules.data?.data as { treasury?: { disbursement_cap_without_vote?: number } } | undefined)?.treasury?.disbursement_cap_without_vote) ?? null;
  const items = [...(first.data?.items ?? []), ...more];
  const reloadAll = () => Promise.all([detail.reload(), first.reload(), balances.reload()]);

  const choose = (p: Preset) => {
    setPreset(p);
    if (p !== "custom") setApplied(range(p));
  };

  if (detail.error && !detail.data) return <div className="pt-10"><Alert tone="error">{errorText(detail.error)}</Alert></div>;
  if (!detail.data && !fund) return <div className="pt-10"><Spinner label={t.common.loading} /></div>;
  const d = detail.data;

  return (
    <>
      <PageTitle
        title={name || t.treasury.ledgerTitle}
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
              <Button variant="secondary" onClick={() => setDialog("edit")}>
                <Pencil className="size-5" aria-hidden /> {t.treasury.fundEdit}
              </Button>
            )}
          </>
        }
      />
      <div className="space-y-6">
        {notice}
        {d && (
          <div className="grid gap-4 sm:grid-cols-3">
            <KeyFigure
              label={t.treasury.balance}
              icon={Wallet}
              value={formatAmount(d.balance, locale)}
              hint={d.last_movement_at ? fmt(t.treasury.lastMovement, { date: formatDate(d.last_movement_at, locale) }) : undefined}
            />
            <Stat label={t.treasury.inflows} icon={ArrowDownLeft} tone="green" value={formatAmount(d.inflows, locale, { sign: true })} />
            <Stat label={t.treasury.outflows} icon={ArrowUpRight} tone="red" value={formatAmount(-Math.abs(d.outflows), locale, { sign: true })} />
          </div>
        )}

        <section className="rounded-card border border-line bg-white shadow-soft">
          <div className="flex flex-col gap-4 border-b border-line p-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-wrap gap-2" role="group" aria-label={t.treasury.from}>
              {(
                [
                  ["all", t.treasury.allTime],
                  ["month", t.treasury.thisMonth],
                  ["year", t.treasury.thisYear],
                  ["custom", `${t.treasury.from}…`],
                ] as [Preset, string][]
              ).map(([p, label]) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={preset === p}
                  onClick={() => choose(p)}
                  className={cx("ui-tab inline-flex min-h-12 items-center rounded-control px-4 text-[16px] font-semibold transition", preset === p ? "bg-green-soft text-green-strong ring-1 ring-green/20" : "bg-white text-muted ring-1 ring-line hover:bg-subtle hover:text-ink")}
                >
                  {label}
                </button>
              ))}
            </div>
            {can("reports.read_all") && (
              <PdfButton
                load={() => api.ledgerPdf(id, applied.from, applied.to)}
                filename={safeFilename("releve", fund?.code ?? name, applied.from ?? "debut", applied.to ?? todayIso())}
              />
            )}
          </div>
          {preset === "custom" && (
            <form
              className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-end"
              onSubmit={(e) => {
                e.preventDefault();
                setApplied({ from: from || undefined, to: to || undefined });
              }}
            >
              <Field label={t.treasury.from} htmlFor="l-from">
                <Input id="l-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </Field>
              <Field label={t.treasury.to} htmlFor="l-to">
                <Input id="l-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </Field>
              <Button type="submit">{t.treasury.apply}</Button>
            </form>
          )}

          {first.data && (first.data.opening != null || first.data.closing != null) && (applied.from || applied.to) && (
            <div className="grid gap-3 border-b border-line px-5 py-4 text-[16.5px] sm:grid-cols-2">
              <p>
                {t.treasury.opening} : <strong className="num">{formatAmount(first.data.opening ?? 0, locale)}</strong>
              </p>
              <p className="sm:text-right">
                {t.treasury.closing} : <strong className="num">{formatAmount(first.data.closing ?? 0, locale)}</strong>
              </p>
            </div>
          )}

          {first.error && !first.data ? (
            <div className="p-5">
              <Alert tone="error">{errorText(first.error)}</Alert>
            </div>
          ) : !first.data ? (
            <div className="p-5">
              <Spinner label={t.common.loading} />
            </div>
          ) : items.length === 0 ? (
            <p className="p-6 text-[17px] text-muted">{t.treasury.ledgerEmpty}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table min-w-[760px]">
                <thead>
                  <tr>
                    <th scope="col">{t.treasury.colDate}</th>
                    <th scope="col">{t.treasury.colLabel}</th>
                    <th scope="col">{t.treasury.colMember}</th>
                    <th scope="col" className="!text-right">
                      {t.treasury.colAmount}
                    </th>
                    <th scope="col" className="!text-right">
                      {t.treasury.colBalance}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((e) => (
                    <MovementRow key={e.id} e={e} showFund={false} showBalance />
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {cursor && (
            <div className="border-t border-line p-4 text-center">
              <Button
                variant="secondary"
                busy={loadingMore}
                onClick={async () => {
                  setLoadingMore(true);
                  try {
                    const page = await api.ledger(id, { ...applied, cursor });
                    setMore((m) => [...m, ...page.items]);
                    setCursor(page.next_cursor);
                  } finally {
                    setLoadingMore(false);
                  }
                }}
              >
                {t.common.loadMore}
              </Button>
            </div>
          )}
        </section>

        {manage && fund && (
          <div className="flex justify-end">
            <Button
              variant="ghost"
              onClick={async () => {
                const activate = fund.active === false;
                if (!(await ask({ title: activate ? t.treasury.fundActivate : t.treasury.fundDeactivate, confirmLabel: t.common.confirm, danger: !activate }))) return;
                try {
                  await api.updateFund(fund.id, { active: activate });
                  setNotice(<Alert tone="success">{activate ? t.treasury.fundSaved : t.treasury.fundDeactivated}</Alert>);
                  await reloadAll();
                } catch (e) {
                  setNotice(<Alert tone="error">{errorText(e)}</Alert>);
                }
              }}
            >
              <Power className="size-5" aria-hidden /> {fund.active === false ? t.treasury.fundActivate : t.treasury.fundDeactivate}
            </Button>
          </div>
        )}
      </div>

      {fund && (
        <>
          <FundDialog
            open={dialog === "edit"}
            fund={fund}
            onClose={() => setDialog(null)}
            onDone={() => {
              setDialog(null);
              setNotice(<Alert tone="success">{t.treasury.fundSaved}</Alert>);
              void reloadAll();
            }}
          />
          <IncomeDialog
            open={dialog === "income"}
            onClose={() => setDialog(null)}
            funds={[fund]}
            fundId={fund.id}
            members={members.data ?? []}
            onDone={async (r) => {
              setDialog(null);
              const [fresh] = await reloadAll();
              setNotice(<EntryNotice fundId={r.fundId} fundName={r.fundName} amount={r.amount} balance={fresh?.balance} />);
            }}
          />
          <DisbursementDialog
            open={dialog === "disb"}
            onClose={() => setDialog(null)}
            balances={(balances.data?.funds ?? []).filter((b) => b.fund_id === fund.id)}
            members={members.data ?? []}
            cap={cap}
            fundId={fund.id}
            onDone={() => {
              setDialog(null);
              setNotice(<Alert tone="success">{t.treasury.disbRequested}</Alert>);
            }}
          />
        </>
      )}
      {askDialog}
    </>
  );
}
