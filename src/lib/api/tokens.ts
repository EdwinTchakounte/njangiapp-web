/**
 * Jetons de session, propres à chaque origine : le site principal et chaque sous-domaine de réunion ont leur propre
 * session (les données d'une réunion ne sont jamais accessibles depuis le stockage d'une autre).
 */

const ACCESS = "njangi.access";
const REFRESH = "njangi.refresh";
export const AUTH_EVENT = "njangi:auth";

function store(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function getAccessToken(): string | null {
  return store()?.getItem(ACCESS) ?? null;
}

export function getRefreshToken(): string | null {
  return store()?.getItem(REFRESH) ?? null;
}

export function setTokens(access: string, refresh: string): void {
  const s = store();
  if (!s) return;
  s.setItem(ACCESS, access);
  s.setItem(REFRESH, refresh);
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { signedIn: true } }));
}

export function clearTokens(): void {
  const s = store();
  if (!s) return;
  s.removeItem(ACCESS);
  s.removeItem(REFRESH);
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { signedIn: false } }));
}
