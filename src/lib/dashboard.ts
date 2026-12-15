/**
 * Données du tableau de bord : un seul aller-retour (GET /org/dashboard, docs/05-tresorerie.md §5).
 *
 * - Requêtes dédoublonnées : la coquille (pastilles « à faire ») et la page d'accueil demandent la même donnée au même
 *   moment ; une seule requête part.
 * - Repli : tant que le serveur ne connaît pas la route (404 sur la route elle-même), le tableau de bord est recomposé à
 *   partir des routes du lot 2, appelées EN PARALLÈLE (jamais en cascade).
 */
import { ApiError } from "@/lib/api/errors";
import type { orgApi } from "@/lib/api/endpoints";
import type { Dashboard, OrgContext, Session } from "@/lib/api/types";

type OrgApi = ReturnType<typeof orgApi>;

const inflight = new Map<string, Promise<Dashboard>>();
/** Réunions dont le serveur n'a pas la route /org/dashboard : on ne la redemande pas à chaque écran. */
const unsupported = new Set<string>();

/**
 * Route absente du serveur (et non « réunion introuvable », qui est aussi un 404) : FastAPI répond alors avec le texte
 * générique « Not Found » / « Method Not Allowed ».
 */
export function isMissingRoute(e: unknown): boolean {
  if (!(e instanceof ApiError)) return false;
  if (e.status === 405) return true;
  return e.status === 404 && /^(not found|method not allowed)$/i.test((e.detail ?? "").trim());
}

/** Prochaine séance (planifiée ou ouverte, la plus proche) et dernière séance close, à partir d'une liste. */
export function pickSessions(items: Session[]): { next: Session | null; last: Session | null } {
  const next =
    [...items]
      .filter((s) => s.status === "PLANNED" || s.status === "OPEN" || s.status === "COLLECTION_CLOSED")
      .sort((a, b) => a.scheduled_on.localeCompare(b.scheduled_on))[0] ?? null;
  const last =
    [...items]
      .filter((s) => s.status === "CLOSED")
      .sort((a, b) => b.scheduled_on.localeCompare(a.scheduled_on))[0] ?? null;
  return { next, last };
}

async function compose(api: OrgApi, ctx: OrgContext, can: (p: string) => boolean): Promise<Dashboard> {
  const mid = ctx.my_membership_id ?? null;
  const [sessions, balances, statement, pending] = await Promise.all([
    api.sessions().catch(() => null),
    can("funds.read") ? api.balances().catch(() => null) : Promise.resolve(null),
    mid ? api.statement(mid).catch(() => null) : Promise.resolve(null),
    can("contributions.validate") ? api.payments({ status: "PENDING" }).catch(() => null) : Promise.resolve(null),
  ]);
  const { next, last } = pickSessions(sessions?.items ?? []);
  const pendingOwn = statement ? statement.payments.filter((p) => p.status === "PENDING").reduce((a, p) => a + p.amount, 0) : 0;
  return {
    organization: ctx.organization,
    my_roles: ctx.my_roles,
    my_permissions: ctx.my_permissions,
    read_only: !!ctx.subscription?.read_only,
    next_session: next,
    last_session: last,
    balances,
    my_situation: statement
      ? { due: statement.totals.due, paid: statement.totals.paid, remaining: statement.totals.remaining, sanctions: statement.totals.sanctions, pending: pendingOwn }
      : null,
    pending: { prepayments: pending?.items.length ?? 0, disbursements_to_approve: 0, disbursements_to_pay: 0 },
    recent_movements: [],
    rotation_summary: null,
  };
}

export function loadDashboard(orgId: string, api: OrgApi, ctx: OrgContext, can: (p: string) => boolean): Promise<Dashboard> {
  const running = inflight.get(orgId);
  if (running) return running;
  const p = (async () => {
    if (!unsupported.has(orgId)) {
      try {
        return await api.dashboard();
      } catch (e) {
        if (!isMissingRoute(e)) throw e;
        unsupported.add(orgId);
      }
    }
    return compose(api, ctx, can);
  })().finally(() => {
    // Gardée un court instant : les demandes simultanées (coquille + page) partagent la même réponse.
    setTimeout(() => inflight.delete(orgId), 1500);
  });
  inflight.set(orgId, p);
  return p;
}

/** Pour les tests. */
export function resetDashboardState(): void {
  inflight.clear();
  unsupported.clear();
}
