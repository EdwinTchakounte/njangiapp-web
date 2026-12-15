"use client";

import { useState } from "react";
import { ArrowLeftRight, Wallet } from "lucide-react";
import { useErrorText, useI18n } from "@/i18n/provider";
import type { Disbursement, Page } from "@/lib/api/types";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { DisbursementCard, DisbursementDialog, EntryNotice, useMyIds } from "@/components/org/treasury";
import { Alert, Button, EmptyState, PageTitle, Spinner, Tabs } from "@/components/ui";

type Tab = "open" | "paid" | "closed";

/**
 * Sorties de caisse : demande, approbations par des personnes différentes du demandeur, paiement (qui enregistre
 * l'écriture de sortie sur la caisse). Le lot de la tontine se prépare depuis la fiche de la séance.
 */
export default function DisbursementsPage() {
  const { t } = useI18n();
  const errorText = useErrorText();
  const { orgId, api, can, readOnly } = useActiveOrg();
  const myIds = useMyIds();
  const [tab, setTab] = useState<Tab>("open");
  const list = useLoad<Disbursement[]>(
    async () => {
      const get = (status: Disbursement["status"]) => api.disbursements({ status }).then((p: Page<Disbursement>) => p.items);
      if (tab === "open") return (await Promise.all([get("REQUESTED"), get("APPROVED")])).flat();
      if (tab === "paid") return get("PAID");
      return (await Promise.all([get("REJECTED"), get("CANCELLED")])).flat();
    },
    [api, tab],
    { cacheKey: `disb:${orgId}:${tab}`, pollMs: tab === "open" ? 30_000 : undefined },
  );
  const balances = useLoad(() => api.balances(), [api], { enabled: can("cash.request"), cacheKey: `balances:${orgId}` });
  const members = useLoad(() => api.members(), [api], { enabled: can("cash.request"), cacheKey: `members:${orgId}` });
  const rules = useLoad(() => api.rules(), [api], { enabled: can("cash.request"), cacheKey: `rules:${orgId}` });
  const cap = ((rules.data?.data as { treasury?: { disbursement_cap_without_vote?: number } } | undefined)?.treasury?.disbursement_cap_without_vote) ?? null;
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<React.ReactNode>(null);
  const items = [...(list.data ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <>
      <PageTitle
        title={t.treasury.disbTitle}
        lead={t.treasury.disbLead}
        actions={
          can("cash.request") &&
          !readOnly && (
            <Button onClick={() => setOpen(true)}>
              <Wallet className="size-5" aria-hidden /> {t.treasury.disbNew}
            </Button>
          )
        }
      />
      <div className="space-y-5">
        <Tabs<Tab>
          label={t.treasury.disbTitle}
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "open", label: t.treasury.disbTabs.open, count: tab === "open" ? list.data?.length : undefined },
            { id: "paid", label: t.treasury.disbTabs.paid },
            { id: "closed", label: t.treasury.disbTabs.closed },
          ]}
        />
        {notice}
        {list.error && !list.data ? <Alert tone="error">{errorText(list.error)}</Alert> : null}
        {!list.data ? (
          !list.error && <Spinner label={t.common.loading} />
        ) : items.length === 0 ? (
          <EmptyState icon={ArrowLeftRight} title={t.treasury.disbEmpty} />
        ) : (
          <ul className="grid gap-4">
            {items.map((d) => (
              <DisbursementCard
                key={d.id}
                d={d}
                myIds={myIds}
                onChanged={async (r, done, entry) => {
                  const [, b] = await Promise.all([list.reload(), balances.reload()]);
                  setNotice(
                    entry ? (
                      <EntryNotice fundId={entry.fundId} fundName={entry.fundName} amount={entry.amount} balance={b?.funds.find((f) => f.fund_id === r.fund_id)?.balance} />
                    ) : (
                      <Alert tone="success">{done}</Alert>
                    ),
                  );
                }}
              />
            ))}
          </ul>
        )}
      </div>
      <DisbursementDialog
        open={open}
        onClose={() => setOpen(false)}
        balances={balances.data?.funds ?? []}
        members={members.data ?? []}
        cap={cap}
        onDone={() => {
          setOpen(false);
          setTab("open");
          setNotice(<Alert tone="success">{t.treasury.disbRequested}</Alert>);
          void list.reload();
        }}
      />
    </>
  );
}
