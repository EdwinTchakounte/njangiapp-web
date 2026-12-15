import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { IconBubble } from "./icon-bubble";
import type { Tone } from "./tone";

/** Carte : fond blanc, filet `line`, ombre douce, rayon 20 (design/DESIGN.md §3). */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("ui-card rounded-card border border-line bg-white p-5 shadow-soft sm:p-6", className)}>{children}</section>;
}

/** En-tête de carte : bulle d'icône facultative, titre, sous-titre et action à droite. */
export function CardHeader({
  title,
  subtitle,
  icon,
  tone = "green",
  action,
  className,
  as: As = "h2",
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  action?: ReactNode;
  className?: string;
  as?: "h2" | "h3";
}) {
  return (
    <div className={cx("mb-5 flex items-start justify-between gap-3", className)}>
      <div className="flex min-w-0 items-center gap-3">
        {icon && <IconBubble icon={icon} tone={tone} size="sm" />}
        <div className="min-w-0">
          <As className="font-display text-[18px] font-bold leading-tight text-ink">{title}</As>
          {subtitle && <p className="mt-0.5 text-[14.5px] text-muted">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
