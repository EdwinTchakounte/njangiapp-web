"use client";

import Link from "next/link";
import { use, useState, type FormEvent } from "react";
import { ArrowLeft, Gavel, RefreshCw, Trophy } from "lucide-react";
import { fmt } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import type { Award, Bid } from "@/lib/api/types";
import { groupAwards, lotNet, pendingRedraw } from "@/lib/bami";
import { useSession } from "@/lib/session";
import { formatAmount, parseAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { useOrgBase } from "@/components/org/org-base";
import { AmountInput } from "@/components/org/treasury";
import { CheckRow, ConfirmDialog, LoadError, MemberSelect, SumRow, useDirectory } from "@/components/org/bami/common";
import { Alert, Button, Card, Field, IconBubble, Input, Modal, PageTitle, Select, Spinner, cx } from "@/components/ui";

/** Heure d'une offre (« 15:42 ») : les offres d'une enchère se suivent dans la même séance. */
function formatTime(iso: string, locale: "fr" | "en"): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString(locale === "en" ? "en-GB" : "fr-FR", { hour: "2-digit", minute: "2-digit" });
}

/**
 * Enchère en séance, écran plein pour le bureau : noms éligibles, saisie rapide d'une offre annoncée dans la salle,
 * meilleure offre mise en avant avec le net qu'elle laisserait, historique, puis « Adjuger » (partenaire d'un
 * demi-nom, avaliseur). Rafraîchi toutes les 5 s pour suivre les offres notées depuis un autre poste.
 */
export default function AuctionPage({ params }: { params: Promise<{ id: string; sessionId: string }> }) {
  const { id, sessionId } = use(params);
  const { t, locale } = useI18n();
  const a = t.bami.auction;
  const errorText = useErrorText();
  const { orgId, api, can, readOnly } = useActiveOrg();
  const { href } = useOrgBase();
  const tontine = useLoad(() => api.tontine(id), [api, id], { cacheKey: `tontine:${orgId}:${id}` });
  // Lot en jeu : le lot d'un tour pour cette séance, tel que le serveur le calcule.
  const lot = useLoad(() => api.tontineLot(id, sessionId), [api, id, sessionId]);
  const auction = useLoad(() => api.auction(id, sessionId), [api, id, sessionId], { pollMs: 5_000 });
  const directory = useDirectory();
  const [position, setPosition] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adjudicating, setAdjudicating] = useState(false);
  const [guarantor, setGuarantor] = useState("");
  const [partner, setPartner] = useState("");
  const [done, setDone] = useState<Award | null>(null);
  const [withdrawing, setWithdrawing] = useState<Bid | null>(null);
  const [redraw, setRedraw] = useState(false);
  const [redrawReason, setRedrawReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const { me } = useSession();

  const data = auction.data;
  const best = data?.best ?? null;
  const gross = lot.data?.per_turn ?? 0;
  const settings = tontine.data?.settings;
  const winner = data?.eligible.find((e) => e.id === best?.position_id);
  // Un demi-nom reçoit la moitié du lot d'un tour ; l'offre d'une paire de demi-noms est partagée moitié-moitié avec son
  // partenaire (docs/06 §10).
  const share = winner?.weight ?? 1;
  const projected = lotNet(Math.round(gross * share), { auction: Math.round((best?.amount ?? 0) * share) });
  // Un demi-nom bouffe avec un autre demi-nom : son partenaire est désigné à l'adjudication.
  const needsPartner = !!winner && winner.weight < 1;
  const open = data?.status === "open" && !done;
  // Relance du sort de la séance : demandée avec un motif, confirmée par une autre personne (journal des tirages).
  const draws = useLoad(() => api.draws(id), [api, id], { enabled: !!auction.data?.drawn || !!auction.data?.pending_redraw });
  const pendingSort = auction.data?.pending_redraw ? pendingRedraw(draws.data ?? [], sessionId) : null;
  const mineSort = !!pendingSort && pendingSort.requested_by === me?.id;
  // Sans offre, le sort désigne le bénéficiaire de la séance : il s'impose, plus d'offre possible.
  const canBid = can("contributions.record") && !readOnly && open && !data?.drawn;
  // Le demandeur d'une relance du sort ne peut ni la confirmer ni adjuger : une autre personne le fera.
  const canClose = can("cash.request") && !readOnly && open && !mineSort;

  const record = async (e: FormEvent) => {
    e.preventDefault();
    const n = parseAmount(amount);
    if (!position || !n || !data) return;
    if (n < data.next_minimum) return setError(fmt(a.minimum, { amount: formatAmount(data.next_minimum, locale) }));
    // Une offre ne dépasse pas ce que le nom recevrait : le lot d'un tour, ou sa moitié pour un demi-nom.
    const cap = (data.eligible.find((p) => p.id === position)?.weight ?? 1) < 1 ? data.maximum_half : data.maximum;
    if (n > cap) return setError(fmt(a.aboveLot, { amount: formatAmount(cap, locale) }));
    setBusy(true);
    setError(null);
    try {
      await api.bid(id, sessionId, { position_id: position, amount: n });
      setAmount("");
      setPosition("");
      await auction.reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (auction.error && !data) return <div className="pt-8"><LoadError error={auction.error} /></div>;
  if (!data || !tontine.data) return <Spinner label={t.common.loading} />;

  return (
    <>
      <PageTitle
        title={fmt(a.title, { tontine: tontine.data.name })}
        crumbs={[{ label: tontine.data.name, href: href(`/tontines/${id}`) }]}
        lead={a.lead}
        actions={
          <>
            <Link href={href(`/seances/${sessionId}`)} className="inline-flex min-h-12 items-center gap-2 rounded-control border border-line bg-white px-4 font-semibold text-ink hover:bg-white">
              <ArrowLeft className="size-5" aria-hidden /> {a.back}
            </Link>
            <Button variant="secondary" onClick={() => void auction.reload()}>
              <RefreshCw className="size-5" aria-hidden /> {a.refresh}
            </Button>
          </>
        }
      />
      {done && (
        <div className="mb-5">
          <Alert tone="success">
            {a.done}
            {done.guarantor ? ` ${t.bami.guarantees.awaitingConsent}` : ""}
          </Alert>
        </div>
      )}
      {notice && (
        <div className="mb-5">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}
      {data.drawn && open && (
        <div className="mb-5">
          <Alert tone="info">{data.pending_redraw ? a.drawnPending : a.drawn}</Alert>
        </div>
      )}
      {pendingSort && open && (
        <div className="mb-5">
          <Alert tone="warning">
            {fmt(mineSort ? a.redrawMine : a.redrawOther, { reason: pendingSort.reason ?? "" })} {t.bami.tontines.rotation.expires}
            <span className="mt-2 flex flex-wrap gap-2">
              {mineSort ? (
                <Button
                  variant="secondary"
                  className="min-h-10 px-3 text-sm"
                  onClick={async () => {
                    try {
                      await api.cancelRedraw(id, sessionId);
                      setNotice(t.bami.tontines.rotation.requestCancelled);
                      void auction.reload();
                      void draws.reload();
                    } catch (e) {
                      setError(errorText(e));
                    }
                  }}
                >
                  {t.bami.tontines.rotation.cancelRequest}
                </Button>
              ) : (
                canClose && (
                  <Button variant="danger" className="min-h-10 px-3 text-sm" onClick={() => setAdjudicating(true)}>
                    {a.confirmRedraw}
                  </Button>
                )
              )}
            </span>
          </Alert>
        </div>
      )}
      {data.status === "closed" && !done && (
        <div className="mb-5">
          <Alert tone="info">{a.closed}</Alert>
        </div>
      )}
      <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        <div className="space-y-5">
          <section className="relative overflow-hidden rounded-card border border-line bg-[linear-gradient(180deg,var(--color-orange-soft)_0%,#fff_75%)] p-6 shadow-soft sm:p-8">
            <span className="bg-brand absolute inset-x-0 top-0 h-1" aria-hidden="true" />
            <div className="grid gap-6 2xl:grid-cols-2">
              <div>
                <p className="text-[14px] font-semibold uppercase tracking-[0.1em] text-muted">{a.gross}</p>
                <p className="num mt-2 font-display text-[34px] font-extrabold leading-none text-green-strong sm:text-[42px]">{formatAmount(gross, locale)}</p>
              </div>
              <div className="border-t border-line pt-5 2xl:border-l 2xl:border-t-0 2xl:pl-6 2xl:pt-0">
                <p className="text-[14px] font-semibold uppercase tracking-[0.1em] text-muted">{a.best}</p>
                {best ? (
                  <>
                    <p className="num mt-2 font-display text-[34px] font-extrabold leading-none text-orange-strong sm:text-[42px]">{formatAmount(best.amount, locale)}</p>
                    <p className="mt-3 flex items-center gap-2.5 text-[18px] font-semibold text-ink">
                      <IconBubble icon={Trophy} tone="gold" size="sm" /> {best.label}
                    </p>
                    <p className="mt-1 text-[16px] text-muted">{fmt(a.netIfWins, { net: formatAmount(projected.net, locale) })}</p>
                  </>
                ) : (
                  <p className="mt-3 text-[20px] font-semibold text-muted">{a.noBid}</p>
                )}
              </div>
            </div>
            {canClose && (
              <div className="mt-6 border-t border-line pt-5">
                <Button className="w-full sm:w-auto" onClick={() => setAdjudicating(true)}>
                  <Gavel className="size-5" aria-hidden /> {a.adjudicate}
                </Button>
                {!best && !data.drawn && <p className="mt-2 text-[15px] text-muted">{a.withoutBid}</p>}
              </div>
            )}
          </section>

          {canBid && (
            <Card>
              <form onSubmit={record} className="grid gap-4 sm:grid-cols-[1fr_220px_auto] sm:items-end">
                <Field label={a.bidder} htmlFor="bid-pos">
                  <Select id="bid-pos" value={position} onChange={(e) => setPosition(e.target.value)} required className="text-[17px]">
                    <option value="">—</option>
                    {data.eligible.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={a.amount} htmlFor="bid-amount">
                  <AmountInput id="bid-amount" value={amount} onChange={setAmount} required />
                </Field>
                <Button type="submit" busy={busy} disabled={!position || !amount} className="min-h-14 text-[16px]">
                  {a.record}
                </Button>
              </form>
              <p className="mt-3 text-[15px] font-semibold text-muted">
                {fmt(a.minimum, { amount: formatAmount(data.next_minimum, locale) })} · {fmt(a.maximum, { full: formatAmount(data.maximum, locale), half: formatAmount(data.maximum_half, locale) })}
              </p>
              {error && !adjudicating && (
                <div className="mt-3">
                  <Alert tone="error">{error}</Alert>
                </div>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <Card>
            <h2 className="font-display text-lg font-bold text-ink">{a.history}</h2>
            {data.bids.length === 0 ? (
              <p className="mt-3 text-[16px] text-muted">{a.noBid}</p>
            ) : (
              <ol className="mt-3 space-y-2">
                {[...data.bids]
                  // Les offres valides d'abord (la meilleure en tête), puis celles au-delà du lot, ignorées.
                  .sort((x, y) => Number(!!x.above_lot) - Number(!!y.above_lot) || y.amount - x.amount || x.created_at.localeCompare(y.created_at))
                  .map((bid) => (
                    <li
                      key={bid.id}
                      className={cx(
                        "flex flex-wrap items-center justify-between gap-3 rounded-control border px-4 py-3",
                        bid.above_lot ? "border-dashed border-line bg-white opacity-80" : best && bid.position_id === best.position_id && bid.amount === best.amount ? "border-gold-ink bg-gold-soft" : "border-line bg-white",
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-[16px] font-semibold text-ink">{bid.label}</p>
                        <p className="text-[13px] text-muted">
                          {formatTime(bid.created_at, locale)}
                          {bid.above_lot ? <span className="ml-2 font-semibold text-red-ink">{a.ignored}</span> : null}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cx("num text-[18px] font-bold", bid.above_lot ? "text-muted line-through" : "text-ink")}>{formatAmount(bid.amount, locale)}</span>
                        {canBid && (
                          <Button variant="ghost" className="min-h-10 px-3 text-sm" onClick={() => setWithdrawing(bid)}>
                            {a.withdraw}
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
              </ol>
            )}
          </Card>
          <Card>
            <h2 className="font-display text-lg font-bold text-ink">
              {a.eligible} <span className="text-[15px] font-semibold text-muted">· {fmt(a.eligibleCount, { n: data.eligible.length })}</span>
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {data.eligible.map((p) => (
                <li key={p.id} className="rounded-chip border border-line bg-white px-3 py-1.5 text-[15px] font-semibold text-ink">
                  {p.label}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={!!withdrawing}
        title={a.withdrawTitle}
        text={withdrawing ? fmt(a.withdrawText, { name: withdrawing.label, amount: formatAmount(withdrawing.amount, locale) }) : ""}
        confirmLabel={a.withdraw}
        danger
        onClose={() => setWithdrawing(null)}
        onConfirm={async () => {
          if (!withdrawing) return;
          await api.withdrawBid(id, sessionId, withdrawing.id);
          await auction.reload();
        }}
      />
      <Modal
        open={adjudicating}
        onClose={() => setAdjudicating(false)}
        title={a.adjudicateTitle}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdjudicating(false)}>
              {t.common.cancel}
            </Button>
            <Button
              busy={busy}
              disabled={(settings?.guarantor === "always" && !guarantor && !redraw) || (redraw && !redrawReason.trim())}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  const res = await api.closeAuction(id, sessionId, {
                    guarantor_membership_id: guarantor || undefined,
                    partner_position_id: partner || undefined,
                    redraw_reason: redraw ? redrawReason.trim() : undefined,
                  });
                  setAdjudicating(false);
                  setRedraw(false);
                  setRedrawReason("");
                  if (res.pending_second_approval) setNotice(a.redrawRequested);
                  else setDone(groupAwards(res.awards)[0] ?? null);
                  void auction.reload();
                  void draws.reload();
                } catch (err) {
                  setError(errorText(err));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Gavel className="size-5" aria-hidden /> {a.adjudicate}
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-[16px]">
          <p>{best && winner ? fmt(a.adjudicateText, { name: winner.label, amount: formatAmount(best.amount, locale) }) : a.withoutBid}</p>
          <div className="rounded-control border border-line bg-white px-4 py-2">
            <SumRow label={t.bami.tontines.lot.gross} value={projected.gross} />
            <SumRow label={t.bami.tontines.lot.auction} value={projected.auction} tone="minus" />
            <SumRow label={t.bami.tontines.lot.net} value={projected.net} strong />
          </div>
          {needsPartner && (
            <Field label={t.bami.tontines.lot.pickHalf} hint={a.partnerHint} htmlFor="adj-partner">
              <Select id="adj-partner" value={partner} onChange={(e) => setPartner(e.target.value)}>
                <option value="">{a.partnerAuto}</option>
                {data.eligible
                  .filter((p) => p.weight < 1 && p.id !== winner?.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
              </Select>
            </Field>
          )}
          {settings && settings.guarantor !== "none" && (
            <Field label={t.bami.tontines.lot.pickGuarantor} hint={t.bami.tontines.guarantorRules[settings.guarantor]} htmlFor="adj-guar">
              <MemberSelect id="adj-guar" value={guarantor} onChange={setGuarantor} members={directory} exclude={winner ? [winner.membership_id] : []} placeholder={t.bami.common.none} />
            </Field>
          )}
          {data.drawn && !data.pending_redraw && (
            <div className="space-y-3 rounded-control border border-line bg-white p-3">
              <CheckRow id="adj-redraw" label={a.redraw} hint={a.redrawHint} checked={redraw} onChange={setRedraw} />
              {redraw && (
                <Field label={t.bami.common.reason} htmlFor="adj-redraw-reason">
                  <Input id="adj-redraw-reason" value={redrawReason} onChange={(e) => setRedrawReason(e.target.value)} required />
                </Field>
              )}
            </div>
          )}
          {error && <Alert tone="error">{error}</Alert>}
        </div>
      </Modal>
    </>
  );
}
