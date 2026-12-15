"use client";

import { useState } from "react";
import { ShieldCheck, ShieldQuestion } from "lucide-react";
import { fmt } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import type { Guarantee, GuaranteeStatus } from "@/lib/api/types";
import { formatAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { Alert, Badge, Button, Card, CardHeader } from "@/components/ui";
import { ConfirmDialog } from "./common";

const TONE: Record<GuaranteeStatus, "gold" | "neutral" | "blue" | "red" | "green"> = { PENDING: "gold", DECLINED: "neutral", ACTIVE: "blue", CALLED: "red", RELEASED: "neutral" };

/** Demandes d'aval adressées au membre connecté et restées sans réponse (pour « À faire » et « Mon espace »). */
export function usePendingGuarantees(membershipId: string | null | undefined) {
  const { orgId, api } = useActiveOrg();
  const list = useLoad(() => api.guarantees({ status: "PENDING" }), [api], { enabled: !!membershipId, cacheKey: `guar-pending:${orgId}` });
  const items = (list.data ?? []).filter((x) => x.status === "PENDING" && x.guarantor.id === membershipId);
  return { items, reload: list.reload };
}

/**
 * « Avals à accepter » : un membre m'a désigné comme avaliseur (tour de tontine ou prêt). Seul mon compte peut
 * accepter ou refuser ; tant que je n'ai pas accepté, la remise ne peut pas être approuvée.
 */
export function PendingGuarantees({ membershipId, onChanged }: { membershipId: string; onChanged?: () => void }) {
  const { t } = useI18n();
  const g = t.bami.guarantees;
  const errorText = useErrorText();
  const { api, readOnly } = useActiveOrg();
  const pending = usePendingGuarantees(membershipId);
  const [busy, setBusy] = useState<string | null>(null);
  const [declining, setDeclining] = useState<Guarantee | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (pending.items.length === 0 && !notice) return null;
  const done = (msg: string) => {
    setNotice(msg);
    void pending.reload();
    onChanged?.();
  };
  return (
    <Card className="border-gold-ink/50 bg-gold-soft/40">
      <CardHeader as="h2" icon={ShieldQuestion} tone="gold" title={g.toAccept} className="mb-3" />
      {pending.items.length > 0 && <p className="mt-1 max-w-3xl text-[16px] text-muted">{g.toAcceptLead}</p>}
      {notice && (
        <div className="mt-3">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}
      {error && (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <ul className="mt-4 space-y-3">
        {pending.items.map((x) => (
          <li key={x.id} className="flex flex-col gap-3 rounded-control border border-line bg-white px-4 py-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-[17px] font-semibold text-ink">{fmt(g.askedBy, { name: x.beneficiary.full_name ?? "—" })}</p>
              <p className="text-[15px] text-muted">{x.loan_id ? g.forLoan : g.forTontine}</p>
            </div>
            {!readOnly && (
              <div className="flex flex-wrap gap-2">
                <Button
                  busy={busy === x.id}
                  onClick={async () => {
                    setBusy(x.id);
                    setError(null);
                    try {
                      await api.acceptGuarantee(x.id);
                      done(fmt(g.accepted, { name: x.beneficiary.full_name ?? "" }));
                    } catch (e) {
                      setError(errorText(e));
                    } finally {
                      setBusy(null);
                    }
                  }}
                >
                  <ShieldCheck className="size-5" aria-hidden /> {g.accept}
                </Button>
                <Button variant="secondary" onClick={() => setDeclining(x)}>
                  {g.decline}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={!!declining}
        title={declining ? fmt(g.declineTitle, { name: declining.beneficiary.full_name ?? "" }) : ""}
        text={g.declineText}
        confirmLabel={g.decline}
        danger
        onClose={() => setDeclining(null)}
        onConfirm={async () => {
          if (!declining) return;
          await api.declineGuarantee(declining.id);
          done(g.declined);
        }}
      />
    </Card>
  );
}

/** « Mon espace » : les noms dont je suis l'avaliseur, et mon propre avaliseur, avec leur état. */
export function MyGuarantees({ membershipId }: { membershipId: string }) {
  const { t, locale } = useI18n();
  const g = t.bami.guarantees;
  const { orgId, api } = useActiveOrg();
  const list = useLoad(() => api.guarantees(), [api], { cacheKey: `guar:${orgId}` });
  const items = (list.data ?? []).filter((x) => x.guarantor.id === membershipId || x.beneficiary.id === membershipId);
  // Les demandes sans réponse sont dans « Avals à accepter ».
  const mine = items.filter((x) => x.guarantor.id === membershipId && x.status !== "PENDING");
  const forMe = items.filter((x) => x.beneficiary.id === membershipId);
  if (items.length === 0) return null;
  return (
    <Card>
      <CardHeader as="h2" icon={ShieldCheck} tone="green" title={g.title} className="mb-3" />
      <div className="mt-3 grid gap-5 md:grid-cols-2">
        {forMe.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.06em] text-muted">{g.forMe}</p>
            <ul className="space-y-2">
              {forMe.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line bg-white px-4 py-3">
                  <span className="text-[16px] font-semibold">
                    {x.guarantor.full_name}
                    <span className="font-normal text-muted"> · {x.loan_id ? t.bami.loans.title : t.bami.tontines.title}</span>
                  </span>
                  <Badge tone={TONE[x.status]}>{g.statuses[x.status]}</Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
        {mine.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.06em] text-muted">{g.mine}</p>
            <ul className="space-y-2">
              {mine.map((x) => (
                <li key={x.id} className="rounded-control border border-line bg-white px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[16px] font-semibold">
                      {x.beneficiary.full_name}
                      <span className="font-normal text-muted"> · {x.loan_id ? t.bami.loans.title : t.bami.tontines.title}</span>
                    </span>
                    <Badge tone={TONE[x.status]}>{g.statuses[x.status]}</Badge>
                  </div>
                  {x.amount_called ? <p className="mt-1 text-[15px] font-semibold text-red-ink">{fmt(g.defaulted, { amount: formatAmount(x.amount_called, locale) })}</p> : null}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
}
