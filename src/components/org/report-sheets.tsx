"use client";

import { fmt, localized } from "@/i18n";
import { formatDate, useI18n } from "@/i18n/provider";
import type { Deposit, FinancialReport, SessionReport, Statement } from "@/lib/api/types";
import { formatAmount, sum } from "@/lib/format";
import { dueLabel } from "@/lib/bami";
import { PaperFigures, PaperHeading, PaperSheet, PaperTable, SignatureBoxes } from "@/components/paper/paper";
import { DueBadge } from "./bits";

function useMoney() {
  const { locale } = useI18n();
  return (n: number | null | undefined) => formatAmount(n, locale, { currency: false });
}

function Generated() {
  const { locale, t } = useI18n();
  return <span>{fmt(t.reports.generatedOn, { date: formatDate(new Date().toISOString(), locale) })} · NjangiApp</span>;
}

/** Compte rendu de séance : présences, encaissements par caisse, versements, sanctions, à déposer, texte. */
export function SessionReportSheet({ report, organization, logoUrl }: { report: SessionReport; organization: string; logoUrl?: string | null }) {
  const { locale, t } = useI18n();
  const m = useMoney();
  const count = (s: string) => report.attendance.filter((a) => a.status === s).length;
  const contributions = report.dues.filter((d) => d.kind === "contribution");
  const sanctions = report.sanctions ?? report.dues.filter((d) => d.kind === "sanction");
  const payments = report.payments ?? [];
  return (
    <PaperSheet
      docType={t.reports.sessionReport}
      organization={organization}
      logoUrl={logoUrl}
      subtitle={`${fmt(t.sessions.number, { n: report.number })} · ${formatDate(report.scheduled_on, locale)}`}
      meta={<span>{t.sessions.statuses[report.status]}{report.rule_set_version ? ` · ${fmt(t.sessions.rulesVersion, { n: report.rule_set_version })}` : ""}</span>}
      footer={<Generated />}
    >
      <PaperFigures
        items={[
          { label: t.sessions.expected, value: m(report.totals?.expected ?? sum(contributions, (d) => d.amount)) },
          { label: t.sessions.collected, value: m(report.totals?.paid ?? sum(contributions, (d) => d.paid)), tone: "green" },
          { label: t.sessions.remaining, value: m(report.totals?.remaining ?? sum(contributions, (d) => d.remaining)), tone: "orange" },
          { label: t.sessions.toDeposit, value: m(report.to_deposit ?? 0) },
        ]}
      />
      <section>
        <PaperHeading>{t.sessions.tabs.attendance}</PaperHeading>
        <p className="text-muted">{fmt(t.reports.attendanceSummary, { present: count("present"), late: count("late"), excused: count("excused"), absent: count("absent") })}</p>
      </section>
      <section>
        <PaperHeading>{t.sessions.byFund}</PaperHeading>
        <PaperTable
          head={[t.sessions.fund, t.sessions.expected, t.sessions.collected]}
          numeric={[1, 2]}
          rows={report.funds.map((f) => [localized(f, locale), m(f.expected), m(f.collected)])}
          foot={[t.reports.total, m(sum(report.funds, (f) => f.expected)), m(sum(report.funds, (f) => f.collected))]}
        />
      </section>
      {payments.length > 0 && (
        <section>
          <PaperHeading>{t.payments.title}</PaperHeading>
          <PaperTable
            head={[t.sessions.member, t.payments.channel, t.payments.amount]}
            numeric={[2]}
            rows={payments.map((p) => [p.full_name, t.payments.channels[p.channel] ?? p.channel, m(p.amount)])}
            foot={[t.reports.total, "", m(sum(payments, (p) => p.amount))]}
          />
        </section>
      )}
      <section>
        <PaperHeading>{t.sessions.tabs.sanctions}</PaperHeading>
        {sanctions.length === 0 ? (
          <p className="text-muted">{t.sessions.noSanctions}</p>
        ) : (
          <PaperTable
            head={[t.sessions.member, t.sessions.sanctionReason, t.sessions.due, t.common.status]}
            numeric={[2]}
            rows={sanctions.map((d) => [d.full_name, d.reason ?? "—", m(d.amount), <DueBadge key={d.id} status={d.status} />])}
          />
        )}
      </section>
      {report.minutes && (
        <section>
          <PaperHeading>{t.sessions.tabs.minutes}</PaperHeading>
          <p className="whitespace-pre-line leading-relaxed">{report.minutes}</p>
        </section>
      )}
      <SignatureBoxes labels={[t.reports.signPresident, t.reports.signSecretary]} />
    </PaperSheet>
  );
}

/** État financier sur une période : soldes par caisse, dépôts bancaires, situation des membres. */
export function FinancialSheet({ report, organization, logoUrl }: { report: FinancialReport; organization: string; logoUrl?: string | null }) {
  const { locale, t } = useI18n();
  const m = useMoney();
  const totals = {
    opening: report.totals.opening ?? sum(report.funds, (f) => f.opening),
    inflows: report.totals.inflows ?? sum(report.funds, (f) => f.inflows),
    outflows: report.totals.outflows ?? sum(report.funds, (f) => f.outflows),
    closing: report.totals.closing ?? sum(report.funds, (f) => f.closing),
  };
  const deposits: Deposit[] = Array.isArray(report.deposits) ? report.deposits : [];
  return (
    <PaperSheet
      docType={t.reports.financial}
      organization={organization}
      logoUrl={logoUrl}
      subtitle={fmt(t.reports.period, { from: formatDate(report.period.from, locale), to: formatDate(report.period.to, locale) })}
      footer={<Generated />}
    >
      <PaperFigures
        items={[
          { label: t.reports.opening, value: m(totals.opening) },
          { label: t.reports.inflows, value: m(totals.inflows), tone: "green" },
          { label: t.reports.outflows, value: m(totals.outflows), tone: "orange" },
          { label: t.reports.closing, value: m(totals.closing) },
        ]}
      />
      <section>
        <PaperHeading>{t.balances.title}</PaperHeading>
        <PaperTable
          head={[t.reports.fund, t.reports.opening, t.reports.inflows, t.reports.outflows, t.reports.closing]}
          numeric={[1, 2, 3, 4]}
          rows={report.funds.map((f) => [localized(f, locale), m(f.opening), m(f.inflows), m(f.outflows), m(f.closing)])}
          foot={[t.reports.total, m(totals.opening), m(totals.inflows), m(totals.outflows), m(totals.closing)]}
        />
      </section>
      {deposits.length > 0 && (
        <section>
          <PaperHeading>{t.reports.depositsTitle}</PaperHeading>
          <PaperTable
            head={[t.deposits.date, t.deposits.bank, t.deposits.reference, t.payments.amount]}
            numeric={[3]}
            rows={deposits.map((d) => [formatDate(d.deposited_on, locale), d.bank, d.reference ?? "—", m(d.amount)])}
            foot={[t.reports.total, "", "", m(sum(deposits, (d) => d.amount))]}
          />
        </section>
      )}
      <section>
        <PaperHeading>{t.reports.membersTitle}</PaperHeading>
        <PaperTable
          head={[t.sessions.member, t.statement.due, t.statement.paid, t.statement.remaining, t.statement.sanctions]}
          numeric={[1, 2, 3, 4]}
          rows={report.members.map((x) => [x.full_name, m(x.due), m(x.paid), m(x.remaining), m(x.sanctions)])}
          foot={[t.reports.total, m(sum(report.members, (x) => x.due)), m(sum(report.members, (x) => x.paid)), m(sum(report.members, (x) => x.remaining)), m(sum(report.members, (x) => x.sanctions))]}
        />
      </section>
      <SignatureBoxes labels={[t.reports.signPresident, t.roles.treasurer]} />
    </PaperSheet>
  );
}

/** Situation d'un adhérent : chiffres clés, échéances et versements. */
export function StatementSheet({ statement, organization, logoUrl }: { statement: Statement; organization: string; logoUrl?: string | null }) {
  const { locale, t } = useI18n();
  const m = useMoney();
  const s = statement;
  return (
    <PaperSheet
      docType={t.statement.title}
      organization={organization}
      logoUrl={logoUrl}
      subtitle={`${s.member.full_name}${s.member.number ? ` · n° ${s.member.number}` : ""}`}
      footer={<Generated />}
    >
      <PaperFigures
        items={[
          { label: t.statement.due, value: m(s.totals.due) },
          { label: t.statement.paid, value: m(s.totals.paid), tone: "green" },
          { label: t.statement.remaining, value: m(s.totals.remaining), tone: s.totals.remaining > 0 ? "orange" : "green" },
          { label: t.statement.savings, value: m(s.totals.savings) },
        ]}
      />
      <section>
        <PaperHeading>{t.statement.dues}</PaperHeading>
        {s.dues.length === 0 ? (
          <p className="text-muted">{t.statement.empty}</p>
        ) : (
          <PaperTable
            head={[t.sessions.fund, t.sessions.due, t.sessions.paid, t.sessions.remaining, t.common.status]}
            numeric={[1, 2, 3]}
            rows={s.dues.map((d) => [
              <span key="f">
                {d.kind === "sanction" ? `${t.dues.sanction} · ${d.reason ?? ""}` : dueLabel(d, locale, t.bami.dues.kinds)}
                {d.session_number ? <span className="text-muted"> · n° {d.session_number}</span> : null}
              </span>,
              m(d.amount),
              m(d.paid),
              m(d.remaining),
              <DueBadge key="b" status={d.status} />,
            ])}
            foot={[t.reports.total, m(s.totals.due), m(s.totals.paid), m(s.totals.remaining), ""]}
          />
        )}
      </section>
      {s.payments.length > 0 && (
        <section>
          <PaperHeading>{t.statement.payments}</PaperHeading>
          <PaperTable
            head={[t.deposits.date, t.payments.channel, t.common.status, t.payments.amount]}
            numeric={[3]}
            rows={s.payments.map((p) => [formatDate(p.created_at, locale), t.payments.channels[p.channel] ?? p.channel, t.payments.statuses[p.status] ?? p.status, m(p.amount)])}
          />
        </section>
      )}
    </PaperSheet>
  );
}
