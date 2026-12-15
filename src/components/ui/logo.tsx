import Image from "next/image";
import { cx } from "@/lib/cx";

/** Fichiers du logo (public/brand), déclinés de design/njangiapp-*.png. */
export const BRAND = {
  /** Emblème et nom « NjangiApp » dessous (640 × 594). */
  full: { src: "/brand/njangiapp-logo.png", w: 640, h: 594 },
  /** Emblème seul, carré. */
  mark: { src: "/brand/njangiapp-mark-256.png", w: 256, h: 256 },
  markSmall: { src: "/brand/njangiapp-mark-96.png", w: 96, h: 96 },
  /** Nom seul (560 × 121). */
  wordmark: { src: "/brand/njangiapp-wordmark.png", w: 560, h: 121 },
} as const;

/**
 * Logo NjangiApp. `full` : emblème avec le nom dessous (héros, connexion) ; `compact` : emblème et nom côte à côte
 * (en-têtes) ; `mark` : emblème seul (barre latérale réduite, petites tailles). Jamais déformé.
 */
export function Logo({
  variant = "compact",
  size = 40,
  name = "NjangiApp",
  className,
  priority,
}: {
  variant?: "full" | "compact" | "mark";
  /** Hauteur de l'emblème (compact, mark) ou largeur du logo complet (full), en pixels. */
  size?: number;
  name?: string;
  className?: string;
  priority?: boolean;
}) {
  if (variant === "full")
    return (
      <Image src={BRAND.full.src} alt={name} width={BRAND.full.w} height={BRAND.full.h} priority={priority} className={cx("h-auto", className)} style={{ width: size }} />
    );
  if (variant === "mark")
    return <Image src={BRAND.mark.src} alt={name} width={BRAND.mark.w} height={BRAND.mark.h} priority={priority} className={cx("shrink-0", className)} style={{ width: size, height: size }} />;
  return (
    <span className={cx("inline-flex items-center gap-2", className)}>
      <Image src={BRAND.mark.src} alt="" width={BRAND.mark.w} height={BRAND.mark.h} priority={priority} className="shrink-0" style={{ width: size, height: size }} />
      <Image src={BRAND.wordmark.src} alt={name} width={BRAND.wordmark.w} height={BRAND.wordmark.h} priority={priority} className="h-auto" style={{ width: Math.round(size * 2.6) }} />
    </span>
  );
}
