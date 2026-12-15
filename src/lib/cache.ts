/**
 * Cache « afficher d'abord, rafraîchir ensuite » des réponses de l'API, par onglet.
 *
 * Sur un réseau lent, rouvrir un écran déjà vu ne doit pas montrer un sablier : la dernière réponse connue s'affiche
 * aussitôt, puis la réponse fraîche la remplace. Mémoire du processus + sessionStorage (survit à un rechargement de la
 * page, jamais partagé entre onglets ni conservé après la fermeture). Vidé à la déconnexion.
 */
const PREFIX = "njangi.cache.";
const memory = new Map<string, { at: number; value: unknown }>();

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readCache<T>(key: string): { at: number; value: T } | null {
  const hit = memory.get(key);
  if (hit) return hit as { at: number; value: T };
  const raw = storage()?.getItem(PREFIX + key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { at: number; value: T };
    memory.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function writeCache(key: string, value: unknown): void {
  const entry = { at: Date.now(), value };
  memory.set(key, entry);
  try {
    storage()?.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    // Quota atteint ou stockage bloqué : la mémoire du processus suffit.
  }
}

/** Oublie une entrée, ou toutes celles qui commencent par `prefix`. */
export function dropCache(prefix = ""): void {
  for (const k of [...memory.keys()]) if (k.startsWith(prefix)) memory.delete(k);
  const s = storage();
  if (!s) return;
  for (let i = s.length - 1; i >= 0; i--) {
    const k = s.key(i);
    if (k?.startsWith(PREFIX + prefix)) s.removeItem(k);
  }
}
