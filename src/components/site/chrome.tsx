"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Mail, MapPin, Menu, Phone, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useSession } from "@/lib/session";
import { cx } from "@/lib/cx";
import { LangSwitch } from "@/components/shell/lang-switch";
import { fmt } from "@/i18n";
import { SITE_URL } from "@/lib/config";
import { ANNEE_COPYRIGHT, IDENTITE, LEGAL_ORDER, PRODUIT, legalHref, legalLabel } from "@/lib/identite";
import { BRAND, Logo } from "@/components/ui/logo";
import { IconBubble } from "@/components/ui/icon-bubble";
import { useReveal } from "./reveal";

function useAnchors() {
  const { locale, t } = useI18n();
  const n = t.site.nav;
  const home = `/${locale}`;
  return {
    home,
    links: [
      { href: `${home}#fonctionnalites`, label: n.features },
      { href: `${home}#fonctionnement`, label: n.how },
      { href: `${home}#etats`, label: n.paper },
      { href: `${home}#forfaits`, label: n.plans },
      { href: `/${locale}/application`, label: n.app },
      { href: `/${locale}/guides`, label: n.guides },
      { href: `${home}#questions`, label: n.faq },
      { href: `${home}#contact`, label: n.contact },
    ],
  };
}

/** Lien vers l'espace de l'utilisateur connecté (console ou choix de réunion), sinon vers la connexion. */
function useAccountLink() {
  const { locale, t } = useI18n();
  const { status, me } = useSession();
  if (status === "signedIn" && me) {
    return { href: me.is_super_admin ? `/${locale}/admin` : `/${locale}/reunions`, label: me.is_super_admin ? t.chooser.admin : t.site.nav.mySpace };
  }
  return { href: `/${locale}/connexion`, label: t.site.nav.signIn };
}

/**
 * En-tête de la vitrine : pilule blanche flottante posée à quelques pixels du bord, logo compact (emblème et nom),
 * ombre douce qui se renforce au défilement.
 */
export function SiteHeader() {
  const { t } = useI18n();
  const n = t.site.nav;
  const { home, links } = useAnchors();
  const account = useAccountLink();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);
  const linkCls = "whitespace-nowrap rounded-full px-3 py-2 text-[14px] font-semibold text-muted transition hover:bg-green-soft hover:text-green-strong";
  return (
    <header className="fixed inset-x-0 top-0 z-40 px-2 pt-2 sm:px-4 sm:pt-3">
      <div
        className={cx(
          "mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 rounded-full border bg-white/85 pl-3 pr-2 backdrop-blur-xl backdrop-saturate-150 transition-all duration-500 sm:pl-4",
          scrolled || open ? "border-line shadow-float" : "border-line/70 shadow-soft",
        )}
      >
        <Link href={home} className="flex min-h-11 shrink-0 items-center rounded-full pr-2" aria-label={t.brand.name}>
          <Logo variant="compact" size={38} priority />
        </Link>
        <nav className="hidden items-center gap-0.5 xl:flex" aria-label={n.main}>
          {/* « Contact » reste dans le pied de page et le menu mobile : la pilule garde sa place pour le bouton d'essai. */}
          {links.filter((l) => !l.href.endsWith("#contact")).map((l) => (
            <a key={l.href} href={l.href} className={linkCls}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <LangSwitch />
          <Link href={account.href} className="hidden h-11 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold text-ink transition hover:bg-green-soft hover:text-green-strong xl:inline-flex">
            {account.label}
          </Link>
          <a href={`${home}#forfaits`} className="hidden h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-green px-5 text-sm font-semibold text-white shadow-button transition hover:-translate-y-0.5 hover:bg-green-strong sm:inline-flex">
            {n.start} <ArrowUpRight className="size-4" strokeWidth={2} aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="flex size-11 items-center justify-center rounded-full text-ink transition hover:bg-green-soft xl:hidden"
            aria-expanded={open}
            aria-label={open ? n.close : n.menu}
          >
            {open ? <X className="size-6" strokeWidth={1.75} aria-hidden /> : <Menu className="size-6" strokeWidth={1.75} aria-hidden />}
          </button>
        </div>
      </div>
      {open && (
        <div className="mx-auto mt-2 max-h-[calc(100dvh-6rem)] max-w-7xl overflow-y-auto rounded-[28px] border border-line bg-white p-3 shadow-float animate-page-in xl:hidden">
          <nav aria-label={n.mobile} className="grid gap-1">
            {links.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center rounded-[16px] px-4 text-[15px] font-semibold text-ink hover:bg-green-soft hover:text-green-strong">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="mt-3 grid gap-2 border-t border-line px-1 pt-4">
            <a href={`${home}#forfaits`} onClick={() => setOpen(false)} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-green px-6 font-semibold text-white shadow-button">
              {n.start} <ArrowRight className="size-4" aria-hidden="true" />
            </a>
            <Link href={account.href} className="inline-flex h-12 items-center justify-center rounded-full border border-line bg-white px-6 font-semibold text-ink">
              {account.label}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

/** Bandeau d'appel à l'action placé avant le pied de page : carte claire à halos doux, bande de dégradé en haut. */
export function CtaBand() {
  const { locale, t } = useI18n();
  const c = t.site.cta;
  return (
    <section className="px-4 pb-14 sm:px-6 sm:pb-20">
      <div className="reveal relative isolate mx-auto max-w-6xl overflow-hidden rounded-[32px] border border-line bg-white px-6 py-12 text-center shadow-lift sm:px-12 sm:py-16">
        <span className="bg-brand absolute inset-x-0 top-0 h-1.5" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          <div className="blob -left-24 -top-24 h-72 w-80 bg-orange-soft" />
          <div className="blob -bottom-28 -right-20 h-80 w-96 bg-green-soft [animation-delay:-10s]" />
        </div>
        <Image src={BRAND.mark.src} alt="" width={BRAND.mark.w} height={BRAND.mark.h} className="mx-auto size-16" />
        <h2 className="type-h2 mx-auto mt-5 max-w-[22ch] text-ink">{c.title}</h2>
        <p className="mx-auto mt-3 max-w-xl text-[17px] text-muted">{c.text}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <a href={`/${locale}#forfaits`} className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-green px-7 font-semibold text-white shadow-button transition hover:-translate-y-0.5 hover:bg-green-strong">
            {c.start} <ArrowRight className="size-4" aria-hidden="true" />
          </a>
          <Link href={`/${locale}/connexion`} className="inline-flex h-14 items-center justify-center rounded-full border border-line bg-white px-7 font-semibold text-ink shadow-soft transition hover:border-line-strong hover:bg-subtle">
            {c.signIn}
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Liens juridiques du pied de page, toujours vers le site principal (absents des sous-domaines de réunion) : Mentions légales · Conditions d'utilisation et de vente · Confidentialité. */
export function LegalLinks({ className, linkClassName }: { className?: string; linkClassName?: string }) {
  const { locale } = useI18n();
  return (
    <ul className={cx("flex flex-wrap items-center gap-x-1 gap-y-0", className)}>
      {LEGAL_ORDER.map((k, i) => (
        <li key={k} className="flex items-center gap-x-1">
          <a href={`${SITE_URL}${legalHref(k, locale)}`} className={cx("inline-flex min-h-11 items-center underline-offset-4 hover:underline", linkClassName)}>
            {legalLabel(k, locale)}
          </a>
          {i < LEGAL_ORDER.length - 1 && <span aria-hidden="true">·</span>}
        </li>
      ))}
    </ul>
  );
}

/** Ligne d'identité : « NjangiApp est un produit de ZAYRA GROUP SARL… » (identite.json, pied_de_page). */
export function identityLine(locale: "fr" | "en"): string {
  return fmt(IDENTITE.piedDePage[locale], { produit: PRODUIT });
}

export const COPYRIGHT = fmt(IDENTITE.copyright, { annee: ANNEE_COPYRIGHT });

export function Footer() {
  const { locale, t } = useI18n();
  const s = t.site;
  const { links } = useAnchors();
  const cols = [
    { title: s.footerCols.product, links: links.slice(0, 4) },
    { title: s.footerCols.resources, links: [...links.slice(4), { href: "/njangiapp.apk", label: t.site.app.download }] },
    {
      title: s.footerCols.account,
      links: [
        { href: `/${locale}/connexion`, label: t.common.signIn },
        { href: `/${locale}/mot-de-passe-oublie`, label: t.login.forgot },
      ],
    },
  ];
  const linkCls = "inline-flex min-h-11 items-center text-muted transition hover:text-green-strong";
  const contactCls = "inline-flex min-h-11 items-center gap-2.5 text-muted transition hover:text-green-strong";
  return (
    <footer className="border-t border-line bg-subtle">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-8 px-5 pb-8 pt-14 sm:grid-cols-4 sm:px-8 sm:pt-16 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1.55fr]">
        <div className="col-span-2 sm:col-span-4 lg:col-span-1">
          <Logo variant="full" size={124} name={t.brand.name} />
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-orange-strong">{s.footerSlogan}</p>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">{s.footerTagline}</p>
          <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-faint">{identityLine(locale)}</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink">{c.title}</p>
            <ul className="mt-3 space-y-0.5 text-sm">
              {c.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className={linkCls}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="col-span-2 sm:col-span-1">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink">{s.footerCols.contact}</p>
          <ul className="mt-3 space-y-0.5 text-sm">
            {IDENTITE.telephones.map((tel, i) => (
              <li key={tel}>
                <a href={IDENTITE.telephonesLiens[i]} className={cx(contactCls, "num whitespace-nowrap")}>
                  <IconBubble icon={Phone} tone="green" size="xs" /> {tel}
                </a>
              </li>
            ))}
            <li>
              <a href={`mailto:${IDENTITE.email}`} className={cx(contactCls, "[overflow-wrap:anywhere] lg:whitespace-nowrap")}>
                <IconBubble icon={Mail} tone="blue" size="xs" /> {IDENTITE.email}
              </a>
            </li>
            <li className="inline-flex min-h-11 items-center gap-2.5 text-muted">
              <IconBubble icon={MapPin} tone="orange" size="xs" /> {IDENTITE.siege[locale]}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-5 py-5 text-xs text-muted sm:px-8 md:flex-row md:items-center md:justify-between md:gap-6">
          <span className="py-2 md:py-0">
            {COPYRIGHT} · {s.footerRights}
          </span>
          <LegalLinks className="text-muted" linkClassName="hover:text-green-strong" />
        </div>
        <div className="mx-auto max-w-6xl px-5 pb-6 text-xs text-faint sm:px-8">
          <span>{s.footerLegal}</span>
        </div>
      </div>
    </footer>
  );
}

/** Coquille d'une page de la vitrine : lien d'évitement, en-tête, apparition au défilement, appel à l'action, pied. */
export function SitePage({ children, cta = true }: { children: ReactNode; cta?: boolean }) {
  const ref = useReveal<HTMLDivElement>();
  const { t } = useI18n();
  return (
    <div ref={ref} className="site-shell flex min-h-screen flex-col overflow-x-clip bg-white">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-ink focus:shadow-lift">
        {t.site.nav.skip}
      </a>
      <SiteHeader />
      <main id="contenu" className="flex-1">
        {children}
      </main>
      {cta && <CtaBand />}
      <Footer />
    </div>
  );
}
