import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { orgApi } from "@/lib/api/endpoints";
import { setTokens } from "@/lib/api/tokens";

const API = "/api/v1";
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  setTokens("acc-1", "ref-1");
});

afterEach(() => vi.unstubAllGlobals());

function ok(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

describe("routes du lot 2", () => {
  const api = orgApi("org-1");

  it("enregistre un versement avec son identifiant de commande, sur la réunion active", async () => {
    fetchMock.mockResolvedValueOnce(ok({ id: "p1" }));
    await api.recordPayment({ command_id: "cmd-1", membership_id: "m1", amount: 1000, channel: "tara_money", file_id: "f1" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API}/org/payments`);
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>)["X-Organization-Id"]).toBe("org-1");
    expect(JSON.parse(init.body)).toEqual({ command_id: "cmd-1", membership_id: "m1", amount: 1000, channel: "tara_money", file_id: "f1" });
  });

  it("envoie une preuve en multipart, sans imposer de Content-Type", async () => {
    fetchMock.mockResolvedValueOnce(ok({ id: "f1", content_type: "image/png", size: 3 }));
    const file = new File([new Uint8Array([1, 2, 3])], "recu.png", { type: "image/png" });
    await api.upload(file);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API}/org/files`);
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("file")).toBeInstanceOf(File);
    expect((init.headers as Record<string, string>)["Content-Type"]).toBeUndefined();
  });

  it("télécharge un PDF avec le jeton et lit le nom proposé par le serveur", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(new Blob(["%PDF-1.7"], { type: "application/pdf" }), {
        status: 200,
        headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="etat-financier.pdf"' },
      }),
    );
    const { blob, filename } = await api.financialPdf("2026-10-01", "2026-10-11");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API}/org/reports/financial.pdf?from=2026-10-01&to=2026-10-11`);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer acc-1");
    expect(filename).toBe("etat-financier.pdf");
    expect(blob.size).toBeGreaterThan(0);
  });

  it("filtre les versements en attente et accepte les listes paginées", async () => {
    fetchMock.mockResolvedValueOnce(ok({ items: [{ id: "p1" }], next_cursor: null }));
    const page = await api.payments({ status: "PENDING" });
    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/org/payments?status=PENDING`);
    expect(page.items).toHaveLength(1);
    fetchMock.mockResolvedValueOnce(ok({ items: [{ id: "d1" }], next_cursor: null }));
    expect(await api.deposits()).toEqual([{ id: "d1" }]);
  });

  it("enregistre les présences et les motifs de rejet", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(ok({})));
    await api.saveAttendance("s1", [{ membership_id: "m1", status: "late" }]);
    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/org/sessions/s1/attendance`);
    expect(fetchMock.mock.calls[0][1].method).toBe("PUT");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ items: [{ membership_id: "m1", status: "late" }] });
    await api.rejectPayment("p1", "Reçu illisible");
    expect(fetchMock.mock.calls[1][0]).toBe(`${API}/org/payments/p1/reject`);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ reason: "Reçu illisible" });
  });
});

describe("routes du lot 3 (trésorerie)", () => {
  const api = orgApi("org-1");

  it("crée une caisse et enregistre un revenu sur elle", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(ok({ id: "f1" })));
    await api.createFund({ code: "scolaire", name_fr: "Fonds scolaire", kind: "solidarity", amount: 2000, mandatory: true });
    await api.recordIncome("f1", { kind: "loan_interest", amount: 1500, label: "Intérêts", occurred_on: "2026-10-11" });
    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/org/funds`);
    expect(fetchMock.mock.calls[1][0]).toBe(`${API}/org/funds/f1/income`);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toMatchObject({ kind: "loan_interest", amount: 1500 });
  });

  it("relevé paginé et filtré par période", async () => {
    fetchMock.mockResolvedValue(ok({ items: [], next_cursor: null }));
    await api.ledger("f1", { from: "2026-10-01", to: "2026-10-31", cursor: "e9" });
    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/org/funds/f1/ledger?from=2026-10-01&to=2026-10-31&cursor=e9`);
  });

  it("sortie de caisse : demande, approbation, paiement", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(ok({ id: "d1" })));
    await api.requestDisbursement({ fund_id: "f1", kind: "aid", amount: 10000, label: "Aide décès" });
    await api.approveDisbursement("d1");
    await api.payDisbursement("d1");
    expect(fetchMock.mock.calls.map((c) => c[0])).toEqual([`${API}/org/disbursements`, `${API}/org/disbursements/d1/approve`, `${API}/org/disbursements/d1/pay`]);
    expect(fetchMock.mock.calls.every((c) => c[1].method === "POST")).toBe(true);
  });

  it("lot de la séance avec enchère, et rotation de la tontine", async () => {
    fetchMock.mockResolvedValueOnce(ok({ id: "d2" })).mockResolvedValueOnce(ok({ items: [{ membership_id: "m1", has_received: true }] }));
    await api.payout("s1", { membership_id: "m1", amount: 40000, auction_amount: 2000 });
    const rot = await api.rotation();
    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/org/sessions/s1/payout`);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ membership_id: "m1", amount: 40000, auction_amount: 2000 });
    expect(rot).toEqual([{ membership_id: "m1", has_received: true }]);
  });
});
