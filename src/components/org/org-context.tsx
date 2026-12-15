"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { OrgContext, Permission } from "@/lib/api/types";
import { orgApi } from "@/lib/api/endpoints";

interface ActiveOrg {
  orgId: string;
  ctx: OrgContext;
  api: ReturnType<typeof orgApi>;
  can: (p: Permission) => boolean;
  readOnly: boolean;
  reload: () => void;
}

const Ctx = createContext<ActiveOrg | null>(null);

export function ActiveOrgProvider({ value, children }: { value: ActiveOrg; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Réunion active (après connexion) : identifiant, droits (affichage seulement : le serveur fait foi) et appels. */
export function useActiveOrg(): ActiveOrg {
  const v = useContext(Ctx);
  if (!v) throw new Error("useActiveOrg hors de l'espace de réunion");
  return v;
}
