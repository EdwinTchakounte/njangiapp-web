import { describe, expect, it } from "vitest";
import { formatBytes } from "@/lib/app-release";
import { APK_URL } from "@/lib/config";
import { GET } from "@/app/njangiapp.apk/route";

describe("application mobile", () => {
  it("redirige /njangiapp.apk vers le fichier publié dans le stockage public", () => {
    const r = GET();
    expect(r.status).toBe(302);
    expect(r.headers.get("Location")).toBe(APK_URL);
    expect(APK_URL).toMatch(/\/nkap-media\/public\/apk\/njangiapp\.apk$/);
  });

  it("affiche la taille en Mo ou en MB", () => {
    expect(formatBytes(25_800_000, "fr")).toBe("24,6 Mo");
    expect(formatBytes(25_800_000, "en")).toBe("24.6 MB");
    expect(formatBytes(null, "fr")).toBe("—");
  });
});
