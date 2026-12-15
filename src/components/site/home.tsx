"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight, BadgeCheck, BookOpenCheck, CalendarCheck, Check, Coins, Download, FileText, Gavel, Globe, HandCoins, HandHeart, Layers,
  Mail, MapPin, Paperclip, Phone, Play, Receipt, ShieldCheck, Shuffle, SlidersHorizontal, Smartphone, Sparkles, Users, Wallet, WifiOff,
} from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { formatAmount, paidPercent } from "@/lib/format";
import { cx } from "@/lib/cx";
import { IDENTITE } from "@/lib/identite";
import { PaperFigures, PaperSheet, PaperTable } from "@/components/paper/paper";
import { IconBubble } from "@/components/ui/icon-bubble";
import { Logo } from "@/components/ui/logo";
import { Photo } from "@/components/ui/photo";
import type { Tone } from "@/components/ui/tone";
import { Plans } from "@/components/plans";
import { Aura, Brush, Kicker, Section, SectionHead, Steps } from "./decor";
import { PhoneMock } from "./phone";
import { SitePage } from "./chrome";

/** Étiquette flottante du héros : bulle d'icône, libellé et valeur, sur verre blanc. */
function FloatChip({ icon, tone, title, value, className, delay = "0s" }: { icon: LucideIcon; tone: Tone; title: string; value: string; className?: string; delay?: string }) {
  return (
    <div className={cx("glass absolute flex items-center gap-3 rounded-[18px] px-3.5 py-3 animate-float", className)} style={{ animationDelay: delay }} aria-hidden="true">
      <IconBubble icon={icon} tone={tone} size="sm" />
      <span className="min-w-0">
        <span className="block text-[11.5px] font-semibold text-muted">{title}</span>
        <span className="num block font-display text-[15px] font-bold text-ink">{value}</span>
      </span>
    </div>
  );
}

/**
 * Héros : fond blanc à halos doux (vert et orange), titre avec un mot en vert, bouton principal vert et bouton
 * secondaire blanc ; à droite, la photo d'une réunion, le logo en médaillon et des étiquettes flottantes.
 */
function Hero() {
  const { locale, t } = useI18n();
  const h = t.site.hero;
  const a = t.site.app;
  return (
    <section className="relative isolate overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="bg-dots absolute inset-0 [mask-image:radial-gradient(ellipse_60%_55%_at_70%_40%,#000_20%,transparent_75%)]" />
        <div className="blob -left-40 top-10 h-[460px] w-[520px] bg-green-soft" />
        <div className="blob -right-32 top-24 h-[480px] w-[540px] bg-orange-soft [animation-delay:-9s]" />
      </div>
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-14 pt-28 sm:px-6 sm:pt-36 lg:min-h-[min(100svh,800px)] lg:grid-cols-[1.3fr_1fr] lg:gap-12 lg:pb-20">
        <div className="text-center lg:text-left">
          <p className="inline-flex items-center gap-2 rounded-full border border-green/15 bg-white/80 py-1.5 pl-1.5 pr-4 text-[12.5px] font-semibold text-green-strong shadow-soft animate-rise">
            <IconBubble icon={Sparkles} size="xs" round />
            {h.eyebrow}
          </p>
          <h1 className="type-hero mt-6 text-ink animate-rise [animation-delay:60ms]">
            <span className="block">{h.title1}</span>{" "}
            <span className="relative inline-block pr-[0.06em] text-green">
              {h.title2}
              <Brush className="text-orange/80" />
            </span>
          </h1>
          <p className="mx-auto mt-7 max-w-[36rem] text-[16.5px] leading-relaxed text-muted animate-rise [animation-delay:120ms] sm:text-lg lg:mx-0">{t.site.heroLead}</p>
          <div className="mt-9 flex flex-col items-stretch justify-center gap-3 animate-rise [animation-delay:200ms] sm:flex-row sm:items-center lg:justify-start">
            <a href={`/${locale}#forfaits`} className="inline-flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-green px-7 text-base font-semibold text-white shadow-button transition hover:-translate-y-0.5 hover:bg-green-strong">
              {h.ctaStart} <ArrowRight className="size-5" aria-hidden="true" />
            </a>
            <a href={`/${locale}#fonctionnement`} className="group inline-flex h-14 items-center justify-center gap-3 whitespace-nowrap rounded-full border border-line bg-white pl-2 pr-6 text-base font-semibold text-ink shadow-soft transition hover:border-line-strong">
              <span className="flex size-10 items-center justify-center rounded-full bg-green-soft text-green-strong transition group-hover:scale-105">
                <Play className="ml-0.5 size-4 fill-current" aria-hidden="true" />
              </span>
              {h.ctaHow}
            </a>
          </div>
          <p className="mt-6 flex items-center justify-center gap-2 text-[13.5px] text-muted animate-rise [animation-delay:260ms] lg:justify-start">
            <ShieldCheck className="size-4 shrink-0 text-green" strokeWidth={1.75} aria-hidden="true" /> {h.note}
          </p>
        </div>
        <div className="relative mx-auto w-full max-w-[540px] pb-10 animate-rise [animation-delay:120ms]">
          <div className="absolute -right-3 top-5 -z-10 h-[86%] w-[94%] rotate-[4deg] rounded-[40px] bg-[linear-gradient(140deg,var(--color-orange)_0%,var(--color-green)_100%)] opacity-90" aria-hidden="true" />
          <Photo name="groupe" priority sizes="(min-width: 1024px) 540px, 92vw" className="aspect-[6/5] rounded-[36px] border-[6px] border-white shadow-lift" />
          <div className="absolute -bottom-1 right-[7%] flex size-[132px] items-center justify-center rounded-full border border-line bg-white shadow-lift sm:size-[152px]">
            <Logo variant="full" size={104} priority name={t.brand.name} />
          </div>
          <FloatChip icon={HandCoins} tone="green" title={t.site.heroCard.title} value={formatAmount(5000, locale, { sign: true })} className="-left-1 -top-6 sm:-left-5" />
          <FloatChip icon={CalendarCheck} tone="orange" title={a.phoneNext} value={a.phoneDate} className="-right-1 -top-7 hidden sm:-right-5 sm:flex" delay="-2.5s" />
          <FloatChip icon={WifiOff} tone="blue" title={a.phoneOffline.split("·")[0].trim()} value={(a.phoneOffline.split("·")[1] ?? "").trim()} className="bottom-[1%] left-[14%] hidden sm:flex" delay="-4.5s" />
        </div>
      </div>
    </section>
  );
}

/** Bandeau défilant des rubriques d'une réunion (décoratif), sur fond clair. */
function Ribbon() {
  const { t } = useI18n();
  const items = [...t.site.ribbon, ...t.site.ribbon];
  return (
    <div className="relative overflow-hidden border-y border-line bg-subtle py-4 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]" aria-hidden="true">
      <div className="flex w-max animate-marquee items-center gap-8 whitespace-nowrap">
        {items.map((x, i) => (
          <span key={i} className="flex items-center gap-8 font-display text-[14px] font-bold uppercase tracking-[0.12em] text-muted">
            {x}
            <span className="inline-block size-1.5 rounded-full bg-orange" />
          </span>
        ))}
      </div>
    </div>
  );
}

const PROMISE_ICONS: { icon: LucideIcon; tone: Tone }[] = [
  { icon: Receipt, tone: "green" },
  { icon: Coins, tone: "orange" },
  { icon: Gavel, tone: "red" },
  { icon: BadgeCheck, tone: "blue" },
  { icon: WifiOff, tone: "teal" },
  { icon: ShieldCheck, tone: "violet" },
];

/** Engagements : grille de cartes à bulles d'icônes, posée juste sous le héros. */
function Promises() {
  const { t } = useI18n();
  return (
    <section className="relative z-10 px-4 pt-14 sm:px-6 sm:pt-20" aria-labelledby="engagements">
      <h2 id="engagements" className="sr-only">
        {t.site.promisesTitle}
      </h2>
      <ul className="mx-auto grid max-w-6xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {t.site.promises.map((x, i) => {
          const P = PROMISE_ICONS[i % PROMISE_ICONS.length];
          return (
            <li key={x.t} className="reveal group flex flex-row items-start gap-4 rounded-card border border-line bg-white p-5 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lift" style={{ transitionDelay: `${i * 50}ms` }}>
              <IconBubble icon={P.icon} tone={P.tone} />
              <span className="min-w-0">
                <span className="block font-display text-[15px] font-bold leading-snug text-ink sm:text-[16px]">{x.t}</span>
                <span className="mt-1 block text-[13.5px] leading-relaxed text-muted sm:text-[14px]">{x.d}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const MODULE_ICONS: { icon: LucideIcon; tone: Tone }[] = [
  { icon: CalendarCheck, tone: "green" },
  { icon: Coins, tone: "green" },
  { icon: Paperclip, tone: "orange" },
  { icon: Gavel, tone: "orange" },
  { icon: Users, tone: "blue" },
  { icon: FileText, tone: "gold" },
  { icon: Smartphone, tone: "blue" },
  { icon: Globe, tone: "blue" },
  { icon: Layers, tone: "violet" },
  { icon: Shuffle, tone: "orange" },
  { icon: HandCoins, tone: "teal" },
  { icon: HandHeart, tone: "red" },
  { icon: Wallet, tone: "teal" },
  { icon: BookOpenCheck, tone: "gold" },
];

/** Petite illustration de la carte « cotisations partielles » : deux versements remplissent l'échéance. */
function PartialIllustration() {
  const { locale, t } = useI18n();
  const steps = [
    { label: t.site.heroCard.line1, paid: 1000 },
    { label: t.site.heroCard.line2, paid: 5000 },
  ];
  return (
    <div className="mt-6 space-y-3" aria-hidden="true">
      {steps.map((s, i) => (
        <div key={s.label} className="rounded-[16px] border border-line bg-subtle/60 p-3.5">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-muted">{s.label}</span>
            <span className="num font-semibold text-ink">
              {formatAmount(s.paid, locale, { currency: false })} / {formatAmount(5000, locale)}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-subtle ring-1 ring-inset ring-line">
            <div className={cx("h-full rounded-full", i === 0 ? "bg-orange" : "bg-green")} style={{ width: `${paidPercent(s.paid, 5000)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Modules en grille « bento » : deux grandes cartes illustrées, puis des cartes compactes. */
function Modules() {
  const { locale, t } = useI18n();
  const m = t.site.modules;
  const card = "reveal group rounded-sheet border border-line bg-white p-6 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:p-7";
  const icon = (i: number) => {
    const M = MODULE_ICONS[i % MODULE_ICONS.length];
    return <IconBubble icon={M.icon} tone={M.tone} className="transition-transform duration-300 group-hover:scale-105" />;
  };
  return (
    <div className="grid gap-4 md:grid-cols-6">
      <div className={cx(card, "md:col-span-3 lg:col-span-3")}>
        {icon(1)}
        <h3 className="type-h3 mt-5 text-ink">{m[1].t}</h3>
        <p className="mt-2 max-w-md text-[15.5px] leading-relaxed text-muted">{m[1].d}</p>
        <PartialIllustration />
      </div>
      <div className={cx(card, "relative overflow-hidden bg-[linear-gradient(160deg,var(--color-gold-soft)_0%,#fff_65%)] md:col-span-3")}>
        {icon(5)}
        <h3 className="type-h3 relative mt-5 text-ink">{m[5].t}</h3>
        <p className="relative mt-2 max-w-md text-[15.5px] leading-relaxed text-muted">{m[5].d}</p>
        <div className="paper relative mt-6 rotate-[-1deg] !rounded-[16px] px-5 py-4 text-ink" aria-hidden="true">
          <div className="flex items-center justify-between border-b-2 border-green pb-2">
            <span className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-orange-strong">{t.site.sample.doc}</span>
            <span className="text-[11px] text-muted">{t.site.sample.period}</span>
          </div>
          {t.site.sample.rows.slice(0, 3).map((r, k) => (
            <div key={r.f} className={cx("flex justify-between border-b border-line px-1 py-1.5 text-[12.5px]", k % 2 === 1 && "bg-subtle")}>
              <span>{r.f}</span>
              <span className="num">{formatAmount(r.c, locale, { currency: false })}</span>
            </div>
          ))}
        </div>
      </div>
      {m.map((_, i) => i).filter((i) => i !== 1 && i !== 5).map((i, k) => (
        <div key={m[i].t} className={cx(card, "md:col-span-3 lg:col-span-2")} style={{ transitionDelay: `${(k % 3) * 60}ms` }}>
          {icon(i)}
          <h3 className="type-h4 mt-5 text-ink">{m[i].t}</h3>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{m[i].d}</p>
        </div>
      ))}
    </div>
  );
}

/** Réunions bamiléké : les pratiques des statuts reprises telles quelles, et le caractère modulaire et configurable. */
function Bamileke() {
  const { t } = useI18n();
  const s = t.site;
  return (
    <Section id="bamileke" labelledBy="bami-titre" className="pt-0 sm:pt-0">
      <SectionHead n="03" id="bami-titre" kicker={s.bamiEyebrow} title={s.bamiTitle} lead={s.bamiLead} />
      <Photo name="clan" sizes="(min-width: 1152px) 1104px, 96vw" className="reveal mb-5 aspect-[4/3] rounded-sheet shadow-soft sm:aspect-[21/8]" />
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <ul className="reveal grid gap-x-6 gap-y-3.5 rounded-sheet border border-line bg-white p-6 shadow-soft sm:grid-cols-2 sm:p-8">
          {s.bamiPractices.map((p) => (
            <li key={p} className="flex items-start gap-3 text-[15.5px] leading-relaxed text-ink">
              <IconBubble icon={Check} tone="green" size="xs" round className="mt-0.5" />
              {p}
            </li>
          ))}
        </ul>
        <div className="reveal relative overflow-hidden rounded-sheet border border-violet-ink/10 bg-[linear-gradient(160deg,var(--color-violet-soft)_0%,#fff_75%)] p-6 shadow-soft sm:p-8">
          <IconBubble icon={SlidersHorizontal} tone="violet" className="bg-white shadow-soft" />
          <h3 className="type-h3 relative mt-5 text-ink">{s.bamiConfigTitle}</h3>
          <ul className="relative mt-5 space-y-4">
            {s.bamiConfigPoints.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[15.5px] leading-relaxed text-ink/85">
                <IconBubble icon={Check} tone="violet" size="xs" round className="mt-0.5 bg-white" />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}

/** Aperçu d'un état financier sur une feuille de papier (données d'exemple du dictionnaire). */
function PaperShowcase() {
  const { locale, t } = useI18n();
  const s = t.site.sample;
  const total = s.rows.reduce((a, r) => ({ o: a.o + r.o, i: a.i + r.i, c: a.c + r.c }), { o: 0, i: 0, c: 0 });
  const n = (v: number) => formatAmount(v, locale, { currency: false });
  return (
    <Section id="etats" labelledBy="etats-titre" className="bg-subtle">
      <Aura />
      <div className="grid items-center gap-14 lg:grid-cols-[1fr_1.25fr]">
        <div className="reveal">
          <Kicker n="04">{t.site.paperEyebrow}</Kicker>
          <h2 id="etats-titre" className="type-h2 mt-6 text-ink">
            {t.site.paperTitle}
          </h2>
          <p className="type-lead mt-4 max-w-lg">{t.site.paperLead}</p>
          <ul className="mt-7 space-y-3.5">
            {t.site.paperPoints.map((p) => (
              <li key={p} className="flex items-center gap-3 text-[15.5px] text-ink">
                <IconBubble icon={BadgeCheck} tone="gold" size="sm" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="reveal -rotate-[0.6deg]">
          <PaperSheet docType={s.doc} organization={s.org} subtitle={s.period} meta={<span className="num">#A3F2 91C0</span>}>
            <PaperFigures
              items={[
                { label: s.opening, value: n(total.o) },
                { label: s.inflows, value: n(total.i), tone: "green" },
                { label: s.closing, value: n(total.c) },
              ]}
            />
            <PaperTable
              head={[s.fund, s.opening, s.inflows, s.closing]}
              numeric={[1, 2, 3]}
              rows={s.rows.map((r) => [r.f, n(r.o), n(r.i), n(r.c)])}
              foot={[s.total, n(total.o), n(total.i), n(total.c)]}
            />
          </PaperSheet>
        </div>
      </div>
    </Section>
  );
}

/** Section « Application mobile » : grande carte claire à halos, téléphone illustratif, téléchargement de l'APK. */
function MobileApp() {
  const { locale, t } = useI18n();
  const a = t.site.app;
  return (
    <section id="application" aria-labelledby="app-titre" className="scroll-mt-28 px-3 py-6 sm:px-6 sm:py-10">
      <div className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[32px] border border-line bg-[linear-gradient(135deg,var(--color-green-soft)_0%,#fff_55%,var(--color-orange-soft)_120%)] sm:rounded-[40px]">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          <div className="bg-dots absolute inset-0 [mask-image:radial-gradient(ellipse_60%_70%_at_75%_50%,#000,transparent_80%)]" />
        </div>
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.1fr_1fr]">
          <div className="reveal">
            <Kicker n="06">{a.eyebrow}</Kicker>
            <h2 id="app-titre" className="type-h2 mt-5 text-ink">
              {a.title}
            </h2>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">{a.lead}</p>
            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {a.points.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-[15px] text-ink">
                  <IconBubble icon={Check} tone="green" size="xs" round className="mt-0.5 bg-white" />
                  {p}
                </li>
              ))}
            </ul>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a href="/njangiapp.apk" className="inline-flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-green px-7 font-semibold text-white shadow-button transition hover:-translate-y-0.5 hover:bg-green-strong">
                <Download className="size-5" aria-hidden="true" /> {a.download}
              </a>
              <Link href={`/${locale}/application`} className="inline-flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-line bg-white px-7 font-semibold text-ink shadow-soft transition hover:border-line-strong">
                {a.more} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="reveal">
            <PhoneMock />
          </div>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const { t } = useI18n();
  return (
    <Section id="questions" labelledBy="faq-titre">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="reveal lg:sticky lg:top-28 lg:self-start">
          <Kicker n="07">{t.site.faqEyebrow}</Kicker>
          <h2 id="faq-titre" className="type-h2 mt-6 text-ink">
            {t.site.faqTitle}
          </h2>
          <p className="mt-4 text-muted">
            {t.site.contactLead}{" "}
            <a href={`mailto:${t.site.contactEmail}`} className="font-semibold text-green-strong underline-offset-4 hover:underline">
              {t.site.contactEmail}
            </a>
          </p>
        </div>
        <div className="divide-y divide-line overflow-hidden rounded-sheet border border-line bg-white shadow-soft">
          {t.site.faq.map((f) => (
            <details key={f.q} className="reveal group">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-display text-[16px] font-bold text-ink transition hover:bg-subtle sm:px-7 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-green-soft text-lg leading-none text-green-strong transition duration-300 group-open:rotate-45 group-open:bg-green group-open:text-white" aria-hidden="true">
                  +
                </span>
              </summary>
              <p className="px-5 pb-6 text-[15.5px] leading-relaxed text-muted sm:px-7">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}

function Contact() {
  const { t } = useI18n();
  const s = t.site;
  return (
    <Section id="contact" labelledBy="contact-titre" className="pt-0 sm:pt-0">
      <div className="reveal grid gap-8 overflow-hidden rounded-[28px] border border-line bg-white p-7 shadow-soft sm:p-12 md:grid-cols-[1.3fr_1fr] md:items-center">
        <Photo name="marche" decorative sizes="(min-width: 1152px) 1104px, 96vw" className="-mx-7 -mt-7 h-44 sm:-mx-12 sm:-mt-12 sm:h-60 md:col-span-2" />
        <div>
          <Kicker n="08">{s.contactEyebrow}</Kicker>
          <h2 id="contact-titre" className="type-h2 mt-6 text-ink">
            {s.contactTitle}
          </h2>
          <p className="type-lead mt-4 max-w-xl">{s.contactLead}</p>
        </div>
        <div className="flex flex-col gap-3">
          <a href={`mailto:${s.contactEmail}`} className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-green px-7 font-semibold text-white shadow-button transition hover:-translate-y-0.5 hover:bg-green-strong">
            <Mail className="size-5" aria-hidden="true" /> {s.contactWrite}
          </a>
          <p className="text-center text-sm text-muted">
            <span className="num">{s.contactEmail}</span>
          </p>
          <p className="flex flex-wrap items-center justify-center gap-x-3 text-sm text-muted">
            <Phone className="size-4" aria-hidden="true" />
            {IDENTITE.telephones.map((tel, i) => (
              <a key={tel} href={IDENTITE.telephonesLiens[i]} className="num inline-flex min-h-11 items-center whitespace-nowrap font-semibold text-green-strong underline-offset-4 hover:underline">
                {tel}
              </a>
            ))}
          </p>
          <p className="flex items-center justify-center gap-1.5 text-sm text-muted">
            <MapPin className="size-4" aria-hidden="true" /> {s.contactPlace}
          </p>
        </div>
      </div>
    </Section>
  );
}

export function HomeView() {
  const { t } = useI18n();
  const s = t.site;
  return (
    <SitePage>
      <Hero />
      <Ribbon />
      <Promises />
      <Section id="fonctionnement" labelledBy="how-titre">
        <SectionHead n="01" id="how-titre" kicker={s.howEyebrow} title={s.howTitle} lead={s.howLead} />
        <div className="reveal mb-4 grid gap-4 md:grid-cols-[1.25fr_1fr]">
          <Photo name="vendeuses" className="aspect-[16/9] rounded-sheet shadow-soft md:aspect-auto md:h-[300px]" />
          <Photo name="marche" className="hidden rounded-sheet shadow-soft md:block md:h-[300px]" />
        </div>
        <Steps items={s.steps} />
      </Section>
      <Section id="fonctionnalites" labelledBy="modules-titre" className="pt-0 sm:pt-0">
        <SectionHead n="02" id="modules-titre" kicker={s.modulesEyebrow} title={s.modulesTitle} lead={s.modulesLead} />
        <Modules />
      </Section>
      <Bamileke />
      <PaperShowcase />
      <Section id="forfaits" labelledBy="plans-titre">
        <SectionHead n="05" id="plans-titre" kicker={s.plansEyebrow} title={s.plansTitle} lead={s.plansLead} />
        <Plans />
      </Section>
      <MobileApp />
      <Faq />
      <Contact />
    </SitePage>
  );
}
