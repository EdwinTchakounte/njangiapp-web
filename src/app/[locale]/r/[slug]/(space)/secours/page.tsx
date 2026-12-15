"use client";

import { useState, type FormEvent } from "react";
import { HandHeart, Megaphone } from "lucide-react";
import { fmt, localized } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import type { Levy, SolidarityEventType } from "@/lib/api/types";
import { formatAmount, parseAmount, todayIso, uuidv7 } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { AmountInput, useSubstitute } from "@/components/org/treasury";
import { ChoiceCards, ConfirmDialog, LoadError, MemberSelect, useDirectory } from "@/components/org/bami/common";
import { Alert, Badge, Button, Card, EmptyState, Field, Input, Modal, PageTitle, Progress, Select, Spinner } from "@/components/ui";

/**
 * Secours : barème de la réunion, événements déclarés (aide versée et cotisation exceptionnelle levée sur chaque
 * membre), et levées libres pour un projet commun. L'aide suit les approbations des sorties de caisse.
 */
export default function SolidarityPage() {
  const { t, locale } = useI18n();
  const s = t.bami.solidarity;
  const errorText = useErrorText();
  const { orgId, api, can, readOnly } = useActiveOrg();
  const manage = can("cash.request") && !readOnly;
  const rules = useLoad(() => api.rules(), [api], { cacheKey: `rules:${orgId}` });
  const events = useLoad(() => api.solidarityEvents(), [api], { cacheKey: `solevents:${orgId}` });
  const levies = useLoad(() => api.levies(), [api], { cacheKey: `levies:${orgId}` });
  const bareme = ((rules.data?.data as { solidarity?: { events?: SolidarityEventType[] } } | undefined)?.solidarity?.events ?? []) as SolidarityEventType[];
  const [declaring, setDeclaring] = useState(false);
  const [raising, setRaising] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [levyError, setLevyError] = useState<string | null>(null);
  const [levyBusy, setLevyBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Levy | null>(null);
  // Une levée n'appelle les membres qu'après l'approbation d'un membre du bureau (autre que son auteur ou le secouru).
  const substitute = useSubstitute(!can("cash.approve"));
  const beneficiaryOf = (lv: Levy) => (lv.event_id ? events.data?.find((e) => e.levy_id === lv.id)?.membership_id : null);
  const approverFor = (lv: Levy) => !readOnly && (can("cash.approve") || substitute.canApproveLevy(beneficiaryOf(lv), lv.requested_by_membership_id));
  const approveLevy = async (id: string) => {
    setLevyBusy(id);
    setLevyError(null);
    try {
      await api.approveLevy(id);
      setNotice(s.levyApproved);
      void levies.reload();
    } catch (e) {
      setLevyError(errorText(e));
    } finally {
      setLevyBusy(null);
    }
  };
  const label = (e: SolidarityEventType) => (locale === "en" ? e.label_en : e.label_fr) ?? e.label_fr ?? e.code;
  const levyOf = (id: string | null) => (id ? levies.data?.find((lv) => lv.id === id) : undefined);

  return (
    <>
      <PageTitle
        title={s.title}
        lead={s.lead}
        actions={
          manage && (
            <>
              <Button onClick={() => setDeclaring(true)} disabled={bareme.length === 0}>
                <HandHeart className="size-5" aria-hidden /> {s.declare}
              </Button>
              <Button variant="secondary" onClick={() => setRaising(true)}>
                <Megaphone className="size-5" aria-hidden /> {s.newLevy}
              </Button>
            </>
          )
        }
      />
      <div className="space-y-6">
        {notice && <Alert tone="success">{notice}</Alert>}
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <Card>
            <h2 className="font-display text-lg font-bold text-ink">{s.bareme}</h2>
            {!rules.data ? (
              rules.error ? <LoadError error={rules.error} /> : <Spinner label={t.common.loading} />
            ) : bareme.length === 0 ? (
              <p className="mt-3 text-[16px] text-muted">{s.noBareme}</p>
            ) : (
              <div className="-mx-2 mt-3 overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{s.event}</th>
                    <th className="text-right">{s.aidShort}</th>
                    <th className="text-right">{s.levyShort}</th>
                  </tr>
                </thead>
                <tbody>
                  {bareme.map((ev) => (
                    <tr key={ev.code}>
                      <td className="font-semibold">{label(ev)}</td>
                      <td className="num text-right">{formatAmount(ev.aid, locale)}</td>
                      <td className="num text-right">{ev.levy_per_member ? `${formatAmount(ev.levy_per_member, locale)}` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
          </Card>

          <div className="space-y-4">
            {events.error && !events.data && <LoadError error={events.error} />}
            {!events.data ? (
              !events.error && <Spinner label={t.common.loading} />
            ) : events.data.length === 0 ? (
              <EmptyState icon={HandHeart} title={s.empty} text={s.emptyText} />
            ) : (
              <ul className="space-y-3">
                {[...events.data]
                  .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on))
                  .map((ev) => {
                    const lv = levyOf(ev.levy_id);
                    return (
                    <li key={ev.id} className="rounded-card border border-line bg-white p-5 shadow-soft">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-display text-[17px] font-bold text-ink">{ev.label}</p>
                          <p className="text-[15px] text-muted">
                            {ev.full_name} · {formatDate(ev.occurred_on, locale)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">{s.aid}</p>
                          <p className="num font-display text-[20px] font-extrabold text-ink">{formatAmount(ev.aid_amount, locale)}</p>
                          {ev.disbursement_id && <Badge tone="gold">{s.aidRequested}</Badge>}
                        </div>
                      </div>
                      {lv && lv.expected > 0 ? (
                        <div className="mt-3 space-y-1.5">
                          <p className="text-[15px] font-semibold text-ink">
                            {fmt(s.levyProgress, { paid: formatAmount(lv.paid, locale), total: formatAmount(lv.expected, locale) })}
                          </p>
                          <Progress value={(lv.paid / lv.expected) * 100} tone="gold" />
                        </div>
                      ) : null}
                      {lv && lv.status === "PENDING" && <p className="mt-3 text-[15px] font-semibold text-gold-ink">{fmt(s.levyPendingLine, { n: lv.targeted_members })}</p>}
                      {lv && lv.status === "REJECTED" && <p className="mt-3 text-[15px] font-semibold text-red-ink">{fmt(s.levyRejectedLine, { reason: lv.reject_reason ?? "" })}</p>}
                      {ev.note && <p className="mt-2 text-[15px] text-muted">{ev.note}</p>}
                      {ev.details_hidden && <p className="mt-2 text-[14px] italic text-muted">{s.detailsHidden}</p>}
                    </li>
                    );
                  })}
              </ul>
            )}
          </div>
        </div>

        <Card>
          <h2 className="font-display text-lg font-bold text-ink">{s.levies}</h2>
          <p className="mt-1 text-[15px] text-muted">{s.leviesLead}</p>
          {levyError && (
            <div className="mt-3">
              <Alert tone="error">{levyError}</Alert>
            </div>
          )}
          {levies.error && !levies.data ? (
            <div className="mt-3">
              <LoadError error={levies.error} />
            </div>
          ) : !levies.data ? (
            <Spinner label={t.common.loading} />
          ) : levies.data.length === 0 ? (
            <p className="mt-3 text-[16px] text-muted">{s.noLevies}</p>
          ) : (
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {levies.data.map((lv) => (
                <li key={lv.id} className="rounded-control border border-line bg-white px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[16px] font-semibold text-ink">{lv.label}</p>
                    <span className="num font-bold">{formatAmount(lv.amount_per_member, locale)}</span>
                  </div>
                  <p className="flex flex-wrap items-center gap-2 text-[14px] text-muted">
                    {formatDate(lv.created_at, locale)} · {fmt(t.bami.common.membersCount, { n: lv.status === "APPROVED" ? lv.members : lv.targeted_members })}
                    <Badge tone={lv.status === "APPROVED" ? "green" : lv.status === "PENDING" ? "gold" : "red"}>{s.levyStatuses[lv.status]}</Badge>
                  </p>
                  {lv.status === "REJECTED" && lv.reject_reason && <p className="mt-1 text-[14px] text-red-ink">{lv.reject_reason}</p>}
                  {lv.status === "PENDING" && approverFor(lv) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button className="min-h-11 px-4" busy={levyBusy === lv.id} onClick={() => void approveLevy(lv.id)}>
                        {s.levyApprove}
                      </Button>
                      {can("cash.approve") && (
                        <Button variant="secondary" className="min-h-11 px-4" onClick={() => setRejecting(lv)}>
                          {s.levyReject}
                        </Button>
                      )}
                    </div>
                  )}
                  {lv.expected ? (
                    <div className="mt-2 space-y-1">
                      <p className="text-[14px]">{fmt(t.bami.dash.leviesLine, { paid: formatAmount(lv.paid, locale), total: formatAmount(lv.expected, locale) })}</p>
                      <Progress value={(lv.paid / lv.expected) * 100} tone="gold" />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={!!rejecting}
        title={rejecting ? fmt(s.levyRejectTitle, { label: rejecting.label }) : ""}
        text={s.levyRejectText}
        confirmLabel={s.levyReject}
        danger
        reason={{ label: t.bami.common.reason, required: true }}
        onClose={() => setRejecting(null)}
        onConfirm={async (reason) => {
          if (!rejecting) return;
          await api.rejectLevy(rejecting.id, reason);
          setNotice(s.levyRejected);
          void levies.reload();
        }}
      />
      <DeclareDialog
        open={declaring}
        bareme={bareme}
        label={label}
        onClose={() => setDeclaring(false)}
        onDone={() => {
          setDeclaring(false);
          setNotice(s.declared);
          void events.reload();
          void levies.reload();
        }}
      />
      <LevyDialog
        open={raising}
        onClose={() => setRaising(false)}
        onDone={(n) => {
          setRaising(false);
          setNotice(fmt(s.levyCreated, { n }));
          void levies.reload();
        }}
      />
    </>
  );
}

function DeclareDialog({
  open,
  bareme,
  label,
  onClose,
  onDone,
}: {
  open: boolean;
  bareme: SolidarityEventType[];
  label: (e: SolidarityEventType) => string;
  onClose: () => void;
  onDone: () => void;
}) {
  const { t, locale } = useI18n();
  const s = t.bami.solidarity;
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const members = useDirectory(open);
  const [member, setMember] = useState("");
  const [code, setCode] = useState("");
  const [date, setDate] = useState(todayIso());
  const [note, setNote] = useState("");
  // Une même déclaration renvoyée (double clic, réseau coupé) garde son identifiant : le serveur ne la crée qu'une fois.
  const [commandId, setCommandId] = useState(() => uuidv7());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ev = bareme.find((e) => e.code === code);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.declareEvent({ command_id: commandId, membership_id: member, event_code: code, occurred_on: date, note: note.trim() || undefined });
      setMember("");
      setCode("");
      setNote("");
      setCommandId(uuidv7());
      onDone();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title={s.declareTitle}>
      <form onSubmit={submit} className="space-y-4">
        <Field label={t.bami.common.member} htmlFor="sd-member">
          <MemberSelect id="sd-member" value={member} onChange={setMember} members={members} placeholder="—" required />
        </Field>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">{s.event}</legend>
          <ChoiceCards
            name="sd-event"
            value={code}
            onChange={setCode}
            options={bareme.map((b) => ({ id: b.code, label: label(b), hint: `${s.aid} : ${formatAmount(b.aid, locale)}${b.levy_per_member ? ` · ${s.levy} : ${formatAmount(b.levy_per_member, locale)}` : ""}` }))}
          />
        </fieldset>
        <Field label={s.occurredOn} htmlFor="sd-date">
          <Input id="sd-date" type="date" max={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <Field label={s.note} htmlFor="sd-note">
          <Input id="sd-note" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        {ev && (
          <Alert tone="info">
            {ev.levy_per_member > 0
              ? fmt(s.previewText, { aid: formatAmount(ev.aid, locale), levy: formatAmount(ev.levy_per_member, locale) })
              : fmt(s.previewNoLevy, { aid: formatAmount(ev.aid, locale) })}
          </Alert>
        )}
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" busy={busy} disabled={!member || !code}>
            {s.declare}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function LevyDialog({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (n: number) => void }) {
  const { t, locale } = useI18n();
  const s = t.bami.solidarity;
  const errorText = useErrorText();
  const { orgId, api } = useActiveOrg();
  const funds = useLoad(() => api.funds(), [api], { enabled: open, cacheKey: `funds:${orgId}` });
  const members = useDirectory(open);
  const [labelText, setLabelText] = useState("");
  const [fund, setFund] = useState("");
  const [amount, setAmount] = useState("");
  const [commandId, setCommandId] = useState(() => uuidv7());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const lv = await api.createLevy({ command_id: commandId, label: labelText.trim(), fund_id: fund, amount_per_member: parseAmount(amount) ?? 0 });
      setLabelText("");
      setAmount("");
      setCommandId(uuidv7());
      onDone(lv.targeted_members);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title={s.levyTitle}>
      <form onSubmit={submit} className="space-y-4">
        <Field label={s.levyLabel} htmlFor="lv-label">
          <Input id="lv-label" value={labelText} onChange={(e) => setLabelText(e.target.value)} placeholder={s.levyLabelPlaceholder} required />
        </Field>
        <Field label={s.levyFund} htmlFor="lv-fund">
          <Select id="lv-fund" value={fund} onChange={(e) => setFund(e.target.value)} required>
            <option value="">—</option>
            {(funds.data ?? [])
              .filter((f) => f.active !== false)
              .map((f) => (
                <option key={f.id} value={f.id}>
                  {localized(f, locale)}
                </option>
              ))}
          </Select>
        </Field>
        <Field label={s.levyAmount} hint={`${s.levyAll} : ${members.length}`} htmlFor="lv-amount">
          <AmountInput id="lv-amount" value={amount} onChange={setAmount} required />
        </Field>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" busy={busy} disabled={!labelText.trim() || !fund || !parseAmount(amount)}>
            {s.newLevy}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
