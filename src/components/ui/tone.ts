/**
 * Teintes du système de design (design/DESIGN.md §2 et §5) : fond *-soft, texte et icône *-ink. Code couleur par
 * domaine, identique sur le web et le mobile :
 * - green : accueil, séances, cotisations, argent qui entre ;
 * - orange : à faire, à valider, sorties de caisse, enchères ;
 * - blue : membres, invitations, information ;
 * - violet : règles, réglages, console ;
 * - teal : épargne, prêts, caisses ;
 * - red : sanctions, retards, refus ;
 * - gold : états, documents, PDF, avertissements.
 */
export type Tone = "green" | "orange" | "blue" | "violet" | "teal" | "red" | "gold" | "neutral";

/** Fond doux et encre assortie (bulle d'icône, pastille). */
export const TONE_SOFT: Record<Tone, string> = {
  green: "bg-green-soft text-green-strong",
  orange: "bg-orange-soft text-orange-strong",
  blue: "bg-blue-soft text-blue-ink",
  violet: "bg-violet-soft text-violet-ink",
  teal: "bg-teal-soft text-teal-ink",
  red: "bg-red-soft text-red-ink",
  gold: "bg-gold-soft text-gold-ink",
  neutral: "bg-subtle text-muted",
};

/** Encre seule (montant, lien coloré). */
export const TONE_INK: Record<Tone, string> = {
  green: "text-green-strong",
  orange: "text-orange-strong",
  blue: "text-blue-ink",
  violet: "text-violet-ink",
  teal: "text-teal-ink",
  red: "text-red-ink",
  gold: "text-gold-ink",
  neutral: "text-ink",
};

/** Couleur pleine (barre de progression, point d'état). */
export const TONE_SOLID: Record<Tone, string> = {
  green: "bg-green",
  orange: "bg-orange",
  blue: "bg-blue-ink",
  violet: "bg-violet-ink",
  teal: "bg-teal-ink",
  red: "bg-red-ink",
  gold: "bg-gold-ink",
  neutral: "bg-faint",
};

/** Filet léger assorti (pastille, alerte). */
export const TONE_RING: Record<Tone, string> = {
  green: "border-green/15",
  orange: "border-orange/20",
  blue: "border-blue-ink/12",
  violet: "border-violet-ink/12",
  teal: "border-teal-ink/12",
  red: "border-red-ink/12",
  gold: "border-gold-ink/15",
  neutral: "border-line",
};
