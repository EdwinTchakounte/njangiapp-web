import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/i18n/provider";
import { getDictionary } from "@/i18n";
import { TierNoticeBanner } from "@/components/org/tier-notice";
import { admin } from "@/lib/api/endpoints";
import { setTokens } from "@/lib/api/tokens";
import type { TierStatus } from "@/lib/api/types";

// Réponse du serveur au bureau quand la réunion dépasse sa tranche (31 membres au forfait « jusqu'à 30 »).
const NOTICE: TierStatus = {
  members: 31,
  limit: 30,
  over: true,
  plan_code: "mensuel-30",
  ends_at: "2026-12-14T10:00:00+00:00",
  renewal_plan: { code: "mensuel-80", name_fr: "Mensuel, de 31 à 80 membres", name_en: "Monthly, 31 to 80 members", price_xaf: 20_000 },
  message: {
    title_fr: "Palier du forfait dépassé",
    title_en: "Plan tier exceeded",
    body_fr: "Famille compte 31 membres actifs, au-delà des 30 prévus par le forfait « Mensuel, jusqu'à 30 membres ».",
    body_en: "Famille has 31 active members, more than the 30 included in the “Monthly, up to 30 members” plan.",
  },
};

function renderBanner(notice: TierStatus | null, locale: "fr" | "en" = "fr") {
  return render(
    <I18nProvider locale={locale} dict={getDictionary(locale)}>
      <TierNoticeBanner notice={notice} />
    </I18nProvider>,
  );
}

const text = () => document.body.textContent?.replace(/\s/g, " ") ?? "";

afterEach(cleanup);

describe("bandeau du palier dépassé", () => {
  it("affiche le message du serveur, les membres et le forfait du renouvellement (FR)", () => {
    renderBanner(NOTICE);
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.getByText("Palier du forfait dépassé")).toBeTruthy();
    expect(text()).toContain("31 membres actifs");
    expect(text()).toContain("31 / 30");
    expect(text()).toContain("Mensuel, de 31 à 80 membres · 20 000 FCFA");
    expect(text()).not.toContain("—");
  });

  it("passe en anglais avec la langue de l'interface", () => {
    renderBanner(NOTICE, "en");
    expect(screen.getByText("Plan tier exceeded")).toBeTruthy();
    expect(text()).toContain("31 active members");
    expect(text()).toContain("Monthly, 31 to 80 members");
  });

  it("ne s'affiche pas sans dépassement (ou pour un adhérent : le serveur envoie null)", () => {
    renderBanner(null);
    expect(screen.queryByTestId("tier-notice")).toBeNull();
    renderBanner({ ...NOTICE, members: 30, over: false, message: undefined });
    expect(screen.queryByTestId("tier-notice")).toBeNull();
  });

  it("garde un texte de repli traduit si le message manque", () => {
    renderBanner({ ...NOTICE, message: undefined });
    expect(text()).toContain(getDictionary("fr").org.tierFallback);
  });
});

describe("traductions", () => {
  it("n'a plus la traduction d'erreur inutilisée et garde celles du réglage « refuser »", () => {
    for (const locale of ["fr", "en"] as const) {
      const errors = getDictionary(locale).errors;
      expect(errors.member_limit_reached).toBeUndefined();
      expect(errors.member_limit).toBeTruthy();
      expect(errors.plan_too_small).toBeTruthy();
      for (const k of ["tierMembers", "tierEnds", "tierRenewal", "tierFallback"] as const) {
        expect(getDictionary(locale).org[k]).not.toContain("—");
      }
    }
  });
});

describe("console : réglages de la plateforme", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    setTokens("acc-1", "ref-1");
  });
  afterEach(() => vi.unstubAllGlobals());

  it("enregistre la valeur du réglage du dépassement de palier", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ key: "billing.tier_overflow", value: "block" }), { status: 200, headers: { "Content-Type": "application/json" } }));
    await admin.updateSetting("billing.tier_overflow", "block");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/admin/settings/billing.tier_overflow");
    expect(init.method).toBe("PUT");
    expect(JSON.parse(init.body)).toEqual({ value: "block" });
  });
});
