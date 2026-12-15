import type { Metadata } from "next";
import { GuidesPageView } from "@/components/site/guides-page";
import { getDictionary } from "@/i18n";
import { fetchGuidesInfo } from "@/lib/guides";
import { isLocale } from "@/lib/routing";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/guides">): Promise<Metadata> {
  const { locale } = await params;
  const t = getDictionary(isLocale(locale) ? locale : "fr");
  return { title: t.guidesPage.title, description: t.guidesPage.lead };
}

export default async function GuidesPage() {
  const guides = await fetchGuidesInfo();
  return <GuidesPageView guides={guides} />;
}
