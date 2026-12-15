"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Building2, Check, Gift, Users, UsersRound } from "lucide-react";
import { fmt } from "@/i18n";
import type { Dict } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import { publicApi } from "@/lib/api/endpoints";
import type { Plan } from "@/lib/api/types";
import { formatAmount, formatStorage } from "@/lib/format";
import { cx } from "@/lib/cx";
import { Alert, IconBubble } from "@/components/ui";
import { LegalAcceptance } from "@/components/site/legal";

type Period = "monthly" | "yearly";

/** Un forfait d'au moins 360 jours est présenté comme annuel. */
const isYearly = (p: Plan) => p.duration_days >= 360;

/** Libellé de la tranche de taille : bornes lues sur le forfait (null : pas de borne). */
export function tierLabel(p: Plan, s: Dict["site"]): string {
  const min = p.min_members ?? null;
  const max = p.max_members ?? null;
  if (max != null && (min == null || min <= 1)) return fmt(s.planUpTo, { n: max });
  if (max != null && min != null) return fmt(s.planRange, { min, max });
  if (min != null) return fmt(s.planFrom, { n: min - 1 });
  return s.planAnyMembers;
}

/** Forfait mensuel de la même tranche qu'un forfait annuel. */
function monthlyTwin(yearly: Plan, plans: Plan[]): Plan | undefined {
  return plans.find(
    (m) => !m.trial && !isYearly(m) && (m.min_members ?? null) === (yearly.min_members ?? null) && (m.max_members ?? null) === (yearly.max_members ?? null),
  );
}

/** Mois offerts par un forfait annuel par rapport à douze mois du forfait mensuel de la même tranche (0 si aucun). */
function monthsFree(yearly: Plan, plans: Plan[]): number {
  const m = monthlyTwin(yearly, plans);
  if (!m || m.price_xaf <= 0) return 0;
  const free = Math.round(12 - yearly.price_xaf / m.price_xaf);
  return free >= 1 ? free : 0;
}

/**
 * Forfaits de la vitrine, lus sur /public/plans (aucun montant écrit en dur) : l'essai gratuit en bandeau, puis les
 * tranches de taille de la réunion, en mensuel ou en annuel au choix.
 */
export function Plans() {
  const { locale, t } = useI18n();
  const s = t.site;
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [period, setPeriod] = useState<Period>("monthly");

  useEffect(() => {
    publicApi.plans().then(setPlans).catch(() => setFailed(true));
  }, []);

  if (failed) return <Alert tone="warning">{s.plansUnavailable}</Alert>;
  if (!plans)
    return (
      <div className="grid gap-5 md:grid-cols-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-[380px] rounded-[24px]" />
        ))}
      </div>
    );

  const trial = plans.find((p) => p.trial);
  const paid = plans.filter((p) => !p.trial);
  const hasYearly = paid.some(isYearly);
  const hasMonthly = paid.some((p) => !isYearly(p));
  const both = hasYearly && hasMonthly;
  const shown = both ? paid.filter((p) => isYearly(p) === (period === "yearly")) : paid;
  const bestFree = Math.max(0, ...paid.filter(isYearly).map((p) => monthsFree(p, plans)));
  const freeText = (n: number) => fmt(n > 1 ? s.planMonthsFreePlural : s.planMonthsFree, { n });

  return (
    <div className="space-y-8">
      {trial && (
        <div className="reveal relative overflow-hidden rounded-sheet border border-orange/20 bg-[linear-gradient(120deg,var(--color-orange-soft)_0%,#fff_55%,var(--color-green-soft)_120%)] p-6 shadow-soft sm:p-8">
          <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between md:gap-10">
            <div className="flex gap-4">
              <IconBubble icon={Gift} tone="orange" size="lg" className="bg-white shadow-soft" />
              <div>
                <h3 className="font-display text-xl font-bold text-ink sm:text-2xl">{fmt(s.planTrialTitle, { n: trial.duration_days })}</h3>
                <p className="mt-1.5 max-w-2xl text-[15px] text-muted">{s.planTrialText}</p>
              </div>
            </div>
            <a
              href={`/${locale}#contact`}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-green px-6 font-semibold text-white shadow-button transition hover:-translate-y-0.5 hover:bg-green-strong"
            >
              {s.planTrialStart} <ArrowRight className="size-4" aria-hidden />
            </a>
          </div>
        </div>
      )}

      {both && (
        <div className="flex justify-center">
          <div role="group" aria-label={s.planPeriodLabel} className="inline-flex rounded-full border border-line bg-subtle p-1">
            {(["monthly", "yearly"] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={period === k}
                onClick={() => setPeriod(k)}
                className={cx(
                  "inline-flex h-11 items-center gap-2 rounded-full px-5 text-[15px] font-semibold transition",
                  period === k ? "bg-white text-green-strong shadow-soft ring-1 ring-line" : "text-muted hover:text-ink",
                )}
              >
                {k === "monthly" ? s.planMonthly : s.planYearly}
                {k === "yearly" && bestFree > 0 && (
                  <span className={cx("rounded-full px-2 py-0.5 text-[12px] font-bold", period === k ? "bg-orange-soft text-orange-strong" : "bg-orange-soft/70 text-orange-strong")}>
                    {freeText(bestFree)}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid items-stretch gap-5 md:grid-cols-3">
        {shown.map((p, i) => {
          const yearly = isYearly(p);
          const twin = yearly ? monthlyTwin(p, plans) : undefined;
          const free = yearly ? monthsFree(p, plans) : 0;
          const features = [
            p.storage_mb != null ? fmt(s.planStorage, { n: formatStorage(p.storage_mb, locale) }) : null,
            s.planOffline,
            s.planPdf,
          ].filter((x): x is string => !!x);
          return (
            <div
              key={p.code}
              className={cx(
                "reveal relative flex flex-col overflow-hidden rounded-sheet border bg-white p-6 sm:p-7",
                i === 1 && shown.length === 3 ? "border-green/30 shadow-lift" : "border-line shadow-soft",
              )}
              style={{ transitionDelay: `${i * 80}ms` }}
            >
              {i === 1 && shown.length === 3 && <span className="bg-brand absolute inset-x-0 top-0 h-1" aria-hidden />}
              <IconBubble icon={i === 0 ? Users : i === 1 ? UsersRound : Building2} tone={i === 1 ? "green" : i === 0 ? "blue" : "teal"} />
              <h3 className="mt-4 font-display text-xl font-bold text-ink">{tierLabel(p, s)}</h3>
              {free > 0 && (
                <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-orange/20 bg-orange-soft px-3 py-1 text-[12px] font-bold text-orange-strong">
                  <Gift className="size-3.5" aria-hidden /> {freeText(free)}
                </span>
              )}
              <p className="mt-5 flex flex-wrap items-baseline gap-x-2 font-display leading-none text-ink">
                <span className="num text-[40px] font-extrabold tracking-[-0.03em]">{formatAmount(p.price_xaf, locale, { currency: false })}</span>{" "}
                <span className="text-base font-semibold text-muted">{t.common.xaf}</span>
              </p>
              <p className="mt-2 text-sm text-muted">
                {yearly ? t.common.perYear : t.common.perMonth}
                {twin && free > 0 && (
                  <>
                    {" · "}
                    {s.planInsteadOf} <s className="decoration-muted/70">{formatAmount(twin.price_xaf * 12, locale)}</s>
                  </>
                )}
              </p>
              <ul className="mt-6 flex-1 space-y-2.5 text-[15px]">
                {features.map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-ink">
                    <IconBubble icon={Check} size="xs" round />
                    {f}
                  </li>
                ))}
              </ul>
              <a
                href={`/${locale}#contact`}
                className={cx(
                  "mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 font-semibold transition hover:-translate-y-0.5",
                  i === 1 && shown.length === 3 ? "bg-green text-white shadow-button hover:bg-green-strong" : "border border-line bg-white text-ink shadow-soft hover:border-line-strong",
                )}
              >
                {s.planChoose} <ArrowRight className="size-4" aria-hidden />
              </a>
            </div>
          );
        })}
      </div>

      <div className="space-y-1 text-center text-sm text-muted">
        <p>{s.plansPayment}</p>
        <LegalAcceptance variant="plans" />
      </div>
    </div>
  );
}
