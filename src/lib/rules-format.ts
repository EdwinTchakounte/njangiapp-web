/**
 * Mise en forme des valeurs d'un jeu de règles (sans React, testée à part).
 *
 * Conventions du serveur : montants en FCFA entiers ; taux et pourcentages de pénalité en points de base
 * (500 = 5 %, 1000 = 10 %) ; jours de la semaine de 0 (lundi) à 6 (dimanche) ; heures « HH:MM:SS ».
 * Une pénalité est un objet {enabled, kind: "fixed" | "percent", value, cap}.
 */
import { fmt, type Dict } from "@/i18n";
import type { Locale } from "@/lib/routing";

const AMOUNT_KEYS = new Set([
  "entry_fee", "disbursement_cap_without_vote", "amount", "min_amount", "cap", "aid", "levy_per_member", "min_bid", "increment", "stake",
  "auction_min_bid", "auction_increment",
]);

export interface Penalty {
  enabled: boolean;
  kind: "fixed" | "percent";
  value: number;
  cap: number | null;
}

export function isPenalty(v: unknown): v is Penalty {
  return !!v && typeof v === "object" && "kind" in v && "value" in v && "enabled" in v;
}

function num(n: number, locale: Locale): string {
  return n.toLocaleString(locale === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 2 });
}

export function xaf(n: number, locale: Locale): string {
  return `${num(n, locale)} FCFA`;
}

export function percentFromBp(bp: number, locale: Locale): string {
  return `${num(bp / 100, locale)} %`;
}

export function formatPenalty(p: Penalty, t: Dict, locale: Locale): string {
  if (!p.enabled) return t.rules.disabled;
  const base = p.kind === "percent" ? percentFromBp(p.value, locale) : xaf(p.value, locale);
  return p.cap != null ? `${base} (${fmt(t.rules.capped, { cap: xaf(p.cap, locale) })})` : base;
}

/** Valeur simple (non objet) d'une règle, selon sa clé. null : à afficher par le rendu générique. */
export function formatRuleValue(key: string, value: unknown, t: Dict, locale: Locale): string | null {
  if (value === null || value === undefined || value === "") return "—";
  if (isPenalty(value)) return formatPenalty(value, t, locale);
  if (typeof value === "boolean") return value ? t.common.yes : t.common.no;
  if (typeof value === "number") {
    if (key.endsWith("_bp") || key.includes("_bp_")) return percentFromBp(value, locale);
    if (key.endsWith("_percent")) return `${num(value, locale)} %`;
    if (key === "weekday") return t.rules.weekdays[value] ?? String(value);
    if (key.endsWith("_months")) return fmt(t.rules.months, { n: num(value, locale) });
    if (key.endsWith("_hours")) return fmt(t.rules.hours, { n: num(value, locale) });
    if (key.endsWith("_days")) return fmt(t.rules.days, { n: num(value, locale) });
    if (AMOUNT_KEYS.has(key)) return xaf(value, locale);
    return num(value, locale);
  }
  if (typeof value === "string") {
    if (/^\d{2}:\d{2}(:\d{2})?$/.test(value)) return value.slice(0, 5);
    return t.rules.values[value] ?? t.roles[value as keyof Dict["roles"]] ?? value;
  }
  if (Array.isArray(value) && value.every((v) => typeof v !== "object" || v === null)) {
    const parts = value.map((v) => formatRuleValue(key, v, t, locale) ?? String(v));
    if (parts.length === 0) return t.common.none;
    return key.endsWith("_order") ? parts.join(" → ") : parts.join(", ");
  }
  return null;
}

/** Vrai si la clé a un libellé traduit (règles, rôles ou sections) : sans libellé, l'écran afficherait la clé brute. */
export function hasRuleLabel(key: string, t: Dict): boolean {
  return !!(t.rules.keys[key] ?? t.roles[key as keyof Dict["roles"]] ?? t.rules.sections[key]);
}

export function ruleLabel(key: string, t: Dict): string {
  const known = t.rules.keys[key] ?? t.roles[key as keyof Dict["roles"]] ?? t.rules.sections[key];
  if (known) return known;
  const s = key.replace(/_/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
