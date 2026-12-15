"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, ShieldCheck, Users } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { openOrganization, useSession } from "@/lib/session";
import { NarrowPage } from "@/components/shell/site-header";
import { Alert, Badge, ButtonLink, Card, IconBubble, PageTitle, Spinner } from "@/components/ui";

/** Choix de la réunion pour un utilisateur membre de plusieurs réunions. */
export default function ChooserPage() {
  const { locale, t } = useI18n();
  const { status, me } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "signedOut") router.replace(`/${locale}/connexion`);
  }, [status, locale, router]);

  if (!me) return <NarrowPage><Spinner label={t.common.loading} /></NarrowPage>;
  return (
    <NarrowPage>
      <PageTitle title={t.chooser.title} lead={t.chooser.lead} />
      {me.is_super_admin && (
        <ButtonLink href={`/${locale}/admin`} variant="secondary" className="mb-4 w-full">
          <ShieldCheck className="size-4" aria-hidden />
          {t.chooser.admin}
        </ButtonLink>
      )}
      {me.memberships.length === 0 ? (
        <Alert>{t.chooser.empty}</Alert>
      ) : (
        <ul className="flex flex-col gap-3">
          {me.memberships.map((m) => (
            <li key={m.id}>
              <Card className="p-0 sm:p-0">
                <button type="button" onClick={() => openOrganization(m, locale)} className="group flex min-h-16 w-full items-center justify-between gap-3 rounded-card px-4 py-4 text-left transition hover:bg-subtle">
                  <IconBubble icon={Users} tone="green" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-lg font-bold text-ink">{m.organization.name}</span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {m.roles.map((r) => (
                        <Badge key={r}>{t.roles[r] ?? r}</Badge>
                      ))}
                    </span>
                  </span>
                  <ChevronRight className="size-5 text-faint transition group-hover:translate-x-0.5 group-hover:text-green-strong" strokeWidth={1.75} aria-hidden />
                </button>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </NarrowPage>
  );
}
