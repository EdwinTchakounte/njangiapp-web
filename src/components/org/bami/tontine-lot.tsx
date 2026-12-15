"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { HandCoins } from "lucide-react";
import { fmt } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import type { Award, Session, Tontine } from "@/lib/api/types";
import { groupAwards } from "@/lib/bami";
import { formatAmount, parseAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { useOrgBase } from "@/components/org/org-base";
import { AmountInput } from "@/components/org/treasury";
import { Alert, Badge, Button, Card, Field, Input, Modal, Select, Spinner, cx , buttonClass } from "@/components/ui";
import { LoadError, MemberSelect, SumRow, useDirectory } from "./common";

const AWARD_TONE: Record<Award["status"], "gold" | "blue" | "green" | "neutral"> = { PROPOSED: "gold", APPROVED: "blue", PAID: "green", CANCELLED: "neutral" };

/**
 * Lot d'une tontine pour une séance : collecté, lot d'un tour, retenue dégressive proposée, tours déjà proposés. Hors
 * enchère, le bureau propose ici le tour (nom entier, ou deux demi-noms), avec l'avaliseur si la tontine l'exige ; la
 * remise suit ensuite le circuit des sorties de caisse.
 */
export function TontineLotCard({ tontine, session, compact }: { tontine: Tontine; session: Session; compact?: boolean }) {
  const { t, locale } = useI18n();
  const l = t.bami.tontines.lot;
  const { orgId, api, can, readOnly } = useActiveOrg();
  const { href } = useOrgBase();
  const lot = useLoad(() => api.tontineLot(tontine.id, session.id), [api, tontine.id, session.id], { cacheKey: `tlot:${orgId}:${tontine.id}:${session.id}` });
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const live = session.status === "OPEN" || session.status === "COLLECTION_CLOSED";
  const auction = tontine.settings.order === "auction";
  const awards = groupAwards((lot.data?.awards ?? []).filter((a) => a.status !== "CANCELLED"));
  const canPropose = can("cash.request") && !readOnly && live && !auction && (lot.data?.turns_remaining_at_session ?? 0) > 0;

  return (
    <Card className={cx(compact && "p-4 sm:p-5")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-ink">{tontine.name}</h3>
          <p className="text-[15px] text-muted">
            {formatAmount(tontine.stake, locale)} · {t.bami.tontines.orders[tontine.settings.order]}
          </p>
        </div>
        {canPropose && (
          <Button onClick={() => setOpen(true)}>
            <HandCoins className="size-5" aria-hidden /> {l.propose}
          </Button>
        )}
        {auction && live && can("contributions.record") && !readOnly && (
          <Link href={href(`/tontines/${tontine.id}/enchere/${session.id}`)} className={buttonClass("primary")}>
            {l.openAuction}
          </Link>
        )}
      </div>
      {notice && (
        <div className="mt-3">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}
      {lot.error && !lot.data ? (
        <div className="mt-3">
          <LoadError error={lot.error} />
        </div>
      ) : !lot.data ? (
        <Spinner label={t.common.loading} />
      ) : (
        <>
          <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
            <SumRow label={l.collected} value={lot.data.collected} />
            <SumRow label={l.theoretical} value={lot.data.theoretical} />
          </div>
          <div className="mt-2 max-w-md">
            <SumRow label={l.gross} value={lot.data.per_turn} strong />
            {lot.data.suggested_discount > 0 && <SumRow label={l.discount} value={lot.data.suggested_discount} tone="minus" />}
          </div>
          {awards.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-sm font-semibold uppercase tracking-[0.06em] text-muted">{l.awards}</p>
              <ul className="space-y-2">
                {awards.map((a) => (
                  <li key={a.id} className="rounded-control border border-line bg-white px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[16px] font-semibold text-ink">{a.positions.map((p) => p.label).join(" + ")}</span>
                      <Badge tone={AWARD_TONE[a.status]}>{t.treasury.disbStatuses[a.status === "PROPOSED" ? "REQUESTED" : a.status] ?? a.status}</Badge>
                    </div>
                    <div className="mt-2 grid gap-x-6 text-[15px] sm:grid-cols-4">
                      <span>
                        {l.gross} : <b className="num">{formatAmount(a.gross, locale)}</b>
                      </span>
                      <span>
                        {l.auction} : <b className="num">{formatAmount(a.auction_amount, locale)}</b>
                      </span>
                      <span>
                        {l.discount} : <b className="num">{formatAmount(a.discount, locale)}</b>
                      </span>
                      <span>
                        {l.net} : <b className="num text-green-strong">{formatAmount(a.net, locale)}</b>
                      </span>
                    </div>
                    {a.guarantor && (
                      <p className="mt-1 text-[14px] text-muted">
                        {l.pickGuarantor} : {a.guarantor.full_name}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      <ProposeDialog
        open={open}
        tontine={tontine}
        session={session}
        eligible={lot.data?.eligible ?? []}
        lotAmount={lot.data?.suggested_amount ?? 0}
        onClose={() => setOpen(false)}
        onDone={(a) => {
          setOpen(false);
          if (a)
            setNotice(
              fmt(l.proposed, { net: formatAmount(a.net, locale), name: a.positions.map((p) => p.full_name ?? p.label).join(", ") }) +
                (a.guarantor ? ` ${t.bami.guarantees.awaitingConsent}` : ""),
            );
          void lot.reload();
        }}
      />
    </Card>
  );
}

function ProposeDialog({
  open,
  tontine,
  session,
  eligible,
  lotAmount,
  onClose,
  onDone,
}: {
  open: boolean;
  tontine: Tontine;
  session: Session;
  eligible: { id: string; label: string; weight: number; membership_id: string }[];
  /** Lot d'un tour calculé par le serveur : au-delà, l'assemblée doit avoir voté (référence exigée). */
  lotAmount: number;
  onClose: () => void;
  onDone: (a: Award | null) => void;
}) {
  const { t, locale } = useI18n();
  const l = t.bami.tontines.lot;
  const errorText = useErrorText();
  const { api } = useActiveOrg();
  const directory = useDirectory(open);
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [guarantor, setGuarantor] = useState("");
  const [amount, setAmount] = useState("");
  const [vote, setVote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const firstPos = eligible.find((p) => p.id === first);
  const needsPair = !!firstPos && firstPos.weight < 1;
  const typed = parseAmount(amount);
  const aboveLot = typed !== null && typed > lotAmount;
  const beneficiaries = [firstPos?.membership_id, eligible.find((p) => p.id === second)?.membership_id].filter((x): x is string => !!x);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const rows = await api.proposeAward(tontine.id, session.id, {
        positions: [first, ...(needsPair && second ? [second] : [])],
        guarantor_membership_id: guarantor || undefined,
        amount: typed ?? undefined,
        vote_reference: aboveLot ? vote.trim() : undefined,
      });
      setFirst("");
      setSecond("");
      setGuarantor("");
      setAmount("");
      setVote("");
      onDone(groupAwards(rows)[0] ?? null);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={fmt(l.proposeTitle, { tontine: tontine.name })}>
      <form onSubmit={submit} className="space-y-4">
        <Field label={l.pickPositions} htmlFor="pr-first">
          <Select id="pr-first" value={first} onChange={(e) => setFirst(e.target.value)} required>
            <option value="">—</option>
            {eligible.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
                {p.weight < 1 ? ` (${t.bami.tontines.positions.half})` : ""}
              </option>
            ))}
          </Select>
        </Field>
        {needsPair && (
          <Field label={l.pickHalf} htmlFor="pr-second">
            <Select id="pr-second" value={second} onChange={(e) => setSecond(e.target.value)} required>
              <option value="">—</option>
              {eligible
                .filter((p) => p.weight < 1 && p.id !== first)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
            </Select>
          </Field>
        )}
        {tontine.settings.guarantor !== "none" && (
          <Field label={l.pickGuarantor} hint={t.bami.tontines.guarantorRules[tontine.settings.guarantor]} htmlFor="pr-guar">
            <MemberSelect id="pr-guar" value={guarantor} onChange={setGuarantor} members={directory} exclude={beneficiaries} placeholder={t.bami.common.none} required={tontine.settings.guarantor === "always"} />
          </Field>
        )}
        <Field label={l.amount} hint={fmt(l.amountHint, { lot: formatAmount(lotAmount, locale) })} htmlFor="pr-amount">
          <AmountInput id="pr-amount" value={amount} onChange={setAmount} />
        </Field>
        {aboveLot && (
          <Field label={l.vote} hint={l.voteHint} htmlFor="pr-vote">
            <Input id="pr-vote" value={vote} onChange={(e) => setVote(e.target.value)} required />
          </Field>
        )}
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" busy={busy} disabled={!first || (needsPair && !second) || (aboveLot && !vote.trim())}>
            {l.propose}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
