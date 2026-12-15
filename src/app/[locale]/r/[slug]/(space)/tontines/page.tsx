"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Plus, Repeat } from "lucide-react";
import { fmt } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import type { Tontine } from "@/lib/api/types";
import { formatAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { useOrgBase } from "@/components/org/org-base";
import { LoadError } from "@/components/org/bami/common";
import { TontineWizard } from "@/components/org/bami/tontine-wizard";
import { Alert, Badge, Button, EmptyState, PageTitle, Progress, Spinner } from "@/components/ui";

/** Les tontines de la réunion : mise, noms, tours servis et restants, caisse. Création par l'assistant. */
export default function TontinesPage() {
  const { t, locale } = useI18n();
  const b = t.bami.tontines;
  const { orgId, api, can, readOnly } = useActiveOrg();
  const { href } = useOrgBase();
  const list = useLoad(() => api.tontines(), [api], { cacheKey: `tontines:${orgId}` });
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const canCreate = can("funds.manage") && !readOnly;

  return (
    <>
      <PageTitle
        photo="marche"
        title={b.title}
        lead={b.lead}
        actions={
          canCreate && (
            <Button onClick={() => setOpen(true)}>
              <Plus className="size-5" aria-hidden /> {b.create}
            </Button>
          )
        }
      />
      <div className="space-y-5">
        {notice && <Alert tone="success">{notice}</Alert>}
        {list.error && !list.data && <LoadError error={list.error} />}
        {!list.data ? (
          !list.error && <Spinner label={t.common.loading} />
        ) : list.data.length === 0 ? (
          <EmptyState icon={Repeat} title={b.empty} text={b.emptyText} action={canCreate && <Button onClick={() => setOpen(true)}>{b.create}</Button>} />
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {list.data.map((tt: Tontine) => {
              const total = tt.turns ?? 0;
              const served = tt.turns_served ?? 0;
              return (
                <li key={tt.id}>
                  <Link
                    href={href(`/tontines/${tt.id}`)}
                    className="group flex h-full flex-col rounded-card border border-line/90 bg-white p-5 shadow-soft transition hover:border-green/40 sm:p-6"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-xl font-bold text-ink">{tt.name}</p>
                        <p className="mt-1 text-[15px] text-muted">{b.orders[tt.settings?.order ?? "initial_draw"]}</p>
                      </div>
                      <Badge tone={tt.status === "OPEN" ? "green" : "neutral"}>{tt.status === "OPEN" ? b.statusOpen : b.statusClosed}</Badge>
                    </div>
                    <dl className="mt-5 grid grid-cols-3 gap-3">
                      <div>
                        <dt className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">{b.stake}</dt>
                        <dd className="num mt-1 text-[18px] font-bold text-ink">{formatAmount(tt.stake, locale)}</dd>
                      </div>
                      <div>
                        <dt className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">{b.names}</dt>
                        <dd className="num mt-1 text-[18px] font-bold text-ink">{tt.names ?? "—"}</dd>
                      </div>
                      <div>
                        <dt className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">{b.balance}</dt>
                        <dd className="num mt-1 text-[18px] font-bold text-ink">{formatAmount(tt.balance, locale)}</dd>
                      </div>
                    </dl>
                    <div className="mt-5 space-y-2">
                      <p className="text-[15px] font-semibold text-ink">{fmt(b.turnsServed, { served, total })}</p>
                      <Progress value={total ? (served / total) * 100 : 0} label={fmt(b.turnsServed, { served, total })} />
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-semibold text-green-strong">
                      {b.see} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <TontineWizard
        open={open}
        onClose={() => setOpen(false)}
        onCreated={(created) => {
          setOpen(false);
          setNotice(fmt(b.wizard.created, { name: created.name, n: created.turns ?? created.names ?? 0 }));
          void list.reload();
        }}
      />
    </>
  );
}
