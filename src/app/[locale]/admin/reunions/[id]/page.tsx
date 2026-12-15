"use client";

import { use, useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, Building2, CalendarClock, Crown, ExternalLink, Mail, Users } from "lucide-react";
import { localized } from "@/i18n";
import { formatDate, formatXaf, useErrorText, useI18n } from "@/i18n/provider";
import { admin } from "@/lib/api/endpoints";
import type { AdminOrganizationDetail, GrantResult, Plan } from "@/lib/api/types";
import { organizationOrigin } from "@/lib/config";
import { Alert, Badge, Button, Card, EmptyState, Field, IconBubble, Input, Select, Spinner, Stat } from "@/components/ui";
import { useAsk } from "@/components/ui/ask";

export default function AdminOrganizationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const [org, setOrg] = useState<AdminOrganizationDetail | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [presEmail, setPresEmail] = useState("");
  const [presName, setPresName] = useState("");
  const [planCode, setPlanCode] = useState("");
  const [ask, dialog] = useAsk();

  const load = useCallback(() => {
    admin.organization(id).then(setOrg).catch((e) => setError(errorText(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    // Arrivée depuis la création : ?cree=1 (lu ici plutôt que par useSearchParams, sans frontière Suspense).
    const created = new URLSearchParams(window.location.search).get("cree") === "1";
    admin
      .organization(id)
      .then((o) => {
        setOrg(o);
        if (created) setNotice(t.admin.created);
      })
      .catch((e) => setError(errorText(e)));
    admin
      .plans()
      .then((all) => {
        // Seuls les forfaits en vente s'attribuent ; les forfaits retirés restent lisibles dans l'historique.
        const onSale = all.filter((p) => p.active !== false);
        setPlans(onSale);
      })
      .catch(() => setPlans([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function run(key: string, action: () => Promise<unknown>, done: string) {
    setBusy(key);
    setError(null);
    setNotice(null);
    setWarning(null);
    try {
      const r = await action();
      // Forfait plus petit que la réunion : attribué avec un avertissement (réglage « accepter et prévenir »).
      const w = (r as GrantResult | null)?.warning;
      if (w) setWarning(locale === "en" ? w.message.body_en : w.message.body_fr);
      else setNotice(done);
      load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  if (!org) return error ? <Alert tone="error">{error}</Alert> : <Spinner label={t.common.loading} />;
  const url = org.url || organizationOrigin(org.slug);
  const suspended = org.status !== "active";

  // Le renouvellement propose la tranche qui correspond aux membres actifs : présélectionnée tant que rien n'est choisi.
  const renewalCode = org.tier?.renewal_plan?.code;
  const defaultPlan = plans.find((p) => p.code === renewalCode)?.code ?? plans.find((p) => !p.trial)?.code ?? plans[0]?.code ?? "";
  const selectedPlan = planCode || defaultPlan;
  const current = org.subscriptions?.find((x) => x.status === "active") ?? org.subscriptions?.[0];
  const members = org.members ?? [];
  const president = members.find((m) => m.roles.includes("president"));
  return (
    <>
      <Link href={`/${locale}/admin`} className="mb-3 inline-flex min-h-11 items-center gap-1.5 rounded-full pr-3 text-sm font-semibold text-green-strong hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> {t.admin.organizations}
      </Link>
      <section className="relative isolate mb-6 overflow-hidden rounded-sheet border border-line bg-white px-6 py-7 shadow-soft sm:px-8">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          <div className="blob -right-24 -top-28 h-72 w-80 bg-violet-soft" />
          <div className="blob -left-24 -bottom-36 h-64 w-72 bg-green-soft [animation-delay:-8s]" />
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <IconBubble icon={Building2} tone="violet" size="lg" />
            <div className="min-w-0">
              <p className="eyebrow">{t.admin.identity}</p>
              <h1 className="mt-2 font-display text-[28px] font-extrabold leading-tight tracking-[-0.025em] text-ink sm:text-[32px]">{org.name}</h1>
              <a href={url} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1.5 font-mono text-sm text-green-strong hover:underline">
                {url}
                <ExternalLink className="size-3.5" aria-hidden />
              </a>
            </div>
          </div>
          <Badge tone={suspended ? "red" : "green"} dot>
            {t.statuses[org.status] ?? org.status}
          </Badge>
        </div>
      </section>
      <div className="flex flex-col gap-5">
        {notice && <Alert tone="success">{notice}</Alert>}
        {warning && (
          <Alert tone="warning">
            <strong className="font-semibold">{t.admin.grantPlanWarning}</strong> {warning}
          </Alert>
        )}
        {error && <Alert tone="error">{error}</Alert>}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={Users} label={t.admin.kpiMembers} value={members.length} />
          <Stat
            icon={BadgeCheck}
            label={t.admin.plan}
            value={
              <span className="flex flex-wrap items-center gap-2">
                {current?.plan_code ?? "—"}
                {org.tier?.over && <Badge tone="gold">{t.admin.tierOver}</Badge>}
              </span>
            }
            tone="green"
          />
          <Stat icon={CalendarClock} label={t.admin.colEnds} value={<span className="text-lg sm:text-xl">{formatDate(current?.ends_at, locale)}</span>} tone="orange" />
          <Stat icon={Crown} label={t.admin.president} value={<span className="block truncate text-lg sm:text-xl">{president?.full_name ?? "—"}</span>} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h2 className="font-display text-lg font-bold text-ink">{t.admin.changePresident}</h2>
            <p className="mb-4 mt-1 text-sm text-muted">{t.admin.presidentHint}</p>
            <form
              className="flex flex-col gap-4"
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                run("president", () => admin.changePresident(id, { email: presEmail.trim(), full_name: presName.trim() }), t.admin.changePresidentDone);
              }}
            >
              <Field label={t.admin.presidentName} htmlFor="pres_name">
                <Input id="pres_name" required value={presName} onChange={(e) => setPresName(e.target.value)} />
              </Field>
              <Field label={t.admin.presidentEmail} htmlFor="pres_email">
                <Input id="pres_email" type="email" required value={presEmail} onChange={(e) => setPresEmail(e.target.value)} />
              </Field>
              <Button type="submit" variant="secondary" busy={busy === "president"}>
                {t.admin.changePresident}
              </Button>
            </form>
          </Card>

          <Card>
            <h2 className="mb-4 font-display text-lg font-bold text-ink">{t.admin.grantPlan}</h2>
            <form
              className="flex flex-col gap-4 sm:flex-row sm:items-end"
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                run("plan", () => admin.grantPlan(id, selectedPlan), t.admin.grantPlanDone);
              }}
            >
              <div className="flex-1">
                <Field label={t.admin.plan} htmlFor="grant_plan">
                  <Select id="grant_plan" value={selectedPlan} onChange={(e) => setPlanCode(e.target.value)}>
                    {plans.map((p) => (
                      <option key={p.code} value={p.code}>
                        {localized(p, locale)} · {p.price_xaf === 0 ? t.common.free : formatXaf(p.price_xaf, locale)}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Button type="submit" busy={busy === "plan"}>
                {t.admin.grantPlan}
              </Button>
            </form>
            {org.tier?.renewal_plan && (
              <p className="mt-3 text-sm text-muted">
                {t.admin.renewalPlan} : <span className="font-semibold text-ink">{localized(org.tier.renewal_plan, locale)}</span> ({org.tier.members}{" "}
                {t.admin.kpiMembers.toLowerCase()})
              </p>
            )}
            {!!org.subscriptions?.length && (
              <>
                <h3 className="mb-3 mt-6 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">{t.admin.subscriptions}</h3>
                <ol className="relative space-y-3 border-l border-line pl-5">
                  {org.subscriptions.map((x, i) => (
                    <li key={x.id ?? i} className="relative">
                      <span className={x.status === "active" ? "absolute -left-[26px] top-1.5 size-3 rounded-full bg-green ring-4 ring-green-soft" : "absolute -left-[25px] top-1.5 size-2.5 rounded-full bg-line"} aria-hidden />
                      <p className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-semibold text-ink">{x.plan_code}</span>
                        {x.status && <Badge tone={x.status === "active" ? "green" : "neutral"}>{x.status}</Badge>}
                      </p>
                      <p className="text-[13px] text-muted">
                        {formatDate(x.starts_at, locale)} → {formatDate(x.ends_at, locale)}
                      </p>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </Card>
        </div>

        <div className="overflow-hidden rounded-card border border-line/90 bg-white shadow-soft">
          <h2 className="border-b border-line px-5 py-4 font-display text-lg font-bold text-ink">
            {t.admin.members} <span className="text-muted">· {members.length}</span>
          </h2>
          {members.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={Users} title={t.members.empty} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table min-w-[620px]">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">{t.common.fullName}</th>
                    <th scope="col">{t.members.roles}</th>
                    <th scope="col">{t.common.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td className="num text-muted">{m.number ?? "—"}</td>
                      <td>
                        <span className="font-semibold text-ink">{m.full_name}</span>
                        <span className="block text-xs text-muted">{m.email}</span>
                      </td>
                      <td>
                        <span className="flex flex-wrap gap-1">
                          {m.roles.map((r) => (
                            <Badge key={r} tone={r === "president" ? "orange" : r === "member" ? "neutral" : "green"}>
                              {t.roles[r] ?? r}
                            </Badge>
                          ))}
                        </span>
                      </td>
                      <td>
                        <Badge tone={m.has_account === false ? "gold" : m.status === "active" ? "green" : "red"}>{m.has_account === false ? t.statuses.invited : t.statuses[m.status] ?? m.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!!org.pending_invitations?.length && (
          <Card>
            <h2 className="mb-3 font-display text-lg font-bold text-ink">{t.admin.pendingInvitations}</h2>
            <ul className="divide-y divide-line text-sm">
              {org.pending_invitations.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span className="flex items-center gap-2">
                    <Mail className="size-4 text-green-strong" aria-hidden /> {i.email}
                  </span>
                  <span className="text-muted">{formatDate(i.expires_at, locale)}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <section className="flex flex-col gap-4 rounded-card border border-red-ink/20 bg-red-soft/50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">{t.admin.dangerZone}</h2>
            <p className="mt-1 text-sm text-muted">{t.admin.dangerLead}</p>
          </div>
          <Button
            variant={suspended ? "primary" : "danger"}
            busy={busy === "status"}
            onClick={async () => {
              if (!suspended && !(await ask({ title: t.admin.suspend, message: t.admin.suspendConfirm, danger: true, confirmLabel: t.admin.suspend }))) return;
              run("status", () => admin.updateOrganization(id, { status: suspended ? "active" : "suspended" }), suspended ? t.admin.reactivate : t.admin.suspend);
            }}
          >
            {suspended ? t.admin.reactivate : t.admin.suspend}
          </Button>
        </section>
      </div>
      {dialog}
    </>
  );
}
