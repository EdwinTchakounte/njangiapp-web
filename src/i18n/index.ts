import type { Locale } from "@/lib/routing";
import en from "./en";
import fr, { type Dict } from "./fr";

export type { Dict };

const DICTS: Record<Locale, Dict> = { fr, en };

export function getDictionary(locale: Locale): Dict {
  return DICTS[locale] ?? fr;
}

/** Remplace les marqueurs {nom} d'un texte. */
export function fmt(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
}

/** Libellé d'un objet bilingue de l'API : name_<langue>, sinon name, sinon l'autre langue. */
export function localized(o: { name?: string; name_fr?: string; name_en?: string }, locale: Locale): string {
  return (locale === "en" ? o.name_en : o.name_fr) ?? o.name ?? o.name_fr ?? o.name_en ?? "";
}
