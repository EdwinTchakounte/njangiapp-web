import type { Metadata, Viewport } from "next";
import { Inter, Montserrat } from "next/font/google";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { I18nProvider } from "@/i18n/provider";
import { SITE_URL } from "@/lib/config";
import { isLocale, LOCALES } from "@/lib/routing";
import { SessionProvider } from "@/lib/session";
import "../globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: ["600", "700", "800"], display: "swap" });

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = getDictionary(isLocale(locale) ? locale : "fr");
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${t.brand.name} · ${t.brand.tagline}`, template: `%s · ${t.brand.name}` },
    description: t.site.heroLead,
    applicationName: t.brand.name,
  };
}

export const viewport: Viewport = { themeColor: "#052914" };

export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} className={`${inter.variable} ${montserrat.variable} h-full antialiased`}>
      <body className="min-h-full">
        <I18nProvider locale={locale} dict={getDictionary(locale)}>
          <SessionProvider>{children}</SessionProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
