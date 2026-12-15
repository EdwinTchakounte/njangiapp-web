import type { NextConfig } from "next";
import { API_PROXY_TARGET, API_URL, BRAND_MEDIA_URL, MEDIA_URL, originOf } from "./src/lib/config";

const isDev = process.env.NODE_ENV === "development";

/**
 * Politique de sécurité du contenu (sans nonce : les pages restent statiques quand elles le peuvent).
 * - scripts : le site lui-même ('unsafe-inline' requis par les scripts d'amorçage de Next.js) ;
 * - styles : 'unsafe-inline' pour les styles en ligne ; polices auto-hébergées par next/font ;
 * - images et appels réseau : le site, l'API et les fichiers publics (adresses issues de src/lib/config.ts) ;
 * - vidéo (media-src) : le stockage public des médias, pour la vidéo du héros.
 * Aucun cadre : l'espace d'une réunion ne peut pas être intégré dans une autre page (détournement de clic).
 */
function contentSecurityPolicy() {
  const remote = [originOf(API_URL), originOf(MEDIA_URL)].filter((o): o is string => !!o).join(" ");
  // Vidéo et image du héros (stockage public ; en développement, celui de la production).
  const media = [...new Set([originOf(MEDIA_URL), originOf(BRAND_MEDIA_URL)].filter((o): o is string => !!o))].join(" ");
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${remote} ${media}`,
    `media-src 'self' ${media}`,
    "font-src 'self' data:",
    `connect-src 'self' ${remote}${isDev ? " ws: wss:" : ""}`,
    "frame-src 'none'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy() },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "geolocation=(), camera=(), microphone=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  // Image Docker autonome : seuls les fichiers nécessaires à l'exécution sont copiés.
  output: "standalone",
  // Dossier de compilation (NEXT_DIST_DIR) : permet une compilation de vérification sans écraser .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  /*
   * Relais de l'API sur la même origine : le navigateur appelle /api/v1/... (src/lib/config.ts, CLIENT_API_BASE).
   * En production, nginx sert /api/ directement (plus court) ; ce relais n'est qu'un filet si la requête arrive jusqu'ici.
   */
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${API_PROXY_TARGET}/api/v1/:path*` }];
  },
};

export default nextConfig;
