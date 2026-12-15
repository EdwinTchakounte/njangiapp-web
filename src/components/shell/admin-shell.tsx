"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Building2, Globe, Plus } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useSession } from "@/lib/session";
import { Alert, Spinner } from "@/components/ui";
import { AppShell } from "./app-shell";

/** Console Horus-Lab : réservée au super-administrateur (le serveur le vérifie aussi sur chaque route /admin). */
export function AdminShell({ children }: { children: ReactNode }) {
  const { locale, t } = useI18n();
  const { status, me, signOut } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "signedOut") router.replace(`/${locale}/connexion`);
  }, [status, locale, router]);

  const base = `/${locale}/admin`;
  return (
    <AppShell
      title={t.admin.title}
      subtitle="Horus-Lab"
      groups={[
        {
          items: [
            { href: base, label: t.admin.organizations, icon: Building2, exact: true, tone: "violet" },
            { href: `${base}/reunions/nouvelle`, label: t.admin.newOrganization, icon: Plus, tone: "green" },
          ],
        },
      ]}
      footerLinks={[{ href: `/${locale}`, label: t.brand.name, icon: Globe, external: true, tone: "blue" }]}
      user={me?.full_name}
      userRole={me?.is_super_admin ? "Horus-Lab" : null}
      onSignOut={me ? () => void signOut().then(() => router.replace(`/${locale}/connexion`)) : undefined}
    >
      {!me ? (
        <div className="pt-10">
          <Spinner label={t.common.loading} />
        </div>
      ) : me.is_super_admin ? (
        children
      ) : (
        <div className="pt-10">
          <Alert tone="error">{t.admin.notAllowed}</Alert>
        </div>
      )}
    </AppShell>
  );
}
