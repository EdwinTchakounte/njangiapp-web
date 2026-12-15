import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { I18nProvider } from "@/i18n/provider";
import { getDictionary } from "@/i18n";
import { DueBadge, DueProgress, SessionBadge } from "@/components/org/bits";
import { DUE_STATUSES } from "@/lib/api/types";

function withI18n(ui: React.ReactNode, locale: "fr" | "en" = "fr") {
  return render(
    <I18nProvider locale={locale} dict={getDictionary(locale)}>
      {ui}
    </I18nProvider>,
  );
}

describe("badges d'échéance", () => {
  it("traduit chaque état, en français et en anglais", () => {
    const fr = getDictionary("fr");
    const en = getDictionary("en");
    for (const s of DUE_STATUSES) {
      expect(fr.dues.statuses[s]).toBeTruthy();
      expect(en.dues.statuses[s]).toBeTruthy();
    }
    withI18n(<DueBadge status="PAID" />);
    expect(screen.getByText("Soldée")).toBeTruthy();
  });

  it("montre la part payée d'une échéance partielle", () => {
    withI18n(<DueProgress due={{ amount: 5000, paid: 1000, status: "PARTIAL" }} />);
    expect(screen.getByText("Partielle")).toBeTruthy();
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("20");
    expect(bar.getAttribute("aria-label")).toMatch(/1 000 FCFA payés sur 5 000 FCFA/);
  });

  it("traduit l'état d'une séance", () => {
    withI18n(<SessionBadge status="COLLECTION_CLOSED" />, "en");
    expect(screen.getByText("Collection closed")).toBeTruthy();
  });
});
