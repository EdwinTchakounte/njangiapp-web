/**
 * Calculs d'aperçu du lot 4 (fonctions pures, testées dans tests/unit/bami.test.ts). Ils servent à montrer au bureau
 * ce qui va se passer AVANT de valider : le serveur refait toujours le calcul et fait foi.
 */
import type { Award, AwardRow, InterestMode, Installment, TontineSettings } from "@/lib/api/bami-types";
import type { Due, DueKind } from "@/lib/api/types";
import { dueFundName, type Locale } from "@/lib/format";

/** Échéances que l'on encaisse en séance (hors amendes, listées à part, et hors épargne de surplus, déjà soldée). */
export const COLLECTED_KINDS: DueKind[] = ["contribution", "levy", "entry_fee", "guarantee", "loan_principal", "loan_interest"];

/**
 * Libellé d'une échéance sur une ligne d'encaissement : caisse (une tontine a sa caisse, à son nom), ou motif de la
 * levée, du droit d'entrée, du prêt ou de l'appel d'avaliseur.
 */
export function dueLabel(d: Pick<Due, "kind" | "fund_code" | "fund_name_fr" | "fund_name_en" | "reason">, locale: Locale, kinds: Record<DueKind, string>): string {
  // La caisse d'une tontine porte son nom (« Tontine 10 000 ») ; levées, droit d'entrée, prêts et avaliseur ont leur motif.
  if (d.kind === "levy" || d.kind === "entry_fee" || d.kind === "guarantee" || d.kind === "loan_principal" || d.kind === "loan_interest") return d.reason || kinds[d.kind];
  return dueFundName(d, locale);
}

/**
 * Échéancier d'un prêt, calculé comme le serveur (njangi-backend, loans.installments) : intérêt simple
 * `principal × taux mensuel × mois` (500 points de base = 5 %).
 * - per_installment : une échéance par mois, capital et intérêt répartis à parts égales (l'arrondi va à la dernière) ;
 * - at_maturity : une seule échéance au terme, capital et intérêt ;
 * - upfront : une seule échéance de capital au terme ; l'intérêt est retenu à la remise (le membre reçoit capital − intérêt).
 */
export function loanSchedule(principal: number, rateBp: number, months: number, mode: InterestMode) {
  const n = Math.max(1, Math.floor(months));
  const p = Math.max(0, Math.round(principal));
  const totalInterest = Math.round((p * rateBp * n) / 10_000);
  const split = (total: number) => {
    const base = Math.floor(total / n);
    return Array.from({ length: n }, (_, k) => (k === n - 1 ? total - base * (n - 1) : base));
  };
  const installments: Installment[] =
    mode === "per_installment"
      ? split(p).map((cap, k) => ({ index: k + 1, principal: cap, interest: split(totalInterest)[k] }))
      : [{ index: 1, principal: p, interest: mode === "at_maturity" ? totalInterest : 0 }];
  const handedOver = mode === "upfront" ? p - totalInterest : p;
  const toRepay = installments.reduce((a, x) => a + x.principal + x.interest, 0);
  return { installments, totalInterest, handedOver, toRepay };
}

/** Plafond d'un prêt : multiple de l'épargne du membre, moins ce qu'il doit encore sur ses prêts en cours. */
export function loanCap(savings: number, multiple: number, outstanding = 0): number {
  return Math.max(0, Math.round(savings * multiple) - Math.max(0, outstanding));
}

/** Un avaliseur est-il exigé pour ce prêt ? */
export function loanNeedsGuarantor(principal: number, savings: number, guarantorAboveSavings: boolean): boolean {
  return guarantorAboveSavings && principal > savings;
}

/**
 * Net du lot remis au bénéficiaire : brut − enchère − retenue dégressive. La retenue vaut
 * `brut × taux (points de base) × tours restants après celui-ci`.
 */
export function lotNet(gross: number, opts: { auction?: number; discountBp?: number; remainingTurns?: number } = {}) {
  const g = Math.max(0, Math.round(gross));
  const auction = Math.max(0, Math.round(opts.auction ?? 0));
  const remaining = Math.max(0, opts.remainingTurns ?? 0);
  const discount = Math.round((g * (opts.discountBp ?? 0) * remaining) / 10_000);
  return { gross: g, auction, discount, net: Math.max(0, g - auction - discount) };
}

/** Plus petite offre recevable : la mise à prix, ou la meilleure offre plus l'incrément. */
export function nextMinimumBid(best: number | null | undefined, minBid: number, increment: number): number {
  return best === null || best === undefined ? Math.max(0, minBid) : best + Math.max(1, increment);
}

/** Avaliseur exigé pour le tour d'indice `turnIndex` (0 = premier tour) sur `totalTurns` ? */
export function guarantorRequired(rule: TontineSettings["guarantor"], turnIndex: number, totalTurns: number): boolean {
  if (rule === "always") return true;
  if (rule === "before_half") return turnIndex < Math.ceil(totalTurns / 2);
  return false;
}

/** Nombre de tours d'un cycle : somme des poids des noms actifs (un demi-nom compte 0,5). */
export function turnsTotal(positions: { weight: number; status?: string }[]): number {
  return positions.filter((p) => !p.status || p.status === "ACTIVE").reduce((a, p) => a + p.weight, 0);
}

/**
 * Contrôle d'équilibre de la cassation : pour chaque membre, net = épargne + part des intérêts − dettes retenues
 * (la part des dettes qui dépasse sa part est reportée sur l'exercice suivant).
 */
export function cassationBalanced(lines: { savings: number; interest_share: number; retained: number; net: number }[]): boolean {
  const left = lines.reduce((a, l) => a + l.net, 0);
  const right = lines.reduce((a, l) => a + l.savings + l.interest_share - l.retained, 0);
  return Math.abs(left - right) <= lines.length; // tolérance d'arrondi : 1 franc par ligne
}

/** Tours pour l'affichage : le serveur renvoie un tour par nom ; deux demi-noms liés par pair_key forment un tour. */
export function groupAwards(rows: AwardRow[]): Award[] {
  const out: Award[] = [];
  const byPair = new Map<string, Award>();
  for (const r of rows) {
    const pos = { position_id: r.position_id, label: r.label, full_name: r.full_name, weight: r.weight };
    const prev = r.pair_key ? byPair.get(r.pair_key) : undefined;
    if (prev) {
      prev.positions.push(pos);
      prev.gross += r.gross;
      prev.auction_amount += r.auction_amount;
      prev.discount += r.discount;
      prev.net += r.net;
      continue;
    }
    const a: Award = { id: r.id, session_number: r.session_number, positions: [pos], gross: r.gross, auction_amount: r.auction_amount, discount: r.discount, net: r.net, guarantor: r.guarantor, status: r.status };
    out.push(a);
    if (r.pair_key) byPair.set(r.pair_key, a);
  }
  return out;
}

/** Échéancier réel d'un prêt : ses échéances (capital, intérêt) regroupées par date d'échéance. */
export function loanInstallments(dues: Pick<Due, "kind" | "amount" | "paid" | "due_on" | "scheduled_on" | "session_number">[]): Installment[] {
  const byDate = new Map<string, Installment>();
  for (const d of [...dues].sort((x, y) => (x.due_on ?? x.scheduled_on ?? "").localeCompare(y.due_on ?? y.scheduled_on ?? ""))) {
    const key = d.due_on ?? d.scheduled_on ?? "";
    const row = byDate.get(key) ?? { index: byDate.size + 1, due_on: key || null, session_number: d.session_number ?? null, principal: 0, interest: 0, paid: 0 };
    if (d.kind === "loan_interest") row.interest += d.amount;
    else row.principal += d.amount;
    row.paid = (row.paid ?? 0) + d.paid;
    byDate.set(key, row);
  }
  return [...byDate.values()];
}

/** Taux en points de base → texte « 5 % » / « 2,5 % ». */
export function bpToPercent(bp: number, locale: "fr" | "en"): string {
  const v = bp / 100;
  return `${v.toLocaleString(locale === "fr" ? "fr-FR" : "en-GB", { maximumFractionDigits: 2 })} %`;
}

/**
 * Demande de nouveau tirage encore en attente dans le journal, pour l'ordre (`sessionId` absent) ou le sort d'une
 * séance : la dernière `redraw_request` qu'aucune ligne ultérieure du même périmètre (tirage, annulation) n'a soldée,
 * et de moins de 48 h.
 */
export function pendingRedraw<T extends { kind: string; session_id: string | null; created_at: string }>(log: T[], sessionId: string | null = null, now = Date.now()): T | null {
  const scoped = log.filter((x) => (x.session_id ?? null) === sessionId);
  const last = scoped[scoped.length - 1];
  // Une demande expire après 48 h (comme côté serveur).
  return last && last.kind === "redraw_request" && now - new Date(last.created_at).getTime() < 48 * 3600_000 ? last : null;
}
