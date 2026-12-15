import { describe, expect, it } from "vitest";
import { getDictionary } from "@/i18n";
import { formatRuleValue, ruleLabel } from "@/lib/rules-format";

const fr = getDictionary("fr");
const f = (k: string, v: unknown) => {
  const out = formatRuleValue(k, v, fr, "fr");
  return out === null ? null : out.replace(/[\u202f\u00a0]/g, " ");
};

describe("formatRuleValue", () => {
  it("lit les points de base, les pourcentages et les montants", () => {
    expect(f("monthly_rate_bp", 500)).toBe("5 %");
    expect(f("quorum_percent", 50)).toBe("50 %");
    expect(f("disbursement_cap_without_vote", 100000)).toBe("100 000 FCFA");
  });

  it("met en forme les pénalités", () => {
    expect(f("unpaid_at_close", { enabled: true, kind: "percent", value: 1000, cap: null })).toBe("10 %");
    expect(f("late_arrival", { enabled: true, kind: "fixed", value: 500, cap: 2000 })).toBe("500 FCFA (plafond 2 000 FCFA)");
    expect(f("excused_absence", { enabled: false, kind: "fixed", value: 0, cap: null })).toBe("Désactivé");
  });

  it("traduit jours, heures, durées, énumérations et listes ordonnées", () => {
    expect(f("weekday", 6)).toBe("dimanche");
    expect(f("start_time", "15:00:00")).toBe("15:00");
    expect(f("grace_hours", 48)).toBe("48 h");
    expect(f("order", "initial_draw")).toBe("tirage au sort initial");
    expect(f("president", "vice_president")).toBe("Vice-président");
    expect(f("allocation_order", ["sanctions", "mandatory_funds", "tontine"])).toBe("sanctions → caisses obligatoires → tontine");
    expect(f("anything", null)).toBe("—");
  });

  it("laisse les objets au rendu générique", () => {
    expect(f("interim", { president: "vice_president" })).toBeNull();
  });
});

describe("ruleLabel", () => {
  it("traduit les clés connues et rend lisibles les autres", () => {
    expect(ruleLabel("grace_hours", fr)).toBe("Délai de grâce");
    expect(ruleLabel("new_rule_x", fr)).toBe("New rule x");
  });
});

import schema from "../fixtures/rules-schema.json";
import { hasRuleLabel } from "@/lib/rules-format";

describe("libellés de toutes les règles", () => {
  it("chaque clé de réglage (règles de la réunion et réglages de tontine) a un libellé en français et en anglais", () => {
    for (const locale of ["fr", "en"] as const) {
      const t = getDictionary(locale);
      const missing = schema.keys.filter((k: string) => !hasRuleLabel(k, t));
      expect(missing, `${locale} : clés sans libellé`).toEqual([]);
    }
  });

  it("chaque valeur d'énumération a un libellé en français et en anglais", () => {
    for (const locale of ["fr", "en"] as const) {
      const t = getDictionary(locale);
      const missing = schema.values.filter((v: string) => !(t.rules.values[v] ?? t.roles[v as keyof typeof t.roles]));
      expect(missing, `${locale} : valeurs sans libellé`).toEqual([]);
    }
  });

  it("met en forme les réglages de tontine", () => {
    expect(f("auction_min_bid", 1000)).toBe("1 000 FCFA");
    expect(f("auction_increment", 500)).toBe("500 FCFA");
    expect(f("guarantor", "none")).toBe("aucun");
    expect(f("guarantor", "before_half")).toBe("première moitié du cycle");
    expect(f("early_discount_bp_per_remaining_turn", 100)).toBe("1 %");
    expect(f("levy_days", 14)).toBe("14 jours");
    expect(ruleLabel("exempt_beneficiary", fr)).toBe("Membre secouru exempté de la cotisation");
    expect(ruleLabel("auction_min_bid", fr)).toBe("Offre minimale à l'enchère");
  });
});
