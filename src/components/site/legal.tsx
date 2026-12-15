"use client";

/**
 * Pages juridiques (mentions légales, conditions, confidentialité), bandeau « projet » et phrase d'acceptation des
 * formulaires. Textes dans src/i18n/legal.ts ; identité et adresses dans src/lib/identite.ts.
 */

import Link from "next/link";
import { Fragment } from "react";
import { ArrowUp, FileText, Scale, ShieldCheck, TriangleAlert } from "lucide-react";
import { fmt } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import { legalTexts, type LegalBlock, type LegalDoc, type LegalTexts } from "@/i18n/legal";
import { IDENTITE, LEGAL_DRAFT, LEGAL_ORDER, LEGAL_UPDATED, legalHref, type LegalKind } from "@/lib/identite";
import { cx } from "@/lib/cx";
import { SitePage } from "./chrome";
import { PageHero } from "./decor";
import { PhotoCredits } from "@/components/ui/photo";

const ICONS = { terms: Scale, privacy: ShieldCheck, notice: FileText } as const;

function useLegal() {
  const { locale } = useI18n();
  return { locale, L: legalTexts[locale] };
}

function updatedLabel(L: LegalTexts, locale: string) {
  const date = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(LEGAL_UPDATED));
  return fmt(L.ui.updated, { date });
}

// --------------------------------------------------------------------------- texte enrichi

const PHONES: readonly string[] = IDENTITE.telephones;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TOKEN = new RegExp(`(\\{(?:email|terms|privacy|notice|offers)\\}|${PHONES.map(escape).join("|")})`, "g");

/** Rend un texte : {lien} devient un lien, un numéro officiel devient un lien tel:. */
export function RichText({ text, linkClassName }: { text: string; linkClassName?: string }) {
  const { L, locale } = useLegal();
  const cls = linkClassName ?? "font-semibold text-green-strong underline decoration-green/30 underline-offset-2 hover:decoration-green";
  return (
    <>
      {text.split(TOKEN).map((p, i) => {
        if (!p) return null;
        const phone = PHONES.indexOf(p);
        if (phone >= 0) {
          return (
            <a key={i} href={IDENTITE.telephonesLiens[phone]} className={cx(cls, "whitespace-nowrap")}>
              {p}
            </a>
          );
        }
        if (p.startsWith("{")) {
          const key = p.slice(1, -1) as keyof LegalTexts["ui"]["links"];
          const label = L.ui.links[key];
          if (key === "email") {
            return (
              <a key={i} href={`mailto:${IDENTITE.email}`} className={cls}>
                {label}
              </a>
            );
          }
          const href = key === "offers" ? `/${locale}#forfaits` : legalHref(key, locale);
          return (
            <Link key={i} href={href} className={cls}>
              {label}
            </Link>
          );
        }
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string")
    return (
      <p>
        <RichText text={block} />
      </p>
    );
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-orange">
      {block.list.map((item) => (
        <li key={item}>
          <RichText text={item} />
        </li>
      ))}
    </ul>
  );
}

/** Bandeau « Projet en attente de validation juridique » ; disparaît quand LEGAL_DRAFT vaut false. */
export function DraftNotice({ className }: { className?: string }) {
  const { L } = useLegal();
  if (!LEGAL_DRAFT) return null;
  return (
    <div role="note" className={cx("flex gap-3 rounded-[18px] border border-gold-ink/15 bg-gold-soft px-4 py-3 text-left text-sm text-ink", className)}>
      <TriangleAlert className="mt-0.5 size-5 shrink-0 text-gold-ink" aria-hidden="true" />
      <div>
        <p className="font-bold text-gold-ink">{L.ui.draftBadge}</p>
        <p className="mt-0.5 text-muted">{L.ui.draftText}</p>
      </div>
    </div>
  );
}

/** Phrase d'acceptation des formulaires : « En créant un compte, vous acceptez… » avec liens. */
export function LegalAcceptance({ variant = "signup", className, linkClassName }: { variant?: "signup" | "plans"; className?: string; linkClassName?: string }) {
  const { L } = useLegal();
  return (
    <p className={className}>
      <RichText text={variant === "signup" ? L.ui.acceptSignup : L.ui.acceptPlans} linkClassName={linkClassName} />
    </p>
  );
}

function LegalBody({ doc }: { doc: LegalDoc }) {
  return (
    <div className="space-y-10">
      {doc.sections.map((s, i) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-t`} className="scroll-mt-28">
          <h2 id={`${s.id}-t`} className="flex items-baseline gap-3 font-display text-lg font-bold text-ink sm:text-xl">
            <span className="num text-sm font-bold text-orange-strong">{String(i + 1).padStart(2, "0")}</span>
            <span>{s.title}</span>
          </h2>
          <div className="mt-3 space-y-3 text-[15.5px] leading-relaxed text-ink">
            {s.body.map((b, j) => (
              <Block key={j} block={b} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function Toc({ doc }: { doc: LegalDoc }) {
  return (
    <ol className="space-y-0.5 border-l border-line text-sm">
      {doc.sections.map((s, i) => (
        <li key={s.id}>
          <a href={`#${s.id}`} className="-ml-px flex min-h-10 items-center gap-2 border-l-2 border-transparent py-1 pl-4 font-medium text-muted transition hover:border-orange hover:text-ink">
            <span className="num text-muted/70">{i + 1}.</span>
            <span>{s.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

export function LegalView({ kind }: { kind: LegalKind }) {
  const { L, locale } = useLegal();
  const doc = L[kind];
  const Icon = ICONS[kind];
  const others = LEGAL_ORDER.filter((k) => k !== kind);
  return (
    <SitePage cta={false}>
      <PageHero
        id="haut"
        eyebrow={
          <>
            <Icon className="size-3.5" aria-hidden="true" /> {doc.eyebrow}
          </>
        }
        title={doc.title}
        lead={doc.lead}
      >
        <p className="mt-4 text-sm font-medium text-faint">{updatedLabel(L, locale)}</p>
        <DraftNotice className="mx-auto mt-6 max-w-2xl lg:mx-0" />
      </PageHero>
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
          <nav aria-label={L.ui.toc}>
            <details className="rounded-[18px] border border-line bg-white p-4 lg:hidden">
              <summary className="cursor-pointer text-sm font-semibold text-ink">{L.ui.toc}</summary>
              <div className="mt-3">
                <Toc doc={doc} />
              </div>
            </details>
            <div className="sticky top-28 hidden lg:block">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-muted">{L.ui.toc}</p>
              <Toc doc={doc} />
            </div>
          </nav>
          <article className="min-w-0 max-w-3xl">
            <LegalBody doc={doc} />
            {kind === "notice" && <PhotoCredits />}
            <div className="mt-14 border-t border-line pt-8">
              <p className="text-sm font-semibold text-ink">{L.ui.related}</p>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                {others.map((k) => {
                  const OIcon = ICONS[k];
                  return (
                    <Link key={k} href={legalHref(k, locale)} className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-white px-5 font-semibold text-ink shadow-soft transition hover:border-line-strong">
                      <OIcon className="size-4 text-green-strong" aria-hidden="true" /> {L[k].short}
                    </Link>
                  );
                })}
              </div>
              <a href="#haut" className="mt-6 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-green-strong hover:underline">
                <ArrowUp className="size-4" aria-hidden="true" /> {L.ui.backToTop}
              </a>
            </div>
          </article>
        </div>
      </div>
    </SitePage>
  );
}
