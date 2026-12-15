"use client";

import type { LucideIcon } from "lucide-react";
import { ArrowLeftRight, Banknote, Megaphone, ShieldQuestion, CalendarDays, CheckCircle2, HandCoins, Landmark, ListTodo, PiggyBank, Receipt, RefreshCw, Smartphone, UserRound, Users, Wallet } from "lucide-react";
import { fmt, localized } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import type { Dashboard } from "@/lib/api/types";
import { daysUntil, formatAmount, paidPercent } from "@/lib/format";
import { loadDashboard } from "@/lib/dashboard";
import { useLoad } from "@/lib/use-load";
import { useSession } from "@/lib/session";
import { useActiveOrg } from "@/components/org/org-context";
import { useOrgBase } from "@/components/org/org-base";
import { SessionBadge } from "@/components/org/bits";
import { MovementRow } from "@/components/org/treasury";
import { usePendingGuarantees } from "@/components/org/bami/my-guarantees";
import { ApprovalCapacityBanner } from "@/components/org/approval-capacity";
import { BamiSummary } from "@/components/org/bami/dashboard-bami";
import { ActionRow, Alert, ButtonLink, Card, CardHeader, DateTile, IconBubble, KeyFigure, MoreLink, PageTitle, Progress, Skeleton, cx, type Tone } from "@/components/ui";

function Panel({ title, icon, tone = "green", action, children, className }: { title: string; icon: LucideIcon; tone?: Tone; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader title={title} icon={icon} tone={tone} action={action} />
      {children}
    </Card>
  );
}

export default function OrgDashboard() {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { me } = useSession();
  const { orgId, api, ctx, can, readOnly } = useActiveOrg();
  const { href } = useOrgBase();
  const { data: d, error, stale } = useLoad<Dashboard>(() => loadDashboard(orgId, api, ctx, can as (p: string) => boolean), [orgId], {
    cacheKey: `dash:${orgId}`,
    pollMs: 30_000,
  });
  const money = (v: number | null | undefined) => formatAmount(v ?? null, locale);
  const first = me?.full_name.split(" ")[0] ?? "";
  const next = d?.next_session ?? null;
  const days = next ? daysUntil(next.scheduled_on) : null;
  const when =
    next?.status === "OPEN" ? t.dash.started : days === 0 ? t.dash.today : days === 1 ? t.dash.tomorrow : days !== null && days > 1 ? fmt(t.dash.inDays, { n: days }) : null;
  const mine = d?.my_situation ?? null;
  const pendingGuarantees = usePendingGuarantees(ctx.my_membership_id);
  // Levées en attente d'approbation (créées par une levée libre ou un événement de secours).
  const levies = useLoad(() => api.levies(), [api], { enabled: can("cash.approve"), cacheKey: `levies:${orgId}` });
  const pendingLevies = (levies.data ?? []).filter((l) => l.status === "PENDING").length;
  const pend = d?.pending;
  const todo: { n: number; text: string; href: string; icon: LucideIcon; show: boolean; tone?: Tone }[] = [
    { n: pend?.prepayments ?? 0, text: t.dash.todoPrepayments, href: href("/cotisations"), icon: Receipt, show: can("contributions.validate") },
    { n: pend?.disbursements_to_approve ?? 0, text: t.dash.todoApprove, href: href("/sorties"), icon: CheckCircle2, show: can("cash.approve") },
    { n: pend?.disbursements_to_pay ?? 0, text: t.dash.todoPay, href: href("/sorties"), icon: ArrowLeftRight, show: can("cash.request") },
    { n: pend?.lots_to_pay ?? 0, text: t.dash.todoLot, href: next ? href(`/seances/${next.id}`) : href("/seances"), icon: HandCoins, show: can("cash.request") },
    { n: d?.loans?.pending_approval ?? 0, text: t.bami.dash.todoLoans, href: href("/prets"), icon: Banknote, show: can("cash.approve"), tone: "teal" as const },
    { n: pendingLevies, text: t.bami.solidarity.todoLevies, href: href("/secours"), icon: Megaphone, show: can("cash.approve"), tone: "red" as const },
    // Tout membre désigné avaliseur doit répondre lui-même : la ligne n'apparaît que s'il a des demandes.
    { n: pendingGuarantees.items.length, text: t.bami.guarantees.todo, href: href("/mon-espace#avals"), icon: ShieldQuestion, show: pendingGuarantees.items.length > 0, tone: "blue" as const },
  ].filter((x) => x.show);
  const staff = todo.length > 0;
  const primary =
    can("contributions.record") && !readOnly && next ? (
      <ButtonLink href={href(`/seances/${next.id}`)}>
        <HandCoins className="size-5" aria-hidden /> {t.org.goCollect}
      </ButtonLink>
    ) : ctx.my_membership_id && !readOnly ? (
      <ButtonLink href={href("/mon-espace")}>
        <Receipt className="size-5" aria-hidden /> {t.org.goDeclare}
      </ButtonLink>
    ) : null;

  return (
    <>
      <PageTitle title={fmt(t.dash.hello, { name: first })} lead={t.dash.lead} actions={primary} photo="groupe" />
      <ApprovalCapacityBanner capacity={d?.approval_capacity ?? ctx.approval_capacity} />
      {error && !d ? <Alert tone="error">{errorText(error)}</Alert> : null}
      {stale && (
        <p className="-mt-4 mb-5 flex items-center gap-2 text-[15px] text-muted" role="status">
          <RefreshCw className="size-4 animate-spin" aria-hidden /> {t.dash.stale}
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {/* Total des caisses */}
        {can("funds.read") && (
          <KeyFigure
            label={t.dash.totalAll}
            icon={Wallet}
            value={d ? money(d.balances?.total) : <Skeleton className="mt-1 h-10 w-56" />}
            action={<MoreLink href={href("/caisses")} className="-ml-3">{t.dash.fundsAll}</MoreLink>}
          >
            <dl className="space-y-2 border-t border-line pt-4 text-[15.5px]">
              {(
                [
                  [t.dash.cash, d?.balances?.cash_on_hand, Banknote, "teal"],
                  [t.dash.bank, d?.balances?.banked, Landmark, "teal"],
                  [t.dash.mobile, d?.balances?.electronic, Smartphone, "blue"],
                ] as [string, number | null | undefined, LucideIcon, Tone][]
              )
                .filter(([, v]) => v !== undefined && v !== null)
                .map(([label, v, Icon, tone]) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <dt className="flex min-w-0 items-center gap-2.5 text-muted">
                      <IconBubble icon={Icon} tone={tone} size="xs" />
                      <span className="min-w-0">{label}</span>
                    </dt>
                    <dd className="num font-bold text-ink">{money(v)}</dd>
                  </div>
                ))}
            </dl>
          </KeyFigure>
        )}

        {/* Ma situation */}
        {ctx.my_membership_id && (
          <Panel title={t.dash.myTitle} icon={UserRound}>
            {mine ? (
              <>
                <p className="text-[15.5px] font-semibold text-muted">{t.dash.myRemaining}</p>
                <p className={cx("num mt-1 font-display text-[38px] font-extrabold leading-tight", mine.remaining > 0 ? "text-orange-strong" : "text-green-strong")}>{money(mine.remaining)}</p>
                {mine.remaining <= 0 && <p className="mt-1 text-[16px] font-semibold text-green-strong">{t.dash.myUpToDate}</p>}
                <div className="mt-4">
                  <Progress value={paidPercent(mine.paid, mine.due)} tone={mine.remaining > 0 ? "gold" : "green"} label={`${t.dash.myPaid} ${money(mine.paid)}`} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-[16px]">
                  <div>
                    <dt className="text-muted">{t.dash.myDue}</dt>
                    <dd className="num font-bold text-ink">{money(mine.due)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">{t.dash.myPaid}</dt>
                    <dd className="num font-bold text-green-strong">{money(mine.paid)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">{t.dash.mySanctions}</dt>
                    <dd className={cx("num font-bold", mine.sanctions > 0 ? "text-red-ink" : "text-ink")}>{money(mine.sanctions)}</dd>
                  </div>
                  {mine.pending > 0 && (
                    <div>
                      <dt className="text-muted">{t.dash.myPending}</dt>
                      <dd className="num font-bold text-gold-ink">{money(mine.pending)}</dd>
                    </div>
                  )}
                </dl>
                <div className="mt-3">
                  <MoreLink href={href("/mon-espace")}>{t.dash.mySee}</MoreLink>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-10 w-48" />
                <Skeleton className="h-2 w-full" />
              </div>
            )}
          </Panel>
        )}

        {/* Prochaine séance */}
        <Panel title={t.dash.nextTitle} icon={CalendarDays}>
          {!d ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-5 w-40" />
            </div>
          ) : next ? (
            <>
              <div className="flex items-center gap-4">
                <DateTile date={next.scheduled_on} locale={locale} />
                <div className="min-w-0">
                  <p className="text-[18px] font-bold capitalize text-ink">
                    {new Date(next.scheduled_on).toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric", month: "long" })}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-[16px] text-muted">
                    {fmt(t.sessions.number, { n: next.number })} <SessionBadge status={next.status} />
                    {when && <span className="font-semibold text-orange-strong">{when}</span>}
                  </p>
                </div>
              </div>
              {next.totals && next.totals.expected > 0 && (
                <div className="mt-5">
                  <div className="mb-2 flex justify-between text-[16px]">
                    <span className="text-muted">
                      {t.dash.collected} <strong className="num text-ink">{money(next.totals.paid)}</strong>
                    </span>
                    <span className="text-muted">
                      {t.dash.expected} <strong className="num text-ink">{money(next.totals.expected)}</strong>
                    </span>
                  </div>
                  <Progress value={paidPercent(next.totals.paid, next.totals.expected)} tone="gold" />
                </div>
              )}
              <div className="mt-5">
                <ButtonLink href={href(`/seances/${next.id}`)} variant={next.status === "PLANNED" && can("sessions.manage") ? "primary" : "secondary"}>
                  <CalendarDays className="size-5" aria-hidden />
                  {next.status === "PLANNED" && can("sessions.manage") ? t.dash.openSession : t.dash.goSession}
                </ButtonLink>
              </div>
            </>
          ) : (
            <div>
              <p className="text-[17px] text-muted">{t.dash.nextNone}</p>
              {can("sessions.manage") && !readOnly && (
                <div className="mt-4">
                  <ButtonLink href={href("/seances")} variant="secondary">
                    <CalendarDays className="size-5" aria-hidden /> {t.dash.planSessions}
                  </ButtonLink>
                </div>
              )}
            </div>
          )}
        </Panel>
      </div>

      <div className={cx("mt-6 grid gap-6", staff && "xl:grid-cols-3")}>
        {staff && (
          <Panel title={t.dash.todoTitle} icon={ListTodo} tone="orange">
            {todo.some((x) => x.n > 0) ? (
              <ul className="space-y-2">
                {todo
                  .filter((x) => x.n > 0)
                  .map((x) => (
                    <li key={x.text}>
                      <ActionRow href={x.href} icon={x.icon} tone={x.tone ?? "orange"} title={fmt(x.text, { n: x.n })} highlight />
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="flex items-center gap-3 rounded-[16px] bg-green-soft px-4 py-3.5 text-[16px] font-semibold text-green-strong">
                <IconBubble icon={CheckCircle2} size="sm" className="bg-white" /> {t.dash.todoNone}
              </p>
            )}
            {d?.rotation_summary && (
              <div className="mt-5 border-t border-line pt-4">
                <p className="flex items-center gap-2.5 text-[16px] font-bold text-ink">
                  <IconBubble icon={Users} tone="orange" size="xs" /> {t.dash.rotationTitle}
                </p>
                <p className="mt-1 text-[16px] text-muted">{fmt(t.dash.rotationLine, { received: d.rotation_summary.received, waiting: d.rotation_summary.waiting })}</p>
                <MoreLink href={href("/cotisations?onglet=tontine")}>{t.dash.rotationSee}</MoreLink>
              </div>
            )}
          </Panel>
        )}

        {can("funds.read") && (
          <Panel title={t.dash.fundsTitle} icon={PiggyBank} tone="teal" className={staff ? "xl:col-span-2" : undefined} action={<MoreLink href={href("/caisses")}>{t.dash.fundsAll}</MoreLink>}>
            {!d ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-24" />
                ))}
              </div>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {(d.balances?.funds ?? []).map((f) => (
                  <li key={f.fund_id}>
                    <ActionRow
                      href={href(`/caisses/${f.fund_id}`)}
                      icon={PiggyBank}
                      tone="teal"
                      title={<span className="block truncate">{localized(f, locale)}</span>}
                      detail={<span className="num block font-display text-[22px] font-extrabold text-ink">{money(f.balance)}</span>}
                      className="h-full"
                    />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
      </div>

      <BamiSummary dash={d} />

      {can("funds.read") && (
        <Panel className="mt-6" title={t.dash.movementsTitle} icon={ArrowLeftRight} tone="teal" action={<MoreLink href={href("/caisses")}>{t.dash.fundsAll}</MoreLink>}>
          {!d ? (
            <Skeleton className="h-40" />
          ) : d.recent_movements.length === 0 ? (
            <p className="text-[17px] text-muted">{t.dash.movementsEmpty}</p>
          ) : (
            <div className="-mx-6 overflow-x-auto">
              <table className="data-table min-w-[680px]">
                <thead>
                  <tr>
                    <th scope="col">{t.treasury.colDate}</th>
                    <th scope="col">{t.treasury.colFund}</th>
                    <th scope="col">{t.treasury.colLabel}</th>
                    <th scope="col">{t.treasury.colMember}</th>
                    <th scope="col" className="!text-right">
                      {t.treasury.colAmount}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {d.recent_movements.map((e) => (
                    <MovementRow key={e.id} e={e} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </>
  );
}
