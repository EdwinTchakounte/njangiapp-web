"use client";

/** Onglet « Noms » d'une tontine : positions, ajout d'un nom, cession. */
import { useState, type FormEvent } from "react";
import { Plus, UserPlus } from "lucide-react";
import { fmt } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import type { Tontine, TontinePosition } from "@/lib/api/types";
import { formatAmount, parseAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { AmountInput } from "@/components/org/treasury";
import { Alert, Badge, Button, EmptyState, Field, Input, Modal, Spinner, cx } from "@/components/ui";
import { ConfirmDialog, LoadError, MemberSelect, useDirectory } from "./common";

// ---------------------------------------------------------------------------------------------------------------
// Noms

export function NamesTab({ tontine, onChanged }: { tontine: Tontine; onChanged: () => void }) {
  const { t, locale } = useI18n();
  const p = t.bami.tontines.positions;
  const { orgId, api, can, readOnly } = useActiveOrg();
  const manage = can("members.manage") && !readOnly;
  const list = useLoad(() => api.positions(tontine.id), [api, tontine.id], { cacheKey: `positions:${orgId}:${tontine.id}` });
  const [adding, setAdding] = useState(false);
  const [ceding, setCeding] = useState<TontinePosition | null>(null);
  const [withdrawing, setWithdrawing] = useState<TontinePosition | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const refresh = () => {
    void list.reload();
    onChanged();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[16px] text-muted">{fmt(p.count, { n: (list.data ?? []).filter((x) => x.status === "ACTIVE").length })}</p>
        {manage && tontine.status === "OPEN" && (
          <Button onClick={() => setAdding(true)}>
            <UserPlus className="size-5" aria-hidden /> {p.add}
          </Button>
        )}
      </div>
      {notice && <Alert tone="success">{notice}</Alert>}
      {list.error && !list.data && <LoadError error={list.error} />}
      {!list.data ? (
        !list.error && <Spinner label={t.common.loading} />
      ) : list.data.length === 0 ? (
        <EmptyState icon={UserPlus} title={fmt(p.count, { n: 0 })} />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-white shadow-soft">
          {list.data.map((pos) => (
            <li key={pos.id} className={cx("flex flex-wrap items-center justify-between gap-3 px-5 py-4", pos.status !== "ACTIVE" && "bg-white/60")}>
              <div className="min-w-0">
                <p className="text-[17px] font-semibold text-ink">{pos.label}</p>
                <p className="mt-0.5 text-[15px] text-muted">
                  {pos.full_name && pos.full_name !== pos.label ? `${pos.full_name} · ` : ""}
                  {pos.weight < 1 ? p.half : p.full} · {formatAmount(tontine.stake * pos.weight, locale)} {t.bami.common.perSession}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {pos.status === "CEDED" ? (
                  <Badge tone="neutral">{p.ceded}</Badge>
                ) : pos.status === "WITHDRAWN" ? (
                  <Badge tone="neutral">{p.withdrawn}</Badge>
                ) : pos.has_eaten ? (
                  <Badge tone="green">{p.eaten}</Badge>
                ) : (
                  <Badge tone="gold">{p.waiting}</Badge>
                )}
                {manage && pos.status === "ACTIVE" && (
                  <>
                    <Button variant="secondary" className="min-h-11 px-3" onClick={() => setCeding(pos)}>
                      {p.cede}
                    </Button>
                    {!pos.has_eaten && (
                      <Button variant="ghost" className="min-h-11 px-3" onClick={() => setWithdrawing(pos)}>
                        {p.withdraw}
                      </Button>
                    )}
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <AddPositionDialog
        open={adding}
        tontine={tontine}
        onClose={() => setAdding(false)}
        onDone={(pos) => {
          setAdding(false);
          setNotice(fmt(p.added, { label: pos.label }));
          refresh();
        }}
      />
      <CedeDialog
        position={ceding}
        tontine={tontine}
        onClose={() => setCeding(null)}
        onDone={() => {
          setCeding(null);
          setNotice(p.cededDone);
          refresh();
        }}
      />
      <ConfirmDialog
        open={!!withdrawing}
        title={withdrawing ? fmt(p.withdrawTitle, { label: withdrawing.label }) : ""}
        text={fmt(p.withdrawHint, { mode: t.bami.tontines.withdrawalRefunds[tontine.settings?.withdrawal_refund ?? "next_collection"].toLowerCase() })}
        confirmLabel={p.withdraw}
        danger
        reason={{ label: t.bami.common.reason, required: true }}
        onClose={() => setWithdrawing(null)}
        onConfirm={async (reason) => {
          if (!withdrawing) return;
          const res = await api.withdrawPosition(tontine.id, withdrawing.id, reason);
          setNotice(
            res.refund > 0
              ? fmt(p.withdrawnModes[res.mode ?? "next_collection"], { amount: formatAmount(res.refund, locale), n: res.debts?.length ?? 0 })
              : p.nothingToRefund,
          );
          refresh();
        }}
      />
    </div>
  );
}

function AddPositionDialog({ open, tontine, onClose, onDone }: { open: boolean; tontine: Tontine; onClose: () => void; onDone: (p: TontinePosition) => void }) {
  const { t } = useI18n();
  const p = t.bami.tontines.positions;
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const members = useDirectory(open);
  const [member, setMember] = useState("");
  const [half, setHalf] = useState(false);
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const pos = await api.addPosition(tontine.id, { membership_id: member, half, label: label.trim() || undefined });
      setMember("");
      setHalf(false);
      setLabel("");
      onDone(pos);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title={p.addTitle}>
      <form onSubmit={submit} className="space-y-4">
        <Field label={t.bami.common.member} htmlFor="ap-member">
          <MemberSelect id="ap-member" value={member} onChange={setMember} members={members} placeholder="—" required />
        </Field>
        {tontine.settings?.half_names && (
          <fieldset className="grid grid-cols-2 gap-2">
            {[false, true].map((h) => (
              <label key={String(h)} className={cx("flex min-h-12 cursor-pointer items-center justify-center rounded-control border text-[16px] font-semibold", half === h ? "border-green bg-green-soft text-green-strong" : "border-line bg-white")}>
                <input type="radio" className="sr-only" checked={half === h} onChange={() => setHalf(h)} />
                {h ? p.half : p.full}
              </label>
            ))}
          </fieldset>
        )}
        <Field label={p.label} hint={p.labelHint} htmlFor="ap-label">
          <Input id="ap-label" value={label} onChange={(e) => setLabel(e.target.value)} />
        </Field>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" busy={busy} disabled={!member}>
            <Plus className="size-5" aria-hidden /> {p.add}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function CedeDialog({ position, tontine, onClose, onDone }: { position: TontinePosition | null; tontine: Tontine; onClose: () => void; onDone: () => void }) {
  const { t } = useI18n();
  const p = t.bami.tontines.positions;
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const members = useDirectory(!!position);
  const [to, setTo] = useState("");
  const [price, setPrice] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!position) return null;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.cedePosition(tontine.id, position.id, { to_membership_id: to, price: parseAmount(price) ?? undefined, reason: reason.trim() });
      setTo("");
      setPrice("");
      setReason("");
      onDone();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open onClose={onClose} title={fmt(p.cedeTitle, { label: position.label })}>
      <form onSubmit={submit} className="space-y-4">
        <Alert tone="info">{p.cedeHint}</Alert>
        <Field label={p.cedeTo} htmlFor="cd-to">
          <MemberSelect id="cd-to" value={to} onChange={setTo} members={members} exclude={[position.membership_id]} placeholder="—" required />
        </Field>
        <Field label={p.cedePrice} htmlFor="cd-price">
          <AmountInput id="cd-price" value={price} onChange={setPrice} />
        </Field>
        <Field label={t.bami.common.reason} htmlFor="cd-reason">
          <Input id="cd-reason" value={reason} onChange={(e) => setReason(e.target.value)} required />
        </Field>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" busy={busy} disabled={!to || !reason.trim()}>
            {p.cede}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Rotation
