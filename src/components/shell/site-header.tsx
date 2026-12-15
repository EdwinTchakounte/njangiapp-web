"use client";

import { Fragment, type ReactNode } from "react";
import { BadgeCheck, Coins, Gavel, Receipt, type LucideIcon } from "lucide-react";
import { cx } from "@/lib/cx";
import { IconBubble } from "@/components/ui/icon-bubble";
import { Logo } from "@/components/ui/logo";
import { Photo } from "@/components/ui/photo";
import type { Tone } from "@/components/ui/tone";
import { LangSwitch } from "./lang-switch";
import { useI18n } from "@/i18n/provider";
import { COPYRIGHT, LegalLinks, SiteHeader as PillHeader, identityLine } from "@/components/site/chrome";
import { IDENTITE } from "@/lib/identite";

/** En-tête du site principal (pilule flottante de la vitrine). */
export function SiteHeader() {
  return <PillHeader />;
}

const PROMISE_TONES: Tone[] = ["green", "orange", "red", "blue"];
const PROMISE_ICONS: LucideIcon[] = [Receipt, Coins, Gavel, BadgeCheck];

/**
 * Mise en page des pages courtes (connexion, invitation, mot de passe) : sur grand écran, un panneau de marque clair à
 * gauche (photo d'une réunion, logo, promesse, engagements en bulles d'icônes) et le formulaire à droite ; sur mobile, le logo
 * complet puis le formulaire. `siteHeader` : en-tête de la vitrine (faux sur l'espace d'une réunion, où une barre
 * réduite logo et langue le remplace).
 */
export function NarrowPage({ children, siteHeader = true }: { children: ReactNode; siteHeader?: boolean }) {
  const { locale, t } = useI18n();
  return (
    <div className="site-shell relative isolate min-h-screen overflow-x-clip bg-white">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div className="bg-dots absolute inset-0 [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,#000_30%,transparent_100%)]" />
        <div className="blob -left-32 -top-40 h-[420px] w-[460px] bg-orange-soft" />
        <div className="blob -right-40 top-10 h-[440px] w-[480px] bg-green-soft [animation-delay:-11s]" />
      </div>
      {siteHeader ? (
        <PillHeader />
      ) : (
        <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4">
          <Logo variant="compact" size={38} priority />
          <LangSwitch />
        </header>
      )}
      <main id="contenu" className={cx("mx-auto grid w-full max-w-6xl items-stretch gap-8 px-4 pb-16 lg:grid-cols-[1fr_minmax(0,30rem)]", siteHeader ? "pt-28 sm:pt-32" : "pt-4 sm:pt-8")}>
        <aside className="relative hidden overflow-hidden rounded-[32px] border border-line bg-[linear-gradient(160deg,var(--color-green-soft)_0%,#fff_55%,var(--color-orange-soft)_130%)] p-10 shadow-soft lg:flex lg:flex-col lg:justify-between">
          <span className="bg-brand absolute inset-x-0 top-0 h-1.5" aria-hidden="true" />
          <div className="relative">
            <Photo name="groupe" priority sizes="640px" className="-mx-10 -mt-10 h-[270px]">
              <span className="absolute inset-x-0 bottom-0 h-20 bg-[linear-gradient(180deg,transparent,var(--color-green-soft))]" aria-hidden="true" />
            </Photo>
            <div className="relative -mt-16 flex size-[124px] items-center justify-center rounded-full border border-line bg-white shadow-lift">
              <Logo variant="full" size={86} name={t.brand.name} priority />
            </div>
            <p className="mt-6 font-display text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-ink">
              {t.site.hero.title1} <span className="text-green">{t.site.hero.title2}</span>
            </p>
          </div>
          <ul className="relative mt-10 space-y-3">
            {t.site.promises.slice(0, 4).map((p, i) => (
              <li key={p.t} className="flex items-center gap-3 text-[15px] font-medium text-ink">
                <IconBubble icon={PROMISE_ICONS[i]} tone={PROMISE_TONES[i]} size="sm" className="bg-white shadow-soft" />
                {p.t}
              </li>
            ))}
          </ul>
        </aside>
        <div className="flex flex-col justify-center gap-6">
          <div className="flex justify-center lg:hidden">
            <Logo variant="full" size={132} name={t.brand.name} priority />
          </div>
          <div className="[&>section]:rounded-[28px] [&>section]:p-6 [&>section]:shadow-lift sm:[&>section]:p-8">{children}</div>
        </div>
      </main>
      <footer className="mx-auto w-full max-w-6xl px-4 pb-8 text-xs text-muted">
        <div className="border-t border-line pt-4 lg:flex lg:items-start lg:justify-between lg:gap-8">
          <p className="max-w-2xl leading-relaxed">
            {identityLine(locale)}
            <br />
            {IDENTITE.telephones.map((tel, i) => (
              <Fragment key={tel}>
                {i > 0 && " · "}
                <a href={IDENTITE.telephonesLiens[i]} className="num whitespace-nowrap font-semibold text-ink hover:text-green-strong">
                  {tel}
                </a>
              </Fragment>
            ))}
            {" · "}
            <a href={`mailto:${IDENTITE.email}`} className="font-semibold text-ink hover:text-green-strong">
              {IDENTITE.email}
            </a>
          </p>
          <div className="mt-1 shrink-0 lg:mt-0 lg:text-right">
            <LegalLinks className="lg:justify-end" linkClassName="font-semibold text-ink hover:text-green-strong" />
            <p>{COPYRIGHT}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
