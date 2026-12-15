import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { AmountText } from "./amount";
import { IconBubble } from "./icon-bubble";
import { TONE_INK, type Tone } from "./tone";

type StatTone = Tone | "ink";

/**
 * Carte KPI : bulle d'icône, libellé, valeur en grand, note facultative. La teinte colore la bulle et la valeur
 * (vert : encaissé, orange : reste dû, rouge : sanctions, teal : caisses…).
 */
export function Stat({ label, value, hint, tone = "ink", icon }: { label: string; value: ReactNode; hint?: ReactNode; tone?: StatTone; icon?: LucideIcon }) {
  const ink = tone === "ink" ? "text-ink" : TONE_INK[tone];
  return (
    <div className="ui-card relative overflow-hidden rounded-card border border-line bg-white p-4 shadow-soft sm:p-5">
      <div className="flex items-center gap-2.5">
        {icon && <IconBubble icon={icon} tone={tone === "ink" ? "green" : tone} size="sm" />}
        <p className="ui-stat-label text-[13px] font-semibold text-muted">{label}</p>
      </div>
      <p className={cx("ui-stat-value num mt-3 break-words font-display text-[19px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[26px]", ink)}>
        <AmountText value={value} />
      </p>
      {hint && <p className="ui-stat-hint mt-1 text-[13px] text-muted">{hint}</p>}
    </div>
  );
}

/**
 * Carte de chiffre clé (situation, solde des caisses) : carte blanche à fine bande de dégradé de marque en haut,
 * fond vert très léger, grand montant vert. Remplace les anciennes cartes vert sombre.
 */
export function KeyFigure({
  label,
  value,
  hint,
  icon,
  children,
  action,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx("ui-card @container relative flex flex-col overflow-hidden rounded-card border border-line bg-[linear-gradient(180deg,var(--color-green-soft)_0%,#fff_70%)] p-5 shadow-soft sm:p-6", className)}>
      <span className="bg-brand absolute inset-x-0 top-0 h-1" aria-hidden="true" />
      <div className="flex items-center gap-3">
        {icon && <IconBubble icon={icon} tone="green" size="sm" className="bg-white shadow-soft" />}
        <p className="text-[15px] font-semibold text-muted">{label}</p>
      </div>
      <p className="num mt-3 break-words font-display text-[clamp(22px,13cqi,38px)] font-extrabold leading-[1.1] tracking-[-0.03em] text-green-strong">
        <AmountText value={value} />
      </p>
      {hint && <p className="mt-1 text-[14.5px] text-muted">{hint}</p>}
      {children && <div className="mt-5 flex-1">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </section>
  );
}
