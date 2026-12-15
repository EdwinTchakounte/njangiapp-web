"use client";

import { Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { INTEREST_MODES, type SolidarityEventType } from "@/lib/api/types";
import { bpToPercent } from "@/lib/bami";
import { parseAmount } from "@/lib/format";
import { Button, Card, Field, Input, Select } from "@/components/ui";
import { CheckRow } from "./common";

type Json = Record<string, unknown>;

/** Rôles que la règle treasury.substitute_approvers admet (njangi-backend, rules/schema.py). */
const SUBSTITUTE_ROLES = ["censor", "secretary", "vice_president", "treasurer", "auditor", "president"] as const;

/** Code d'un événement à partir de son libellé : « Décès d'un oncle » → « deces_d_un_oncle ». */
export function eventCode(label: string): string {
  return label
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
}

/**
 * Sections du lot 4 dans l'éditeur de règles : barème des secours (événements, aide, cotisation par membre), prêts,
 * réception tournante et droit d'entrée. Les autres sections restent gérées par RulesEditor.
 */
export function BamiRuleSections({ data, set, inactive }: { data: Json; set: (section: string, key: string, value: unknown) => void; inactive: Set<string> }) {
  const { t, locale } = useI18n();
  const r = t.bami.rules;
  const sol = (data.solidarity ?? {}) as Json;
  const loans = (data.loans ?? {}) as Json;
  const cal = (data.calendar ?? {}) as Json;
  const mem = (data.membership ?? {}) as Json;
  const substitutes = (((data.treasury ?? {}) as Json).substitute_approvers as string[] | undefined) ?? ["censor"];
  const events = (sol.events as SolidarityEventType[] | undefined) ?? [];
  const setEvents = (next: SolidarityEventType[]) => set("solidarity", "events", next);
  const patchEvent = (i: number, patch: Partial<SolidarityEventType>) => setEvents(events.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  const rate = Number(loans.monthly_rate_bp ?? 500);
  const show = (path: string) => !inactive.has(path);

  return (
    <>
      <Card className="lg:col-span-2">
        <h3 className="mb-3 font-display text-base font-bold">{r.solidarity}</h3>
        <div className="overflow-x-auto">
          <table className="data-table min-w-[640px]">
            <thead>
              <tr>
                <th>{r.eventLabel}</th>
                <th>{r.eventAid}</th>
                <th>{r.eventLevy}</th>
                <th className="w-12" />
              </tr>
            </thead>
            <tbody>
              {events.map((ev, i) => (
                <tr key={i}>
                  <td>
                    <Input
                      value={ev.label_fr}
                      aria-label={r.eventLabel}
                      onChange={(e) => patchEvent(i, { label_fr: e.target.value, code: ev.code && ev.code !== eventCode(ev.label_fr) ? ev.code : eventCode(e.target.value) })}
                    />
                  </td>
                  <td>
                    <Input className="num" inputMode="numeric" aria-label={r.eventAid} value={String(ev.aid ?? 0)} onChange={(e) => patchEvent(i, { aid: parseAmount(e.target.value) ?? 0 })} />
                  </td>
                  <td>
                    <Input className="num" inputMode="numeric" aria-label={r.eventLevy} value={String(ev.levy_per_member ?? 0)} onChange={(e) => patchEvent(i, { levy_per_member: parseAmount(e.target.value) ?? 0 })} />
                  </td>
                  <td>
                    <button type="button" onClick={() => setEvents(events.filter((_, j) => j !== i))} aria-label={`${r.removeEvent} · ${ev.label_fr}`} className="inline-flex size-11 items-center justify-center rounded-full text-red-ink hover:bg-red-soft">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button type="button" variant="secondary" className="mt-3" onClick={() => setEvents([...events, { code: "", label_fr: "", aid: 0, levy_per_member: 0 }])}>
          <Plus className="size-4" aria-hidden /> {r.addEvent}
        </Button>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <Field label={r.levyDue} htmlFor="rs-levydue">
            <Select id="rs-levydue" value={String(sol.levy_due ?? "next_session")} onChange={(e) => set("solidarity", "levy_due", e.target.value)}>
              <option value="next_session">{r.levyDueNext}</option>
              <option value="in_days">{r.levyDueDays}</option>
            </Select>
          </Field>
          {sol.levy_due === "in_days" && (
            <Field label={r.levyDays} htmlFor="rs-levydays">
              <Input id="rs-levydays" type="number" min={1} max={90} value={String(sol.levy_days ?? 14)} onChange={(e) => set("solidarity", "levy_days", Number(e.target.value) || 14)} />
            </Field>
          )}
          <Field label={r.seniority} htmlFor="rs-senior">
            <Input id="rs-senior" type="number" min={0} max={100} value={String(sol.member_seniority_sessions ?? 0)} onChange={(e) => set("solidarity", "member_seniority_sessions", Math.max(0, Number(e.target.value) || 0))} />
          </Field>
        </div>
      </Card>

      <Card>
        <h3 className="mb-3 font-display text-base font-bold">{r.loans}</h3>
        <CheckRow id="rs-loans" label={r.loansEnabled} checked={loans.enabled === true} onChange={(v) => set("loans", "enabled", v)} />
        {loans.enabled === true && (
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label={r.loanRate} hint={bpToPercent(rate, locale)} htmlFor="rs-rate">
              <Input id="rs-rate" type="number" min={0} max={10000} value={String(rate)} onChange={(e) => set("loans", "monthly_rate_bp", Math.max(0, Number(e.target.value) || 0))} />
            </Field>
            <Field label={r.loanMultiple} htmlFor="rs-mult">
              <Input id="rs-mult" type="number" min={1} max={20} value={String(loans.max_savings_multiple ?? 2)} onChange={(e) => set("loans", "max_savings_multiple", Math.max(1, Number(e.target.value) || 1))} />
            </Field>
            <Field label={r.loanMonths} htmlFor="rs-months">
              <Input id="rs-months" type="number" min={1} max={36} value={String(loans.max_months ?? 3)} onChange={(e) => set("loans", "max_months", Math.max(1, Number(e.target.value) || 1))} />
            </Field>
            <Field label={r.loanMode} htmlFor="rs-mode">
              <Select id="rs-mode" value={String(loans.interest_mode ?? "upfront")} onChange={(e) => set("loans", "interest_mode", e.target.value)}>
                {INTEREST_MODES.map((m) => (
                  <option key={m} value={m}>
                    {t.bami.loans.modes[m]}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <CheckRow id="rs-lguar" label={r.loanGuarantor} checked={loans.guarantor_above_savings !== false} onChange={(v) => set("loans", "guarantor_above_savings", v)} />
            </div>
          </div>
        )}
      </Card>

      <Card>
        <h3 className="mb-3 font-display text-base font-bold">{r.hosting}</h3>
        {show("calendar.location_mode") && (
          <CheckRow id="rs-host" label={r.hostRotation} checked={cal.location_mode === "host_rotation"} onChange={(v) => set("calendar", "location_mode", v ? "host_rotation" : "fixed")} />
        )}
        {show("membership.entry_fee") && (
          <div className="mt-3 max-w-xs">
            <Field label={r.entryFee} hint={r.entryFeeHint} htmlFor="rs-entry">
              <Input id="rs-entry" className="num" inputMode="numeric" value={String(mem.entry_fee ?? 0)} onChange={(e) => set("membership", "entry_fee", parseAmount(e.target.value) ?? 0)} />
            </Field>
          </div>
        )}
        {show("membership.entry_fee") && Number(mem.entry_fee ?? 0) > 0 && (
          <div className="mt-2">
            <CheckRow
              id="rs-founders"
              label={r.entryFeeFounders}
              checked={mem.entry_fee_founders_exempt !== false}
              onChange={(v) => set("membership", "entry_fee_founders_exempt", v)}
            />
          </div>
        )}
      </Card>

      <Card>
        <h3 className="mb-1 font-display text-base font-bold">{r.substitutes}</h3>
        <p className="mb-3 text-[15px] text-muted">{r.substitutesHint}</p>
        <div className="grid gap-1 sm:grid-cols-2">
          {SUBSTITUTE_ROLES.map((role) => (
            <CheckRow
              key={role}
              id={`rs-sub-${role}`}
              label={t.roles[role]}
              checked={substitutes.includes(role)}
              onChange={(v) => set("treasury", "substitute_approvers", v ? [...substitutes, role] : substitutes.filter((x) => x !== role))}
            />
          ))}
        </div>
      </Card>
    </>
  );
}
