/**
 * Adresses publiques du site, source unique (même principe que ZAYRA DRIVE).
 *
 * Les variables NEXT_PUBLIC_* sont intégrées au moment de `next build` : elles doivent être définies AVANT la
 * compilation (arguments de construction Docker, ou `export` avant `pnpm build`). En développement et pendant les
 * tests, une adresse locale sert de valeur par défaut ; en production, une variable absente fait échouer la
 * compilation plutôt que de livrer un site qui vise localhost.
 *
 * Chaque variable est lue par son nom complet (`process.env.NEXT_PUBLIC_X`) : c'est la condition pour que Next.js la
 * remplace par sa valeur dans le paquet client.
 */

const IS_PROD = process.env.NODE_ENV === "production";

function required(name: string, value: string | undefined, devDefault: string): string {
  const v = value?.trim();
  if (v) return v.replace(/\/$/, "");
  if (IS_PROD) {
    throw new Error(
      `[NjangiApp] Variable d'environnement ${name} manquante pour la compilation de production. ` +
        `Les variables NEXT_PUBLIC_* sont intégrées au moment de \`next build\` : définissez-la avant la compilation.`,
    );
  }
  return devDefault;
}

/** API avec le préfixe de version, ex. https://api.njangiapp.horus-lab.com/api/v1. */
export const API_URL = required("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL, process.env.NODE_ENV === "production" ? "" : "http://localhost:8620/api/v1");

/**
 * Adresse de l'API vue par le NAVIGATEUR. Par défaut « /api/v1 » : la même origine que la page (nginx sert /api/ sur le
 * domaine principal et sur chaque sous-domaine de réunion ; à défaut, le serveur Next.js relaie, voir next.config.ts).
 * Sur un réseau lent, c'est décisif : pas de requête préalable CORS (OPTIONS) avant chaque appel, et la connexion
 * HTTP/2 déjà ouverte pour la page est réutilisée au lieu d'une seconde poignée de main TLS vers api.<domaine>.
 * NEXT_PUBLIC_API_SAME_ORIGIN=0 revient à l'adresse absolue (API_URL).
 */
export const CLIENT_API_BASE = process.env.NEXT_PUBLIC_API_SAME_ORIGIN === "0" ? API_URL : "/api/v1";

/**
 * Cible du relais /api/v1 du serveur Next.js (next.config.ts, rewrites) : l'API locale en développement, le service
 * Docker « api » en production (même réseau Compose que le site). Lue à la compilation.
 */
export const API_PROXY_TARGET = (
  process.env.API_PROXY_TARGET?.trim() || (process.env.NODE_ENV === "production" ? "http://api:8400" : "http://localhost:8620")
).replace(/\/$/, "");

/** Site principal (vitrine, connexion, invitations, console), ex. https://njangiapp.horus-lab.com. */
export const SITE_URL = required("NEXT_PUBLIC_SITE_URL", process.env.NEXT_PUBLIC_SITE_URL, process.env.NODE_ENV === "production" ? "" : "http://localhost:3610");

/** Fichiers publics (logos, APK), ex. https://media.njangiapp.horus-lab.com. */
export const MEDIA_URL = required("NEXT_PUBLIC_MEDIA_URL", process.env.NEXT_PUBLIC_MEDIA_URL, process.env.NODE_ENV === "production" ? "" : "http://localhost:9420");

/**
 * Médias de la marque (vidéo et image du héros) : ceux du stockage public. En développement, le MinIO local ne les a
 * pas : on vise alors le stockage de production, où ils sont publiés.
 */
export const BRAND_MEDIA_URL = (process.env.NEXT_PUBLIC_MEDIA_URL?.trim() || "https://media.njangiapp.horus-lab.com").replace(/\/$/, "");

/** Application Android publiée (scripts de njangi-deploy : publish-apk.sh) et sa version affichée. */
export const APK_URL = `${MEDIA_URL}/nkap-media/public/apk/njangiapp.apk`;
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION?.trim() || "0.3.0";

/**
 * Guides d'utilisation publiés (PDF) dans le stockage public. Seuls les guides destinés aux réunions sont listés : le
 * guide du super-administrateur est interne à Horus-Lab et n'est jamais lié depuis le site.
 */
export const GUIDES_BASE_URL = `${MEDIA_URL}/nkap-media/public/guides`;
export const GUIDES = [
  { id: "bureau", file: "NjangiApp_Guide_bureau_FR.pdf", pages: 80 },
  { id: "adherent", file: "NjangiApp_Guide_adherent_FR.pdf", pages: 53 },
] as const;
export type GuideId = (typeof GUIDES)[number]["id"];

/**
 * Domaine des espaces de réunion : https://<slug>.<ORG_DOMAIN>. En local, « localhost » : http://test.localhost:3610
 * fonctionne sans configuration (les navigateurs résolvent *.localhost).
 */
export const ORG_DOMAIN = required("NEXT_PUBLIC_ROOT_DOMAIN", process.env.NEXT_PUBLIC_ROOT_DOMAIN, process.env.NODE_ENV === "production" ? "" : "localhost");

/** Origine (schéma, hôte, port) d'une adresse, ou null si elle est invalide. */
export function originOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

/** Adresse de l'espace d'une réunion sur son sous-domaine, en gardant le schéma et le port du site principal. */
export function organizationOrigin(slug: string): string {
  const site = new URL(SITE_URL);
  return `${site.protocol}//${slug}.${ORG_DOMAIN}${site.port ? `:${site.port}` : ""}`;
}
