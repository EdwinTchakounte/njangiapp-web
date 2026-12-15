"use client";

import Link from "next/link";
import { use, useMemo, useState } from "react";
import { Ban, FileText, Gavel, HandCoins, Hourglass, Landmark, Lock, PlayCircle, Search, Target, UsersRound } from "lucide-react";
import { fmt } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import { ATTENDANCE_STATUSES, type AttendanceStatus, type Due, type SessionDetail } from "@/lib/api/types";
import { aggregateStatus, formatAmount, groupBy, sum } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { useOrgBase } from "@/components/org/org-base";
import { DueBadge, DueProgress, PdfButton, SessionBadge } from "@/components/org/bits";
import { PaymentDialog } from "@/components/org/payment-dialog";
import { SessionHost, SessionLots } from "@/components/org/bami/session-bami";
import { COLLECTED_KINDS, dueLabel } from "@/lib/bami";
import { Alert, Button, EmptyState, Field, Input, Modal, PageTitle, Select, Spinner, Stat, Tabs, Textarea, cx } from "@/components/ui";
import { safeFilename } from "@/lib/download";
import { useAsk } from "@/components/ui/ask";

type Tab = "collections" | "lot" | "attendance" | "sanctions" | "minutes";

export default function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { orgId, api, can, readOnly, ctx } = useActiveOrg();
  const { href } = useOrgBase();
  const { data: s, error, loading, reload } = useLoad(() => api.session(id), [api, id], { pollMs: 15_000 });
  // L'onglet « Lot » apparaît dès que la réunion a une tontine (lot 4), même si la séance n'en porte pas encore la trace.
  const tontines = useLoad(() => api.tontines(), [api], { cacheKey: `tontines:${orgId}` });
  const [tab, setTab] = useState<Tab>("collections");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [ask, dialog] = useAsk();

  if (loading && !s) return <Spinner label={t.common.loading} />;
  if (error && !s) return <Alert tone="error">{errorText(error)}</Alert>;
  if (!s) return null;

  const live = s.status !== "CLOSED" && s.status !== "CANCELLED";
  const manage = can("sessions.manage") && !readOnly;
  const run = async (key: string, fn: () => Promise<unknown>, confirm?: { title: string; message: string }) => {
    if (confirm && !(await ask(confirm))) return;
    setBusy(key);
    setNotice(null);
    setActionError(null);
    try {
      await fn();
      await reload();
    } catch (e) {
      setActionError(errorText(e));
    } finally {
      setBusy(null);
    }
  };
  const contributions = s.dues.filter((d) => COLLECTED_KINDS.includes(d.kind));
  const hasTontine =
    (tontines.data ?? []).some((x) => x.status === "OPEN") ||
    s.funds.some((f) => f.code === "tontine" || f.code.startsWith("tontine")) ||
    s.dues.some((d) => d.fund_code.startsWith("tontine") || !!d.position_id);
  const sanctions = s.dues.filter((d) => d.kind === "sanction");
  const expected = s.totals?.expected ?? sum(contributions, (d) => d.amount);
  const paid = s.totals?.paid ?? sum(contributions, (d) => d.paid);

  return (
    <>
      <PageTitle
        title={fmt(t.sessions.number, { n: s.number })}
        lead={
          <span className="flex flex-wrap items-center gap-2">
            <span>{formatDate(s.scheduled_on, locale)}</span>
            <SessionBadge status={s.status} />
            {s.rule_set_version ? <span className="text-sm text-muted">· {fmt(t.sessions.rulesVersion, { n: s.rule_set_version })}</span> : null}
            <SessionHost session={s} onChanged={() => void reload()} />
          </span>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {manage && s.status === "PLANNED" && (
              <Button busy={busy === "open"} onClick={() => run("open", () => api.openSession(s.id))}>
                <PlayCircle className="size-4" aria-hidden /> {t.sessions.open}
              </Button>
            )}
            {manage && s.status === "OPEN" && (
              <Button busy={busy === "cc"} onClick={() => run("cc", () => api.closeCollection(s.id), { title: t.sessions.closeCollection, message: t.sessions.closeCollectionConfirm })}>
                <Lock className="size-4" aria-hidden /> {t.sessions.closeCollection}
              </Button>
            )}
            {manage && s.status === "COLLECTION_CLOSED" && (
              <Button busy={busy === "close"} onClick={() => run("close", () => api.closeSession(s.id), { title: t.sessions.close, message: t.sessions.closeConfirm })}>
                <Lock className="size-4" aria-hidden /> {t.sessions.close}
              </Button>
            )}
            {manage && (s.status === "PLANNED" || s.status === "OPEN") && (
              <Button
                variant="ghost"
                busy={busy === "cancel"}
                onClick={async () => {
                  const reason = await ask({ title: t.sessions.cancel, reason: true, reasonLabel: t.sessions.cancelReason, danger: true });
                  if (typeof reason === "string") void run("cancel", () => api.cancelSession(s.id, reason));
                }}
              >
                <Ban className="size-4" aria-hidden /> {t.sessions.cancel}
              </Button>
            )}
            <Link href={href(`/etats?seance=${s.id}`)} className="inline-flex min-h-12 items-center gap-2 rounded-control border border-line bg-white px-4 font-semibold text-ink hover:bg-white">
              <FileText className="size-4" aria-hidden /> {t.sessions.report}
            </Link>
          </div>
        }
      />
      <div className="space-y-5">
        {notice && <Alert tone="success">{notice}</Alert>}
        {actionError && <Alert tone="error">{actionError}</Alert>}
        {s.status === "CLOSED" && s.hosting_support_skipped && (
          <Alert tone="info">
            <p className="font-semibold">{t.bami.sessions.hostingSkipped}</p>
            {/* Le motif garde le message du serveur : il porte les nombres et noms utiles, sans les champs d'un refus. */}
            <p className="mt-1">{s.hosting_support_skipped.message}</p>
            {can("cash.request") && !readOnly && (
              <Button
                variant="secondary"
                className="mt-3"
                busy={busy === "hosting"}
                onClick={() =>
                  void run("hosting", async () => {
                    await api.requestHostingSupport(s.id);
                    setNotice(t.bami.sessions.hostingRequested);
                  })
                }
              >
                {t.bami.sessions.hostingRequest}
              </Button>
            )}
          </Alert>
        )}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={Target} label={t.sessions.expected} value={formatAmount(expected, locale)} />
          <Stat icon={HandCoins} label={t.sessions.collected} value={formatAmount(paid, locale)} tone="green" />
          <Stat icon={Hourglass} label={t.sessions.remaining} value={formatAmount(Math.max(0, expected - paid), locale)} tone="orange" />
          <Stat icon={Landmark} label={t.sessions.toDeposit} value={formatAmount(s.to_deposit ?? 0, locale)} hint={s.cash_collected != null ? `${t.sessions.cash} : ${formatAmount(s.cash_collected, locale)}` : undefined} />
        </div>
        <Tabs<Tab>
          label={fmt(t.sessions.number, { n: s.number })}
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "collections", label: t.sessions.tabs.collections },
            ...(hasTontine ? [{ id: "lot" as const, label: t.treasury.lotTab }] : []),
            { id: "attendance", label: t.sessions.tabs.attendance },
            { id: "sanctions", label: t.sessions.tabs.sanctions, count: sanctions.length },
            { id: "minutes", label: t.sessions.tabs.minutes },
          ]}
        />
        {tab === "collections" && <Collections session={s} live={live} onChanged={reload} onNotice={setNotice} />}
        {tab === "lot" && <SessionLots session={s} />}
        {tab === "attendance" && <AttendanceEditor session={s} editable={live && can("attendance.record") && !readOnly} onSaved={() => { setNotice(t.sessions.attendanceSaved); void reload(); }} />}
        {tab === "sanctions" && <Sanctions session={s} sanctions={sanctions} editable={can("sanctions.manual") && !readOnly} onChanged={reload} onNotice={setNotice} />}
        {tab === "minutes" && <Minutes session={s} editable={manage && s.status !== "CLOSED" && s.status !== "CANCELLED"} onSaved={() => setNotice(t.sessions.minutesSaved)} />}
        {dialog}
        {(s.status === "COLLECTION_CLOSED" || s.status === "CLOSED") && (
          <div className="flex justify-end">
            <PdfButton load={() => api.sessionReportPdf(s.id)} filename={safeFilename(ctx.organization.slug, "compte-rendu", s.number)} />
          </div>
        )}
      </div>
    </>
  );
}

/** Encaissements : une ligne par membre (toutes caisses), reste dû, et saisie rapide d'un versement. */
function Collections({ session, live, onChanged, onNotice }: { session: SessionDetail; live: boolean; onChanged: () => void; onNotice: (s: string) => void }) {
  const { locale, t } = useI18n();
  const { can, readOnly } = useActiveOrg();
  const [q, setQ] = useState("");
  const [paying, setPaying] = useState<{ id: string; full_name: string; remaining: number; dues: { id: string; label: string; remaining: number }[] } | null>(null);
  const canRecord = can("contributions.record") && !readOnly && live;
  const rows = useMemo(() => {
    const groups = groupBy(session.dues.filter((d) => COLLECTED_KINDS.includes(d.kind)), (d) => d.membership_id);
    return groups
      .map(([mid, dues]) => ({
        id: mid,
        full_name: dues[0].full_name,
        dues,
        amount: sum(dues, (d) => d.amount),
        paid: sum(dues, (d) => d.paid),
        remaining: sum(dues, (d) => d.remaining),
        status: aggregateStatus(dues),
      }))
      .filter((r) => !q || r.full_name.toLowerCase().includes(q.trim().toLowerCase()))
      .sort((a, b) => a.full_name.localeCompare(b.full_name));
  }, [session.dues, q]);
  if (session.dues.length === 0) return <EmptyState icon={HandCoins} title={t.sessions.noDues} />;
  return (
    <div className="rounded-card border border-line bg-white shadow-soft">
      <div className="border-b border-line p-3 sm:p-4">
        <label className="relative block max-w-sm">
          <span className="sr-only">{t.sessions.filterMember}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.sessions.filterMember} className="pl-10" />
        </label>
      </div>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{r.full_name}</p>
              <p className="mt-1 flex flex-wrap gap-1.5">
                {r.dues.map((d) => (
                  <span key={d.id} className={cx("num inline-flex max-w-full items-center gap-1 whitespace-normal rounded-chip px-2 py-0.5 text-[12px] [overflow-wrap:anywhere]", d.remaining > 0 ? "bg-gold-soft text-gold-ink" : "bg-green-soft text-green-strong")}>
                    {dueLabel(d, locale, t.bami.dues.kinds)} · {formatAmount(d.paid, locale, { currency: false })}/{formatAmount(d.amount, locale, { currency: false })}
                  </span>
                ))}
              </p>
            </div>
            <div className="w-full sm:w-44 sm:shrink-0">
              <DueProgress due={{ amount: r.amount, paid: r.paid, status: r.status }} />
            </div>
            <div className="flex items-center justify-between gap-4 sm:shrink-0 sm:justify-end">
              <span className="num min-w-24 text-right text-sm">
                <span className="block font-bold text-ink">{formatAmount(r.remaining, locale)}</span>
                <span className="text-xs text-muted">{t.sessions.remaining}</span>
              </span>
              {canRecord && (
                <Button className="min-h-11 px-4" variant={r.remaining > 0 ? "primary" : "secondary"} onClick={() =>
                    setPaying({
                      id: r.id,
                      full_name: r.full_name,
                      remaining: r.remaining,
                      dues: r.dues.filter((d) => d.remaining > 0).map((d) => ({ id: d.id, label: dueLabel(d, locale, t.bami.dues.kinds), remaining: d.remaining })),
                    })
                  }
                >
                  <HandCoins className="size-4" aria-hidden /> {t.sessions.pay}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <PaymentDialog
        open={!!paying}
        mode="record"
        member={paying}
        remaining={paying?.remaining}
        dues={paying?.dues}
        sessionId={session.id}
        onClose={() => setPaying(null)}
        onDone={() => {
          onNotice(t.payments.recorded);
          onChanged();
        }}
      />
    </div>
  );
}

/** Présences : un sélecteur par membre (présent, en retard, excusé, absent). */
function AttendanceEditor({ session, editable, onSaved }: { session: SessionDetail; editable: boolean; onSaved: () => void }) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const [values, setValues] = useState<Record<string, AttendanceStatus | null>>(() => Object.fromEntries(session.attendance.map((a) => [a.membership_id, a.status])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tones: Record<AttendanceStatus, string> = {
    present: "bg-green text-white",
    late: "bg-orange text-ink",
    excused: "bg-blue-ink text-white",
    absent: "bg-red-ink text-white",
  };
  return (
    <div className="rounded-card border border-line bg-white shadow-soft">
      {editable && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-3 sm:p-4">
          <Button variant="ghost" onClick={() => setValues(Object.fromEntries(session.attendance.map((a) => [a.membership_id, "present" as const])))}>
            <UsersRound className="size-4" aria-hidden /> {t.sessions.attendanceAll}
          </Button>
          <Button
            busy={busy}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                const list = Object.entries(values)
                  .filter((e): e is [string, AttendanceStatus] => !!e[1])
                  .map(([membership_id, status]) => ({ membership_id, status }));
                await api.saveAttendance(session.id, list);
                onSaved();
              } catch (e) {
                setError(errorText(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            {t.sessions.attendanceSave}
          </Button>
        </div>
      )}
      {error && (
        <div className="p-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <ul className="divide-y divide-line">
        {session.attendance
          .slice()
          .sort((a, b) => a.full_name.localeCompare(b.full_name))
          .map((a) => (
            <li key={a.membership_id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <span className="font-semibold text-ink">{a.full_name}</span>
              <div role="radiogroup" aria-label={a.full_name} className="flex flex-wrap gap-1">
                {ATTENDANCE_STATUSES.map((st) => {
                  const on = values[a.membership_id] === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={!editable}
                      onClick={() => setValues((v) => ({ ...v, [a.membership_id]: st }))}
                      className={cx("min-h-11 rounded-control px-3.5 text-sm font-semibold transition disabled:cursor-default", on ? tones[st] : "bg-subtle text-ink hover:bg-green-soft", !editable && !on && "opacity-60")}
                    >
                      {t.sessions.attendance[st]}
                    </button>
                  );
                })}
              </div>
            </li>
          ))}
      </ul>
    </div>
  );
}

function Sanctions({ session, sanctions, editable, onChanged, onNotice }: { session: SessionDetail; sanctions: Due[]; editable: boolean; onChanged: () => void; onNotice: (s: string) => void }) {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const [open, setOpen] = useState(false);
  const [member, setMember] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ask, dialog] = useAsk();
  return (
    <div className="space-y-3">
      {dialog}
      {editable && session.status !== "CANCELLED" && (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          <Gavel className="size-4" aria-hidden /> {t.sessions.addSanction}
        </Button>
      )}
      {error && <Alert tone="error">{error}</Alert>}
      {sanctions.length === 0 ? (
        <EmptyState icon={Gavel} title={t.sessions.noSanctions} />
      ) : (
        <ul className="divide-y divide-line rounded-card border border-line bg-white shadow-soft">
          {sanctions.map((d) => (
            <li key={d.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-ink">{d.full_name}</p>
                <p className="text-sm text-muted">{d.reason ?? t.dues.sanction}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="num font-bold">{formatAmount(d.amount, locale)}</span>
                <DueBadge status={d.status} />
                {editable && d.status !== "PAID" && d.status !== "WAIVED" && (
                  <Button
                    variant="ghost"
                    className="min-h-11 px-3"
                    onClick={async () => {
                      const why = await ask({ title: t.sessions.waive, reason: true, reasonLabel: t.sessions.waiveReason });
                      if (typeof why !== "string") return;
                      try {
                        await api.waiveDue(d.id, why);
                        onNotice(t.sessions.waived);
                        onChanged();
                      } catch (e) {
                        setError(errorText(e));
                      }
                    }}
                  >
                    {t.sessions.waive}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={t.sessions.addSanction}>
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const value = Number(amount);
            if (!member || !Number.isInteger(value) || value <= 0 || !reason.trim()) return setError(t.payments.amountInvalid);
            setBusy(true);
            setError(null);
            try {
              await api.sanction({ membership_id: member, session_id: session.id, amount: value, reason: reason.trim() });
              setOpen(false);
              setMember("");
              setAmount("");
              setReason("");
              onNotice(t.sessions.sanctionAdded);
              onChanged();
            } catch (err) {
              setError(errorText(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label={t.sessions.member} htmlFor="sanction-member">
            <Select id="sanction-member" value={member} onChange={(e) => setMember(e.target.value)} required>
              <option value="">—</option>
              {session.attendance
                .slice()
                .sort((a, b) => a.full_name.localeCompare(b.full_name))
                .map((a) => (
                  <option key={a.membership_id} value={a.membership_id}>
                    {a.full_name}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label={t.payments.amount} htmlFor="sanction-amount">
            <Input id="sanction-amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))} className="num" required />
          </Field>
          <Field label={t.sessions.sanctionReason} htmlFor="sanction-reason">
            <Input id="sanction-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={160} required />
          </Field>
          {error && <Alert tone="error">{error}</Alert>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" busy={busy}>
              {t.common.save}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function Minutes({ session, editable, onSaved }: { session: SessionDetail; editable: boolean; onSaved: () => void }) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const [text, setText] = useState(session.minutes ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!editable)
    return session.minutes ? (
      <div className="paper px-6 py-6 leading-relaxed whitespace-pre-line">{session.minutes}</div>
    ) : (
      <Alert>{t.common.none}</Alert>
    );
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await api.saveMinutes(session.id, text);
          onSaved();
        } catch (err) {
          setError(errorText(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <label htmlFor="minutes" className="sr-only">
        {t.sessions.tabs.minutes}
      </label>
      <Textarea id="minutes" value={text} onChange={(e) => setText(e.target.value)} placeholder={t.sessions.minutesPlaceholder} className="paper min-h-64 rounded-[6px] leading-relaxed" />
      {error && <Alert tone="error">{error}</Alert>}
      <Button type="submit" busy={busy}>
        {t.sessions.minutesSave}
      </Button>
    </form>
  );
}
