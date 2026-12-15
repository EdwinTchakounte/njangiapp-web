"use client";

import { useRouter } from "next/navigation";
import { useI18n } from "@/i18n/provider";
import { goHome } from "@/lib/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { NarrowPage } from "@/components/shell/site-header";
import { Card, PageTitle } from "@/components/ui";

export default function LoginPage() {
  const { locale, t } = useI18n();
  const router = useRouter();
  return (
    <NarrowPage>
      <Card>
        <PageTitle title={t.login.title} lead={t.login.lead} />
        <LoginForm forgotHref={`/${locale}/mot-de-passe-oublie`} onSignedIn={(me) => goHome(me, locale, router.push)} />
      </Card>
    </NarrowPage>
  );
}
