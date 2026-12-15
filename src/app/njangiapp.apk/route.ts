import { APK_URL } from "@/lib/config";

/**
 * /njangiapp.apk : adresse courte et stable de l'application Android, à partager sur les groupes de la réunion.
 * Redirige vers le fichier publié dans le stockage public (njangi-deploy/publish-apk.sh).
 */
export const dynamic = "force-dynamic";

export function GET() {
  return new Response(null, { status: 302, headers: { Location: APK_URL, "Cache-Control": "no-store" } });
}

export function HEAD() {
  return GET();
}
