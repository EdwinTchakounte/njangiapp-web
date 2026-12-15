"use client";

import { useState } from "react";
import { Gavel, HandCoins, Hourglass, PiggyBank, Smartphone } from "lucide-react";
import { useErrorText, useI18n } from "@/i18n/provider";
import { formatAmount } from "@/lib/format";
import { safeFilename } from "@/lib/download";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { PdfButton } from "@/components/org/bits";
import { PaymentDialog } from "@/components/org/payment-dialog";
import { StatementSheet } from "@/components/org/report-sheets";
import { Alert, Button, PageTitle, Spinner, Stat } from "@/components/ui";
import { MyGuarantees, PendingGuarantees } from "@/components/org/bami/my-guarantees";
import { useSession } from "@/lib/session";

export default function MySpacePage() {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { me } = useSession();
  const { api, ctx, readOnly } = useActiveOrg();
  const mid = ctx.my_membership_id ?? null;
  const { data, error, loading, reload } = useLoad(() => api.statement(mid as string), [api, mid], { enabled: !!mid });
  const [declaring, setDeclaring] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!mid) return <Alert>{t.mySpace.noMembership}</Alert>;
  return (
    <>
      <PageTitle
        photo="vendeuses"
        title={t.mySpace.title}
        lead={t.mySpace.lead}
        actions={
          !readOnly && (
            <Button onClick={() => setDeclaring(true)}>
              <Smartphone className="size-4" aria-hidden /> {t.mySpace.declare}
            </Button>
          )
        }
      />
      <div className="space-y-5">
        {notice && <Alert tone="success">{notice}</Alert>}
        {mid && (
          <div id="avals" className="scroll-mt-24">
            <PendingGuarantees membershipId={mid} />
          </div>
        )}
        {error ? <Alert tone="error">{errorText(error)}</Alert> : null}
        {loading && !data ? (
          <Spinner label={t.common.loading} />
        ) : (
          data && (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat icon={Hourglass} label={t.statement.remaining} value={formatAmount(data.totals.remaining, locale)} tone={data.totals.remaining > 0 ? "orange" : "green"} />
                <Stat icon={HandCoins} label={t.statement.paid} value={formatAmount(data.totals.paid, locale)} tone="green" />
                <Stat icon={Gavel} label={t.statement.sanctions} value={formatAmount(data.totals.sanctions, locale)} tone={data.totals.sanctions > 0 ? "red" : "ink"} />
                <Stat icon={PiggyBank} label={t.statement.savings} value={formatAmount(data.totals.savings, locale)} />
              </div>
              <div className="flex justify-end">
                <PdfButton load={() => api.statementPdf(mid)} filename={safeFilename(ctx.organization.slug, "situation", me?.full_name ?? "membre")} />
              </div>
              <MyGuarantees membershipId={mid} />
              <StatementSheet statement={data} organization={ctx.organization.name} logoUrl={ctx.organization.logo_url} />
            </>
          )
        )}
      </div>
      <PaymentDialog
        open={declaring}
        mode="declare"
        member={{ id: mid, full_name: me?.full_name ?? "" }}
        remaining={data?.totals.remaining}
        onClose={() => setDeclaring(false)}
        onDone={() => {
          setNotice(t.payments.declared);
          void reload();
        }}
      />
    </>
  );
}
