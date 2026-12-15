import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { IconBubble } from "@/components/ui/icon-bubble";
import type { Tone } from "@/components/ui/tone";

/** Trait de pinceau sous un mot du titre. */
export function Brush({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 24" preserveAspectRatio="none" className={cx("pointer-events-none absolute -bottom-[0.16em] left-0 h-[0.28em] w-full", className)} aria-hidden="true" focusable="false">
      <path d="M3 15 C 60 5, 120 4, 180 9 S 270 18, 297 8" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cx("eyebrow", className)}>
      <span className="h-px w-6 bg-current opacity-60" aria-hidden="true" />
      {children}
    </span>
  );
}

/** Titre de section : sur-titre, titre et chapeau, centrés par défaut. */
export function SectionTitle({ eyebrow, title, lead, center = true, className, id }: { eyebrow?: string; title: string; lead?: string; center?: boolean; className?: string; id?: string }) {
  return (
    <div className={cx("reveal mb-10 sm:mb-12", center ? "mx-auto max-w-[44rem] text-center" : "max-w-2xl", className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 id={id} className="type-h2 mt-3 text-ink">
        {title}
      </h2>
      {lead && <p className={cx("type-lead mt-4", center && "mx-auto max-w-[38rem]")}>{lead}</p>}
    </div>
  );
}

export function Section({ id, children, className, labelledBy }: { id?: string; children: ReactNode; className?: string; labelledBy?: string }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cx("relative isolate scroll-mt-28 py-20 sm:py-28", className)}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">{children}</div>
    </section>
  );
}

/** Halos flous discrets derrière une section. */
export function Aura({ className }: { className?: string }) {
  return (
    <div className={cx("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)} aria-hidden="true">
      <div className="blob -left-40 top-1/4 h-[380px] w-[420px] bg-orange-soft" />
      <div className="blob -right-40 bottom-0 h-[420px] w-[460px] bg-green-soft [animation-delay:-8s]" />
    </div>
  );
}

export function FeatureCard({ icon, title, text, tone = "green", delay = 0 }: { icon: LucideIcon; title: string; text: string; tone?: Tone; delay?: number }) {
  return (
    <div className="reveal group rounded-card border border-line bg-white p-5 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:p-6" style={{ transitionDelay: `${delay}ms` }}>
      <IconBubble icon={icon} tone={tone} className="transition-transform duration-300 group-hover:scale-105" />
      <h3 className="type-h4 mt-4 text-ink">{title}</h3>
      <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{text}</p>
    </div>
  );
}

/** Étapes numérotées 01, 02, 03 en grandes cartes arrondies. */
export function Steps({ items, columns = 3 }: { items: { t: string; d: string }[]; columns?: 3 | 4 }) {
  return (
    <ol className={cx("grid gap-4", columns === 4 ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3")}>
      {items.map((s, i) => (
        <li key={s.t} className="reveal relative overflow-hidden rounded-card border border-line bg-white p-6 shadow-soft sm:p-7" style={{ transitionDelay: `${i * 80}ms` }}>
          <span className="flex size-12 items-center justify-center rounded-bubble bg-green-soft font-display text-[18px] font-extrabold text-green-strong" aria-hidden="true">
            {String(i + 1).padStart(2, "0")}
          </span>
          <h3 className="type-h3 mt-5 text-ink">{s.t}</h3>
          <p className="mt-2 text-[15.5px] leading-relaxed text-muted">{s.d}</p>
        </li>
      ))}
    </ol>
  );
}

/** Sur-titre en pastille : numéro de la section dans une puce verte, puis le libellé. */
export function Kicker({ n, children }: { n?: string; children: ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2.5 rounded-full border border-green/15 bg-green-soft py-1.5 pl-1.5 pr-4 text-[12px] font-bold uppercase tracking-[0.14em] text-green-strong">
      <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-1.5 font-display text-[12px] font-bold tracking-normal text-green-strong shadow-soft">{n ?? "•"}</span>
      {children}
    </p>
  );
}

/**
 * En-tête de section sur toute la largeur : sur-titre numéroté et grand titre à gauche, chapeau à droite, alignés en
 * bas (forme des vitrines AGRO). Sur mobile, tout s'empile.
 */
export function SectionHead({ n, kicker, title, lead, id, action }: { n?: string; kicker: string; title: string; lead?: string; id?: string; action?: ReactNode }) {
  return (
    <div className="reveal mb-12 grid items-end gap-6 sm:mb-16 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16">
      <div>
        <Kicker n={n}>{kicker}</Kicker>
        <h2 id={id} className="type-h2 mt-5 text-ink">
          {title}
        </h2>
      </div>
      {(lead || action) && (
        <div className="max-w-xl lg:pb-1.5">
          {lead && <p className="text-[17px] leading-relaxed text-muted">{lead}</p>}
          {action && <div className="mt-5">{action}</div>}
        </div>
      )}
    </div>
  );
}

/**
 * Héros des pages secondaires de la vitrine (application, guides, pages juridiques) : fond blanc à halos doux, sur-titre,
 * grand titre et chapeau ; `aside` à droite (téléphone…), `children` sous le chapeau.
 */
export function PageHero({ eyebrow, title, lead, children, aside, center = false, id }: { eyebrow?: ReactNode; title: string; lead?: ReactNode; children?: ReactNode; aside?: ReactNode; center?: boolean; id?: string }) {
  return (
    <section id={id} className="relative isolate overflow-hidden border-b border-line bg-[linear-gradient(180deg,var(--color-subtle)_0%,#fff_100%)]">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="blob -left-32 -top-40 h-[380px] w-[440px] bg-green-soft" />
        <div className="blob -right-40 bottom-0 h-[380px] w-[440px] bg-orange-soft [animation-delay:-10s]" />
      </div>
      <div className={cx("mx-auto grid max-w-6xl items-center gap-12 px-5 pb-14 pt-32 sm:px-8 lg:pb-16 lg:pt-36", !!aside && "lg:grid-cols-[1.15fr_1fr]")}>
        <div className={cx(center ? "mx-auto max-w-3xl text-center" : "text-center lg:text-left")}>
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h1 className="type-h1 mt-5 text-ink">{title}</h1>
          {lead && <p className={cx("mt-5 max-w-2xl text-[17px] leading-relaxed text-muted", center ? "mx-auto" : "mx-auto lg:mx-0")}>{lead}</p>}
          {children}
        </div>
        {aside}
      </div>
    </section>
  );
}
