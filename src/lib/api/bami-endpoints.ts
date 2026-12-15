/** Appels du lot 4 (docs/06-tontines-bamileke.md), fusionnés dans orgApi (endpoints.ts). */
import { api, apiBlob } from "./client";
import type { Page } from "./types";
import type {
  Auction,
  AuctionResult,
  AwardRow,
  CassationApproval,
  CassationPreview,
  DirectoryMember,
  Exercise,
  Guarantee,
  GuaranteeCallResult,
  Levy,
  LevyInput,
  Loan,
  LoanEligibility,
  LoanInput,
  SolidarityEvent,
  Tontine,
  TontineInput,
  TontineDrawLog,
  TontineLot,
  TontinePosition,
  WithdrawResult,
  TontineRotation,
  TontineSettings,
} from "./bami-types";

function items<T>(v: T[] | Page<T>): T[] {
  return Array.isArray(v) ? v : v.items;
}

export function bamiApi(orgId: string) {
  return {
    // Exercice et cassation
    exercises: () => api<Page<Exercise>>("/org/exercises", { orgId }).then(items),
    openExercise: (body: { label: string; starts_on: string; ends_on: string }) => api<Exercise>("/org/exercises", { method: "POST", orgId, body }),
    cassationPreview: (id: string) => api<CassationPreview>(`/org/exercises/${id}/cassation/preview`, { method: "POST", orgId }),
    /** Lance la cassation : une sortie par membre bénéficiaire, l'exercice passe en CLOSING. */
    cassation: (id: string, force = false) => api<{ disbursements: number; status: string }>(`/org/exercises/${id}/cassation`, { method: "POST", orgId, body: { force } }),
    /** Approbation collective : chaque approbateur l'appelle une fois pour toutes les sorties de la cassation. */
    approveCassation: (id: string) => api<CassationApproval>(`/org/exercises/${id}/cassation/approve`, { method: "POST", orgId }),
    /** Redemande au même montant les parts refusées ou annulées. */
    rerequestCassation: (id: string) => api<{ requested: number; status: string }>(`/org/exercises/${id}/cassation/rerequest`, { method: "POST", orgId }),
    payCassation: (id: string) => api<{ paid: number; status: string }>(`/org/exercises/${id}/cassation/pay`, { method: "POST", orgId }),
    cassationPdf: (id: string) => apiBlob(`/org/exercises/${id}/cassation.pdf`, { orgId }),

    // Tontines et noms
    tontines: () => api<Page<Tontine>>("/org/tontines", { orgId }).then(items),
    createTontine: (body: TontineInput) => api<Tontine>("/org/tontines", { method: "POST", orgId, body }),
    tontine: (id: string) => api<Tontine>(`/org/tontines/${id}`, { orgId }),
    updateTontine: (id: string, body: { name?: string; status?: "OPEN" | "CLOSED"; settings?: Partial<TontineSettings> }) =>
      api<Tontine>(`/org/tontines/${id}`, { method: "PATCH", orgId, body }),
    positions: (id: string) => api<Page<TontinePosition>>(`/org/tontines/${id}/positions`, { orgId }).then(items),
    addPosition: (id: string, body: { membership_id: string; half: boolean; label?: string }) =>
      api<TontinePosition>(`/org/tontines/${id}/positions`, { method: "POST", orgId, body }),
    cedePosition: (id: string, pid: string, body: { to_membership_id: string; price?: number; reason: string }) =>
      api<unknown>(`/org/tontines/${id}/positions/${pid}/cede`, { method: "POST", orgId, body }),
    withdrawPosition: (id: string, pid: string, reason: string) =>
      api<WithdrawResult>(`/org/tontines/${id}/positions/${pid}/withdraw`, { method: "POST", orgId, body: { reason } }),
    drawOrder: (id: string) => api<{ pending_second_approval?: boolean }>(`/org/tontines/${id}/draw`, { method: "POST", orgId, body: {} }),
    /** Nouveau tirage : motif obligatoire ; une seconde personne du bureau confirme par le même appel. */
    redraw: (id: string, reason?: string) =>
      api<{ pending_second_approval?: boolean }>(`/org/tontines/${id}/draw`, { method: "POST", orgId, body: { force: true, reason } }),
    /** Le demandeur retire sa demande de nouveau tirage (de l'ordre, ou du sort d'une séance). */
    cancelRedraw: (id: string, sessionId?: string) =>
      api<Page<TontineDrawLog>>(`/org/tontines/${id}/draw/cancel`, { method: "POST", orgId, body: sessionId ? { session_id: sessionId } : {} }),
    draws: (id: string) => api<Page<TontineDrawLog>>(`/org/tontines/${id}/draws`, { orgId }).then(items),
    tontineRotation: (id: string) => api<TontineRotation>(`/org/tontines/${id}/rotation`, { orgId }),
    tontineLot: (id: string, sessionId: string) => api<TontineLot>(`/org/tontines/${id}/sessions/${sessionId}/lot`, { orgId }),
    proposeAward: (id: string, sessionId: string, body: { positions: string[]; guarantor_membership_id?: string; amount?: number; vote_reference?: string }) =>
      api<Page<AwardRow>>(`/org/tontines/${id}/sessions/${sessionId}/award`, { method: "POST", orgId, body }).then(items),

    // Enchère
    auction: (id: string, sessionId: string) => api<Auction>(`/org/tontines/${id}/sessions/${sessionId}/auction`, { orgId }),
    bid: (id: string, sessionId: string, body: { position_id: string; amount: number }) =>
      api<unknown>(`/org/tontines/${id}/sessions/${sessionId}/bids`, { method: "POST", orgId, body }),
    withdrawBid: (id: string, sessionId: string, bidId: string) =>
      api<unknown>(`/org/tontines/${id}/sessions/${sessionId}/bids/${bidId}/withdraw`, { method: "POST", orgId }),
    /** `redraw_reason` relance le sort déjà tiré (seconde personne requise : `pending_second_approval`). */
    closeAuction: (id: string, sessionId: string, body: { guarantor_membership_id?: string; partner_position_id?: string; redraw_reason?: string } = {}) =>
      api<AuctionResult>(`/org/tontines/${id}/sessions/${sessionId}/auction/close`, { method: "POST", orgId, body }),

    // Avaliseurs
    guarantees: (q: { status?: string } = {}) => api<Page<Guarantee>>("/org/guarantees", { orgId, query: q }).then(items),
    /** Premier appel : demande ; second appel par un autre membre du bureau : confirmation. */
    callGuarantee: (id: string) => api<GuaranteeCallResult>(`/org/guarantees/${id}/call`, { method: "POST", orgId }),
    /** Réservé au compte de l'avaliseur désigné. */
    acceptGuarantee: (id: string) => api<Guarantee>(`/org/guarantees/${id}/accept`, { method: "POST", orgId }),
    declineGuarantee: (id: string) => api<Guarantee>(`/org/guarantees/${id}/decline`, { method: "POST", orgId }),

    // Prêts
    loans: (q: { membership_id?: string; status?: string } = {}) => api<Page<Loan>>("/org/loans", { orgId, query: q }).then(items),
    loan: (id: string) => api<Loan>(`/org/loans/${id}`, { orgId }),
    requestLoan: (body: LoanInput) => api<Loan>("/org/loans", { method: "POST", orgId, body }),
    rejectLoan: (id: string, reason: string) => api<Loan>(`/org/loans/${id}/reject`, { method: "POST", orgId, body: { reason } }),
    loanEligibility: (membershipId: string) => api<LoanEligibility>("/org/loans/eligibility", { orgId, query: { membership_id: membershipId } }),

    // Secours et levées
    solidarityEvents: () => api<Page<SolidarityEvent>>("/org/solidarity/events", { orgId }).then(items),
    /** `command_id` (UUID v7) rend la déclaration idempotente : un double envoi ne crée pas deux événements. */
    declareEvent: (body: { command_id: string; membership_id: string; event_code: string; occurred_on: string; note?: string; file_id?: string }) =>
      api<SolidarityEvent>("/org/solidarity/events", { method: "POST", orgId, body }),
    levies: () => api<Page<Levy>>("/org/levies", { orgId }).then(items),
    createLevy: (body: LevyInput) => api<Levy>("/org/levies", { method: "POST", orgId, body }),
    approveLevy: (id: string) => api<Levy>(`/org/levies/${id}/approve`, { method: "POST", orgId }),
    rejectLevy: (id: string, reason: string) => api<Levy>(`/org/levies/${id}/reject`, { method: "POST", orgId, body: { reason } }),

    // Membres actifs (numéro et nom), accessibles à tout membre : choix d'un avaliseur, d'un hôte.
    directory: () => api<Page<DirectoryMember>>("/org/members/directory", { orgId }).then(items),

    // Séance : hôte
    /** Sortie de réception redemandée par une autre personne après la clôture. */
    requestHostingSupport: (sessionId: string) => api<unknown>(`/org/sessions/${sessionId}/hosting-support`, { method: "POST", orgId }),
    setHost: (sessionId: string, host_membership_id: string | null) =>
      api<unknown>(`/org/sessions/${sessionId}`, { method: "PATCH", orgId, body: { host_membership_id } }),
  };
}
