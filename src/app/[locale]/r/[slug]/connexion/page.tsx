"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fmt } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import { publicApi } from "@/lib/api/endpoints";
import { SITE_URL } from "@/lib/config";
import { LoginForm } from "@/components/auth/login-form";
import { useOrgBase } from "@/components/org/org-base";
import { NarrowPage } from "@/components/shell/site-header";
import { Card, PageTitle } from "@/components/ui";

/** Connexion sur l'espace d'une réunion : la session reste propre à ce sous-domaine. */
export default function OrgLoginPage() {
  const { locale, t } = useI18n();
  const { slug, href } = useOrgBase();
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    publicApi.organization(slug).then((o) => setName(o.name)).catch(() => setName(null));
  }, [slug]);

  return (
    <NarrowPage siteHeader={false}>
      <Card>
        <PageTitle eyebrow={name ? t.brand.name : undefined} title={name ?? t.login.title} lead={name ? fmt(t.login.orgLead, { name }) : t.login.lead} />
        <LoginForm forgotHref={`${SITE_URL}/${locale}/mot-de-passe-oublie`} onSignedIn={() => router.replace(href())} />
      </Card>
    </NarrowPage>
  );
}
