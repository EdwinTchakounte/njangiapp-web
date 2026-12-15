"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowRight, HandCoins, Users } from "lucide-react";
import { fmt, localized } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import type { Due } from "@/lib/api/types";
import { aggregateStatus, formatAmount, groupBy, sum } from "@/lib/format";
import { safeFilename } from "@/lib/download";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { useOrgBase } from "@/components/org/org-base";
import { DueBadge, DueProgress, PdfButton, SessionBadge } from "@/components/org/bits";
import { PaymentDialog } from "@/components/org/payment-dialog";
import { PaymentsList } from "@/components/org/payments-list";
import { Alert, Badge, Button, EmptyState, Field, PageTitle, Select, Spinner, Tabs } from "@/components/ui";

type Tab = "queue" | "session" | "member" | "tontine" | "history";

function BySession() {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { orgId, api, can, readOnly } = useActiveOrg();
  const { href } = useOrgBase();
  const sessions = useLoad(() => api.sessions(), [api], { cacheKey: `sessions:${orgId}` });
  const list = [...(sessions.data?.items ?? [])].filter((s) => s.status !== "CANCELLED").sort((a, b) => b.scheduled_on.localeCompare(a.scheduled_on));
  const [picked, setPicked] = useState<string>("");
  const current = picked || list.find((s) => s.status === "OPEN")?.id || list.find((s) => s.status !== "PLANNED")?.id || list[0]?.id || "";
  const detail = useLoad(() => api.session(current), [api, current], { enabled: !!current, cacheKey: `session:${orgId}:${current}` });
  const [pay, setPay] = useState<{ id: string; full_name: string; remaining: number } | null>(null);
  const s = detail.data;
  const live = !!s && s.status !== "CLOSED" && s.status !== "CANCELLED";
  const canRecord = can("contributions.record") && !readOnly && live;
  const contributions = (s?.dues ?? []).filter((d) => d.kind === "contribution" || d.kind === "sanction");
  const byMember = groupBy(contributions, (d) => d.membership_id);

  if (sessions.error && !sessions.data) return <Alert tone="error">{errorText(sessions.error)}</Alert>;
  if (!sessions.data) return <Spinner label={t.common.loading} />;
  if (list.length === 0) return <EmptyState title={t.contrib.noSessions} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full max-w-md">
          <Field label={t.contrib.session} htmlFor="c-session">
            <Select id="c-session" value={current} onChange={(e) => setPicked(e.target.value)}>
              {list.map((x) => (
                <option key={x.id} value={x.id}>
                  {fmt(t.sessions.number, { n: x.number })} · {formatDate(x.scheduled_on, locale)} · {t.sessions.statuses[x.status]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {s && (
          <Link href={href(`/seances/${s.id}`)} className="inline-flex min-h-12 items-center gap-1.5 rounded-control px-3 text-[16px] font-semibold text-green-strong hover:bg-green-soft">
            {t.contrib.openSession} <ArrowRight className="size-[18px]" aria-hidden />
          </Link>
        )}
      </div>
      {!s ? (
        <Spinner label={t.common.loading} />
      ) : (
        <section className="rounded-card border border-line bg-white shadow-soft">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-line px-5 py-4 text-[16.5px]">
            <SessionBadge status={s.status} />
            <span>
              {t.contrib.expected} <strong className="num">{formatAmount(s.totals?.expected ?? sum(contributions, (d) => d.amount), locale)}</strong>
            </span>
            <span>
              {t.contrib.paid} <strong className="num text-green-strong">{formatAmount(s.totals?.paid ?? sum(contributions, (d) => d.paid), locale)}</strong>
            </span>
            <span>
              {t.contrib.remaining} <strong className="num text-orange-strong">{formatAmount(s.totals?.remaining ?? sum(contributions, (d) => d.remaining), locale)}</strong>
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table min-w-[820px]">
              <thead>
                <tr>
                  <th scope="col">{t.contrib.member}</th>
                  <th scope="col">{t.treasury.colFund}</th>
                  <th scope="col" className="!text-right">{t.contrib.expected}</th>
                  <th scope="col" className="!text-right">{t.contrib.paid}</th>
                  <th scope="col">{t.common.status}</th>
                  <th scope="col" className="!text-right">{t.contrib.remaining}</th>
                </tr>
              </thead>
              <tbody>
                {byMember.map(([mid, dues]) => {
                  const remaining = sum(dues, (d) => d.remaining);
                  const status = aggregateStatus(dues);
                  return (
                    <tr key={mid}>
                      <td className="font-semibold text-ink">{dues[0].full_name}</td>
                      <td>
                        {dues.map((d: Due) => (
                          <span key={d.id} className="block text-[15.5px]">
                            {localized({ name_fr: d.fund_name_fr ?? d.fund_code, name_en: d.fund_name_en ?? undefined }, locale)}
                            {d.kind === "sanction" && d.reason ? ` · ${d.reason}` : ""}
                          </span>
                        ))}
                      </td>
                      <td className="num text-right">{formatAmount(sum(dues, (d) => d.amount), locale)}</td>
                      <td className="num text-right text-green-strong">{formatAmount(sum(dues, (d) => d.paid), locale)}</td>
                      <td>
                        <DueProgress due={{ amount: sum(dues, (d) => d.amount), paid: sum(dues, (d) => d.paid), status }} compact />
                      </td>
                      <td className="text-right">
                        <span className="num block font-bold text-ink">{formatAmount(remaining, locale)}</span>
                        {canRecord && remaining > 0 && (
                          <Button className="mt-1.5 min-h-11" onClick={() => setPay({ id: mid, full_name: dues[0].full_name, remaining })}>
                            <HandCoins className="size-[18px]" aria-hidden /> {t.contrib.record}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <PaymentDialog
        open={!!pay}
        onClose={() => setPay(null)}
        mode="record"
        member={pay}
        remaining={pay?.remaining}
        sessionId={current}
        onDone={() => {
          setPay(null);
          void detail.reload();
        }}
      />
    </div>
  );
}

function ByMember() {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { orgId, api, ctx } = useActiveOrg();
  const members = useLoad(() => api.members(), [api], { cacheKey: `members:${orgId}` });
  const [picked, setPicked] = useState("");
  const mid = picked || ctx.my_membership_id || members.data?.[0]?.id || "";
  const st = useLoad(() => api.statement(mid), [api, mid], { enabled: !!mid, cacheKey: `statement:${orgId}:${mid}` });
  if (members.error && !members.data) return <Alert tone="error">{errorText(members.error)}</Alert>;
  if (!members.data) return <Spinner label={t.common.loading} />;
  const s = st.data;
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full max-w-md">
          <Field label={t.contrib.member} htmlFor="c-member">
            <Select id="c-member" value={mid} onChange={(e) => setPicked(e.target.value)}>
              {members.data.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {s && <PdfButton load={() => api.statementPdf(mid)} filename={safeFilename("situation", s.member.full_name)} />}
      </div>
      {st.error && !s ? <Alert tone="error">{errorText(st.error)}</Alert> : null}
      {!s ? (
        <Spinner label={t.common.loading} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {(
              [
                [t.dash.myDue, s.totals.due, "text-ink"],
                [t.dash.myPaid, s.totals.paid, "text-green-strong"],
                [t.dash.mySanctions, s.totals.sanctions, s.totals.sanctions > 0 ? "text-red-ink" : "text-ink"],
                [t.dash.myRemaining, s.totals.remaining, s.totals.remaining > 0 ? "text-orange-strong" : "text-green-strong"],
              ] as [string, number, string][]
            ).map(([label, v, color]) => (
              <div key={label} className="rounded-card border border-line bg-white p-5 shadow-soft">
                <p className="text-[16px] font-semibold text-muted">{label}</p>
                <p className={`num mt-1 font-display text-[28px] font-extrabold ${color}`}>{formatAmount(v, locale)}</p>
              </div>
            ))}
          </div>
          <section className="rounded-card border border-line bg-white shadow-soft">
            <div className="overflow-x-auto">
              <table className="data-table min-w-[720px]">
                <thead>
                  <tr>
                    <th scope="col">{t.contrib.session}</th>
                    <th scope="col">{t.treasury.colFund}</th>
                    <th scope="col" className="!text-right">{t.contrib.expected}</th>
                    <th scope="col" className="!text-right">{t.contrib.paid}</th>
                    <th scope="col">{t.common.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {s.dues.map((d) => (
                    <tr key={d.id}>
                      <td className="whitespace-nowrap">
                        {d.session_number ? fmt(t.sessions.number, { n: d.session_number }) : "—"}
                        {d.scheduled_on && <span className="block text-[15px] text-muted">{formatDate(d.scheduled_on, locale)}</span>}
                      </td>
                      <td>
                        {localized({ name_fr: d.fund_name_fr ?? d.fund_code, name_en: d.fund_name_en ?? undefined }, locale)}
                        {d.reason && <span className="block text-[15px] text-muted">{d.reason}</span>}
                      </td>
                      <td className="num text-right">{formatAmount(d.amount, locale)}</td>
                      <td className="num text-right text-green-strong">{formatAmount(d.paid, locale)}</td>
                      <td>
                        <DueBadge status={d.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Rotation() {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { orgId, api } = useActiveOrg();
  const rot = useLoad(() => api.rotation(), [api], { cacheKey: `rotation:${orgId}` });
  if (rot.error && !rot.data) return <Alert tone="error">{errorText(rot.error)}</Alert>;
  if (!rot.data) return <Spinner label={t.common.loading} />;
  if (rot.data.length === 0) return <EmptyState icon={Users} title={t.treasury.rotationEmpty} />;
  const done = rot.data.filter((r) => r.has_received).length;
  return (
    <div className="space-y-4">
      <p className="text-[16.5px] leading-relaxed text-muted">{t.treasury.rotationLead}</p>
      <p className="text-[17px] font-semibold text-ink">{fmt(t.dash.rotationLine, { received: done, waiting: rot.data.length - done })}</p>
      <section className="rounded-card border border-line bg-white shadow-soft">
        <div className="overflow-x-auto">
          <table className="data-table min-w-[640px]">
            <thead>
              <tr>
                <th scope="col">{t.contrib.member}</th>
                <th scope="col">{t.common.status}</th>
                <th scope="col">{t.treasury.colSession}</th>
              </tr>
            </thead>
            <tbody>
              {[...rot.data]
                .sort((a, b) => Number(b.has_received) - Number(a.has_received) || a.full_name.localeCompare(b.full_name))
                .map((r) => (
                  <tr key={r.membership_id}>
                    <td className="font-semibold text-ink">
                      {r.full_name}
                      {r.shares && r.shares !== 1 ? <span className="block text-[15px] font-normal text-muted">{fmt(t.treasury.rotationShares, { n: r.shares })}</span> : null}
                    </td>
                    <td>{r.has_received ? <Badge tone="green">{t.treasury.rotationReceived}</Badge> : <Badge tone="gold">{t.treasury.rotationWaiting}</Badge>}</td>
                    <td>
                      {r.received.length === 0
                        ? "—"
                        : r.received.map((x, i) => (
                            <span key={i} className="num block">
                              {fmt(t.treasury.rotationAt, { n: x.session_number, amount: formatAmount(x.amount, locale) })}
                            </span>
                          ))}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function ContributionsInner() {
  const { t } = useI18n();
  const { can } = useActiveOrg();
  const params = useSearchParams();
  const router = useRouter();
  const tabs: { id: Tab; label: string; show: boolean }[] = [
    { id: "queue", label: t.contrib.tabQueue, show: can("contributions.validate") },
    { id: "session", label: t.contrib.tabBySession, show: can("contributions.record") || can("reports.read_all") },
    { id: "member", label: t.contrib.tabByMember, show: can("reports.read_all") },
    { id: "tontine", label: t.contrib.tabRotation, show: true },
    { id: "history", label: t.contrib.tabHistory, show: can("contributions.validate") || can("reports.read_all") },
  ];
  const visible = tabs.filter((x) => x.show);
  const asked = params.get("onglet");
  const tab: Tab = (visible.find((x) => x.id === asked)?.id ?? visible[0]?.id ?? "tontine") as Tab;
  return (
    <>
      <PageTitle title={t.contrib.title} lead={t.contrib.lead} photo="vendeuses" />
      <div className="space-y-6">
        <Tabs<Tab> label={t.contrib.title} value={tab} onChange={(id) => router.replace(`?onglet=${id}`, { scroll: false })} tabs={visible.map(({ id, label }) => ({ id, label }))} />
        {tab === "queue" && <PaymentsList statuses={["PENDING"]} />}
        {tab === "session" && <BySession />}
        {tab === "member" && <ByMember />}
        {tab === "tontine" && <Rotation />}
        {tab === "history" && <PaymentsList statuses={["VALIDATED", "REJECTED"]} />}
      </div>
    </>
  );
}

/** Cotisations : à valider, par séance (avec encaissement rapide), par membre, rotation de la tontine, historique. */
export default function ContributionsPage() {
  return (
    <Suspense>
      <ContributionsInner />
    </Suspense>
  );
}
