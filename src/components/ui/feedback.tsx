import type { LucideIcon } from "lucide-react";
import { AlertCircle, AlertTriangle, CheckCircle2, Inbox, Info, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { IconBubble } from "./icon-bubble";
import { TONE_RING, TONE_SOFT, TONE_SOLID, type Tone } from "./tone";

/** Pastille d'état : fond *-soft, texte *-ink, rayon pilule, 12 px (design/DESIGN.md §6). */
export function Badge({ children, tone = "neutral", dot = false }: { children: ReactNode; tone?: Tone; dot?: boolean }) {
  return (
    <span className={cx("ui-badge inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold", TONE_SOFT[tone], TONE_RING[tone], tone === "neutral" && "text-ink")}>
      {dot && <span className={cx("size-1.5 rounded-full", TONE_SOLID[tone])} aria-hidden />}
      {children}
    </span>
  );
}

/** Alias explicite : la pastille d'état du système de design. */
export const StatusPill = Badge;

const ALERT: Record<"info" | "error" | "success" | "warning", { tone: Tone; icon: LucideIcon }> = {
  info: { tone: "blue", icon: Info },
  error: { tone: "red", icon: AlertCircle },
  success: { tone: "green", icon: CheckCircle2 },
  warning: { tone: "gold", icon: AlertTriangle },
};

export function Alert({ tone = "info", children }: { tone?: "info" | "error" | "success" | "warning"; children: ReactNode }) {
  const a = ALERT[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("ui-alert flex items-start gap-3 rounded-control border px-4 py-3 text-sm", TONE_SOFT[a.tone], TONE_RING[a.tone])}>
      <a.icon className="mt-0.5 size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
      <div className="min-w-0 text-ink/90">{children}</div>
    </div>
  );
}

/** Barre de progression (part payée d'une échéance, etc.). */
export function Progress({ value, tone = "green", label }: { value: number; tone?: Tone; label?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle ring-1 ring-inset ring-line" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} aria-label={label}>
      <div className={cx("h-full rounded-full transition-[width] duration-500", tone === "gold" ? "bg-orange" : TONE_SOLID[tone])} style={{ width: `${v}%` }} />
    </div>
  );
}

/** État vide : bulle d'icône, titre, texte et action facultative. */
export function EmptyState({ icon, title, text, action, tone = "green" }: { icon?: LucideIcon; title: string; text?: ReactNode; action?: ReactNode; tone?: Tone }) {
  return (
    <div className="ui-card flex flex-col items-center rounded-card border border-dashed border-line-strong bg-subtle/60 px-6 py-12 text-center">
      <IconBubble icon={icon ?? Inbox} tone={tone} size="lg" round />
      <p className="mt-4 font-display text-[17px] font-bold text-ink">{title}</p>
      {text && <p className="mt-1.5 max-w-md text-[15px] text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2.5 py-10 text-muted" role="status">
      <Loader2 className="size-5 animate-spin text-green" aria-hidden />
      <span>{label}</span>
    </div>
  );
}
