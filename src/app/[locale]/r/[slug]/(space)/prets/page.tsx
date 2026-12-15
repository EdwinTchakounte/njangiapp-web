"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Banknote } from "lucide-react";
import { fmt } from "@/i18n";
import { formatDate, useI18n } from "@/i18n/provider";
import { bpToPercent } from "@/lib/bami";
import { formatAmount, paidPercent } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { useOrgBase } from "@/components/org/org-base";
import { LoadError } from "@/components/org/bami/common";
import { LoanBadge, LoanDialog } from "@/components/org/bami/loans";
import { Alert, Button, EmptyState, PageTitle, Progress, Spinner } from "@/components/ui";

/** Prêts de la réunion (ou les siens pour un adhérent) : montant, taux, remboursé, reste, état ; demande d'un prêt. */
export default function LoansPage() {
  const { t, locale } = useI18n();
  const l = t.bami.loans;
  const { orgId, api, readOnly, can, ctx } = useActiveOrg();
  const { href } = useOrgBase();
  const all = can("reports.read_all");
  const list = useLoad(() => api.loans(all ? {} : { membership_id: ctx.my_membership_id ?? undefined }), [api, all], { cacheKey: `loans:${orgId}:${all}` });
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const canRequest = !readOnly && (can("cash.request") || !!ctx.my_membership_id);
  const items = [...(list.data ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <>
      <PageTitle
        title={l.title}
        lead={l.lead}
        actions={
          canRequest && (
            <Button onClick={() => setOpen(true)}>
              <Banknote className="size-5" aria-hidden /> {l.request}
            </Button>
          )
        }
      />
      <div className="space-y-5">
        {notice && <Alert tone="success">{notice}</Alert>}
        {list.error && !list.data && <LoadError error={list.error} />}
        {!list.data ? (
          !list.error && <Spinner label={t.common.loading} />
        ) : items.length === 0 ? (
          <EmptyState icon={Banknote} title={l.empty} text={l.emptyText} />
        ) : (
          <ul className="grid gap-4">
            {items.map((loan) => {
              const due = loan.principal + (loan.interest_mode === "upfront" ? 0 : Math.round((loan.principal * loan.rate_bp * loan.months) / 10_000));
              return (
                <li key={loan.id}>
                  <Link href={href(`/prets/${loan.id}`)} className="group block rounded-card border border-line/90 bg-white p-5 shadow-soft transition hover:border-green/40 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-lg font-bold text-ink">{loan.full_name}</p>
                        <p className="mt-0.5 text-[15px] text-muted">
                          {formatDate(loan.created_at, locale)} · {bpToPercent(loan.rate_bp, locale)} · {fmt(l.monthsShort, { n: loan.months })}{loan.purpose ? ` · ${loan.purpose}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="num font-display text-[22px] font-extrabold text-ink">{formatAmount(loan.principal, locale)}</span>
                        <LoanBadge status={loan.status} />
                      </div>
                    </div>
                    {(loan.status === "DISBURSED" || loan.status === "DEFAULTED" || loan.status === "REPAID") && (
                      <div className="mt-4 space-y-1.5">
                        <div className="flex justify-between text-[15px]">
                          <span>
                            {l.paid} : <b className="num">{formatAmount(loan.paid ?? 0, locale)}</b>
                          </span>
                          <span>
                            {l.remaining} : <b className="num">{formatAmount(loan.remaining ?? 0, locale)}</b>
                          </span>
                        </div>
                        <Progress value={paidPercent(loan.paid ?? 0, due)} tone={loan.status === "DEFAULTED" ? "red" : "green"} />
                      </div>
                    )}
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-semibold text-green-strong">
                      {l.schedule} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <LoanDialog
        open={open}
        onClose={() => setOpen(false)}
        onDone={(loan) => {
          setOpen(false);
          setNotice(loan.guarantor ? `${l.submitted} ${t.bami.guarantees.awaitingConsent}` : l.submitted);
          void list.reload();
        }}
      />
    </>
  );
}
