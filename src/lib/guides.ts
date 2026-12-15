import { GUIDES, GUIDES_BASE_URL, type GuideId } from "@/lib/config";

export interface GuideInfo {
  id: GuideId;
  url: string;
  pages: number;
  available: boolean;
  sizeBytes: number | null;
  updatedAt: string | null;
}

/** Adresse publique d'un guide. */
export function guideUrl(file: string): string {
  return `${GUIDES_BASE_URL}/${file}`;
}

/**
 * Taille et date des guides publiés, lues par une requête HEAD sur le stockage public (côté serveur, mises en cache
 * 5 minutes), comme pour l'APK. Fichier absent ou stockage injoignable : « bientôt disponible », sans erreur.
 */
export async function fetchGuidesInfo(): Promise<GuideInfo[]> {
  return Promise.all(
    GUIDES.map(async (g) => {
      const base: GuideInfo = { id: g.id, url: guideUrl(g.file), pages: g.pages, available: false, sizeBytes: null, updatedAt: null };
      try {
        const r = await fetch(base.url, { method: "HEAD", next: { revalidate: 300 }, signal: AbortSignal.timeout(4000) });
        if (!r.ok) return base;
        const len = Number(r.headers.get("content-length"));
        const modified = r.headers.get("last-modified");
        return {
          ...base,
          available: true,
          sizeBytes: Number.isFinite(len) && len > 0 ? len : null,
          updatedAt: modified ? new Date(modified).toISOString() : null,
        };
      } catch {
        return base;
      }
    }),
  );
}
