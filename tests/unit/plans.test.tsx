import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/i18n/provider";
import { getDictionary } from "@/i18n";
import type { Plan } from "@/lib/api/types";

// Réponse de /public/plans avec les forfaits de la base (les montants viennent de l'API, jamais des textes).
const PLANS: Plan[] = [
  { code: "test", name_fr: "Essai gratuit", price_xaf: 0, duration_days: 30, min_members: null, max_members: null, storage_mb: 200, trial: true },
  { code: "mensuel-30", price_xaf: 10_000, duration_days: 30, min_members: null, max_members: 30, storage_mb: 5120 },
  { code: "mensuel-80", price_xaf: 20_000, duration_days: 30, min_members: 31, max_members: 80, storage_mb: 5120 },
  { code: "mensuel-plus", price_xaf: 30_000, duration_days: 30, min_members: 81, max_members: null, storage_mb: 5120 },
  { code: "annuel-30", price_xaf: 110_000, duration_days: 365, min_members: null, max_members: 30, storage_mb: 5120 },
  { code: "annuel-80", price_xaf: 220_000, duration_days: 365, min_members: 31, max_members: 80, storage_mb: 5120 },
  { code: "annuel-plus", price_xaf: 330_000, duration_days: 365, min_members: 81, max_members: null, storage_mb: 5120 },
];

vi.mock("@/lib/api/endpoints", () => ({ publicApi: { plans: () => Promise.resolve(PLANS) } }));

const { Plans } = await import("@/components/plans");

function renderPlans(locale: "fr" | "en" = "fr") {
  return render(
    <I18nProvider locale={locale} dict={getDictionary(locale)}>
      <Plans />
    </I18nProvider>,
  );
}

const text = () => document.body.textContent?.replace(/\s/g, " ") ?? "";

describe("forfaits de la vitrine", () => {
  it("affiche les tranches mensuelles, l'essai et la mention de paiement", async () => {
    renderPlans();
    expect(await screen.findByText("Jusqu'à 30 membres")).toBeTruthy();
    expect(screen.getByText("De 31 à 80 membres")).toBeTruthy();
    expect(screen.getByText("Plus de 80 membres")).toBeTruthy();
    expect(screen.getByText("Essai gratuit de 30 jours")).toBeTruthy();
    expect(text()).toContain("10 000 FCFA");
    expect(text()).toContain("30 000 FCFA");
    expect(text()).not.toContain("110 000");
    expect(text()).toContain("Prix nets, payables par MTN Mobile Money ou Orange Money (via Tara Money).");
    expect(text()).not.toContain("Le plus choisi");
    expect(text()).not.toContain("XAF");
  });

  it("passe à l'annuel avec le mois offert calculé sur les prix", async () => {
    renderPlans();
    fireEvent.click(await screen.findByRole("button", { name: /Annuel/ }));
    expect(text()).toContain("110 000 FCFA");
    expect(text()).toContain("330 000 FCFA");
    expect(text()).toContain("au lieu de 120 000 FCFA");
    expect(screen.getAllByText("1 mois offert").length).toBeGreaterThanOrEqual(3);
  });

  it("existe en anglais", async () => {
    renderPlans("en");
    expect(await screen.findByText("Up to 30 members")).toBeTruthy();
    expect(screen.getByText("31 to 80 members")).toBeTruthy();
    expect(screen.getByText("More than 80 members")).toBeTruthy();
    expect(text()).toContain("Net prices, payable by MTN Mobile Money or Orange Money (via Tara Money).");
  });
});
