"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarDays, CalendarPlus, ChevronRight } from "lucide-react";
import { fmt } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import type { Session } from "@/lib/api/types";
import { formatAmount, paidPercent } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { useOrgBase } from "@/components/org/org-base";
import { SessionBadge } from "@/components/org/bits";
import { Alert, Button, EmptyState, PageTitle, Progress, Spinner } from "@/components/ui";

function SessionRow({ s }: { s: Session }) {
  const { locale, t } = useI18n();
  const { href } = useOrgBase();
  const d = new Date(s.scheduled_on);
  const totals = s.totals;
  return (
    <li>
      <Link href={href(`/seances/${s.id}`)} className="group flex items-center gap-4 rounded-card border border-line bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift sm:p-5">
        <span className="flex w-14 shrink-0 flex-col items-center rounded-control bg-green-soft py-2 text-ink">
          <span className="font-display text-2xl font-extrabold leading-none">{d.getDate()}</span>
          <span className="mt-1 text-[11px] font-semibold uppercase tracking-wide">{d.toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", { month: "short" })}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-display text-[16px] font-bold text-ink">{fmt(t.sessions.number, { n: s.number })}</span>
            <SessionBadge status={s.status} />
          </span>
          <span className="mt-0.5 block text-sm text-muted">{formatDate(s.scheduled_on, locale)}</span>
          {totals && totals.expected > 0 && (
            <span className="mt-2 flex items-center gap-3">
              <span className="w-full max-w-56">
                <Progress value={paidPercent(totals.paid, totals.expected)} tone={totals.paid >= totals.expected ? "green" : "gold"} />
              </span>
              <span className="num shrink-0 text-xs text-muted">
                {formatAmount(totals.paid, locale, { currency: false })} / {formatAmount(totals.expected, locale)}
              </span>
            </span>
          )}
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted transition group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </li>
  );
}

export default function SessionsPage() {
  const { t } = useI18n();
  const errorText = useErrorText();
  const { api, can, readOnly } = useActiveOrg();
  const { data, error, loading, reload } = useLoad(() => api.sessions(), [api]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const canManage = can("sessions.manage") && !readOnly;
  const items = data?.items ?? [];
  const upcoming = items.filter((s) => s.status === "PLANNED" || s.status === "OPEN").sort((a, b) => a.scheduled_on.localeCompare(b.scheduled_on));
  const past = items.filter((s) => !(s.status === "PLANNED" || s.status === "OPEN")).sort((a, b) => b.scheduled_on.localeCompare(a.scheduled_on));

  const plan = async () => {
    setBusy(true);
    setNotice(null);
    setActionError(null);
    try {
      const created = await api.planSessions(4);
      setNotice(fmt(t.sessions.planned, { n: created.length }));
      await reload();
    } catch (e) {
      setActionError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageTitle
        photo="groupe"
        title={t.sessions.title}
        lead={t.sessions.lead}
        actions={
          canManage && (
            <Button onClick={plan} busy={busy}>
              <CalendarPlus className="size-4" aria-hidden /> {t.sessions.plan}
            </Button>
          )
        }
      />
      <div className="space-y-4">
        {notice && <Alert tone="success">{notice}</Alert>}
        {actionError && <Alert tone="error">{actionError}</Alert>}
        {error ? <Alert tone="error">{errorText(error)}</Alert> : null}
        {loading && !data ? (
          <Spinner label={t.common.loading} />
        ) : items.length === 0 ? (
          !error && (
            <EmptyState
              icon={CalendarDays}
              title={t.sessions.empty}
              text={canManage ? t.sessions.emptyManage : t.empty.sessions}
              action={
                canManage && (
                  <Button onClick={plan} busy={busy}>
                    <CalendarPlus className="size-4" aria-hidden /> {t.sessions.plan}
                  </Button>
                )
              }
            />
          )
        ) : (
          <>
            {upcoming.length > 0 && (
              <ul className="grid gap-3">
                {upcoming.map((s) => (
                  <SessionRow key={s.id} s={s} />
                ))}
              </ul>
            )}
            {past.length > 0 && (
              <ul className="grid gap-3 opacity-95">
                {past.map((s) => (
                  <SessionRow key={s.id} s={s} />
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </>
  );
}
