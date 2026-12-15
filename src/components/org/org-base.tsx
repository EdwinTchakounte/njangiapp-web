"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Réunion désignée par l'adresse, avant toute connexion : slug et préfixe des liens. Sur le sous-domaine, le préfixe
 * est /<langue> (l'adresse visible est courte) ; en accès par chemin (/fr/r/<slug>), il le reprend en entier.
 */
interface OrgBase {
  slug: string;
  basePath: string;
  href: (path?: string) => string;
}

const Ctx = createContext<OrgBase | null>(null);

export function OrgBaseProvider({ slug, basePath, children }: { slug: string; basePath: string; children: ReactNode }) {
  const href = (path = "") => `${basePath}${path ? (path.startsWith("/") ? path : `/${path}`) : ""}` || "/";
  return <Ctx.Provider value={{ slug, basePath, href }}>{children}</Ctx.Provider>;
}

export function useOrgBase(): OrgBase {
  const v = useContext(Ctx);
  if (!v) throw new Error("useOrgBase hors de OrgBaseProvider");
  return v;
}
