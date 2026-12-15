/**
 * Performance sur réseau lent : API sur la même origine, jeton renouvelé AVANT l'envoi quand il est déjà expiré,
 * cache « afficher puis rafraîchir », tableau de bord en un seul appel (avec repli et requêtes dédoublonnées).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, secondsLeft } from "@/lib/api/client";
import { orgApi } from "@/lib/api/endpoints";
import { setTokens, getAccessToken } from "@/lib/api/tokens";
import { dropCache, readCache, writeCache } from "@/lib/cache";
import { isMissingRoute, loadDashboard, pickSessions, resetDashboardState } from "@/lib/dashboard";
import { ApiError } from "@/lib/api/errors";
import type { OrgContext, Session } from "@/lib/api/types";

let fetchMock: ReturnType<typeof vi.fn>;

function json(status: number, body: unknown, type = "application/json") {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": type } });
}

/** Faux JWT avec la date d'expiration voulue (secondes depuis l'époque). */
function jwt(exp: number): string {
  const enc = (o: unknown) => btoa(JSON.stringify(o)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${enc({ alg: "HS256" })}.${enc({ sub: "u1", exp })}.sig`;
}

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  resetDashboardState();
  dropCache();
  window.sessionStorage.clear();
});

afterEach(() => vi.unstubAllGlobals());

describe("API sur la même origine", () => {
  it("appelle /api/v1 en chemin relatif (aucune requête CORS préalable)", async () => {
    setTokens(jwt(Date.now() / 1000 + 600), "ref-1");
    fetchMock.mockResolvedValueOnce(json(200, { ok: true }));
    await api("/me");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/me");
  });
});

describe("renouvellement anticipé", () => {
  it("lit la date d'expiration du jeton", () => {
    expect(secondsLeft(jwt(1_000), 900_000)).toBe(100);
    expect(secondsLeft("pas-un-jwt")).toBeNull();
    expect(secondsLeft(null)).toBeNull();
  });

  it("renouvelle un jeton expiré AVANT d'envoyer la requête (pas d'aller-retour 401)", async () => {
    setTokens(jwt(Date.now() / 1000 - 60), "ref-1");
    const fresh = jwt(Date.now() / 1000 + 900);
    fetchMock.mockResolvedValueOnce(json(200, { access_token: fresh, refresh_token: "ref-2", user: {} })).mockResolvedValueOnce(json(200, { id: "u1" }));
    await api("/me");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/auth/refresh");
    expect(fetchMock.mock.calls[1][0]).toBe("/api/v1/me");
    expect((fetchMock.mock.calls[1][1].headers as Record<string, string>).Authorization).toBe(`Bearer ${fresh}`);
    expect(getAccessToken()).toBe(fresh);
  });

  it("n'appelle pas le renouvellement si le jeton est encore valable", async () => {
    setTokens(jwt(Date.now() / 1000 + 600), "ref-1");
    fetchMock.mockResolvedValueOnce(json(200, {}));
    await api("/me");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("cache afficher puis rafraîchir", () => {
  it("garde la dernière réponse en mémoire et dans sessionStorage, et l'oublie à la demande", () => {
    writeCache("dash:o1", { total: 5000 });
    expect(readCache<{ total: number }>("dash:o1")?.value.total).toBe(5000);
    expect(window.sessionStorage.getItem("njangi.cache.dash:o1")).toContain("5000");
    dropCache("dash:");
    expect(readCache("dash:o1")).toBeNull();
    expect(window.sessionStorage.getItem("njangi.cache.dash:o1")).toBeNull();
  });
});

describe("tableau de bord en un seul appel", () => {
  const ctx: OrgContext = {
    organization: { id: "o1", name: "Réunion", slug: "test" },
    subscription: null,
    my_roles: ["treasurer", "member"],
    my_permissions: ["funds.read", "contributions.validate"],
    my_membership_id: "m1",
  };
  const can = (p: string) => ctx.my_permissions.includes(p as never);

  it("distingue une route absente d'une réunion introuvable", () => {
    expect(isMissingRoute(new ApiError(404, "not_found", "Not Found"))).toBe(true);
    expect(isMissingRoute(new ApiError(404, "not_found", "Réunion introuvable."))).toBe(false);
    expect(isMissingRoute(new ApiError(405, "method_not_allowed", ""))).toBe(true);
  });

  it("une seule requête pour la coquille et la page qui le demandent en même temps", async () => {
    setTokens(jwt(Date.now() / 1000 + 600), "ref-1");
    fetchMock.mockResolvedValue(json(200, { pending: { prepayments: 2 } }));
    const o = orgApi("o1");
    const [a, b] = await Promise.all([loadDashboard("o1", o, ctx, can), loadDashboard("o1", o, ctx, can)]);
    expect(a).toBe(b);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/org/dashboard");
  });

  it("sans la route, recompose depuis les routes du lot 2 appelées en parallèle", async () => {
    setTokens(jwt(Date.now() / 1000 + 600), "ref-1");
    fetchMock.mockImplementation((url: string) => {
      if (url.endsWith("/org/dashboard")) return Promise.resolve(json(404, { status: 404, code: "not_found", detail: "Not Found" }, "application/problem+json"));
      if (url.includes("/org/sessions")) return Promise.resolve(json(200, { items: [{ id: "s1", number: 3, scheduled_on: "2099-01-04", status: "PLANNED" }], next_cursor: null }));
      if (url.includes("/org/balances")) return Promise.resolve(json(200, { funds: [], total: 42000, as_of: "x" }));
      if (url.includes("/statement")) return Promise.resolve(json(200, { member: {}, dues: [], payments: [{ status: "PENDING", amount: 1000 }], totals: { due: 5000, paid: 1000, remaining: 4000, sanctions: 0, savings: 0 } }));
      if (url.includes("/org/payments")) return Promise.resolve(json(200, { items: [{ id: "p" }, { id: "q" }], next_cursor: null }));
      return Promise.resolve(json(500, {}));
    });
    const d = await loadDashboard("o1", orgApi("o1"), ctx, can);
    expect(d.balances?.total).toBe(42000);
    expect(d.next_session?.number).toBe(3);
    expect(d.my_situation).toMatchObject({ remaining: 4000, pending: 1000 });
    expect(d.pending.prepayments).toBe(2);
  });

  it("choisit la prochaine séance et la dernière close", () => {
    const s = (id: string, scheduled_on: string, status: Session["status"]): Session => ({ id, number: 0, scheduled_on, status });
    const r = pickSessions([s("a", "2026-10-04", "CLOSED"), s("b", "2026-10-18", "PLANNED"), s("c", "2026-10-11", "OPEN"), s("d", "2026-09-27", "CLOSED")]);
    expect(r.next?.id).toBe("c");
    expect(r.last?.id).toBe("a");
  });
});
