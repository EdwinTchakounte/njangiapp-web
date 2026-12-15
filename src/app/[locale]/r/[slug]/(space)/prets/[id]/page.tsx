"use client";

import { use, useState } from "react";
import { fmt } from "@/i18n";
import { formatDate, useI18n } from "@/i18n/provider";
import { bpToPercent, loanInstallments } from "@/lib/bami";
import { formatAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { useOrgBase } from "@/components/org/org-base";
import { ConfirmDialog, LoadError } from "@/components/org/bami/common";
import { LoanBadge, ScheduleTable } from "@/components/org/bami/loans";
import { Alert, Button, Card, PageTitle, Spinner, Stat } from "@/components/ui";

/** Fiche d'un prêt : montants, taux, avaliseur, échéancier (payé / reste), refus par un approbateur. */
export default function LoanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, locale } = useI18n();
  const l = t.bami.loans;
  const { orgId, api, can, readOnly } = useActiveOrg();
  const { href } = useOrgBase();
  const loan = useLoad(() => api.loan(id), [api, id], { cacheKey: `loan:${orgId}:${id}` });
  const [rejecting, setRejecting] = useState(false);

  if (loan.error && !loan.data) return <div className="pt-8"><LoadError error={loan.error} /></div>;
  if (!loan.data) return <Spinner label={t.common.loading} />;
  const x = loan.data;
  const name = x.full_name ?? "—";

  return (
    <>
      <PageTitle
        title={fmt(l.detail, { name })}
        crumbs={[{ label: l.title, href: href("/prets") }, { label: name }]}
        lead={`${formatDate(x.created_at, locale)}${x.purpose ? ` · ${x.purpose}` : ""}`}
        actions={
          <>
            <LoanBadge status={x.status} />
            {x.status === "REQUESTED" && can("cash.approve") && !readOnly && (
              <Button variant="secondary" onClick={() => setRejecting(true)}>
                {l.reject}
              </Button>
            )}
          </>
        }
      />
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label={l.principal} value={formatAmount(x.principal, locale)} />
          <Stat label={l.rate} value={bpToPercent(x.rate_bp, locale)} hint={l.modes[x.interest_mode]} />
          <Stat label={l.paid} value={formatAmount(x.paid ?? 0, locale)} tone="green" />
          <Stat label={l.remaining} value={formatAmount(x.remaining ?? 0, locale)} tone={x.status === "DEFAULTED" ? "red" : "orange"} />
        </div>
        {x.status === "REQUESTED" && <Alert tone="info">{l.awaitingApproval}</Alert>}
        {x.guarantor && (
          <Alert tone="info">
            {l.guarantor} : <b>{x.guarantor.full_name}</b>
          </Alert>
        )}
        <Card>
          <h2 className="mb-3 font-display text-lg font-bold text-ink">{l.schedule}</h2>
          {x.schedule && x.schedule.length > 0 ? <ScheduleTable rows={loanInstallments(x.schedule)} /> : <p className="text-[16px] text-muted">{l.statuses[x.status]}</p>}
        </Card>
      </div>
      <ConfirmDialog
        open={rejecting}
        title={l.rejectTitle}
        text={fmt(l.detail, { name })}
        confirmLabel={l.reject}
        danger
        reason={{ label: t.bami.common.reason, required: true }}
        onClose={() => setRejecting(false)}
        onConfirm={async (reason) => {
          await api.rejectLoan(x.id, reason);
          void loan.reload();
        }}
      />
    </>
  );
}
