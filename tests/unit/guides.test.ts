import { afterEach, describe, expect, it, vi } from "vitest";
import { GUIDES, GUIDES_BASE_URL } from "@/lib/config";
import { fetchGuidesInfo, guideUrl } from "@/lib/guides";
import { getDictionary } from "@/i18n";

describe("guides d'utilisation", () => {
  afterEach(() => vi.restoreAllMocks());

  it("ne publie que les guides du bureau et de l'adhérent, jamais le guide interne", () => {
    expect(GUIDES.map((g) => g.id)).toEqual(["bureau", "adherent"]);
    for (const g of GUIDES) {
      expect(guideUrl(g.file)).toBe(`${GUIDES_BASE_URL}/${g.file}`);
      expect(guideUrl(g.file)).toMatch(/\/nkap-media\/public\/guides\/NjangiApp_Guide_(bureau|adherent)_FR\.pdf$/);
    }
    expect(GUIDES.some((g) => g.file.toLowerCase().includes("admin"))).toBe(false);
  });

  it("lit la taille et la date des PDF publiés, et marque un guide absent comme « bientôt disponible »", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("bureau")) {
        return new Response(null, { status: 200, headers: { "content-length": "25428520", "last-modified": "Tue, 13 Oct 2026 10:00:00 GMT" } });
      }
      return new Response(null, { status: 404 });
    });
    const [bureau, adherent] = await fetchGuidesInfo();
    expect(bureau).toMatchObject({ id: "bureau", available: true, sizeBytes: 25428520, pages: 80 });
    expect(bureau.updatedAt).toBe("2026-10-13T10:00:00.000Z");
    expect(adherent).toMatchObject({ id: "adherent", available: false, sizeBytes: null });
  });

  it("propose la page Guides dans la navigation et dans l'espace réunion, en français et en anglais", () => {
    for (const locale of ["fr", "en"] as const) {
      const t = getDictionary(locale);
      expect(t.site.nav.guides).toBeTruthy();
      expect(t.shell.guides).toBeTruthy();
      expect(t.guidesPage.items.bureau.title).toBeTruthy();
      expect(t.guidesPage.items.adherent.title).toBeTruthy();
    }
  });
});
