import type { Metadata } from "next";
import { LegalView } from "@/components/site/legal";
import { legalTexts } from "@/i18n/legal";
import { isLocale } from "@/lib/routing";

export async function generateMetadata({ params }: PageProps<"/[locale]/conditions">): Promise<Metadata> {
  const { locale } = await params;
  const doc = legalTexts[isLocale(locale) ? locale : "fr"].terms;
  return { title: doc.title, description: doc.lead };
}

export default function Page() {
  return <LegalView kind="terms" />;
}
