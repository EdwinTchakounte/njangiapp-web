"use client";

import Link from "next/link";
import { Banknote, Megaphone, Repeat } from "lucide-react";
import { fmt } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import type { Dashboard } from "@/lib/api/types";
import { formatAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { useOrgBase } from "@/components/org/org-base";
import { CardHeader, MoreLink, Progress } from "@/components/ui";

/**
 * Résumé du lot 4 sur le tableau de bord : tours servis par tontine ouverte et prêts demandés ou en cours (portés par le
 * tableau de bord du serveur), levées en cours. Chaque bloc n'apparaît que s'il a quelque chose à montrer.
 */
export function BamiSummary({ dash }: { dash?: Dashboard | null }) {
  const { t, locale } = useI18n();
  const d = t.bami.dash;
  const { orgId, api, can } = useActiveOrg();
  const { href } = useOrgBase();
  const levies = useLoad(() => api.levies(), [api], { enabled: can("reports.read_all"), cacheKey: `levies:${orgId}` });
  const open = dash?.tontines ?? [];
  const loanCount = dash?.loans?.count ?? 0;
  const pending = (levies.data ?? []).filter((l) => l.expected > l.paid);
  if (open.length === 0 && loanCount === 0 && pending.length === 0) return null;

  const block = "rounded-card border border-line bg-white p-6 shadow-soft";
  return (
    <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {open.length > 0 && (
        <section className={block}>
          <CardHeader icon={Repeat} tone="orange" title={d.tontines} className="mb-4" />
          <ul className="mt-4 space-y-4">
            {open.map((x) => {
              const total = x.turns;
              const served = x.turns_served;
              return (
                <li key={x.id}>
                  <Link href={href(`/tontines/${x.id}`)} className="group block rounded-control px-2 py-1.5 transition hover:bg-subtle">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[17px] font-semibold text-ink">{x.name}</span>
                      <span className="num text-[15px] text-muted">{formatAmount(x.stake, locale)}</span>
                    </div>
                    <p className="mb-1.5 text-[15px] text-muted">{fmt(d.tontineLine, { served, total })}</p>
                    <Progress value={total ? (served / total) * 100 : 0} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {loanCount > 0 && (
        <section className={block}>
          <CardHeader icon={Banknote} tone="teal" title={d.loans} className="mb-4" />
          <p className="num font-display text-[28px] font-extrabold text-orange-strong">{formatAmount(dash?.loans?.principal ?? 0, locale)}</p>
          <p className="mt-1 text-[16px] text-muted">{fmt(d.loansLine, { n: loanCount, p: dash?.loans?.pending_approval ?? 0 })}</p>
          <MoreLink href={href("/prets")} className="mt-3 -ml-3">{t.bami.loans.title}</MoreLink>
        </section>
      )}
      {pending.length > 0 && (
        <section className={block}>
          <CardHeader icon={Megaphone} tone="red" title={d.levies} className="mb-4" />
          <ul className="mt-4 space-y-4">
            {pending.map((l) => (
              <li key={l.id}>
                <p className="text-[16px] font-semibold text-ink">{l.label}</p>
                <p className="mb-1.5 text-[15px] text-muted">{fmt(d.leviesLine, { paid: formatAmount(l.paid, locale), total: formatAmount(l.expected, locale) })}</p>
                <Progress value={l.expected ? (l.paid / l.expected) * 100 : 0} tone="gold" />
              </li>
            ))}
          </ul>
          <MoreLink href={href("/secours")} className="mt-3 -ml-3">{t.bami.solidarity.title}</MoreLink>
        </section>
      )}
    </div>
  );
}
