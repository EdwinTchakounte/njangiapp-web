/** Identité de l'éditeur du site : pied de page, coordonnées et mentions légales. */
import type { Locale } from "@/lib/routing";

export const IDENTITE = {
  raisonSociale: "Horus-Lab",
  siege: { fr: "Douala, Cameroun", en: "Douala, Cameroon" },
  telephones: ["+237 6XX XX XX XX", "+237 6YY YY YY YY"],
  telephonesLiens: ["tel:+237600000000", "tel:+237600000001"],
  email: "contact@example.org",
  hebergeur: { nom: "Contabo GmbH", adresse: "Welfenstrasse 22, 81541 Munich, Allemagne", serveurs: { fr: "Royaume-Uni", en: "United Kingdom" } },
  piedDePage: {
    fr: "{produit} est édité et développé par Horus-Lab, Douala, Cameroun.",
    en: "{produit} is published and built by Horus-Lab, Douala, Cameroon.",
  },
  liensLegaux: {
    fr: { mentions: "Mentions légales", conditions: "Conditions d'utilisation et de vente", confidentialite: "Confidentialité" },
    en: { mentions: "Legal notice", conditions: "Terms of use and sale", confidentialite: "Privacy" },
  },
  copyright: "© {annee} Horus-Lab",
} as const;

export const PRODUIT = "NjangiApp";

/** Année du copyright : celle de la publication des textes. */
export const ANNEE_COPYRIGHT = 2026;

/** Projet de textes tant que RCCM, NIU, directeur de la publication nommé et avis du juriste manquent. */
export const LEGAL_DRAFT = true;

/** Date de dernière mise à jour des textes juridiques. */
export const LEGAL_UPDATED = "2026-12-15";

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
