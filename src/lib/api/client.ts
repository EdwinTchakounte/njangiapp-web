/**
 * Client HTTP de l'API NjangiApp.
 *
 * - Bearer sur chaque requête authentifiée ; Accept-Language selon la langue de l'interface.
 * - Routes /org/... : l'en-tête X-Organization-Id est obligatoire (réunion active) ; l'oublier est une erreur de code.
 * - 401 token_expired / token_invalid : un seul renouvellement à la fois, partagé entre les requêtes de l'onglet et
 *   sérialisé entre onglets par le verrou navigator.locks « njangi-refresh ». Le jeton de renouvellement est à usage
 *   unique (rotation) : un onglet qui trouve un jeton déjà renouvelé par un autre le reprend au lieu de le rejouer.
 * - Jeton d'accès déjà expiré (date lue dans le JWT) : renouvelé AVANT l'envoi, ce qui évite un aller-retour 401 inutile
 *   à l'ouverture de l'espace (sur réseau lent, chaque aller-retour coûte une à deux secondes).
 * - Les erreurs sont des ApiError (RFC 9457).
 * - Adresse : même origine (/api/v1) par défaut, voir CLIENT_API_BASE.
 */
import { CLIENT_API_BASE } from "@/lib/config";
import { ApiError, NETWORK_ERROR, parseProblem } from "./errors";
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from "./tokens";
import type { Tokens } from "./types";

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Réunion active : obligatoire pour les routes /org/... */
  orgId?: string | null;
  /** false : route publique, sans jeton ni renouvellement. */
  auth?: boolean;
  signal?: AbortSignal;
  query?: Record<string, string | number | null | undefined>;
}

let language = "fr";

export function setApiLanguage(lang: string): void {
  language = lang;
}

let refreshing: Promise<boolean> | null = null;

/** Renouvelle la session ; true si un nouveau jeton d'accès est disponible. */
export function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = withRefreshLock(doRefresh).finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

async function withRefreshLock(fn: (seen: string | null) => Promise<boolean>): Promise<boolean> {
  const seen = getRefreshToken();
  const locks = typeof navigator !== "undefined" ? (navigator as Navigator & { locks?: LockManager }).locks : undefined;
  if (locks?.request) return locks.request("njangi-refresh", () => fn(seen));
  return fn(seen);
}

async function doRefresh(seen: string | null): Promise<boolean> {
  const current = getRefreshToken();
  if (!current) return false;
  // Un autre onglet a renouvelé pendant l'attente du verrou : son jeton d'accès est déjà enregistré.
  if (seen && current !== seen) return !!getAccessToken();
  let response: Response;
  try {
    response = await fetch(`${CLIENT_API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "Accept-Language": language },
      body: JSON.stringify({ refresh_token: current }),
    });
  } catch {
    return false; // réseau : la session est gardée, on réessaiera
  }
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) clearTokens();
    return false;
  }
  const tokens = (await response.json()) as Tokens;
  setTokens(tokens.access_token, tokens.refresh_token);
  return true;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = `${CLIENT_API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== null && v !== undefined && v !== "") params.set(k, String(v));
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

/** Secondes avant expiration du jeton d'accès (champ exp du JWT), ou null s'il est illisible. */
export function secondsLeft(token: string | null, now = Date.now()): number | null {
  if (!token) return null;
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "="));
    const exp = (JSON.parse(json) as { exp?: number }).exp;
    return typeof exp === "number" ? exp - now / 1000 : null;
  } catch {
    return null;
  }
}

async function send(path: string, opts: RequestOptions): Promise<Response> {
  if (opts.auth !== false && getRefreshToken()) {
    const left = secondsLeft(getAccessToken());
    // Expiré ou à moins de 10 s : on renouvelle d'abord (un seul renouvellement partagé, voir refreshSession).
    if (left !== null && left < 10) await refreshSession();
  }
  const headers: Record<string, string> = { Accept: "application/json, application/problem+json", "Accept-Language": language };
  const form = typeof FormData !== "undefined" && opts.body instanceof FormData;
  // Un FormData fixe lui-même son Content-Type (multipart avec sa frontière).
  if (opts.body !== undefined && !form) headers["Content-Type"] = "application/json";
  if (opts.auth !== false) {
    const token = getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  if (opts.orgId) headers["X-Organization-Id"] = opts.orgId;
  try {
    return await fetch(buildUrl(path, opts.query), {
      method: opts.method ?? "GET",
      headers,
      body: opts.body === undefined ? undefined : form ? (opts.body as FormData) : JSON.stringify(opts.body),
      signal: opts.signal,
    });
  } catch (e) {
    if ((e as Error)?.name === "AbortError") throw e;
    throw new ApiError(0, NETWORK_ERROR, "");
  }
}

/** Réponse brute, après renouvellement éventuel de la session ; lève une ApiError si le statut n'est pas 2xx. */
export async function apiResponse(path: string, opts: RequestOptions = {}): Promise<Response> {
  if (/^\/org(\/|$)/.test(path) && !opts.orgId) {
    throw new Error(`[api] ${path} exige X-Organization-Id (option orgId)`);
  }
  let response = await send(path, opts);
  if (response.status === 401 && opts.auth !== false && getRefreshToken()) {
    const problem = await parseProblem(response.clone());
    if (problem.code === "token_expired" || problem.code === "token_invalid") {
      if (await refreshSession()) response = await send(path, opts);
    }
  }
  if (!response.ok) throw await parseProblem(response);
  return response;
}

/** Fichier (PDF, preuve) téléchargé avec le jeton : contenu et nom proposé par le serveur. */
export async function apiBlob(path: string, opts: RequestOptions = {}): Promise<{ blob: Blob; filename: string | null }> {
  const response = await apiResponse(path, opts);
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  return { blob: await response.blob(), filename: m ? decodeURIComponent(m[1]) : null };
}

export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const response = await apiResponse(path, opts);
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
