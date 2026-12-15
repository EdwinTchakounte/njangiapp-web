import { describe, expect, it } from "vitest";
import { aggregateStatus, dueFundName, dueTone, formatAmount, formatNumber, formatStorage, groupBy, monthStartIso, paidPercent, sessionTone, sum, todayIso, uuidv7 } from "@/lib/format";

const NBSP = " ";

describe("montants", () => {
  it("sépare les milliers par une espace insécable en français, par une virgule en anglais", () => {
    expect(formatNumber(5000, "fr")).toBe(`5${NBSP}000`);
    expect(formatNumber(1234567, "fr")).toBe(`1${NBSP}234${NBSP}567`);
    expect(formatNumber(5000, "en")).toBe("5,000");
  });

  it("n'utilise jamais l'espace fine U+202F (absente de certaines graisses de la police)", () => {
    expect(formatAmount(81500, "fr")).not.toMatch(/ /);
  });

  it("ajoute la devise, le signe et un vrai signe moins", () => {
    expect(formatAmount(5000, "fr")).toBe(`5${NBSP}000${NBSP}FCFA`);
    expect(formatAmount(1000, "fr", { sign: true })).toBe(`+1${NBSP}000${NBSP}FCFA`);
    expect(formatAmount(-1000, "en")).toBe(`−1,000${NBSP}FCFA`);
    expect(formatAmount(0, "fr", { sign: true })).toBe(`0${NBSP}FCFA`);
    expect(formatAmount(4000, "fr", { currency: false })).toBe(`4${NBSP}000`);
  });

  it("affiche un tiret pour une valeur absente", () => {
    expect(formatAmount(null, "fr")).toBe("—");
    expect(formatNumber(undefined, "en")).toBe("—");
  });

  it("additionne en ignorant les valeurs absentes", () => {
    expect(sum([{ a: 1000 }, { a: null }, { a: 4000 }], (x) => x.a)).toBe(5000);
  });
});

describe("cotisation réglée en plusieurs fois (exemple du cadrage)", () => {
  it("1 000 sur 5 000 : 20 % ; 5 000 sur 5 000 : 100 %", () => {
    expect(paidPercent(1000, 5000)).toBe(20);
    expect(paidPercent(4999, 5000)).toBe(99);
    expect(paidPercent(5000, 5000)).toBe(100);
    expect(paidPercent(6000, 5000)).toBe(100);
    expect(paidPercent(0, 0)).toBe(0);
  });
});

describe("états d'échéance", () => {
  it("donne une couleur à chaque état", () => {
    expect(dueTone("PAID")).toBe("green");
    expect(dueTone("PARTIAL")).toBe("gold");
    expect(dueTone("LATE")).toBe("orange");
    expect(dueTone("DEFAULTED")).toBe("red");
    expect(dueTone("WAIVED")).toBe("blue");
    expect(dueTone("EXPECTED")).toBe("neutral");
    expect(sessionTone("OPEN")).toBe("green");
    expect(sessionTone("CANCELLED")).toBe("red");
  });

  it("résume les échéances d'un membre", () => {
    expect(aggregateStatus([])).toBe("EXPECTED");
    expect(aggregateStatus([{ status: "PAID", paid: 5000 }, { status: "WAIVED", paid: 0 }])).toBe("PAID");
    expect(aggregateStatus([{ status: "WAIVED", paid: 0 }])).toBe("WAIVED");
    expect(aggregateStatus([{ status: "PAID", paid: 5000 }, { status: "EXPECTED", paid: 0 }])).toBe("PARTIAL");
    expect(aggregateStatus([{ status: "PARTIAL", paid: 1000 }, { status: "LATE", paid: 0 }])).toBe("LATE");
    expect(aggregateStatus([{ status: "LATE", paid: 0 }, { status: "DEFAULTED", paid: 0 }])).toBe("DEFAULTED");
    expect(aggregateStatus([{ status: "EXPECTED", paid: 0 }])).toBe("EXPECTED");
  });

  it("nomme la caisse d'une échéance dans la langue de l'interface", () => {
    const d = { fund_code: "epargne", fund_name_fr: "Épargne", fund_name_en: "Savings" };
    expect(dueFundName(d, "fr")).toBe("Épargne");
    expect(dueFundName(d, "en")).toBe("Savings");
    expect(dueFundName({ fund_code: "caisse_secours" }, "fr")).toBe("Caisse secours");
  });
});

describe("divers", () => {
  it("met en forme un volume de stockage", () => {
    expect(formatStorage(200, "fr")).toBe(`200${NBSP}Mo`.replace(NBSP, " "));
    expect(formatStorage(5120, "fr")).toBe("5 Go");
    expect(formatStorage(1536, "en")).toBe("1.5 GB");
  });

  it("regroupe en gardant l'ordre d'apparition", () => {
    expect(groupBy(["b1", "a1", "b2"], (x) => x[0])).toEqual([
      ["b", ["b1", "b2"]],
      ["a", ["a1"]],
    ]);
  });

  it("donne les dates ISO du jour et du début de mois", () => {
    const d = new Date(2026, 9, 11);
    expect(todayIso(d)).toBe("2026-10-11");
    expect(monthStartIso(d)).toBe("2026-10-01");
  });

  it("produit des UUID v7 triables par date", () => {
    const zero = () => new Uint8Array(16);
    const a = uuidv7(1_760_000_000_000, zero);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(uuidv7(1_760_000_000_001, zero) > a).toBe(true);
    expect(uuidv7()).not.toBe(uuidv7());
  });
});

describe("saisie des montants et dates relatives", () => {
  it("lit un montant saisi avec espaces ou devise", async () => {
    const { parseAmount } = await import("@/lib/format");
    expect(parseAmount("5 000")).toBe(5000);
    expect(parseAmount("12000 FCFA")).toBe(12000);
    expect(parseAmount("")).toBeNull();
  });

  it("compte les jours jusqu'à une séance", async () => {
    const { daysUntil } = await import("@/lib/format");
    const now = new Date(2026, 9, 11, 15, 0);
    expect(daysUntil("2026-10-11", now)).toBe(0);
    expect(daysUntil("2026-10-12", now)).toBe(1);
    expect(daysUntil("2026-10-18", now)).toBe(7);
    expect(daysUntil("2026-10-04", now)).toBe(-7);
  });
});
