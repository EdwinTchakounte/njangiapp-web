/** Appels du socle, un par route du contrat (docs/02-socle-contrat.md). */
import { api, apiBlob } from "./client";
import { bamiApi } from "./bami-endpoints";
import { clearTokens, getRefreshToken, setTokens } from "./tokens";
import type {
  Dashboard,
  Disbursement,
  DisbursementInput,
  DisbursementStatus,
  FundDetail,
  FundInput,
  FundPatch,
  Income,
  IncomeInput,
  Ledger,
  RotationLine,
  SessionLot,
  AttendanceStatus,
  Balances,
  Deposit,
  DepositInput,
  FinancialReport,
  Payment,
  PaymentInput,
  PaymentStatus,
  Session,
  SessionDetail,
  SessionReport,
  SessionStatus,
  Statement,
  UploadedFile,
  AdminOrganization,
  AdminOrganizationDetail,
  GrantResult,
  PlatformSetting,
  CreateOrganizationInput,
  OrganizationPreset,
  Fund,
  Invitation,
  InvitationPreview,
  Me,
  Member,
  OrgContext,
  Page,
  Plan,
  PublicOrganization,
  Role,
  RulesVersion,
  Tokens,
} from "./types";

function keep(tokens: Tokens): Tokens {
  setTokens(tokens.access_token, tokens.refresh_token);
  return tokens;
}

export const auth = {
  login: (email: string, password: string) =>
    api<Tokens>("/auth/login", { method: "POST", auth: false, body: { email, password, app: "web" } }).then(keep),
  async logout(): Promise<void> {
    const refresh = getRefreshToken();
    clearTokens();
    if (refresh) await api<void>("/auth/logout", { method: "POST", auth: false, body: { refresh_token: refresh } }).catch(() => undefined);
  },
  invitation: (token: string) => api<InvitationPreview>(`/auth/invitations/${encodeURIComponent(token)}`, { auth: false }),
  acceptInvitation: (token: string, body: { password: string; full_name?: string }) =>
    api<Tokens>(`/auth/invitations/${encodeURIComponent(token)}/accept`, { method: "POST", auth: false, body }).then(keep),
  forgot: (email: string) => api<void>("/auth/password/forgot", { method: "POST", auth: false, body: { email } }),
  reset: (token: string, password: string) => api<void>("/auth/password/reset", { method: "POST", auth: false, body: { token, password } }),
  me: () => api<Me>("/me"),
};

export const publicApi = {
  organization: (slug: string) => api<PublicOrganization>(`/public/organizations/${encodeURIComponent(slug)}`, { auth: false }),
  plans: () => api<Plan[]>("/public/plans", { auth: false }),
};

export const admin = {
  organizations: (q?: string, cursor?: string | null) => api<Page<AdminOrganization>>("/admin/organizations", { query: { q, cursor } }),
  createOrganization: (body: CreateOrganizationInput) => api<AdminOrganization>("/admin/organizations", { method: "POST", body }),
  organization: (id: string) => api<AdminOrganizationDetail>(`/admin/organizations/${id}`),
  updateOrganization: (id: string, body: { name?: string; status?: "active" | "suspended" }) =>
    api<AdminOrganization>(`/admin/organizations/${id}`, { method: "PATCH", body }),
  changePresident: (id: string, body: { email: string; full_name: string }) =>
    api<unknown>(`/admin/organizations/${id}/president`, { method: "POST", body }),
  grantPlan: (id: string, plan_code: string) => api<GrantResult>(`/admin/organizations/${id}/subscriptions`, { method: "POST", body: { plan_code } }),
  settings: () => api<{ items: PlatformSetting[] }>("/admin/settings").then((r) => r.items),
  updateSetting: (key: string, value: string) => api<PlatformSetting>(`/admin/settings/${encodeURIComponent(key)}`, { method: "PUT", body: { value } }),
  plans: () => api<Plan[]>("/admin/plans"),
  presets: () => api<{ items: OrganizationPreset[] }>("/admin/presets").then((r) => r.items),
};

/** Routes de la réunion active : chaque appel porte X-Organization-Id. */
export function orgApi(orgId: string) {
  return {
    context: () => api<OrgContext>("/org", { orgId }),
    members: () => api<Member[] | Page<Member>>("/org/members", { orgId }).then(items),
    updateMember: (id: string, body: { roles?: Role[]; status?: string }) => api<Member>(`/org/members/${id}`, { method: "PATCH", orgId, body }),
    invitations: () => api<Invitation[] | Page<Invitation>>("/org/invitations", { orgId }).then(items),
    invite: (body: { email: string; full_name: string; roles: Role[] }) => api<Invitation>("/org/invitations", { method: "POST", orgId, body }),
    resendInvitation: (id: string) => api<Invitation>(`/org/invitations/${id}/resend`, { method: "POST", orgId }),
    cancelInvitation: (id: string) => api<void>(`/org/invitations/${id}`, { method: "DELETE", orgId }),
    rules: () => api<RulesVersion>("/org/rules", { orgId }),
    ruleVersions: () => api<RulesVersion[] | Page<RulesVersion>>("/org/rules/versions", { orgId }).then(items),
    funds: () => api<Fund[] | Page<Fund>>("/org/funds", { orgId }).then(items),
    createRules: (body: { effective_from: string; data: Record<string, unknown> }) => api<RulesVersion>("/org/rules", { method: "POST", orgId, body }),

    // Séances
    sessions: (q: { status?: SessionStatus; cursor?: string | null } = {}) => api<Page<Session>>("/org/sessions", { orgId, query: q }),
    planSessions: (count = 4) => api<Session[] | Page<Session>>("/org/sessions/plan", { method: "POST", orgId, body: { count } }).then(items),
    session: (id: string) => api<SessionDetail>(`/org/sessions/${id}`, { orgId }),
    openSession: (id: string) => api<Session>(`/org/sessions/${id}/open`, { method: "POST", orgId }),
    closeCollection: (id: string) => api<Session>(`/org/sessions/${id}/close-collection`, { method: "POST", orgId }),
    closeSession: (id: string, minutes?: string) => api<Session>(`/org/sessions/${id}/close`, { method: "POST", orgId, body: minutes ? { minutes } : {} }),
    cancelSession: (id: string, reason: string) => api<Session>(`/org/sessions/${id}/cancel`, { method: "POST", orgId, body: { reason } }),
    saveMinutes: (id: string, minutes: string) => api<unknown>(`/org/sessions/${id}/minutes`, { method: "PUT", orgId, body: { minutes } }),
    saveAttendance: (id: string, list: { membership_id: string; status: AttendanceStatus }[]) =>
      api<unknown>(`/org/sessions/${id}/attendance`, { method: "PUT", orgId, body: { items: list } }),

    // Versements et preuves
    upload: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return api<UploadedFile>("/org/files", { method: "POST", orgId, body: form });
    },
    file: (id: string) => apiBlob(`/org/files/${id}`, { orgId }),
    recordPayment: (body: PaymentInput) => api<Payment>("/org/payments", { method: "POST", orgId, body }),
    payments: (q: { status?: PaymentStatus; membership_id?: string; session_id?: string; cursor?: string | null } = {}) =>
      api<Page<Payment>>("/org/payments", { orgId, query: q }),
    validatePayment: (id: string) => api<Payment>(`/org/payments/${id}/validate`, { method: "POST", orgId }),
    rejectPayment: (id: string, reason: string) => api<Payment>(`/org/payments/${id}/reject`, { method: "POST", orgId, body: { reason } }),
    reversePayment: (id: string, reason: string) => api<Payment>(`/org/payments/${id}/reverse`, { method: "POST", orgId, body: { reason } }),

    // Sanctions et dépôts
    sanction: (body: { membership_id: string; session_id: string; amount: number; reason: string }) => api<unknown>("/org/sanctions", { method: "POST", orgId, body }),
    waiveDue: (id: string, reason: string) => api<unknown>(`/org/dues/${id}/waive`, { method: "POST", orgId, body: { reason } }),
    deposits: () => api<Deposit[] | Page<Deposit>>("/org/deposits", { orgId }).then(items),
    recordDeposit: (body: DepositInput) => api<Deposit>("/org/deposits", { method: "POST", orgId, body }),

    // États
    balances: () => api<Balances>("/org/balances", { orgId }),
    statement: (membershipId: string) => api<Statement>(`/org/members/${membershipId}/statement`, { orgId }),
    statementPdf: (membershipId: string) => apiBlob(`/org/members/${membershipId}/statement.pdf`, { orgId }),
    sessionReport: (id: string) => api<SessionReport>(`/org/sessions/${id}/report`, { orgId }),
    sessionReportPdf: (id: string) => apiBlob(`/org/sessions/${id}/report.pdf`, { orgId }),
    financial: (from: string, to: string) => api<FinancialReport>("/org/reports/financial", { orgId, query: { from, to } }),
    financialPdf: (from: string, to: string) => apiBlob("/org/reports/financial.pdf", { orgId, query: { from, to } }),

    // Lot 3 : trésorerie (docs/05-tresorerie.md)
    dashboard: () => api<Dashboard>("/org/dashboard", { orgId }),
    createFund: (body: FundInput) => api<Fund>("/org/funds", { method: "POST", orgId, body }),
    updateFund: (id: string, body: FundPatch) => api<Fund>(`/org/funds/${id}`, { method: "PATCH", orgId, body }),
    fund: (id: string) => api<FundDetail>(`/org/funds/${id}`, { orgId }),
    ledger: (id: string, q: { from?: string; to?: string; cursor?: string | null } = {}) => api<Ledger>(`/org/funds/${id}/ledger`, { orgId, query: q }),
    ledgerPdf: (id: string, from?: string, to?: string) => apiBlob(`/org/funds/${id}/ledger.pdf`, { orgId, query: { from, to } }),
    recordIncome: (fundId: string, body: IncomeInput) => api<Income>(`/org/funds/${fundId}/income`, { method: "POST", orgId, body }),
    incomes: (q: { fund_id?: string; cursor?: string | null } = {}) => api<Page<Income>>("/org/incomes", { orgId, query: q }),
    reverseIncome: (id: string, reason: string) => api<Income>(`/org/incomes/${id}/reverse`, { method: "POST", orgId, body: { reason } }),
    disbursements: (q: { status?: DisbursementStatus; fund_id?: string; cursor?: string | null } = {}) =>
      api<Page<Disbursement>>("/org/disbursements", { orgId, query: q }),
    disbursement: (id: string) => api<Disbursement>(`/org/disbursements/${id}`, { orgId }),
    requestDisbursement: (body: DisbursementInput) => api<Disbursement>("/org/disbursements", { method: "POST", orgId, body }),
    approveDisbursement: (id: string) => api<Disbursement>(`/org/disbursements/${id}/approve`, { method: "POST", orgId }),
    rejectDisbursement: (id: string, reason: string) => api<Disbursement>(`/org/disbursements/${id}/reject`, { method: "POST", orgId, body: { reason } }),
    payDisbursement: (id: string) => api<Disbursement>(`/org/disbursements/${id}/pay`, { method: "POST", orgId }),
    cancelDisbursement: (id: string) => api<Disbursement>(`/org/disbursements/${id}/cancel`, { method: "POST", orgId }),
    sessionLot: (id: string) => api<SessionLot>(`/org/sessions/${id}/lot`, { orgId }),
    payout: (id: string, body: { membership_id: string; amount?: number; auction_amount?: number }) =>
      api<Disbursement>(`/org/sessions/${id}/payout`, { method: "POST", orgId, body }),
    rotation: () => api<RotationLine[] | Page<RotationLine>>("/org/tontine/rotation", { orgId }).then(items),

    // Lot 4 : réunions bamiléké (docs/06-tontines-bamileke.md)
    ...bamiApi(orgId),
  };
}

/** Les listes peuvent arriver nues ou paginées ({items, next_cursor}). */
function items<T>(v: T[] | Page<T>): T[] {
  return Array.isArray(v) ? v : v.items;
}
