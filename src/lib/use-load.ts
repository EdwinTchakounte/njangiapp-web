"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { readCache, writeCache } from "@/lib/cache";

interface Result<T> {
  key: string;
  data: T | null;
  error: unknown;
  at: Date;
  /** Donnée venue du cache, en attente de la réponse fraîche. */
  stale?: boolean;
}

/**
 * Charge une donnée et la recharge à la demande. Les résultats sont rattachés aux dépendances qui les ont produits :
 * quand elles changent (autre onglet, autre période), l'ancienne donnée n'est plus rendue et `loading` repasse à vrai
 * jusqu'à la nouvelle réponse.
 * `pollMs` : rafraîchissement périodique, suspendu quand l'onglet est masqué (soldes en temps réel sans solliciter
 * l'API pour rien) et relancé au retour sur l'onglet.
 * `cacheKey` : la dernière réponse connue pour cette clé s'affiche aussitôt (src/lib/cache.ts), `stale` vaut alors
 * vrai jusqu'à la réponse fraîche. La clé doit porter tout ce qui distingue la donnée (réunion, période, filtre).
 */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[], opts: { pollMs?: number; enabled?: boolean; cacheKey?: string } = {}) {
  const { pollMs, enabled = true, cacheKey } = opts;
  const key = JSON.stringify([cacheKey ?? null, ...deps.map((d) => (typeof d === "object" && d !== null ? "obj" : d))]);
  const [result, setResult] = useState<Result<T> | null>(() => {
    const hit = cacheKey ? readCache<T>(cacheKey) : null;
    return hit ? { key, data: hit.value, error: null, at: new Date(hit.at), stale: true } : null;
  });
  const cacheRef = useRef(cacheKey);
  const fnRef = useRef(fn);
  const keyRef = useRef(key);
  useEffect(() => {
    fnRef.current = fn;
    keyRef.current = key;
    cacheRef.current = cacheKey;
  });

  const reload = useCallback(async (): Promise<T | null> => {
    const k = keyRef.current;
    try {
      const v = await fnRef.current();
      if (cacheRef.current && k === keyRef.current) writeCache(cacheRef.current, v);
      setResult({ key: k, data: v, error: null, at: new Date() });
      return v;
    } catch (e) {
      setResult((prev) => ({ key: k, data: prev?.key === k ? prev.data : null, error: e, at: new Date() }));
      return null;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    keyRef.current = key;
    cacheRef.current = cacheKey;
    // Nouvelle clé : la dernière réponse connue pour elle s'affiche pendant le chargement.
    const hit = cacheKey ? readCache<T>(cacheKey) : null;
    if (hit) setResult((prev) => (prev?.key === key ? prev : { key, data: hit.value, error: null, at: new Date(hit.at), stale: true }));
    void reload();
  }, [enabled, reload, key, cacheKey]);

  useEffect(() => {
    if (!enabled || !pollMs) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (timer || document.visibilityState !== "visible") return;
      timer = setInterval(() => void reload(), pollMs);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void reload();
        start();
      } else stop();
    };
    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, pollMs, reload]);

  const current = result && result.key === key ? result : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: enabled && !current,
    stale: !!current?.stale,
    updatedAt: current?.at ?? null,
    reload,
  };
}
