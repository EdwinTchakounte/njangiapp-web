import type { LucideIcon } from "lucide-react";
import { Banknote, Gavel, HandHeart, PiggyBank, Repeat, Wallet } from "lucide-react";
import type { Tone } from "@/components/ui/tone";

/** Icône et teinte d'une caisse selon sa nature (code couleur par domaine, design/DESIGN.md §5). */
export const FUND_KIND: Record<string, { icon: LucideIcon; tone: Tone }> = {
  operating: { icon: Wallet, tone: "green" },
  tontine: { icon: Repeat, tone: "orange" },
  savings: { icon: PiggyBank, tone: "teal" },
  solidarity: { icon: HandHeart, tone: "red" },
  fines: { icon: Gavel, tone: "red" },
  loans: { icon: Banknote, tone: "teal" },
};

export function fundKind(kind: string | null | undefined): { icon: LucideIcon; tone: Tone } {
  return (kind && FUND_KIND[kind]) || { icon: PiggyBank, tone: "teal" };
}
