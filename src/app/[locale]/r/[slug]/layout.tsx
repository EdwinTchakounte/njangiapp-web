import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ORG_DOMAIN } from "@/lib/config";
import { isLocale, slugFromHost } from "@/lib/routing";
import { OrgBaseProvider } from "@/components/org/org-base";

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

/** Espace d'une réunion : décide du préfixe des liens selon l'hôte (sous-domaine ou accès par chemin). */
export default async function OrgLayout({ children, params }: LayoutProps<"/[locale]/r/[slug]">) {
  const { locale, slug } = await params;
  if (!isLocale(locale) || !SLUG_RE.test(slug)) notFound();
  const h = await headers();
  const hostSlug = h.get("x-org-slug") ?? slugFromHost(h.get("x-forwarded-host") ?? h.get("host"), ORG_DOMAIN);
  const basePath = hostSlug === slug ? `/${locale}` : `/${locale}/r/${slug}`;
  return (
    <OrgBaseProvider slug={slug} basePath={basePath}>
      {children}
    </OrgBaseProvider>
  );
}
