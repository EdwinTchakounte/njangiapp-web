/**
 * Types de l'API du socle, écrits d'après docs/02-socle-contrat.md.
 * `pnpm gen:api` produit src/lib/api/schema.d.ts depuis l'OpenAPI du backend : à terme, ces types en dériveront.
 */

export type Role = "president" | "vice_president" | "secretary" | "treasurer" | "censor" | "auditor" | "member";

export const ROLES: Role[] = ["president", "vice_president", "secretary", "treasurer", "censor", "auditor", "member"];

export type Permission =
  | "org.manage"
  | "members.read"
  | "members.invite"
  | "members.manage"
  | "rules.read"
  | "rules.manage"
  | "funds.read"
  | "funds.manage"
  | "contributions.record"
  | "contributions.validate"
  | "cash.request"
  | "cash.approve"
  | "sanctions.manual"
  | "attendance.record"
  | "reports.read_all"
  | "sessions.manage"
  | "deposits.record"
  | "offline.write"
  | "self.read"
  /** Super-administrateur : tous les droits. */
  | "*";

export type OrganizationStatus = "active" | "suspended" | string;

export interface OrganizationRef {
  id: string;
  name: string;
  slug: string;
  status?: OrganizationStatus;
  logo_url?: string | null;
  url?: string | null;
}

export interface Membership {
  id: string;
  organization: OrganizationRef;
  roles: Role[];
  permissions: Permission[];
  status: string;
  read_only?: boolean;
}

export interface Me {
  id: string;
  email: string;
  full_name: string;
  locale?: string | null;
  is_super_admin: boolean;
  memberships: Membership[];
}

export interface Tokens {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  expires_in: number;
  user: Me;
}

export interface InvitationPreview {
  organization: Pick<OrganizationRef, "id" | "name" | "slug">;
  email: string;
  full_name?: string | null;
  roles: Role[];
  account_exists: boolean;
  expires_at: string;
}

export interface PublicOrganization {
  id: string;
  name: string;
  slug: string;
  logo_url?: string | null;
  status: OrganizationStatus;
}

export type PlanCode = string;

/** Libellés bilingues renvoyés par l'API (name_fr, name_en) ; voir localized() dans src/i18n. */
export interface Localized {
  name?: string;
  name_fr?: string;
  name_en?: string;
}

export interface Plan extends Localized {
  code: PlanCode;
  price_xaf: number;
  duration_days: number;
  /** Tranche de taille de la réunion, bornes incluses ; null : pas de borne. */
  min_members?: number | null;
  max_members?: number | null;
  storage_mb?: number | null;
  trial?: boolean;
  active?: boolean;
}

export interface Page<T> {
  items: T[];
  next_cursor: string | null;
}

export interface Subscription {
  id?: string;
  plan_code: PlanCode;
  starts_at?: string;
  ends_at?: string | null;
  status?: string;
  read_only?: boolean;
}

export interface AdminOrganization {
  id: string;
  name: string;
  slug: string;
  status: OrganizationStatus;
  created_at?: string;
  url?: string | null;
  logo_url?: string | null;
  /** Nombre de membres (liste). */
  members?: number;
  subscription?: Subscription | null;
}

export interface Member {
  id: string;
  number?: number | null;
  full_name: string;
  email?: string | null;
  phone?: string | null;
  roles: Role[];
  status: string;
  joined_on?: string | null;
  /** false : invitation pas encore acceptée. */
  has_account?: boolean;
}

export interface Invitation {
  id: string;
  email: string;
  full_name?: string | null;
  roles: Role[];
  expires_at: string;
  accepted_at?: string | null;
  created_at?: string;
  /** Lien à transmettre au membre (renvoyé tant que les e-mails ne partent pas en production). */
  invitation_url?: string | null;
  /** À la création : palier dépassé par ce membre (l'invitation part quand même, le bureau est prévenu). */
  tier_notice?: TierStatus | null;
}

export interface AdminOrganizationDetail extends Omit<AdminOrganization, "members"> {
  members?: Member[];
  subscriptions?: (Subscription & { source?: string })[];
  pending_invitations?: Pick<Invitation, "id" | "email" | "expires_at">[];
  /** Palier : membres actifs, plafond du forfait et forfait à proposer au renouvellement. */
  tier?: TierStatus | null;
}

/** Message du serveur au bureau, en français et en anglais. */
export interface TierMessage {
  title_fr: string;
  title_en: string;
  body_fr: string;
  body_en: string;
}

/**
 * Palier du forfait (grille ZT-TAR-002 v0.3) : une réunion peut dépasser le plafond de sa tranche ; le bureau est
 * prévenu et le renouvellement propose la tranche qui correspond aux membres actifs.
 */
export interface TierStatus {
  members: number;
  limit: number | null;
  over: boolean;
  plan_code: PlanCode;
  ends_at: string;
  renewal_plan: { code: PlanCode; name_fr: string; name_en: string; price_xaf: number } | null;
  /** Présent quand le palier est dépassé. */
  message?: TierMessage;
}

/** Attribution d'un forfait depuis la console : un forfait plus petit que la réunion est accepté avec un avertissement. */
export interface GrantResult extends Subscription {
  warning: { code: "plan_below_members"; members: number; limit: number; renewal_plan: TierStatus["renewal_plan"]; message: TierMessage } | null;
}

/** Réglage métier de la plateforme (console Horus-Lab) : les valeurs du code ne sont que des valeurs par défaut. */
export interface PlatformSetting {
  key: string;
  value: string;
  default: string;
  choices: string[];
  label_fr: string;
  label_en: string;
  choice_labels_fr: Record<string, string>;
  choice_labels_en: Record<string, string>;
}

export interface ApprovalCapacity {
  required: number;
  habitual_approvers: number;
  substitutes: number;
  ok: boolean;
  message: string | null;
}

export interface OrgContext {
  organization: OrganizationRef;
  subscription: Subscription | null;
  my_roles: Role[];
  my_permissions: Permission[];
  my_membership_id?: string | null;
  /** Le bureau peut-il approuver les sorties dont un approbateur habituel est demandeur ou bénéficiaire ? */
  approval_capacity?: ApprovalCapacity;
  /** Palier du forfait dépassé : avertissement réservé au bureau (null sinon). */
  tier_notice?: TierStatus | null;
}

export interface RulesVersion {
  id?: string;
  version: number;
  effective_from: string;
  created_at?: string;
  data: Record<string, unknown>;
  /** Lot 4 : chemins des réglages sans effet (ex. « treasury.quorum_percent ») : masqués ou étiquetés dans l'écran. */
  inactive_settings?: string[];
}

export interface Fund extends Localized {
  id: string;
  code?: string;
  kind: string;
  amount?: number | null;
  min_amount?: number | null;
  mandatory?: boolean;
  active?: boolean;
  sort_order?: number;
}

export interface CreateOrganizationInput {
  name: string;
  slug: string;
  president_email: string;
  president_name: string;
  plan_code: PlanCode;
  locale: "fr" | "en";
  preset?: string;
}

/** Modèle de réunion : préremplit règles v1, caisses et tontine à la création. */
export interface OrganizationPreset {
  code: string;
  name_fr: string;
  name_en: string;
  description_fr: string;
  description_en: string;
  default: boolean;
  summary: {
    frequency: string;
    location_mode: string;
    entry_fee: number;
    tontine_order: string;
    guarantor: string;
    half_names: boolean;
    loans: boolean;
    tontine: boolean;
    funds: { code: string; name_fr: string; amount: number | null }[];
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Lot 2 : séances, cotisations, états (docs/03-seances-cotisations-etats.md)

export type SessionStatus = "PLANNED" | "OPEN" | "COLLECTION_CLOSED" | "CLOSED" | "CANCELLED";
export const SESSION_STATUSES: SessionStatus[] = ["PLANNED", "OPEN", "COLLECTION_CLOSED", "CLOSED", "CANCELLED"];

export type DueStatus = "EXPECTED" | "PARTIAL" | "PAID" | "LATE" | "DEFAULTED" | "WAIVED";
export const DUE_STATUSES: DueStatus[] = ["EXPECTED", "PARTIAL", "PAID", "LATE", "DEFAULTED", "WAIVED"];

export type PaymentStatus = "PENDING" | "VALIDATED" | "REJECTED" | "REVERSED";
export type Channel = "cash" | "tara_money" | "mtn_momo" | "orange_money" | "bank";
export const CHANNELS: Channel[] = ["cash", "tara_money", "mtn_momo", "orange_money", "bank"];
export type AttendanceStatus = "present" | "late" | "excused" | "absent";
export const ATTENDANCE_STATUSES: AttendanceStatus[] = ["present", "late", "excused", "absent"];

export interface Totals {
  expected: number;
  paid: number;
  remaining: number;
}

export interface Session {
  id: string;
  number: number;
  scheduled_on: string;
  status: SessionStatus;
  opened_at?: string | null;
  collection_closed_at?: string | null;
  closed_at?: string | null;
  rule_set_version?: number | null;
  totals?: Totals | null;
  /** Lot 4 : réception tournante. */
  host_membership_id?: string | null;
  exercise_id?: string | null;
}

export type DueKind = "contribution" | "sanction" | "savings" | "levy" | "entry_fee" | "guarantee" | "loan_principal" | "loan_interest";

export interface Due {
  id: string;
  session_id: string;
  membership_id: string;
  full_name: string;
  fund_id: string;
  fund_code: string;
  fund_name_fr?: string | null;
  fund_name_en?: string | null;
  session_number?: number | null;
  scheduled_on?: string | null;
  /** Lot 4 : date d'échéance (levée, prêt) quand elle ne suit pas une séance. */
  due_on?: string | null;
  guarantee_id?: string | null;
  /**
   * savings : surplus d'un versement, versé en épargne et soldé aussitôt. Lot 4 : levy (cotisation exceptionnelle),
   * entry_fee (droit d'entrée), guarantee (avaliseur appelé), loan_principal et loan_interest (échéancier d'un prêt).
   */
  kind: DueKind;
  /** Nom de tontine concerné (une échéance par nom), ou prêt / levée d'origine (le libellé est dans `reason`). */
  position_id?: string | null;
  loan_id?: string | null;
  levy_id?: string | null;
  reason?: string | null;
  waived_reason?: string | null;
  updated_at?: string | null;
  amount: number;
  paid: number;
  remaining: number;
  status: DueStatus;
}

export interface Attendance {
  membership_id: string;
  full_name: string;
  number?: number | null;
  status: AttendanceStatus | null;
}

export interface SessionFundLine extends Localized {
  fund_id: string;
  code: string;
  expected: number;
  collected: number;
}

export interface Allocation {
  due_id: string;
  fund_code: string;
  amount: number;
}

export interface Payment {
  id: string;
  command_id: string;
  membership_id: string;
  full_name: string;
  amount: number;
  channel: Channel;
  reference?: string | null;
  file_id?: string | null;
  session_id?: string | null;
  status: PaymentStatus;
  recorded_by_name?: string | null;
  validated_by_name?: string | null;
  validated_at?: string | null;
  reject_reason?: string | null;
  note?: string | null;
  created_at: string;
  allocations?: Allocation[];
}

export interface SessionDetail extends Session {
  minutes?: string | null;
  /** Sortie de réception non créée à la clôture (hôte approbateur, bureau incomplet…) : motif, à redemander. */
  hosting_support_skipped?: { code: string; message: string } | null;
  attendance: Attendance[];
  dues: Due[];
  funds: SessionFundLine[];
  cash_collected?: number;
  to_deposit?: number;
  deposited?: number;
}

export interface SessionReport extends SessionDetail {
  payments?: Payment[];
  sanctions?: Due[];
}

export interface PaymentInput {
  command_id: string;
  membership_id: string;
  amount: number;
  channel: Channel;
  reference?: string;
  file_id?: string;
  session_id?: string;
  note?: string;
  /** Échéance précise encaissée (un nom, une levée…) ; sinon le serveur impute de la plus ancienne à la plus récente. */
  due_id?: string;
}

export interface UploadedFile {
  id: string;
  content_type: string;
  size: number;
}

export interface Deposit {
  id: string;
  session_id?: string | null;
  amount: number;
  bank: string;
  deposited_on: string;
  file_id?: string | null;
  reference?: string | null;
  recorded_by_name?: string | null;
  created_at?: string;
}

export interface DepositInput {
  session_id?: string;
  amount: number;
  bank: string;
  deposited_on: string;
  file_id?: string;
  reference?: string;
}

export interface FundBalance extends Localized {
  fund_id: string;
  code: string;
  /** Nature de la caisse (operating, savings, tontine, solidarity…). */
  kind?: string;
  balance: number;
}

export interface Balances {
  funds: FundBalance[];
  total: number;
  cash_on_hand?: number;
  banked?: number;
  /** Versements validés hors espèces (Mobile Money, banque). */
  electronic?: number;
  as_of: string;
}

export interface StatementTotals {
  due: number;
  paid: number;
  remaining: number;
  sanctions: number;
  savings: number;
}

export interface Statement {
  member: Member;
  dues: Due[];
  payments: Payment[];
  totals: StatementTotals;
}

export interface FinancialFundLine extends Localized {
  code: string;
  opening: number;
  inflows: number;
  outflows: number;
  closing: number;
}

export interface FinancialMemberLine {
  membership_id: string;
  full_name: string;
  due: number;
  paid: number;
  remaining: number;
  sanctions: number;
}

export interface FinancialReport {
  period: { from: string; to: string };
  funds: FinancialFundLine[];
  members: FinancialMemberLine[];
  deposits: Deposit[] | number;
  totals: { opening?: number; inflows?: number; outflows?: number; closing?: number; [k: string]: number | undefined };
}

// ---------------------------------------------------------------------------------------------------------------
// Lot 3 : trésorerie, caisses et mouvements (docs/05-tresorerie.md)

export type FundKind = "operating" | "savings" | "solidarity" | "tontine" | "loans" | "fines" | "hosting" | string;
export const FUND_KINDS: FundKind[] = ["operating", "tontine", "savings", "solidarity", "loans", "fines", "hosting"];

export interface FundInput {
  code: string;
  name_fr: string;
  name_en?: string;
  kind: FundKind;
  amount?: number | null;
  min_amount?: number | null;
  mandatory: boolean;
  description?: string;
}

export interface FundPatch {
  name_fr?: string;
  name_en?: string;
  amount?: number | null;
  min_amount?: number | null;
  mandatory?: boolean;
  active?: boolean;
  sort_order?: number;
}

export interface FundDetail {
  fund: Fund;
  balance: number;
  inflows: number;
  outflows: number;
  last_movement_at?: string | null;
}

export type EntrySource = "payment" | "income" | "disbursement" | "deposit" | "reversal" | string;

/** Écriture d'une caisse : montant signé (+ entrée, − sortie) et solde juste après. */
export interface LedgerEntry {
  id: string;
  occurred_at: string;
  kind: string;
  label: string;
  amount: number;
  balance_after?: number | null;
  session?: { id: string; number: number } | null;
  member?: { id: string; full_name: string } | null;
  source?: { type: EntrySource; id: string } | null;
  created_by_name?: string | null;
  /** Relevé du tableau de bord (toutes caisses) : la caisse de l'écriture. */
  fund?: { id: string; name_fr?: string | null; name_en?: string | null; code?: string } | null;
  fund_name_fr?: string | null;
  fund_name_en?: string | null;
}

export interface Ledger {
  items: LedgerEntry[];
  next_cursor: string | null;
  opening?: number | null;
  closing?: number | null;
  inflows?: number | null;
  outflows?: number | null;
  fund?: Fund | null;
}

export type IncomeKind = "loan_interest" | "bank_interest" | "auction" | "donation" | "early_discount" | "other";
export const INCOME_KINDS: IncomeKind[] = ["loan_interest", "bank_interest", "auction", "donation", "other"];

export interface IncomeInput {
  kind: IncomeKind;
  amount: number;
  label: string;
  occurred_on: string;
  session_id?: string;
  membership_id?: string;
  file_id?: string;
}

export interface Income extends IncomeInput {
  id: string;
  fund_id: string;
  created_at?: string;
  entry?: LedgerEntry | null;
}

export type DisbursementKind = "payout" | "aid" | "expense" | "loan" | "refund" | "transfer_out" | "cassation" | "hosting_support" | "withdrawal_refund";
/** Sorties saisies par le formulaire générique : prêts, lots, parts de cassation… ont leur circuit dédié (422 sinon). */
export const DISBURSEMENT_KINDS: DisbursementKind[] = ["aid", "expense", "refund", "transfer_out"];
export type DisbursementStatus = "REQUESTED" | "APPROVED" | "PAID" | "REJECTED" | "CANCELLED";

export interface Disbursement {
  id: string;
  fund_id: string;
  fund_name_fr?: string | null;
  fund_name_en?: string | null;
  kind: DisbursementKind;
  amount: number;
  label: string;
  beneficiary?: { id: string; full_name: string } | null;
  session?: { id: string; number: number } | null;
  status: DisbursementStatus;
  fund_code?: string | null;
  requested_by_name?: string | null;
  /** Identifiant (membre ou compte) du demandeur. */
  requested_by?: string | null;
  /** `as_substitute` : approbation d'un suppléant (règle treasury.substitute_approvers). */
  approvals: { by?: string | null; by_name: string; at: string; as_substitute?: boolean }[];
  /** Adhésion du demandeur (pour savoir s'il est un approbateur habituel). */
  requested_by_membership_id?: string | null;
  auction_amount?: number | null;
  net_amount?: number | null;
  cycle?: number | null;
  paid_by_name?: string | null;
  required_approvals: number;
  paid_at?: string | null;
  file_id?: string | null;
  vote_reference?: string | null;
  reject_reason?: string | null;
  created_at: string;
  entry?: LedgerEntry | null;
}

export interface DisbursementInput {
  fund_id: string;
  kind: DisbursementKind;
  amount: number;
  label: string;
  beneficiary_membership_id?: string;
  session_id?: string;
  file_id?: string;
  vote_reference?: string;
}

export interface SessionLot {
  fund_id: string;
  collected: number;
  theoretical: number;
  lot_mode: "actual" | "theoretical" | string;
  beneficiaries: {
    membership_id: string;
    full_name: string;
    amount: number;
    auction_amount?: number | null;
    disbursement_id?: string | null;
    status?: DisbursementStatus | null;
  }[];
  suggested_amount: number;
  beneficiaries_per_session?: number;
}

export interface RotationLine {
  membership_id: string;
  full_name: string;
  number?: number | null;
  cycle?: number | null;
  shares?: number;
  received: { session_number: number; amount: number; paid_at?: string | null; cycle?: number | null }[];
  has_received: boolean;
}

export interface Dashboard {
  organization: OrganizationRef;
  my_roles: Role[];
  my_permissions: Permission[];
  read_only: boolean;
  next_session: Session | null;
  last_session: Session | null;
  balances: Balances | null;
  my_situation: { due: number; paid: number; remaining: number; sanctions: number; pending: number } | null;
  pending: {
    prepayments: number;
    disbursements_to_approve: number;
    disbursements_to_pay: number;
    lots_to_pay?: number;
    /** Lot 4 : tours proposés en attente d'approbation, avaliseurs à appeler. */
  };
  recent_movements: LedgerEntry[];
  rotation_summary: { received: number; waiting: number } | null;
  /** Lot 4 : résumé par tontine, prêts et levées, quand le serveur les fournit (sinon le site les demande à part). */
  /**
   * Lot 4 : tontines ouvertes ; prêts demandés ou en cours (les siens seulement sans reports.read_all). Absents du
   * tableau de bord recomposé côté client quand la route /org/dashboard manque (lib/dashboard.ts).
   */
  tontines?: { id: string; name: string; stake: number; names: number; turns: number; turns_served: number; turns_waiting: number; cycle: number }[];
  loans?: { count: number; principal: number; pending_approval: number };
  approval_capacity?: ApprovalCapacity;
  my_levies_remaining?: number;
}

export * from "./bami-types";
