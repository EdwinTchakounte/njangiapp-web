import type { LucideIcon } from "lucide-react";
import { cx } from "@/lib/cx";
import { TONE_SOFT, type Tone } from "./tone";

const SIZES = {
  xs: { box: "size-7 rounded-[9px]", icon: "size-[15px]" },
  sm: { box: "size-9 rounded-[11px]", icon: "size-[18px]" },
  md: { box: "size-11 rounded-bubble", icon: "size-5" },
  lg: { box: "size-14 rounded-[18px]", icon: "size-6" },
} as const;

/**
 * Bulle d'icône (design/DESIGN.md §5) : carré arrondi ou cercle, fond *-soft, icône Lucide trait 1,75 dans l'encre
 * assortie. Toute icône de navigation, de raccourci, de liste ou d'état passe par ce composant.
 */
export function IconBubble({
  icon: Icon,
  tone = "green",
  size = "md",
  round = false,
  className,
}: {
  icon: LucideIcon;
  tone?: Tone;
  size?: keyof typeof SIZES;
  /** Cercle au lieu du carré arrondi. */
  round?: boolean;
  className?: string;
}) {
  const s = SIZES[size];
  return (
    <span className={cx("inline-flex shrink-0 items-center justify-center", s.box, round && "!rounded-full", TONE_SOFT[tone], className)} aria-hidden="true">
      <Icon className={s.icon} strokeWidth={1.75} />
    </span>
  );
}
