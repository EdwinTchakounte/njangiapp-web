/**
 * Routage par hôte, sans dépendance à Next.js (testé à part, appelé par src/proxy.ts).
 *
 * - Hôte principal (njangiapp.horus-lab.com, localhost) : site, connexion, invitations, console /admin. Une adresse
 *   sans langue est redirigée vers /fr/... (ou /en/... selon Accept-Language).
 * - Sous-domaine d'une réunion (<slug>.njangiapp.horus-lab.com, <slug>.localhost) : tout est réécrit vers
 *   /<langue>/r/<slug>/... ; l'adresse visible reste courte (https://famille-ngando.njangiapp.horus-lab.com/fr/membres).
 *   Derrière nginx, l'en-tête X-Org-Slug, posé par le proxy et jamais transmis depuis le client, prime sur l'hôte.
 */

export const LOCALES = ["fr", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";

/** Sous-domaines techniques, jamais des réunions. */
const RESERVED = new Set(["api", "media", "app", "www", "admin", "mail", "static"]);
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

export function isLocale(v: string | undefined | null): v is Locale {
  return !!v && (LOCALES as readonly string[]).includes(v);
}

export function preferredLocale(acceptLanguage: string | null | undefined): Locale {
  return (acceptLanguage ?? "").trim().toLowerCase().startsWith("en") ? "en" : DEFAULT_LOCALE;
}

/** Slug de réunion porté par l'hôte, ou null pour l'hôte principal. */
export function slugFromHost(host: string | null | undefined, orgDomain: string): string | null {
  if (!host) return null;
  const name = host.split(":")[0].toLowerCase();
  const domain = orgDomain.toLowerCase();
  if (!name.endsWith("." + domain)) return null;
  const sub = name.slice(0, -(domain.length + 1));
  if (sub.includes(".") || RESERVED.has(sub) || !SLUG_RE.test(sub)) return null;
  return sub;
}

export type RouteDecision =
  | { kind: "next" }
  | { kind: "redirect"; pathname: string }
  | { kind: "rewrite"; pathname: string };

export function decideRoute(input: {
  host: string | null;
  pathname: string;
  orgDomain: string;
  orgSlugHeader?: string | null;
  acceptLanguage?: string | null;
}): RouteDecision {
  const { pathname } = input;
  const segments = pathname.split("/").filter(Boolean);
  const hasLocale = isLocale(segments[0]);
  const locale: Locale = hasLocale ? (segments[0] as Locale) : preferredLocale(input.acceptLanguage);
  const rest = "/" + (hasLocale ? segments.slice(1) : segments).join("/");

  const header = input.orgSlugHeader?.trim().toLowerCase() || null;
  const slug = header && SLUG_RE.test(header) ? header : slugFromHost(input.host, input.orgDomain);

  if (slug) {
    // Déjà réécrit (navigation interne) : on ne double pas le préfixe.
    if (rest === `/r/${slug}` || rest.startsWith(`/r/${slug}/`)) {
      return { kind: "rewrite", pathname: `/${locale}${rest}` };
    }
    return { kind: "rewrite", pathname: `/${locale}/r/${slug}${rest === "/" ? "" : rest}` };
  }
  if (!hasLocale) return { kind: "redirect", pathname: `/${locale}${rest === "/" ? "" : rest}` };
  return { kind: "next" };
}
