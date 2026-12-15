"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Building2, CheckCircle2, ChevronRight, Hourglass, Plus, Search, Users } from "lucide-react";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import { admin } from "@/lib/api/endpoints";
import type { AdminOrganization } from "@/lib/api/types";
import { Alert, Badge, Button, ButtonLink, EmptyState, Input, PageTitle, Spinner, Stat } from "@/components/ui";
import { PlatformSettings } from "@/components/admin/platform-settings";

export default function AdminOrganizationsPage() {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<AdminOrganization[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async (query: string, after: string | null) => {
      setBusy(true);
      setError(null);
      try {
        const page = await admin.organizations(query || undefined, after);
        setItems((prev) => (after && prev ? [...prev, ...page.items] : page.items));
        setCursor(page.next_cursor);
      } catch (e) {
        setError(errorText(e));
      } finally {
        setBusy(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    admin
      .organizations()
      .then((page) => {
        setItems(page.items);
        setCursor(page.next_cursor);
      })
      .catch((e) => setError(errorText(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const list = items ?? [];
  const kpis = {
    total: list.length,
    active: list.filter((o) => o.status === "active").length,
    trial: list.filter((o) => o.subscription?.plan_code === "test").length,
    members: list.reduce((n, o) => n + (o.members ?? 0), 0),
  };
  return (
    <>
      <PageTitle
        eyebrow="Horus-Lab"
        title={t.admin.organizations}
        lead={t.admin.lead}
        actions={
          <ButtonLink href={`/${locale}/admin/reunions/nouvelle`}>
            <Plus className="size-4" aria-hidden /> {t.admin.newOrganization}
          </ButtonLink>
        }
      />
      {items && (
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={Building2} label={t.admin.kpiTotal} value={kpis.total} />
          <Stat icon={CheckCircle2} label={t.admin.kpiActive} value={kpis.active} tone="green" />
          <Stat icon={Hourglass} label={t.admin.kpiTrial} value={kpis.trial} tone="orange" />
          <Stat icon={Users} label={t.admin.kpiMembers} value={kpis.members} />
        </div>
      )}
      <form
        className="mb-5 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          load(q.trim(), null);
        }}
      >
        <label className="relative block flex-1">
          <span className="sr-only">{t.common.search}</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input placeholder={t.admin.searchPlaceholder} value={q} onChange={(e) => setQ(e.target.value)} className="pl-11" />
        </label>
        <Button type="submit" variant="secondary">
          {t.common.search}
        </Button>
      </form>
      {error && <Alert tone="error">{error}</Alert>}
      {!items ? (
        !error && <Spinner label={t.common.loading} />
      ) : items.length === 0 ? (
        <EmptyState icon={Building2} title={t.admin.empty} text={t.empty.admin} />
      ) : (
        <div className="overflow-hidden rounded-card border border-line/90 bg-white shadow-soft">
          <div className="overflow-x-auto">
            <table className="data-table min-w-[720px]">
              <thead>
                <tr>
                  <th scope="col">{t.admin.colName}</th>
                  <th scope="col">{t.admin.colPlan}</th>
                  <th scope="col">{t.admin.colEnds}</th>
                  <th scope="col" className="text-right">
                    {t.admin.colMembers}
                  </th>
                  <th scope="col">{t.common.status}</th>
                  <th scope="col">
                    <span className="sr-only">{t.common.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/${locale}/admin/reunions/${o.id}`} className="font-semibold text-ink hover:text-green-strong hover:underline">
                        {o.name}
                      </Link>
                      <span className="mt-0.5 block font-mono text-xs text-muted">{o.slug}</span>
                    </td>
                    <td>{o.subscription ? <Badge tone={o.subscription.plan_code === "test" ? "gold" : "green"}>{o.subscription.plan_code}</Badge> : "—"}</td>
                    <td className="text-muted">{formatDate(o.subscription?.ends_at, locale)}</td>
                    <td className="num text-right font-semibold">{o.members ?? "—"}</td>
                    <td>
                      <Badge tone={o.status === "active" ? "green" : "red"}>{t.statuses[o.status] ?? o.status}</Badge>
                    </td>
                    <td className="text-right">
                      <Link href={`/${locale}/admin/reunions/${o.id}`} className="inline-flex min-h-11 items-center gap-1 rounded-control px-3 text-sm font-semibold text-green-strong hover:bg-green-soft">
                        {t.admin.open} <ChevronRight className="size-4" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {cursor && (
        <div className="mt-4 flex justify-center">
          <Button variant="secondary" busy={busy} onClick={() => load(q.trim(), cursor)}>
            {t.common.loadMore}
          </Button>
        </div>
      )}
      <PlatformSettings />
    </>
  );
}
