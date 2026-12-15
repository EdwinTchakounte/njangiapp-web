/**
 * Mise en forme des montants et des états d'échéance (fonctions pures, testées dans tests/unit/format.test.ts).
 * Montants : entiers FCFA, séparateur de milliers par une espace insécable en français (« 5 000 FCFA »). Intl produit
 * une espace fine (U+202F), absente de certaines graisses de la police : elle est remplacée par U+00A0.
 */
import type { DueStatus, SessionStatus } from "@/lib/api/types";

export type Locale = "fr" | "en";

const NF: Record<Locale, Intl.NumberFormat> = {
  fr: new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }),
  en: new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }),
};

/** « 5 000 » (fr) ou « 5,000 » (en) ; tiret pour une valeur absente. */
export function formatNumber(n: number | null | undefined, locale: Locale): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return NF[locale].format(Math.round(n)).replace(/\u202f/g, "\u00a0");
}

/** « 5 000 FCFA » ; avec sign=true : « +5 000 FCFA » ou « −1 000 FCFA » (vrai signe moins). */
export function formatAmount(n: number | null | undefined, locale: Locale, opts: { sign?: boolean; currency?: boolean } = {}): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const abs = formatNumber(Math.abs(n), locale);
  const sign = n < 0 ? "−" : opts.sign && n > 0 ? "+" : "";
  return `${sign}${abs}${opts.currency === false ? "" : "\u00a0FCFA"}`;
}

/** Part payée d'une échéance, entre 0 et 100 (arrondie à l'entier inférieur, 100 seulement si soldée). */
export function paidPercent(paid: number, amount: number): number {
  if (amount <= 0) return paid > 0 ? 100 : 0;
  if (paid >= amount) return 100;
  return Math.max(0, Math.floor((paid / amount) * 100));
}

export type Tone = "neutral" | "green" | "orange" | "red" | "gold" | "blue";

/** Couleur d'un badge d'échéance. */
export function dueTone(status: DueStatus): Tone {
  switch (status) {
    case "PAID":
      return "green";
    case "PARTIAL":
      return "gold";
    case "LATE":
      return "orange";
    case "DEFAULTED":
      return "red";
    case "WAIVED":
      return "blue";
    default:
      return "neutral";
  }
}

export function sessionTone(status: SessionStatus): Tone {
  switch (status) {
    case "OPEN":
      return "green";
    case "COLLECTION_CLOSED":
      return "gold";
    case "CLOSED":
      return "blue";
    case "CANCELLED":
      return "red";
    default:
      return "neutral";
  }
}

/** Somme d'une liste de montants (entiers). */
export function sum<T>(items: T[], pick: (x: T) => number | null | undefined): number {
  return items.reduce((acc, x) => acc + (pick(x) ?? 0), 0);
}

/** Date ISO (aaaa-mm-jj) du jour, dans le fuseau du navigateur. */
export function todayIso(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Premier jour du mois d'une date, au format ISO. */
export function monthStartIso(d = new Date()): string {
  return todayIso(new Date(d.getFullYear(), d.getMonth(), 1));
}

/** Identifiant de commande UUID v7 (idempotence des versements) : horodatage en millisecondes puis aléatoire. */
export function uuidv7(now = Date.now(), random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  const b = random(16);
  const ts = BigInt(now);
  for (let i = 0; i < 6; i++) b[i] = Number((ts >> BigInt(8 * (5 - i))) & BigInt(0xff));
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Volume de stockage lisible : « 200 Mo », « 5 Go » (en : « 200 MB », « 5 GB »). */
export function formatStorage(mb: number, locale: Locale): string {
  const [m, g] = locale === "en" ? ["MB", "GB"] : ["Mo", "Go"];
  if (mb >= 1024) {
    const gb = mb / 1024;
    return `${Number.isInteger(gb) ? formatNumber(gb, locale) : gb.toLocaleString(locale === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 1 })} ${g}`;
  }
  return `${formatNumber(mb, locale)} ${m}`;
}

/**
 * État d'ensemble des échéances d'un membre à une séance : soldé si tout est payé ou levé, sinon le plus grave
 * (défaut, retard), sinon partiel dès qu'un montant est payé, sinon attendu.
 */
export function aggregateStatus(dues: { status: DueStatus; paid: number }[]): DueStatus {
  if (dues.length === 0) return "EXPECTED";
  if (dues.every((d) => d.status === "PAID" || d.status === "WAIVED")) return dues.every((d) => d.status === "WAIVED") ? "WAIVED" : "PAID";
  if (dues.some((d) => d.status === "DEFAULTED")) return "DEFAULTED";
  if (dues.some((d) => d.status === "LATE")) return "LATE";
  if (dues.some((d) => d.paid > 0)) return "PARTIAL";
  return "EXPECTED";
}

/** Regroupe des éléments par clé, en gardant l'ordre de première apparition. */
export function groupBy<T>(items: T[], key: (x: T) => string): [string, T[]][] {
  const map = new Map<string, T[]>();
  for (const x of items) {
    const k = key(x);
    const list = map.get(k);
    if (list) list.push(x);
    else map.set(k, [x]);
  }
  return [...map.entries()];
}

/** Nom de la caisse d'une échéance dans la langue de l'interface, sinon son code mis en forme. */
export function dueFundName(d: { fund_code: string; fund_name_fr?: string | null; fund_name_en?: string | null }, locale: Locale): string {
  const name = locale === "en" ? d.fund_name_en ?? d.fund_name_fr : d.fund_name_fr ?? d.fund_name_en;
  if (name) return name;
  const c = d.fund_code ?? "";
  return c ? c.charAt(0).toUpperCase() + c.slice(1).replace(/[-_]/g, " ") : "—";
}

/** Jours entre aujourd'hui et une date (aaaa-mm-jj ou ISO) : 0 aujourd'hui, 1 demain, négatif si passée. */
export function daysUntil(date: string, now = new Date()): number {
  const d = new Date(date.length === 10 ? `${date}T00:00:00` : date);
  const a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const b = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((b - a) / 86_400_000);
}

/** Montant saisi (« 5 000 », « 5000 FCFA ») en entier FCFA, ou null si vide ou invalide. */
export function parseAmount(raw: string): number | null {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return null;
  const n = Number.parseInt(digits, 10);
  return Number.isFinite(n) ? n : null;
}
