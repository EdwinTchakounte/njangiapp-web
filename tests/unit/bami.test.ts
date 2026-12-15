import { ApiError } from "@/lib/api/errors";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { orgApi } from "@/lib/api/endpoints";
import { setTokens } from "@/lib/api/tokens";
import type { AwardRow } from "@/lib/api/types";
import { bpToPercent, cassationBalanced, dueLabel, groupAwards, guarantorRequired, loanCap, loanNeedsGuarantor, loanSchedule, lotNet, nextMinimumBid, loanInstallments, pendingRedraw, turnsTotal } from "@/lib/bami";

describe("échéancier d'un prêt", () => {
  it("répartit le principal à parts égales et met l'arrondi sur la dernière échéance", () => {
    const s = loanSchedule(50_000, 500, 3, "per_installment");
    expect(s.installments.map((i) => i.principal)).toEqual([16_666, 16_666, 16_668]);
    expect(s.installments.every((i) => i.interest === 2_500)).toBe(true);
    expect(s.totalInterest).toBe(7_500);
    expect(s.toRepay).toBe(57_500);
    expect(s.handedOver).toBe(50_000);
  });

  it("retient tout l'intérêt à la remise en mode upfront, avec une seule échéance de capital au terme", () => {
    const s = loanSchedule(50_000, 500, 3, "upfront");
    expect(s.handedOver).toBe(42_500);
    expect(s.installments).toEqual([{ index: 1, principal: 50_000, interest: 0 }]);
    expect(s.toRepay).toBe(50_000);
  });

  it("fait une seule échéance au terme, capital et intérêt, en mode at_maturity", () => {
    const s = loanSchedule(30_000, 1_000, 2, "at_maturity");
    expect(s.installments).toEqual([{ index: 1, principal: 30_000, interest: 6_000 }]);
    expect(s.toRepay).toBe(36_000);
  });

  it("calcule le plafond et l'exigence d'avaliseur", () => {
    expect(loanCap(40_000, 2, 10_000)).toBe(70_000);
    expect(loanCap(0, 2)).toBe(0);
    expect(loanNeedsGuarantor(60_000, 40_000, true)).toBe(true);
    expect(loanNeedsGuarantor(30_000, 40_000, true)).toBe(false);
    expect(loanNeedsGuarantor(60_000, 40_000, false)).toBe(false);
  });
});

describe("lot de la tontine", () => {
  it("retire l'enchère et la retenue dégressive du lot brut", () => {
    expect(lotNet(80_000, { auction: 6_000 })).toEqual({ gross: 80_000, auction: 6_000, discount: 0, net: 74_000 });
    // 1 % par tour restant, 5 tours restants : 5 % de 80 000.
    expect(lotNet(80_000, { auction: 0, discountBp: 100, remainingTurns: 5 })).toEqual({ gross: 80_000, auction: 0, discount: 4_000, net: 76_000 });
    expect(lotNet(1_000, { auction: 5_000 }).net).toBe(0);
  });

  it("donne l'offre minimale suivante", () => {
    expect(nextMinimumBid(null, 2_000, 500)).toBe(2_000);
    expect(nextMinimumBid(6_000, 2_000, 500)).toBe(6_500);
  });

  it("exige un avaliseur selon la règle de la tontine", () => {
    expect(guarantorRequired("none", 0, 10)).toBe(false);
    expect(guarantorRequired("always", 9, 10)).toBe(true);
    expect(guarantorRequired("before_half", 4, 10)).toBe(true);
    expect(guarantorRequired("before_half", 5, 10)).toBe(false);
  });

  it("compte un demi-nom pour un demi-tour et ignore les noms cédés", () => {
    expect(turnsTotal([{ weight: 1 }, { weight: 1 }, { weight: 0.5 }, { weight: 0.5 }, { weight: 1, status: "CEDED" }])).toBe(3);
  });
});

describe("libellé d'une échéance", () => {
  const kinds = { contribution: "Cotisation", sanction: "Amende", savings: "Épargne", levy: "Cotisation exceptionnelle", entry_fee: "Droit d'entrée", guarantee: "Avaliseur appelé", loan_principal: "Prêt : capital", loan_interest: "Prêt : intérêt" };
  const base = { fund_code: "tontine", fund_name_fr: "Tontine 50 000", fund_name_en: null };
  it("nomme la caisse de la tontine, ou le motif d'une levée, d'un prêt, sinon sa nature", () => {
    expect(dueLabel({ ...base, kind: "contribution", reason: null }, "fr", kinds)).toBe("Tontine 50 000");
    expect(dueLabel({ ...base, kind: "levy", reason: "Décès du père de Paul" }, "fr", kinds)).toBe("Décès du père de Paul");
    expect(dueLabel({ ...base, kind: "loan_interest", reason: null }, "fr", kinds)).toBe("Prêt : intérêt");
  });
});

describe("cassation et taux", () => {
  it("vérifie l'équilibre net = épargne + intérêts − dettes retenues", () => {
    expect(cassationBalanced([{ savings: 100_000, interest_share: 8_000, retained: 5_000, net: 103_000 }])).toBe(true);
    expect(cassationBalanced([{ savings: 100_000, interest_share: 8_000, retained: 5_000, net: 108_000 }])).toBe(false);
  });

  it("affiche un taux en points de base", () => {
    expect(bpToPercent(500, "fr")).toBe("5 %");
    expect(bpToPercent(250, "fr")).toBe("2,5 %");
  });
});

describe("routes du lot 4", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    setTokens("acc-1", "ref-1");
  });
  afterEach(() => vi.unstubAllGlobals());
  const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
  const api = orgApi("org-1");

  it("note une offre d'enchère sur la séance, pour la réunion active", async () => {
    fetchMock.mockResolvedValueOnce(ok({ id: "b1" }));
    await api.bid("t1", "s1", { position_id: "p1", amount: 6000 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/org/tontines/t1/sessions/s1/bids");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>)["X-Organization-Id"]).toBe("org-1");
    expect(JSON.parse(init.body)).toEqual({ position_id: "p1", amount: 6000 });
  });

  it("demande l'éligibilité d'un prêt avec le membre en paramètre, et accepte une liste nue ou paginée", async () => {
    fetchMock.mockResolvedValueOnce(ok({ ceiling: 80000 }));
    await api.loanEligibility("m1");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/org/loans/eligibility?membership_id=m1");
    fetchMock.mockResolvedValueOnce(ok({ items: [{ id: "t1" }], next_cursor: null }));
    expect((await api.tontines()).map((x) => x.id)).toEqual(["t1"]);
    fetchMock.mockResolvedValueOnce(ok([{ id: "t2" }]));
    expect((await api.tontines()).map((x) => x.id)).toEqual(["t2"]);
  });

  it("retire une offre, redemande les parts refusées et garde les champs d'un refus", async () => {
    fetchMock.mockResolvedValueOnce(ok({})).mockResolvedValueOnce(ok({ requested: 1, status: "CLOSING" }));
    await api.withdrawBid("t1", "s1", "b9");
    await api.rerequestCassation("e1");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/org/tontines/t1/sessions/s1/bids/b9/withdraw");
    expect(fetchMock.mock.calls[1][0]).toBe("/api/v1/org/exercises/e1/cassation/rerequest");
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ status: 409, code: "bid_above_lot", detail: "…", maximum: 7000 }), { status: 409, headers: { "Content-Type": "application/problem+json" } }),
    );
    const err = (await api.bid("t1", "s1", { position_id: "p1", amount: 9000 }).catch((e: unknown) => e)) as ApiError;
    expect(err.code).toBe("bid_above_lot");
    expect(err.data.maximum).toBe(7000);
  });

  it("approuve ou refuse une levée, et demande un nouveau tirage avec son motif", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(ok({})));
    await api.approveLevy("l1");
    await api.rejectLevy("l2", "Doublon");
    await api.redraw("t1", "Erreur de liste");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/org/levies/l1/approve");
    expect(fetchMock.mock.calls[1][0]).toBe("/api/v1/org/levies/l2/reject");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ reason: "Doublon" });
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({ force: true, reason: "Erreur de liste" });
  });

  it("déclare un événement de secours et appelle un avaliseur", async () => {
    fetchMock.mockResolvedValueOnce(ok({ id: "e1" })).mockResolvedValueOnce(ok({ id: "g1" }));
    await api.declareEvent({ command_id: "c1", membership_id: "m1", event_code: "deces_parent", occurred_on: "2026-10-12" });
    await api.callGuarantee("g1");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/org/solidarity/events");
    expect(fetchMock.mock.calls[1][0]).toBe("/api/v1/org/guarantees/g1/call");
    expect(fetchMock.mock.calls[1][1].method).toBe("POST");
  });
});

describe("affichage des réponses du serveur", () => {
  const row = (o: Partial<AwardRow>): AwardRow => ({
    id: "a", tontine_id: "t1", session_id: "s1", session_number: 3, position_id: "p", label: "", membership_id: "m", full_name: null, weight: 1, pair_key: null,
    cycle: 1, gross: 0, auction_amount: 0, discount: 0, net: 0, guarantor: null, disbursement_id: null, status: "PROPOSED", created_at: "2026-10-12T10:00:00Z", ...o,
  });

  it("regroupe en un tour les deux demi-noms liés par pair_key", () => {
    const [a, b] = groupAwards([
      row({ id: "a1", pair_key: "k", position_id: "p1", label: "Awa (demi)", weight: 0.5, gross: 20_000, net: 20_000, guarantor: { id: "m9", full_name: "Paul" } }),
      row({ id: "a2", pair_key: "k", position_id: "p2", label: "Ali (demi)", weight: 0.5, gross: 20_000, net: 20_000 }),
      row({ id: "a3", position_id: "p3", label: "Jean", gross: 40_000, auction_amount: 3_000, net: 37_000, status: "PAID" }),
    ]);
    expect(a.positions.map((p) => p.position_id)).toEqual(["p1", "p2"]);
    expect(a.net).toBe(40_000);
    expect(a.guarantor?.full_name).toBe("Paul");
    expect(b.net).toBe(37_000);
  });

  it("regroupe l'échéancier réel d'un prêt par date (capital + intérêt)", () => {
    expect(
      loanInstallments([
        { kind: "loan_interest", amount: 2_500, paid: 2_500, due_on: "2026-11-12", session_number: null },
        { kind: "loan_principal", amount: 16_666, paid: 16_666, due_on: "2026-11-12", session_number: null },
        { kind: "loan_principal", amount: 16_668, paid: 0, due_on: "2026-12-12", session_number: null },
      ]),
    ).toEqual([
      { index: 1, due_on: "2026-11-12", session_number: null, principal: 16_666, interest: 2_500, paid: 19_166 },
      { index: 2, due_on: "2026-12-12", session_number: null, principal: 16_668, interest: 0, paid: 0 },
    ]);
  });
});

describe("demande de nouveau tirage en attente", () => {
  const now = Date.parse("2026-10-12T12:00:00Z");
  const row = (kind: string, at: string, session_id: string | null = null) => ({ kind, session_id, created_at: at });
  it("garde la dernière demande non soldée de son périmètre, moins de 48 h", () => {
    const log = [row("order", "2026-10-01T10:00:00Z"), row("redraw_request", "2026-10-12T10:00:00Z"), row("redraw_request", "2026-10-12T11:00:00Z", "s1")];
    expect(pendingRedraw(log, null, now)?.created_at).toBe("2026-10-12T10:00:00Z");
    expect(pendingRedraw(log, "s1", now)?.session_id).toBe("s1");
    expect(pendingRedraw([...log, row("redraw_cancel", "2026-10-12T11:30:00Z")], null, now)).toBeNull();
    expect(pendingRedraw([row("redraw_request", "2026-10-09T10:00:00Z")], null, now)).toBeNull();
  });
});
