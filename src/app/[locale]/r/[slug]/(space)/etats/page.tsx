"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Printer } from "lucide-react";
import { fmt } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import { monthStartIso, todayIso } from "@/lib/format";
import { safeFilename } from "@/lib/download";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { PdfButton } from "@/components/org/bits";
import { FinancialSheet, SessionReportSheet, StatementSheet } from "@/components/org/report-sheets";
import { Alert, Button, Field, Input, PageTitle, Select, Spinner, Tabs } from "@/components/ui";

type Tab = "financial" | "session" | "member";

function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="no-print flex flex-col gap-3 rounded-card border border-line bg-white p-4 shadow-soft sm:flex-row sm:items-end sm:justify-between">{children}</div>;
}

function PrintButton() {
  const { t } = useI18n();
  return (
    <Button type="button" variant="ghost" onClick={() => window.print()}>
      <Printer className="size-4" aria-hidden /> {t.reports.print}
    </Button>
  );
}

function Financial() {
  const { t } = useI18n();
  const errorText = useErrorText();
  const { api, ctx } = useActiveOrg();
  const [from, setFrom] = useState(monthStartIso());
  const [to, setTo] = useState(todayIso());
  const [period, setPeriod] = useState({ from, to });
  const { data, error, loading } = useLoad(() => api.financial(period.from, period.to), [api, period.from, period.to]);
  return (
    <div className="space-y-5">
      <Toolbar>
        <form
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            setPeriod({ from, to });
          }}
        >
          <Field label={t.reports.from} htmlFor="rep-from">
            <Input id="rep-from" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label={t.reports.to} htmlFor="rep-to">
            <Input id="rep-to" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Button type="submit" variant="secondary">
            {t.reports.show}
          </Button>
        </form>
        <div className="flex flex-wrap items-start gap-2">
          <PrintButton />
          <PdfButton variant="primary" load={() => api.financialPdf(period.from, period.to)} filename={safeFilename(ctx.organization.slug, "etat-financier", period.from, period.to)} />
        </div>
      </Toolbar>
      {error ? <Alert tone="error">{errorText(error)}</Alert> : null}
      {loading && !data ? <Spinner label={t.common.loading} /> : data && <FinancialSheet report={data} organization={ctx.organization.name} logoUrl={ctx.organization.logo_url} />}
    </div>
  );
}

function SessionReport({ initial }: { initial: string | null }) {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { api, ctx } = useActiveOrg();
  const sessions = useLoad(() => api.sessions(), [api]);
  const usable = useMemo(() => (sessions.data?.items ?? []).filter((s) => s.status !== "PLANNED" && s.status !== "CANCELLED").sort((a, b) => b.scheduled_on.localeCompare(a.scheduled_on)), [sessions.data]);
  const [chosen, setChosen] = useState<string | null>(initial);
  const id = chosen ?? usable[0]?.id ?? null;
  const report = useLoad(() => api.sessionReport(id as string), [api, id], { enabled: !!id });
  const current = usable.find((s) => s.id === id);
  if (sessions.loading && !sessions.data) return <Spinner label={t.common.loading} />;
  if (!id) return <Alert>{t.reports.noSession}</Alert>;
  return (
    <div className="space-y-5">
      <Toolbar>
        <Field label={t.reports.chooseSession} htmlFor="rep-session">
          <Select id="rep-session" value={id} onChange={(e) => setChosen(e.target.value)} className="sm:min-w-72">
            {usable.map((s) => (
              <option key={s.id} value={s.id}>
                {fmt(t.sessions.number, { n: s.number })} · {formatDate(s.scheduled_on, locale)}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex flex-wrap items-start gap-2">
          <PrintButton />
          <PdfButton variant="primary" load={() => api.sessionReportPdf(id)} filename={safeFilename(ctx.organization.slug, "compte-rendu", current?.number ?? "")} />
        </div>
      </Toolbar>
      {report.error ? <Alert tone="error">{errorText(report.error)}</Alert> : null}
      {report.loading && !report.data ? <Spinner label={t.common.loading} /> : report.data && <SessionReportSheet report={report.data} organization={ctx.organization.name} logoUrl={ctx.organization.logo_url} />}
    </div>
  );
}

function MemberStatement() {
  const { t } = useI18n();
  const errorText = useErrorText();
  const { api, ctx } = useActiveOrg();
  const members = useLoad(() => api.members(), [api]);
  const [chosen, setChosen] = useState<string | null>(null);
  const id = chosen ?? ctx.my_membership_id ?? members.data?.[0]?.id ?? null;
  const st = useLoad(() => api.statement(id as string), [api, id], { enabled: !!id });
  const name = members.data?.find((m) => m.id === id)?.full_name ?? "membre";
  return (
    <div className="space-y-5">
      <Toolbar>
        <Field label={t.statement.choose} htmlFor="rep-member">
          <Select id="rep-member" value={id ?? ""} onChange={(e) => setChosen(e.target.value)} className="sm:min-w-72">
            {(members.data ?? []).map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name}
              </option>
            ))}
          </Select>
        </Field>
        {id && (
          <div className="flex flex-wrap items-start gap-2">
            <PrintButton />
            <PdfButton variant="primary" load={() => api.statementPdf(id)} filename={safeFilename(ctx.organization.slug, "situation", name)} />
          </div>
        )}
      </Toolbar>
      {st.error ? <Alert tone="error">{errorText(st.error)}</Alert> : null}
      {st.loading && !st.data ? <Spinner label={t.common.loading} /> : st.data && <StatementSheet statement={st.data} organization={ctx.organization.name} logoUrl={ctx.organization.logo_url} />}
    </div>
  );
}

function ReportsInner() {
  const { t } = useI18n();
  const { can } = useActiveOrg();
  const params = useSearchParams();
  const seance = params.get("seance");
  const all = can("reports.read_all");
  const [tab, setTab] = useState<Tab>(seance || !all ? "session" : "financial");
  const tabs: { id: Tab; label: string }[] = [
    ...(all ? [{ id: "financial" as const, label: t.reports.financial }] : []),
    { id: "session", label: t.reports.sessionReport },
    ...(all ? [{ id: "member" as const, label: t.reports.memberStatement }] : []),
  ];
  return (
    <>
      <PageTitle title={t.reports.title} lead={t.reports.lead} />
      <div className="space-y-5">
        {tabs.length > 1 && (
          <div className="no-print">
            <Tabs<Tab> label={t.reports.title} value={tab} onChange={setTab} tabs={tabs} />
          </div>
        )}
        {tab === "financial" && all && <Financial />}
        {tab === "session" && <SessionReport initial={seance} />}
        {tab === "member" && all && <MemberStatement />}
      </div>
    </>
  );
}

export default function ReportsPage() {
  const { t } = useI18n();
  return (
    <Suspense fallback={<Spinner label={t.common.loading} />}>
      <ReportsInner />
    </Suspense>
  );
}
