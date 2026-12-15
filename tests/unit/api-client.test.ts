import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import { ApiError, parseProblem } from "@/lib/api/errors";
import { getAccessToken, getRefreshToken, setTokens } from "@/lib/api/tokens";

const API = "/api/v1";

function json(status: number, body: unknown, contentType = "application/json") {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": contentType } });
}

function problem(status: number, code: string, detail = "") {
  return json(status, { type: "about:blank", title: "Erreur", status, code, detail, request_id: "rid-1" }, "application/problem+json");
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function headersOf(call: unknown[]): Record<string, string> {
  return ((call[1] as RequestInit).headers ?? {}) as Record<string, string>;
}

describe("en-têtes", () => {
  it("envoie le Bearer, la langue et X-Organization-Id sur les routes /org", async () => {
    setTokens("acc-1", "ref-1");
    fetchMock.mockResolvedValueOnce(json(200, []));
    await api("/org/members", { orgId: "0192-org" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API}/org/members`);
    expect(headersOf([url, init])).toMatchObject({ Authorization: "Bearer acc-1", "X-Organization-Id": "0192-org", "Accept-Language": "fr" });
  });

  it("refuse d'appeler une route /org sans réunion active", async () => {
    await expect(api("/org/rules")).rejects.toThrow(/X-Organization-Id/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("n'envoie pas de jeton sur une route publique", async () => {
    setTokens("acc-1", "ref-1");
    fetchMock.mockResolvedValueOnce(json(200, []));
    await api("/public/plans", { auth: false });
    expect(headersOf(fetchMock.mock.calls[0]).Authorization).toBeUndefined();
  });
});

describe("erreurs RFC 9457", () => {
  it("transforme un problem+json en ApiError avec son code stable", async () => {
    fetchMock.mockResolvedValueOnce(problem(402, "subscription_expired", "Forfait échu"));
    const err = await api("/me").catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 402, code: "subscription_expired", detail: "Forfait échu", requestId: "rid-1" });
  });

  it("accepte l'ancien format {detail: {code, message}}", async () => {
    const err = await parseProblem(json(403, { detail: { code: "forbidden", message: "Non" } }));
    expect(err).toMatchObject({ status: 403, code: "forbidden", detail: "Non" });
  });

  it("retombe sur http_<statut> si le corps est illisible", async () => {
    const err = await parseProblem(new Response("<html>", { status: 502 }));
    expect(err.code).toBe("http_502");
  });

  it("signale une panne réseau par network_error", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(api("/me")).rejects.toMatchObject({ status: 0, code: "network_error" });
  });
});

describe("renouvellement de session", () => {
  it("renouvelle une seule fois pour plusieurs requêtes expirées, puis les rejoue", async () => {
    setTokens("old", "ref-old");
    let refreshes = 0;
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      if (url.endsWith("/auth/refresh")) {
        refreshes += 1;
        expect(JSON.parse(String(init.body))).toEqual({ refresh_token: "ref-old" });
        return json(200, { access_token: "new", refresh_token: "ref-new", token_type: "bearer", expires_in: 900, user: {} });
      }
      const auth = (init.headers as Record<string, string>).Authorization;
      return auth === "Bearer new" ? json(200, { ok: url }) : problem(401, "token_expired");
    });

    const [a, b] = await Promise.all([api<{ ok: string }>("/me"), api<{ ok: string }>("/org", { orgId: "o1" })]);
    expect(a.ok).toContain("/me");
    expect(b.ok).toContain("/org");
    expect(refreshes).toBe(1);
    expect(getAccessToken()).toBe("new");
    expect(getRefreshToken()).toBe("ref-new");
  });

  it("efface la session si le renouvellement est refusé", async () => {
    setTokens("old", "ref-revoked");
    fetchMock.mockImplementation(async (url: string) => (url.endsWith("/auth/refresh") ? problem(401, "token_invalid") : problem(401, "token_expired")));
    await expect(api("/me")).rejects.toMatchObject({ status: 401, code: "token_expired" });
    expect(getRefreshToken()).toBeNull();
  });

  it("garde la session si le renouvellement échoue pour une raison réseau", async () => {
    setTokens("old", "ref-keep");
    fetchMock.mockImplementation(async (url: string) => {
      if (url.endsWith("/auth/refresh")) throw new TypeError("offline");
      return problem(401, "token_expired");
    });
    await expect(api("/me")).rejects.toMatchObject({ code: "token_expired" });
    expect(getRefreshToken()).toBe("ref-keep");
  });

  it("ne tente pas de renouvellement pour un 401 d'identifiants invalides", async () => {
    setTokens("acc", "ref");
    fetchMock.mockResolvedValueOnce(problem(401, "invalid_credentials"));
    await expect(api("/auth/login", { method: "POST", auth: false, body: {} })).rejects.toMatchObject({ code: "invalid_credentials" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reprend le jeton d'un autre onglet au lieu de rejouer un jeton déjà consommé", async () => {
    setTokens("old", "ref-1");
    // Verrou simulé : pendant l'attente, un autre onglet a renouvelé (nouveau jeton en stockage).
    vi.stubGlobal("navigator", {
      locks: {
        request: async (_name: string, cb: () => Promise<boolean>) => {
          window.localStorage.setItem("njangi.access", "from-other-tab");
          window.localStorage.setItem("njangi.refresh", "ref-2");
          return cb();
        },
      },
    });
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      if (url.endsWith("/auth/refresh")) throw new Error("ne doit pas être appelé");
      const auth = (init.headers as Record<string, string>).Authorization;
      return auth === "Bearer from-other-tab" ? json(200, { ok: true }) : problem(401, "token_expired");
    });
    await expect(api("/me")).resolves.toEqual({ ok: true });
  });
});
