"use client";

/**
 * Session du navigateur : utilisateur courant (/me), connexion, déconnexion, passage vers l'espace d'une réunion.
 *
 * Chaque sous-domaine a son propre stockage : pour ouvrir une réunion depuis le site principal sans redemander le mot
 * de passe, le jeton de renouvellement est confié une seule fois au sous-domaine dans le fragment de l'adresse
 * (#rt=…, jamais envoyé aux serveurs ni journalisé). Le sous-domaine le renouvelle aussitôt (rotation : celui de
 * l'adresse devient inutilisable) et efface le fragment ; le site principal oublie sa propre session.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { auth } from "@/lib/api/endpoints";
import { dropCache, readCache, writeCache } from "@/lib/cache";
import { ApiError } from "@/lib/api/errors";
import { AUTH_EVENT, getAccessToken, getRefreshToken } from "@/lib/api/tokens";
import type { Me, Membership } from "@/lib/api/types";
import { organizationOrigin, SITE_URL } from "@/lib/config";
import type { Locale } from "@/lib/routing";

type Status = "loading" | "signedOut" | "signedIn";

interface Session {
  status: Status;
  me: Me | null;
  reload: () => Promise<Me | null>;
  signIn: (email: string, password: string) => Promise<Me>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [status, setStatus] = useState<Status>("loading");

  const reload = useCallback(async () => {
    if (!getAccessToken() && !getRefreshToken()) {
      setMe(null);
      setStatus("signedOut");
      return null;
    }
    try {
      const m = await auth.me();
      writeCache("me", m);
      setMe(m);
      setStatus("signedIn");
      return m;
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        dropCache();
        setMe(null);
        setStatus("signedOut");
        return null;
      }
      throw e;
    }
  }, []);

  useEffect(() => {
    // Synchronisation initiale avec le stockage du navigateur, inaccessible pendant le rendu serveur. Le dernier profil
    // connu s'affiche aussitôt (l'espace s'ouvre sans attendre /me), puis la réponse fraîche le remplace.
    const cached = getRefreshToken() ? readCache<Me>("me")?.value : null;
    if (cached) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMe(cached);
      setStatus("signedIn");
    }
    reload().catch(() => {
      if (!cached) setStatus("signedOut");
    });
    const onAuth = (e: Event) => {
      if (!(e as CustomEvent).detail?.signedIn) {
        dropCache();
        setMe(null);
        setStatus("signedOut");
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === "njangi.refresh") reload().catch(() => undefined);
    };
    window.addEventListener(AUTH_EVENT, onAuth);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(AUTH_EVENT, onAuth);
      window.removeEventListener("storage", onStorage);
    };
  }, [reload]);

  const signIn = useCallback(async (email: string, password: string) => {
    const tokens = await auth.login(email, password);
    dropCache();
    writeCache("me", tokens.user);
    setMe(tokens.user);
    setStatus("signedIn");
    return tokens.user;
  }, []);

  const signOut = useCallback(async () => {
    await auth.logout();
    dropCache();
    setMe(null);
    setStatus("signedOut");
  }, []);

  const value = useMemo(() => ({ status, me, reload, signIn, signOut }), [status, me, reload, signIn, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSession hors de SessionProvider");
  return v;
}

/** Adresse de l'espace d'une réunion : celle renvoyée par l'API, sinon son sous-domaine. */
export function organizationUrl(m: Pick<Membership, "organization">): string {
  return m.organization.url || organizationOrigin(m.organization.slug);
}

/**
 * Ouvre l'espace d'une réunion. Même origine (développement par chemin /fr/r/<slug>) : simple navigation. Autre
 * origine (sous-domaine) : passage de session par le fragment, voir l'en-tête du fichier.
 */
export function openOrganization(m: Pick<Membership, "organization">, locale: Locale): void {
  const target = new URL(organizationUrl(m), SITE_URL);
  if (target.origin === window.location.origin) {
    // Chargement complet voulu : la session est relue proprement par le nouvel espace.
    window.location.assign(target.pathname === "/" ? `/${locale}/r/${m.organization.slug}` : target.href);
    return;
  }
  const refresh = getRefreshToken();
  const path = `/${locale}/session`;
  if (!refresh) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`${target.origin}/${locale}/connexion`);
    return;
  }
  // Session locale oubliée sans révocation : le jeton continue sa vie sur le sous-domaine.
  window.localStorage.removeItem("njangi.access");
  window.localStorage.removeItem("njangi.refresh");
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`${target.origin}${path}#rt=${encodeURIComponent(refresh)}`);
}
