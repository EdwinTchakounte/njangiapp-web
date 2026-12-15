"use client";

import { useMemo, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useErrorText, useI18n } from "@/i18n/provider";
import { ApiError } from "@/lib/api/errors";
import { CHANNELS, type RulesVersion } from "@/lib/api/types";
import { todayIso } from "@/lib/format";
import { Alert, Button, Card, Field, Input, Select, cx } from "@/components/ui";
import { useActiveOrg } from "./org-context";
import { BamiRuleSections } from "./bami/rules-sections";

type Json = Record<string, unknown>;
type PenaltyRule = { enabled: boolean; kind: "fixed" | "percent"; value: number; cap: number | null };

const PENALTIES = ["late_arrival", "unexcused_absence", "excused_absence", "unpaid_at_close", "default_after_grace"] as const;
const FREQUENCIES = ["weekly", "biweekly", "monthly_date", "monthly_weekday"] as const;
const ALLOCATION = ["sanctions", "mandatory_funds", "tontine", "savings"] as const;

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/** « 15:00:00 » ou « 15:00 » → « 15:00 » (champ time). */
function hhmm(v: unknown): string {
  return typeof v === "string" ? v.slice(0, 5) : "";
}

function Check({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex min-h-11 items-center gap-3 rounded-control px-1 hover:bg-subtle">
      <input id={id} type="checkbox" className="size-5 accent-[var(--color-green)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="text-sm font-semibold">{label}</span>
    </label>
  );
}

/**
 * Nouvelle version des règles : calendrier, cotisations et versements, pénalités. Les autres sections sont reprises
 * telles quelles de la version en vigueur. Le serveur valide le document entier (422 rules_invalid avec le détail).
 */
export function RulesEditor({ current, onSaved, onCancel }: { current: RulesVersion; onSaved: (v: RulesVersion) => void; onCancel: () => void }) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const [data, setData] = useState<Json>(() => clone(current.data));
  const [effective, setEffective] = useState(todayIso());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<string[]>([]);
  const cal = (data.calendar ?? {}) as Json;
  const con = (data.contributions ?? {}) as Json;
  const pen = (data.penalties ?? {}) as Json;
  const set = (section: string, key: string, value: unknown) => setData((d) => ({ ...d, [section]: { ...((d[section] ?? {}) as Json), [key]: value } }));
  const weekdays = t.rules.weekdays;
  const order = useMemo(() => ((con.allocation_order as string[]) ?? [...ALLOCATION]).filter((x) => (ALLOCATION as readonly string[]).includes(x)), [con.allocation_order]);
  const channels = (con.prepayment_channels as string[]) ?? [];

  const move = (i: number, delta: number) => {
    const next = [...order];
    const j = i + delta;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    set("contributions", "allocation_order", next);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setDetails([]);
    try {
      const v = await api.createRules({ effective_from: effective, data });
      onSaved(v);
    } catch (err) {
      setError(errorText(err));
      if (err instanceof ApiError && Array.isArray(err.errors)) {
        setDetails((err.errors as { loc?: string; msg?: string }[]).map((x) => `${x.loc ?? ""} : ${x.msg ?? ""}`));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Card>
        <h2 className="font-display text-lg font-bold text-ink">{t.rulesEditor.edit}</h2>
        <p className="mt-1 text-sm text-muted">{t.rulesEditor.lead}</p>
        <div className="mt-4 max-w-xs">
          <Field label={t.rulesEditor.effectiveFrom} htmlFor="rules-effective">
            <Input id="rules-effective" type="date" min={todayIso()} value={effective} onChange={(e) => setEffective(e.target.value)} required />
          </Field>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-display text-base font-bold">{t.rules.sections.calendar}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.rules.keys.frequency} htmlFor="r-freq">
              <Select id="r-freq" value={String(cal.frequency ?? "weekly")} onChange={(e) => set("calendar", "frequency", e.target.value)}>
                {FREQUENCIES.map((f) => (
                  <option key={f} value={f}>
                    {t.rules.values[f] ?? f}
                  </option>
                ))}
              </Select>
            </Field>
            {cal.frequency !== "monthly_date" && (
              <Field label={t.rules.keys.weekday} htmlFor="r-wd">
                <Select id="r-wd" value={String(cal.weekday ?? 6)} onChange={(e) => set("calendar", "weekday", Number(e.target.value))}>
                  {weekdays.map((w, i) => (
                    <option key={w} value={i}>
                      {w}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            {cal.frequency === "monthly_date" && (
              <Field label={t.rules.keys.month_day} htmlFor="r-md">
                <Input id="r-md" type="number" min={1} max={28} value={String(cal.month_day ?? 1)} onChange={(e) => set("calendar", "month_day", Number(e.target.value))} />
              </Field>
            )}
            {cal.frequency === "monthly_weekday" && (
              <Field label={t.rules.keys.week_of_month} htmlFor="r-wm">
                <Input id="r-wm" type="number" min={1} max={5} value={String(cal.week_of_month ?? 1)} onChange={(e) => set("calendar", "week_of_month", Number(e.target.value))} />
              </Field>
            )}
            <Field label={t.rules.keys.start_time} htmlFor="r-start">
              <Input id="r-start" type="time" value={hhmm(cal.start_time)} onChange={(e) => set("calendar", "start_time", `${e.target.value}:00`)} />
            </Field>
            <Field label={t.rules.keys.late_after} htmlFor="r-late">
              <Input id="r-late" type="time" value={hhmm(cal.late_after)} onChange={(e) => set("calendar", "late_after", `${e.target.value}:00`)} />
            </Field>
          </div>
        </Card>

        <Card>
          <h3 className="mb-3 font-display text-base font-bold">{t.rules.sections.contributions}</h3>
          <Check id="r-partial" label={t.rules.keys.allow_partial} checked={con.allow_partial !== false} onChange={(v) => set("contributions", "allow_partial", v)} />
          <Check id="r-prepay" label={t.rules.keys.allow_prepayment} checked={con.allow_prepayment !== false} onChange={(v) => set("contributions", "allow_prepayment", v)} />
          <Check id="r-proof" label={t.rules.keys.prepayment_proof_required} checked={con.prepayment_proof_required !== false} onChange={(v) => set("contributions", "prepayment_proof_required", v)} />
          <fieldset className="mt-3">
            <legend className="text-sm font-semibold text-muted">{t.rules.keys.prepayment_channels}</legend>
            <div className="mt-1 grid grid-cols-2 gap-x-2">
              {CHANNELS.map((c) => (
                <Check
                  key={c}
                  id={`r-ch-${c}`}
                  label={t.payments.channels[c]}
                  checked={channels.includes(c)}
                  onChange={(v) => set("contributions", "prepayment_channels", v ? [...channels, c] : channels.filter((x) => x !== c))}
                />
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-3">
            <legend className="text-sm font-semibold text-muted">{t.rules.keys.allocation_order}</legend>
            <ol className="mt-2 space-y-1.5">
              {order.map((x, i) => (
                <li key={x} className="flex items-center justify-between gap-2 rounded-control border border-line bg-subtle px-3 py-1.5">
                  <span className="text-sm font-semibold">
                    {i + 1}. {t.rules.values[x] ?? x}
                  </span>
                  <span className="flex">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`${t.rules.values[x] ?? x} ↑`} className="inline-flex size-11 items-center justify-center rounded-full hover:bg-white disabled:opacity-30">
                      <ArrowUp className="size-4" aria-hidden />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label={`${t.rules.values[x] ?? x} ↓`} className="inline-flex size-11 items-center justify-center rounded-full hover:bg-white disabled:opacity-30">
                      <ArrowDown className="size-4" aria-hidden />
                    </button>
                  </span>
                </li>
              ))}
            </ol>
          </fieldset>
        </Card>

        <Card className="lg:col-span-2">
          <h3 className="mb-3 font-display text-base font-bold">{t.rules.sections.penalties}</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {PENALTIES.map((key) => {
              const p = (pen[key] ?? { enabled: false, kind: "fixed", value: 0, cap: null }) as PenaltyRule;
              const update = (patch: Partial<PenaltyRule>) => set("penalties", key, { ...p, ...patch });
              return (
                <fieldset key={key} className={cx("rounded-control border border-line p-3", !p.enabled && "bg-subtle")}>
                  <legend className="sr-only">{t.rules.keys[key]}</legend>
                  <Check id={`p-${key}`} label={t.rules.keys[key] ?? key} checked={p.enabled} onChange={(v) => update({ enabled: v })} />
                  {p.enabled && (
                    <div className="mt-2 grid gap-3 sm:grid-cols-3">
                      <Field label={t.rulesEditor.kind} htmlFor={`p-${key}-kind`}>
                        <Select id={`p-${key}-kind`} value={p.kind} onChange={(e) => update({ kind: e.target.value as PenaltyRule["kind"], value: 0 })}>
                          <option value="fixed">{t.rulesEditor.fixed}</option>
                          <option value="percent">{t.rulesEditor.percentKind}</option>
                        </Select>
                      </Field>
                      <Field label={p.kind === "percent" ? `${t.rulesEditor.percent} (%)` : t.rulesEditor.amountXaf} htmlFor={`p-${key}-value`}>
                        <Input
                          id={`p-${key}-value`}
                          inputMode="decimal"
                          className="num"
                          value={p.kind === "percent" ? String(p.value / 100) : String(p.value)}
                          onChange={(e) => {
                            const n = Number(e.target.value.replace(",", "."));
                            if (Number.isNaN(n) || n < 0) return;
                            update({ value: p.kind === "percent" ? Math.round(n * 100) : Math.round(n) });
                          }}
                        />
                      </Field>
                      <Field label={t.rulesEditor.cap} htmlFor={`p-${key}-cap`}>
                        <Input
                          id={`p-${key}-cap`}
                          inputMode="numeric"
                          className="num"
                          value={p.cap == null ? "" : String(p.cap)}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/[^0-9]/g, "");
                            update({ cap: raw === "" ? null : Number(raw) });
                          }}
                        />
                      </Field>
                    </div>
                  )}
                </fieldset>
              );
            })}
          </div>
          <div className="mt-4 max-w-xs">
            <Field label={`${t.rules.keys.grace_hours} (h)`} htmlFor="p-grace">
              <Input id="p-grace" type="number" min={0} max={720} value={String(pen.grace_hours ?? 48)} onChange={(e) => set("penalties", "grace_hours", Number(e.target.value))} />
            </Field>
          </div>
        </Card>

        <BamiRuleSections data={data} set={set} inactive={new Set(current.inactive_settings ?? [])} />
      </div>

      {error && (
        <Alert tone="error">
          {error}
          {details.length > 0 && (
            <ul className="mt-1 list-disc pl-5">
              {details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          )}
        </Alert>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onCancel}>
          {t.common.cancel}
        </Button>
        <Button type="submit" busy={busy}>
          {t.rulesEditor.save}
        </Button>
      </div>
    </form>
  );
}
