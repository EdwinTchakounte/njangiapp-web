import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { IconBubble } from "./icon-bubble";
import { TONE_RING, type Tone } from "./tone";

/** Lien tertiaire « Voir tout → » : texte vert, flèche qui glisse au survol. */
export function MoreLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cx("group inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15.5px] font-semibold text-green-strong transition hover:bg-green-soft", className)}>
      {children} <ArrowRight className="size-[18px] transition group-hover:translate-x-0.5" strokeWidth={1.75} aria-hidden />
    </Link>
  );
}

/**
 * Ligne d'action cliquable : bulle d'icône teintée, texte (et détail), valeur facultative, chevron. Sert aux listes
 * « À faire », aux raccourcis et aux listes de caisses.
 */
export function ActionRow({
  href,
  icon,
  tone = "green",
  title,
  detail,
  value,
  highlight = false,
  className,
}: {
  href: string;
  icon: LucideIcon;
  tone?: Tone;
  title: ReactNode;
  detail?: ReactNode;
  value?: ReactNode;
  /** Ligne mise en avant (à faire) : filet teinté. */
  highlight?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cx(
        "group flex min-h-16 items-center gap-3.5 rounded-[16px] border bg-white px-3.5 py-3 transition duration-200 hover:-translate-y-px hover:shadow-soft",
        highlight ? TONE_RING[tone] : "border-line hover:border-line-strong",
        className,
      )}
    >
      <IconBubble icon={icon} tone={tone} size="md" />
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold leading-snug text-ink">{title}</span>
        {detail && <span className="mt-0.5 block text-[14.5px] text-muted">{detail}</span>}
      </span>
      {value && <span className="shrink-0">{value}</span>}
      <ChevronRight className="size-5 shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-green-strong" strokeWidth={1.75} aria-hidden />
    </Link>
  );
}

/** Pavé de date (jour en grand, mois abrégé), fond vert doux. */
export function DateTile({ date, locale, className }: { date: string | Date; locale: "fr" | "en"; className?: string }) {
  const d = typeof date === "string" ? new Date(date) : date;
  return (
    <span className={cx("flex w-[68px] shrink-0 flex-col items-center rounded-[16px] border border-green/15 bg-green-soft py-2.5", className)}>
      <span className="num font-display text-[26px] font-extrabold leading-none text-green-strong">{d.getDate()}</span>
      <span className="mt-1 text-[12px] font-bold uppercase tracking-wide text-orange-strong">{d.toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", { month: "short" })}</span>
    </span>
  );
}

/** Bloc de chargement animé. */
export function Skeleton({ className }: { className: string }) {
  // <span> en bloc : valide aussi dans un <p> (chiffres clés en cours de chargement), sans erreur d'hydratation.
  return <span className={cx("skeleton block", className)} aria-hidden />;
}
