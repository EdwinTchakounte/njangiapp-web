"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { BadgeCheck, Calculator, CalendarPlus, Lock, RotateCcw, Wallet, PiggyBank, TrendingUp, Receipt } from "lucide-react";
import { fmt } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import type { CassationApproval, CassationPreview, Exercise } from "@/lib/api/types";
import { cassationBalanced } from "@/lib/bami";
import { formatAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { PdfButton } from "@/components/org/bits";
import { useOrgBase } from "@/components/org/org-base";
import { useSubstitute } from "@/components/org/treasury";
import { CheckRow, LoadError, useDirectory } from "@/components/org/bami/common";
import { Alert, Badge, Button, Card, Field, Input, Modal, PageTitle, Spinner, Stat } from "@/components/ui";

const TONE: Record<Exercise["status"], "green" | "gold" | "neutral"> = { OPEN: "green", CLOSING: "gold", CLOSED: "neutral" };

/**
 * Exercice en cours, ouverture du suivant, et cassation : aperçu par membre (épargne, part des intérêts, dettes retenues,
 * net, reste reporté), contrôle d'équilibre et de liquidité, puis clôture avec une confirmation forte (taper
 * « CASSATION »). La clôture crée une sortie par membre ; chaque approbateur les approuve d'un geste, puis le trésorier
 * les remet, et l'exercice est clos quand toutes sont payées.
 */
export default function ExercisePage() {
  const { t, locale } = useI18n();
  const x = t.bami.exercise;
  const errorText = useErrorText();
  const { orgId, api, can, readOnly } = useActiveOrg();
  const manage = can("org.manage") && !readOnly;
  const canClose = can("funds.manage") && !readOnly;
  const list = useLoad(() => api.exercises(), [api], { cacheKey: `exercises:${orgId}` });
  const { href } = useOrgBase();
  const [opening, setOpening] = useState(false);
  const [preview, setPreview] = useState<CassationPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Un suppléant (règle treasury.substitute_approvers) approuve les parts des approbateurs habituels.
  const substitute = useSubstitute(!can("cash.approve"));
  const [skipped, setSkipped] = useState<CassationApproval["skipped"]>([]);
  const directory = useDirectory(skipped.length > 0);
  const nameOf = (id: string) => directory.find((m) => m.id === id)?.full_name ?? "…";

  const all = [...(list.data ?? [])].sort((a, b) => b.number - a.number);
  const current = all.find((e) => e.status !== "CLOSED") ?? null;
  const past = all.filter((e) => e !== current);

  const compute = async () => {
    if (!current) return;
    setBusy(true);
    setError(null);
    try {
      setPreview(await api.cassationPreview(current.id));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const balanced = preview ? preview.balanced && cassationBalanced(preview.members) : false;

  /** Approbation, remise ou nouvelle demande collective des sorties de la cassation en cours. */
  const step = async (kind: "approve" | "pay" | "rerequest") => {
    if (!current) return;
    setBusy(true);
    setError(null);
    try {
      if (kind === "approve") {
        const r = await api.approveCassation(current.id);
        setNotice(fmt(x.approvedN, { n: r.approved }));
        setSkipped(r.skipped);
      } else if (kind === "rerequest") {
        const r = await api.rerequestCassation(current.id);
        setNotice(r.requested ? fmt(x.rerequestedN, { n: r.requested }) : x.nothingToRerequest);
        setSkipped([]);
      } else {
        const r = await api.payCassation(current.id);
        setNotice(r.status === "CLOSED" ? x.finished : fmt(x.paidN, { n: r.paid }));
      }
      void list.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageTitle
        title={x.title}
        lead={x.lead}
        actions={
          manage &&
          (!current || current.status === "CLOSED") && (
            <Button onClick={() => setOpening(true)}>
              <CalendarPlus className="size-5" aria-hidden /> {x.openNext}
            </Button>
          )
        }
      />
      <div className="space-y-6">
        {notice && <Alert tone="success">{notice}</Alert>}
        {list.error && !list.data && <LoadError error={list.error} />}
        {!list.data ? (
          !list.error && <Spinner label={t.common.loading} />
        ) : !current ? (
          <Alert tone="info">{x.none}</Alert>
        ) : (
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted">{x.current}</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-ink">{current.label}</p>
                <p className="mt-1 text-[16px] text-muted">{fmt(x.from, { from: formatDate(current.starts_on, locale), to: formatDate(current.ends_on, locale) })}</p>
              </div>
              <Badge tone={TONE[current.status]}>{x.statuses[current.status]}</Badge>
            </div>
          </Card>
        )}

        {current && (
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-2xl">
                <h2 className="font-display text-xl font-bold text-ink">{x.cassation}</h2>
                <p className="mt-1 text-[16px] text-muted">{x.cassationLead}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {canClose && current.status === "OPEN" && (
                  <Button variant="secondary" busy={busy} onClick={compute}>
                    <Calculator className="size-5" aria-hidden /> {x.preview}
                  </Button>
                )}
                {current.status !== "OPEN" && <PdfButton load={() => api.cassationPdf(current.id)} filename={`cassation-${current.number}`} />}
              </div>
            </div>
            {current.status === "CLOSING" && (
              <div className="mt-5 space-y-3 rounded-control border border-gold-ink/40 bg-gold-soft p-4">
                <p className="text-[16px] text-ink">{x.closingText}</p>
                <div className="flex flex-wrap gap-2">
                  {(can("cash.approve") || substitute.allowed) && !readOnly && (
                    <Button busy={busy} onClick={() => step("approve")}>
                      <BadgeCheck className="size-5" aria-hidden /> {x.approveAll}
                    </Button>
                  )}
                  {can("cash.request") && !readOnly && (
                    <Button variant="secondary" busy={busy} onClick={() => step("pay")}>
                      <Wallet className="size-5" aria-hidden /> {x.payAll}
                    </Button>
                  )}
                  {can("cash.request") && !readOnly && (
                    <Button variant="ghost" busy={busy} onClick={() => step("rerequest")}>
                      <RotateCcw className="size-5" aria-hidden /> {x.rerequest}
                    </Button>
                  )}
                </div>
                {skipped.length > 0 && (
                  <div className="rounded-control border border-line bg-white px-4 py-3">
                    <p className="text-[15px] font-semibold text-ink">{fmt(x.skippedTitle, { n: skipped.length })}</p>
                    <ul className="mt-2 space-y-1 text-[15px]">
                      {skipped.map((k) => (
                        <li key={k.id}>
                          <b>{nameOf(k.beneficiary_membership_id)}</b> : {t.errors[k.reason] ?? t.bami.errors[k.reason] ?? k.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {error && (
              <div className="mt-4">
                <Alert tone="error">{error}</Alert>
              </div>
            )}
            {preview && (
              <div className="mt-6 space-y-5">
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Stat icon={PiggyBank} label={x.savings} value={formatAmount(preview.totals.savings, locale)} tone="teal" />
                  <Stat icon={TrendingUp} label={x.interestFund} value={formatAmount(preview.interest_total, locale)} tone="green" />
                  <Stat icon={Receipt} label={x.debts} value={formatAmount(preview.totals.retained, locale)} tone="orange" />
                  <Stat icon={Wallet} label={x.net} value={formatAmount(preview.totals.net, locale)} tone="green" />
                </div>
                <Alert tone={balanced ? "success" : "error"}>{balanced ? x.balanced : x.unbalanced}</Alert>
                {preview.open_tontines.length > 0 && <Alert tone="warning">{fmt(x.openTontines, { names: preview.open_tontines.join(", ") })}</Alert>}
                {preview.liquidity_shortfall > 0 && (
                  <Alert tone="error">{fmt(x.shortfall, { liquidity: formatAmount(preview.liquidity, locale), missing: formatAmount(preview.liquidity_shortfall, locale) })}</Alert>
                )}
                {(preview.pending_disbursements ?? []).length > 0 && (
                  <Alert tone="warning">
                    <p className="font-semibold">{x.pendingTitle}</p>
                    <ul className="mt-1 list-disc pl-5">
                      {(preview.pending_disbursements ?? []).map((p) => (
                        <li key={p.id}>
                          {p.label} · {formatAmount(p.amount, locale)} · {t.treasury.disbStatuses[p.status] ?? p.status}
                        </li>
                      ))}
                    </ul>
                    <Link href={href("/sorties")} className="mt-1 inline-block font-semibold underline">
                      {t.shell.disbursements}
                    </Link>
                  </Alert>
                )}
                {(preview.internal_offsets ?? 0) > 0 && <Alert tone="info">{fmt(x.internalOffsets, { amount: formatAmount(preview.internal_offsets ?? 0, locale) })}</Alert>}
                {preview.totals.carried_over > 0 && <Alert tone="info">{fmt(x.carriedOverText, { amount: formatAmount(preview.totals.carried_over, locale) })}</Alert>}
                <div className="overflow-x-auto rounded-card border border-line bg-white">
                  <table className="data-table min-w-[780px]">
                    <thead>
                      <tr>
                        <th>{t.bami.common.member}</th>
                        <th className="text-right">{x.savings}</th>
                        <th className="text-right">{x.interest}</th>
                        <th className="text-right">{x.debts}</th>
                        <th className="text-right">{x.net}</th>
                        <th className="text-right">{x.carriedOver}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.members.map((l) => (
                        <tr key={l.membership_id}>
                          <td className="font-semibold">
                            {l.number ? `${l.number}. ` : ""}
                            {l.full_name}
                          </td>
                          <td className="num text-right">{formatAmount(l.savings, locale)}</td>
                          <td className="num text-right text-green-strong">{formatAmount(l.interest_share, locale, { sign: true })}</td>
                          <td className="num text-right text-orange-strong">{l.retained ? formatAmount(-l.retained, locale) : "—"}</td>
                          <td className="num text-right font-bold">{formatAmount(l.net, locale)}</td>
                          <td className="num text-right text-red-ink">{l.carried_over ? formatAmount(l.carried_over, locale) : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td className="font-bold">{x.totals}</td>
                        <td className="num text-right font-bold">{formatAmount(preview.totals.savings, locale)}</td>
                        <td className="num text-right font-bold">{formatAmount(preview.totals.interest_share, locale)}</td>
                        <td className="num text-right font-bold">{formatAmount(-preview.totals.retained, locale)}</td>
                        <td className="num text-right font-extrabold">{formatAmount(preview.totals.net, locale)}</td>
                        <td className="num text-right font-bold">{formatAmount(preview.totals.carried_over, locale)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                {canClose && (
                  <div className="flex justify-end">
                    {/* Le serveur refuse la clôture tant que les caisses ne couvrent pas le partage (liquidity_shortfall). */}
                    <Button variant="danger" disabled={!balanced || preview.liquidity_shortfall > 0 || (preview.pending_disbursements ?? []).length > 0} onClick={() => setClosing(true)}>
                      <Lock className="size-5" aria-hidden /> {x.close}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </Card>
        )}

        {past.length > 0 && (
          <Card>
            <h2 className="font-display text-lg font-bold text-ink">{x.history}</h2>
            <ul className="mt-3 divide-y divide-line">
              {past.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-[16px] font-semibold">{e.label}</p>
                    <p className="text-[14px] text-muted">{fmt(x.from, { from: formatDate(e.starts_on, locale), to: formatDate(e.ends_on, locale) })}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={TONE[e.status]}>{x.statuses[e.status]}</Badge>
                    <PdfButton load={() => api.cassationPdf(e.id)} filename={`cassation-${e.number}`} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      <OpenDialog
        open={opening}
        onClose={() => setOpening(false)}
        onDone={() => {
          setOpening(false);
          setNotice(x.opened);
          void list.reload();
        }}
      />
      {current && preview && (
        <CloseDialog
          open={closing}
          total={preview.totals.net}
          openTontines={preview.open_tontines.length}
          onClose={() => setClosing(false)}
          onConfirm={async (force) => {
            await api.cassation(current.id, force);
            setClosing(false);
            setPreview(null);
            setNotice(x.closed);
            void list.reload();
          }}
        />
      )}
    </>
  );
}

function OpenDialog({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const { t } = useI18n();
  const x = t.bami.exercise;
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const [label, setLabel] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.openExercise({ label: label.trim(), starts_on: from, ends_on: to });
      onDone();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title={x.openTitle}>
      <form onSubmit={submit} className="space-y-4">
        <Field label={x.label} htmlFor="ex-label">
          <Input id="ex-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder={x.labelPlaceholder} required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={x.startsOn} htmlFor="ex-from">
            <Input id="ex-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} required />
          </Field>
          <Field label={x.endsOn} htmlFor="ex-to">
            <Input id="ex-to" type="date" min={from || undefined} value={to} onChange={(e) => setTo(e.target.value)} required />
          </Field>
        </div>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" busy={busy}>
            {x.openNext}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function CloseDialog({ open, total, openTontines, onClose, onConfirm }: { open: boolean; total: number; openTontines: number; onClose: () => void; onConfirm: (force: boolean) => Promise<void> }) {
  const { t, locale } = useI18n();
  const x = t.bami.exercise;
  const errorText = useErrorText();
  const [word, setWord] = useState("");
  const [force, setForce] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ok = word.trim().toUpperCase() === x.closeWord && (openTontines === 0 || force);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={x.closeTitle}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button
            variant="danger"
            busy={busy}
            disabled={!ok}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                await onConfirm(force);
              } catch (e) {
                setError(errorText(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Lock className="size-5" aria-hidden /> {x.close}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-[16px]">
        <p>{fmt(x.closeText, { total: formatAmount(total, locale) })}</p>
        {openTontines > 0 && <CheckRow id="cl-force" label={x.force} checked={force} onChange={setForce} />}
        <Field label={x.closeType} htmlFor="cl-word">
          <Input id="cl-word" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
        </Field>
        {error && <Alert tone="error">{error}</Alert>}
      </div>
    </Modal>
  );
}
