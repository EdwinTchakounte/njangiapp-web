"use client";

/** Hooks de la trésorerie : suppléance des approbateurs, identifiants qui me désignent. */
import { useMemo } from "react";
import { type Disbursement } from "@/lib/api/types";
import { useSession } from "@/lib/session";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "../org-context";

/** Identifiants qui désignent « moi » dans requested_by et approvals[].by : le compte connecté (users.id). */
/** Rôles habituellement approbateurs (droit cash.approve côté serveur, tenancy/domain.py). */
const USUAL_APPROVERS = ["president", "vice_president", "auditor"];

/** Suis-je suppléant d'après les règles, et tel bénéficiaire est-il un approbateur habituel ? */
export function useSubstitute(enabled: boolean) {
  const { orgId, api, ctx, can } = useActiveOrg();
  const rules = useLoad(() => api.rules(), [api], { enabled, cacheKey: `rules:${orgId}` });
  const roles = ((rules.data?.data as { treasury?: { substitute_approvers?: string[] } } | undefined)?.treasury?.substitute_approvers ?? ["censor"]) as string[];
  const allowed = enabled && !!rules.data && ctx.my_roles.some((r) => roles.includes(r));
  const members = useLoad(() => api.members(), [api], { enabled: allowed && can("members.read"), cacheKey: `members:${orgId}` });
  /** Approbateurs habituels actifs, ni bénéficiaire ni demandeur de la pièce (même calcul que treasury.approver_pool). */
  const usualFor = (beneficiaryId: string | null | undefined, requesterId: string | null | undefined) =>
    (members.data ?? []).filter((m) => m.status === "active" && m.roles.some((r) => USUAL_APPROVERS.includes(r)) && m.id !== beneficiaryId && m.id !== requesterId).length;
  const mine = (id: string | null | undefined) => !!id && id === ctx.my_membership_id;
  return {
    allowed: allowed && !!members.data,
    /** Une sortie admet autant de suppléances qu'il manque d'approbateurs habituels éligibles. */
    canApprove: (d: Disbursement) =>
      allowed &&
      !!members.data &&
      !mine(d.requested_by_membership_id) &&
      !mine(d.beneficiary?.id) &&
      d.approvals.filter((a) => a.as_substitute).length < d.required_approvals - usualFor(d.beneficiary?.id, d.requested_by_membership_id),
    /** Une levée (une approbation) : suppléance seulement si aucun approbateur habituel n'est éligible. */
    canApproveLevy: (beneficiaryId: string | null | undefined, requesterId: string | null | undefined) =>
      allowed && !!members.data && !mine(requesterId) && !mine(beneficiaryId) && usualFor(beneficiaryId, requesterId) === 0,
  };
}

export function useMyIds(): string[] {
  const { me } = useSession();
  return useMemo(() => [me?.id].filter((x): x is string => !!x), [me?.id]);
}
