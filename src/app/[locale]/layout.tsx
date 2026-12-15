import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { I18nProvider } from "@/i18n/provider";
import { SITE_URL } from "@/lib/config";
import { isLocale, LOCALES } from "@/lib/routing";
import { SessionProvider } from "@/lib/session";
import "../globals.css";

// Polices embarquées (src/fonts, sous-ensemble latin, licence OFL) : aucune dépendance au réseau à la construction.
const inter = localFont({
  variable: "--font-inter",
  display: "swap",
  src: [
    { path: "../../fonts/Inter-Regular.woff2", weight: "400" },
    { path: "../../fonts/Inter-Medium.woff2", weight: "500" },
    { path: "../../fonts/Inter-SemiBold.woff2", weight: "600" },
    { path: "../../fonts/Inter-Bold.woff2", weight: "700" },
  ],
});
const montserrat = localFont({
  variable: "--font-montserrat",
  display: "swap",
  src: [
    { path: "../../fonts/Montserrat-SemiBold.woff2", weight: "600" },
    { path: "../../fonts/Montserrat-Bold.woff2", weight: "700" },
    { path: "../../fonts/Montserrat-ExtraBold.woff2", weight: "800" },
  ],
});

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
