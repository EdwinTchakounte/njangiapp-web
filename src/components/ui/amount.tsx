import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

const UNIT = / (FCFA|XAF)$/;

/**
 * Montant mis en forme (design/DESIGN.md §4) : chiffres tabulaires en gras, unité « FCFA » plus petite et grisée.
 * Accepte une chaîne déjà formatée par formatAmount ; tout autre contenu est rendu tel quel.
 */
export function AmountText({ value, unitClassName }: { value: ReactNode; unitClassName?: string }) {
  if (typeof value !== "string") return <>{value}</>;
  const m = value.match(UNIT);
  if (!m) return <>{value}</>;
  return (
    <>
      {value.slice(0, m.index)}
      <span className={cx("ml-[0.28em] text-[0.58em] font-semibold tracking-normal text-muted", unitClassName)}>{m[1]}</span>
    </>
  );
}
