import { describe, expect, it } from "vitest";
import { SLUG_PATTERN, suggestSlug } from "@/lib/slug";

describe("suggestSlug", () => {
  it("produit une adresse valide à partir du nom", () => {
    expect(suggestSlug("Famille Ngando & Cie")).toBe("famille-ngando-cie");
    expect(suggestSlug("  Réunion des Ressortissants de Bafang ")).toBe("reunion-des-ressortissants-de-bafang");
    expect(new RegExp(SLUG_PATTERN).test(suggestSlug("Tontine Élite 2026"))).toBe(true);
  });
});
