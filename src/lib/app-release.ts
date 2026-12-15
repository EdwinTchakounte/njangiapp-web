import { APK_URL, APP_VERSION } from "@/lib/config";

export interface ApkInfo {
  available: boolean;
  version: string;
  sizeBytes: number | null;
  updatedAt: string | null;
}

/**
 * Informations sur l'APK publié, lues par une requête HEAD sur le stockage public (côté serveur, mises en cache
 * 5 minutes). Fichier absent ou stockage injoignable : « pas encore publiée », sans erreur.
 */
export async function fetchApkInfo(): Promise<ApkInfo> {
  const none: ApkInfo = { available: false, version: APP_VERSION, sizeBytes: null, updatedAt: null };
  try {
    const r = await fetch(APK_URL, { method: "HEAD", next: { revalidate: 300 }, signal: AbortSignal.timeout(4000) });
    if (!r.ok) return none;
    const len = Number(r.headers.get("content-length"));
    const modified = r.headers.get("last-modified");
    return {
      available: true,
      version: APP_VERSION,
      sizeBytes: Number.isFinite(len) && len > 0 ? len : null,
      updatedAt: modified ? new Date(modified).toISOString() : null,
    };
  } catch {
    return none;
  }
}

/** « 24,6 Mo » / « 24.6 MB ». */
export function formatBytes(bytes: number | null, locale: "fr" | "en"): string {
  if (!bytes) return "—";
  const mb = bytes / (1024 * 1024);
  return `${mb.toLocaleString(locale === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 1 })} ${locale === "en" ? "MB" : "Mo"}`;
}
