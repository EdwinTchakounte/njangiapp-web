/**
 * Types du lot 4 (docs/06-tontines-bamileke.md, §10 « Écarts » pour le format réel) : exercice, tontines multiples et
 * noms, enchère, avaliseurs, prêts, secours et levées, cassation. Ils suivent les réponses du serveur telles quelles.
 */

/** Référence courte à un membre, telle que le serveur l'imbrique (avaliseur, bénéficiaire). */
export interface MemberRef {
  id: string;
  full_name: string | null;
}

export type ExerciseStatus = "OPEN" | "CLOSING" | "CLOSED";

export interface Exercise {
  id: string;
  number: number;
  label: string;
  starts_on: string;
  ends_on: string;
  status: ExerciseStatus;
  closed_at?: string | null;
}

export type TontineOrder = "initial_draw" | "draw_each_session" | "auction" | "registration" | "bureau_choice";
export const TONTINE_ORDERS: TontineOrder[] = ["initial_draw", "draw_each_session", "auction", "registration", "bureau_choice"];
export type AuctionProceeds = "interest_fund" | "redistributed" | "beneficiaries_pool";
export const AUCTION_PROCEEDS: AuctionProceeds[] = ["interest_fund", "redistributed", "beneficiaries_pool"];
export type GuarantorRule = "none" | "before_half" | "always";
export const GUARANTOR_RULES: GuarantorRule[] = ["none", "before_half", "always"];
/** Qui rembourse un nom retiré avant d'avoir bouffé : chaque réunion choisit, tontine par tontine. */
export type WithdrawalRefund = "next_collection" | "beneficiaries" | "operating_fund" | "bureau";
export const WITHDRAWAL_REFUNDS: WithdrawalRefund[] = ["next_collection", "beneficiaries", "operating_fund", "bureau"];

export interface TontineSettings {
  order: TontineOrder;
  beneficiaries_per_session: number;
  lot_mode: "actual" | "theoretical";
  auction: { enabled: boolean; min_bid: number; increment: number; proceeds: AuctionProceeds };
  /** Intérêt dégressif : points de base retenus par tour restant (0 = désactivé). */
  early_discount_bp_per_remaining_turn: number;
  guarantor: GuarantorRule;
  guarantor_must_not_have_eaten: boolean;
  half_names: boolean;
  withdrawal_refund?: WithdrawalRefund;
  /** Chaque nouvel adhérent reçoit un nom (tontine créée avec la réunion). */
  auto_enroll?: boolean;
}

/** Valeurs par défaut d'une nouvelle tontine (le serveur les applique aussi). */
export const DEFAULT_TONTINE_SETTINGS: TontineSettings = {
  order: "initial_draw",
  beneficiaries_per_session: 1,
  lot_mode: "actual",
  auction: { enabled: false, min_bid: 0, increment: 500, proceeds: "interest_fund" },
  early_discount_bp_per_remaining_turn: 0,
  guarantor: "none",
  guarantor_must_not_have_eaten: false,
  half_names: false,
  withdrawal_refund: "next_collection",
};

export interface Tontine {
  id: string;
  exercise_id: string;
  name: string;
  fund_id: string;
  stake: number;
  status: "OPEN" | "CLOSED";
  settings: TontineSettings;
  /** Noms actifs, tours du cycle (un demi-nom compte 0,5), tours servis et en attente. */
  names: number;
  turns: number;
  turns_served: number;
  turns_waiting: number;
  balance: number | null;
  cycle?: number;
  drawn?: boolean;
  drawn_at?: string | null;
}

/**
 * Création : `{names: N, half: true}` donne N noms entiers PLUS un demi-nom ; un membre qui n'a qu'un demi-nom
 * s'écrit `{names: 0, half: true}`.
 */
export interface TontineInput {
  name: string;
  stake: number;
  settings?: Partial<TontineSettings>;
  members?: { membership_id: string; names: number; half: boolean }[];
}

export type PositionStatus = "ACTIVE" | "CEDED" | "WITHDRAWN";

export interface TontinePosition {
  id: string;
  tontine_id: string;
  membership_id: string;
  full_name: string | null;
  number: number;
  label: string;
  /** 1 nom entier, 0,5 demi-nom. */
  weight: number;
  status: PositionStatus;
  draw_rank: number | null;
  joined_on: string;
  has_eaten: boolean;
  origin_position_id?: string;
  ceded_to_position_id?: string | null;
}

export type AwardStatus = "PROPOSED" | "APPROVED" | "PAID" | "CANCELLED";

/** Un tour tel que le serveur le renvoie : un par nom (deux demi-noms liés par pair_key). */
export interface AwardRow {
  id: string;
  tontine_id: string;
  session_id: string;
  session_number: number | null;
  position_id: string;
  label: string;
  membership_id: string;
  full_name: string | null;
  weight: number;
  pair_key: string | null;
  cycle: number;
  gross: number;
  auction_amount: number;
  discount: number;
  net: number;
  guarantor: MemberRef | null;
  disbursement_id: string | null;
  status: AwardStatus;
  created_at: string;
}

/** Un tour pour l'affichage : un nom entier, ou deux demi-noms regroupés (src/lib/bami.ts, groupAwards). */
export interface Award {
  id: string;
  session_number: number | null;
  positions: { position_id: string; label: string; full_name: string | null; weight: number }[];
  gross: number;
  auction_amount: number;
  discount: number;
  net: number;
  guarantor: MemberRef | null;
  status: AwardStatus;
}

export interface RotationRow extends TontinePosition {
  received: AwardRow[];
  pending: AwardRow[];
  guarantor: (MemberRef & { status: GuaranteeStatus }) | null;
}

export interface TontineRotation {
  tontine: Tontine;
  cycle: number;
  turns: number;
  turns_served: number;
  /** Noms qui attendent, dans l'ordre de passage. */
  order: string[];
  items: RotationRow[];
}

export interface TontineLot {
  tontine_id: string;
  tontine_name: string;
  fund_id: string;
  collected: number;
  theoretical: number;
  lot_mode: "actual" | "theoretical";
  beneficiaries_per_session: number;
  turns_remaining_at_session: number;
  /** Lot d'un tour : base (collectée ou théorique) ÷ bénéficiaires par séance. */
  per_turn: number;
  suggested_amount: number;
  suggested_discount: number;
  cycle: number;
  eligible: TontinePosition[];
  next_in_order: TontinePosition | null;
  awards: AwardRow[];
}

export interface Bid {
  id: string;
  position_id: string;
  label: string;
  membership_id: string;
  amount: number;
  /** Offre au-delà du lot adjugeable (enregistrée avant le plafond) : ignorée pour l'adjudication. */
  above_lot?: boolean;
  created_at: string;
}

export interface Auction {
  tontine_id: string;
  session_id: string;
  status: "open" | "closed";
  enabled: boolean;
  min_bid: number;
  increment: number;
  proceeds: AuctionProceeds;
  bids: Bid[];
  best: { position_id: string; label: string; amount: number } | null;
  next_minimum: number;
  /** Offre maximale d'un nom entier, et d'un demi-nom (sa part du lot). */
  maximum: number;
  maximum_half: number;
  /** Le sort a désigné le bénéficiaire de la séance (aucune offre) : plus d'offre possible. */
  drawn?: boolean;
  /** Une relance du sort est demandée et attend une seconde personne. */
  pending_redraw?: boolean;
  eligible: TontinePosition[];
}

/** Journal des tirages : `order` (tirage fait) ou `redraw_request` (nouveau tirage demandé, à confirmer). */
export interface TontineDrawLog {
  id: string;
  kind: "order" | "redraw_request" | string;
  session_id: string | null;
  seed: string | null;
  result: string[] | null;
  reason: string | null;
  requested_by: string | null;
  confirmed_by: string | null;
  created_at: string;
}

export interface AuctionResult {
  pending_second_approval?: boolean;
  fallback: boolean;
  winning_bid: number;
  awards: AwardRow[];
}

/** PENDING : l'avaliseur n'a pas encore répondu ; DECLINED : il a refusé ; ACTIVE : il s'est engagé. */
export type GuaranteeStatus = "PENDING" | "DECLINED" | "ACTIVE" | "CALLED" | "RELEASED";

export interface Guarantee {
  id: string;
  award_id: string | null;
  loan_id: string | null;
  guarantor: MemberRef;
  beneficiary: MemberRef;
  beneficiary_position_id: string | null;
  status: GuaranteeStatus;
  amount_called: number | null;
  called_at: string | null;
  released_at: string | null;
  created_at: string;
  responded_at?: string | null;
  /** Appel demandé par un premier membre du bureau (compte), en attente de la confirmation d'un second. */
  call_requested_by?: string | null;
  call_requested_at?: string | null;
}

/** Réponse de l'appel : sans `pending_second_approval`, l'appel est confirmé et les échéances sont créées. */
export interface GuaranteeCallResult {
  called: number;
  dues: number;
  pending_second_approval?: boolean;
  amount?: number;
}

export type LoanStatus = "REQUESTED" | "APPROVED" | "DISBURSED" | "REPAID" | "DEFAULTED" | "REJECTED";
export type InterestMode = "upfront" | "at_maturity" | "per_installment";
export const INTEREST_MODES: InterestMode[] = ["upfront", "at_maturity", "per_installment"];

/** Ligne d'échéancier pour l'affichage (aperçu calculé, ou échéances réelles regroupées par date). */
export interface Installment {
  index: number;
  due_on?: string | null;
  session_number?: number | null;
  principal: number;
  interest: number;
  paid?: number;
}

export interface Loan {
  id: string;
  membership_id: string;
  full_name: string | null;
  fund_id: string;
  principal: number;
  rate_bp: number;
  interest_mode: InterestMode;
  months: number;
  interest_total: number;
  net_paid_out: number;
  guarantor: MemberRef | null;
  disbursement_id: string | null;
  status: LoanStatus;
  purpose: string | null;
  disbursed_at: string | null;
  repaid_at: string | null;
  due: number;
  paid: number;
  remaining: number;
  created_at: string;
  /** Échéances du prêt (une par nature et par date), dans la fiche seulement. */
  schedule?: import("./types").Due[];
}

/** Le mode d'intérêt est celui des règles de la réunion : le serveur ne l'accepte pas dans la demande. */
export interface LoanInput {
  membership_id: string;
  principal: number;
  months: number;
  guarantor_membership_id?: string;
  purpose?: string;
  vote_reference?: string;
}

export interface LoanEligibility {
  membership_id: string;
  enabled: boolean;
  savings: number;
  outstanding: number;
  ceiling: number;
  multiple: number;
  max_months: number;
  monthly_rate_bp: number;
  interest_mode: InterestMode;
  /** Au-delà de ce montant, un avaliseur est exigé ; null : jamais. */
  guarantor_required_above: number | null;
}

export interface SolidarityEventType {
  code: string;
  label_fr: string;
  label_en?: string | null;
  aid: number;
  levy_per_member: number;
}

export interface SolidarityEvent {
  id: string;
  membership_id: string;
  full_name: string | null;
  event_code: string;
  label: string;
  occurred_on: string;
  note: string | null;
  file_id: string | null;
  /** Note et pièce réservées au bureau et au membre concerné. */
  details_hidden?: boolean;
  aid_amount: number;
  disbursement_id: string | null;
  levy_id: string | null;
  created_at: string;
}

export interface Levy {
  id: string;
  label: string;
  fund_id: string;
  fund_name_fr?: string | null;
  amount_per_member: number;
  session_id: string | null;
  due_on: string | null;
  event_id: string | null;
  /** PENDING : en attente d'un approbateur du bureau (aucune échéance encore) ; REJECTED : refusée avec motif. */
  status: "PENDING" | "APPROVED" | "REJECTED";
  /** Membres visés (connu dès la création) ; `members` ne compte les échéances qu'après approbation. */
  targeted_members: number;
  requested_by_membership_id?: string | null;
  reject_reason?: string | null;
  approved_at?: string | null;
  members: number;
  expected: number;
  paid: number;
  created_at: string;
}

export interface LevyInput {
  command_id: string;
  label: string;
  fund_id: string;
  amount_per_member: number;
  session_id?: string;
  membership_ids?: string[];
}

export interface CassationLine {
  membership_id: string;
  full_name: string;
  number: number | null;
  savings: number;
  weighted_savings: number;
  interest_share: number;
  /** Dettes du membre ; `retained` en est la part retenue sur sa part, `carried_over` le reste reporté. */
  debts: number;
  retained: number;
  net: number;
  carried_over: number;
}

export interface CassationPreview {
  exercise: Pick<Exercise, "id" | "number" | "label" | "status" | "starts_on" | "ends_on">;
  sessions: number;
  interest_total: number;
  members: CassationLine[];
  totals: { savings: number; interest_share: number; debts: number; retained: number; net: number; carried_over: number };
  balanced: boolean;
  liquidity: number;
  /** Dettes envers l'épargne retenues sur les parts : compensées sans sortie d'argent. */
  internal_offsets?: number;
  liquidity_shortfall: number;
  /** Noms des tontines de l'exercice encore ouvertes. */
  open_tontines: string[];
  /** Sorties en cours sur l'épargne ou les intérêts : à payer, rejeter ou annuler avant le lancement. */
  pending_disbursements?: { id: string; kind: string; amount: number; status: string; label: string }[];
}

/** Approbation collective des parts : celles que l'approbateur ne peut pas approuver, avec la raison (code d'erreur). */
export interface CassationApproval {
  approved: number;
  skipped: { id: string; beneficiary_membership_id: string; reason: string; message: string }[];
}

export interface DirectoryMember {
  id: string;
  number: number | null;
  full_name: string;
}

/** Réponse d'un retrait de nom : montant à rendre, option de la tontine, parts dues par les bénéficiaires déjà servis. */
export interface WithdrawResult {
  refund: number;
  mode: WithdrawalRefund;
  debts: { membership_id: string; amount: number; session_number: number }[];
  refund_disbursement_id: string | null;
}
