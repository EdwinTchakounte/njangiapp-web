/**
 * Bloc d'identité de la vitrine. Les champs encore inconnus (RCCM, NIU) valent null et ne sont jamais affichés.
 * Dans ce dépôt public, les téléphones et l'e-mail sont des valeurs d'exemple : à remplacer avant une mise en ligne.
 */
import type { Locale } from "@/lib/routing";

export const IDENTITE = {
  raisonSociale: "ZAYRA GROUP SARL",
  forme: { fr: "société à responsabilité limitée", en: "limited liability company (SARL)" },
  capital: "900 000 FCFA",
  siege: { fr: "Douala, Cameroun", en: "Douala, Cameroon" },
  rccm: null as string | null,
  niu: null as string | null,
  enseigne: "Zayra Technologies",
  laboratoire: "Horus-Lab",
  telephones: ["+237 6XX XX XX XX", "+237 6YY YY YY YY"],
  telephonesLiens: ["tel:+237600000000", "tel:+237600000001"],
  email: "contact@example.org",
  siteGroupe: "https://zayra-technologies.com",
  hebergeur: { nom: "Contabo GmbH", adresse: "Welfenstrasse 22, 81541 Munich, Allemagne", serveurs: { fr: "Royaume-Uni", en: "United Kingdom" } },
  piedDePage: {
    fr: "{produit} est un produit de ZAYRA GROUP SARL, Douala, Cameroun, commercialisé par son enseigne Zayra Technologies et développé par Horus-Lab, son laboratoire.",
    en: "{produit} is a product of ZAYRA GROUP SARL, Douala, Cameroon, marketed by its Zayra Technologies brand and built by Horus-Lab, its lab.",
  },
  liensLegaux: {
    fr: { mentions: "Mentions légales", conditions: "Conditions d'utilisation et de vente", confidentialite: "Confidentialité" },
    en: { mentions: "Legal notice", conditions: "Terms of use and sale", confidentialite: "Privacy" },
  },
  copyright: "© {annee} ZAYRA GROUP SARL",
} as const;

export const PRODUIT = "NjangiApp";

/** Année du copyright : celle de la publication des textes (identite.json). */
export const ANNEE_COPYRIGHT = 2026;

/** Projet de textes tant que RCCM, NIU, directeur de la publication nommé et avis du juriste manquent. */
export const LEGAL_DRAFT = true;

/** Date de dernière mise à jour des textes juridiques. */
export const LEGAL_UPDATED = "2026-11-14";

export type LegalKind = "notice" | "terms" | "privacy";

const SLUGS: Record<LegalKind, string> = { notice: "mentions-legales", terms: "conditions", privacy: "confidentialite" };

/** Adresse d'une page juridique dans la langue donnée, ex. /fr/conditions. */
export function legalHref(kind: LegalKind, locale: Locale): string {
  return `/${locale}/${SLUGS[kind]}`;
}

/** Libellé court des liens juridiques (pied de page, formulaires). */
export function legalLabel(kind: LegalKind, locale: Locale): string {
  const l = IDENTITE.liensLegaux[locale];
  return kind === "notice" ? l.mentions : kind === "terms" ? l.conditions : l.confidentialite;
}

export const LEGAL_ORDER: LegalKind[] = ["notice", "terms", "privacy"];
