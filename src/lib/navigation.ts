"use client";

import type { Me } from "@/lib/api/types";
import type { Locale } from "@/lib/routing";
import { openOrganization } from "@/lib/session";

/** Destination après connexion sur le site principal : console, réunion unique, ou choix de la réunion. */
export function goHome(me: Me, locale: Locale, push: (href: string) => void): void {
  if (me.is_super_admin) return push(`/${locale}/admin`);
  const active = me.memberships.filter((m) => m.status === "active");
  if (active.length === 1) return openOrganization(active[0], locale);
  push(`/${locale}/reunions`);
}
