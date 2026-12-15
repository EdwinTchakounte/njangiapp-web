import type { Metadata } from "next";
import { AppPageView } from "@/components/site/app-page";
import { getDictionary } from "@/i18n";
import { fetchApkInfo } from "@/lib/app-release";
import { isLocale } from "@/lib/routing";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/application">): Promise<Metadata> {
  const { locale } = await params;
  const t = getDictionary(isLocale(locale) ? locale : "fr");
  return { title: t.appPage.title, description: t.appPage.lead };
}

export default async function ApplicationPage() {
  const info = await fetchApkInfo();
  return <AppPageView info={info} />;
}
