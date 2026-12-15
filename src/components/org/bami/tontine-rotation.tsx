"use client";

/** Onglet « Rotation » d'une tontine : ordre de passage, tirages, bénéficiaires. */
import { useState } from "react";
import { Dices, ShieldAlert } from "lucide-react";
import { fmt } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import type { Tontine } from "@/lib/api/types";
import { formatAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { Alert, Badge, Button, Spinner } from "@/components/ui";
import { ConfirmDialog, LoadError } from "./common";
import { pendingRedraw } from "@/lib/bami";
import { useSession } from "@/lib/session";

export function RotationTab({ tontine }: { tontine: Tontine }) {
  const { t, locale } = useI18n();
  const r = t.bami.tontines.rotation;
  const { orgId, api, can, readOnly } = useActiveOrg();
  const rot = useLoad(() => api.tontineRotation(tontine.id), [api, tontine.id], { cacheKey: `trot:${orgId}:${tontine.id}` });
  const canCall = (can("sanctions.manual") || can("org.manage")) && !readOnly;
  // La rotation donne l'avaliseur de chaque nom ; l'identifiant de l'aval (pour l'appeler) vient de la liste des avals.
  const guarantees = useLoad(() => api.guarantees({ status: "ACTIVE" }), [api], { enabled: canCall, cacheKey: `guar-active:${orgId}` });
  const guaranteeOf = (positionId: string) => guarantees.data?.find((g) => g.beneficiary_position_id === positionId && !g.loan_id);
  const [drawing, setDrawing] = useState(false);
  const [calling, setCalling] = useState<{ id: string; name: string } | null>(null);
  const { me } = useSession();
  const [notice, setNotice] = useState<string | null>(null);
  const items = rot.data?.items ?? [];
  const eaten = items.filter((x) => x.has_eaten).length;
  // Ceux qui ont bouffé d'abord (dans l'ordre des séances), puis ceux qui attendent, dans l'ordre de passage.
  const rank = new Map((rot.data?.order ?? []).map((id, i) => [id, i + 1]));
  const awardOf = (x: (typeof items)[number]) => x.received[0] ?? x.pending[0];
  const sorted = [...items].sort((a, b) => {
    if (a.has_eaten !== b.has_eaten) return a.has_eaten ? -1 : 1;
    if (a.has_eaten) return (awardOf(a)?.session_number ?? 999) - (awardOf(b)?.session_number ?? 999);
    return (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999) || a.label.localeCompare(b.label);
  });
  // La rotation porte la tontine à jour (le tirage la modifie) : on lit l'état du tirage là.
  const drawnAt = rot.data?.tontine.drawn_at ?? tontine.drawn_at;
  const manageDraw = can("sessions.manage") && !readOnly && tontine.settings.order === "initial_draw" && eaten === 0 && items.length > 0;
  const canDraw = manageDraw && !drawnAt;
  // Journal des tirages (ajout seul) : un nouveau tirage est demandé avec un motif, puis confirmé par une autre personne.
  const draws = useLoad(() => api.draws(tontine.id), [api, tontine.id], { enabled: tontine.settings.order === "initial_draw", cacheKey: `draws:${orgId}:${tontine.id}` });
  const log = draws.data ?? [];
  const pending = pendingRedraw(log);
  const [redrawing, setRedrawing] = useState<"request" | "confirm" | null>(null);
  const errorText = useErrorText();
  const cancelMine = async () => {
    try {
      await api.cancelRedraw(tontine.id);
      setNotice(r.requestCancelled);
      void draws.reload();
    } catch (e) {
      setNotice(errorText(e));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Badge tone="green">{fmt(r.eatenCount, { n: eaten })}</Badge>
          <Badge tone="gold">{fmt(r.waitingCount, { n: items.length - eaten })}</Badge>
          {drawnAt && <Badge tone="blue">{fmt(r.drawn, { date: formatDate(drawnAt, locale) })}</Badge>}
        </div>
        {canDraw && (
          <Button variant="secondary" onClick={() => setDrawing(true)}>
            <Dices className="size-5" aria-hidden /> {r.draw}
          </Button>
        )}
        {manageDraw && drawnAt && !pending && (
          <Button variant="ghost" onClick={() => setRedrawing("request")}>
            <Dices className="size-5" aria-hidden /> {r.redraw}
          </Button>
        )}
        {manageDraw && pending && pending.requested_by !== me?.id && (
          <Button variant="danger" onClick={() => setRedrawing("confirm")}>
            <Dices className="size-5" aria-hidden /> {r.confirmRedraw}
          </Button>
        )}
      </div>
      {notice && <Alert tone="success">{notice}</Alert>}
      {pending && (
        <Alert tone="warning">
          {fmt(pending.requested_by === me?.id ? r.redrawPendingMine : r.redrawPending, { reason: pending.reason ?? "" })} {r.expires}
          {pending.requested_by === me?.id && (
            <Button variant="secondary" className="ml-3 mt-2 min-h-10 px-3 text-sm" onClick={() => void cancelMine()}>
              {r.cancelRequest}
            </Button>
          )}
        </Alert>
      )}
      {rot.error && !rot.data && <LoadError error={rot.error} />}
      {!rot.data ? (
        !rot.error && <Spinner label={t.common.loading} />
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-white shadow-soft">
          <table className="data-table min-w-[720px]">
            <thead>
              <tr>
                <th>{r.position}</th>
                <th>{r.beneficiary}</th>
                <th>{r.session}</th>
                <th className="text-right">{r.received}</th>
                <th>{r.guarantor}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((x) => {
                const award = awardOf(x);
                const g = guaranteeOf(x.id);
                return (
                <tr key={x.id}>
                  <td className="num font-semibold">{x.has_eaten ? <Badge tone="green">{t.bami.tontines.positions.eaten}</Badge> : rank.get(x.id) ?? "—"}</td>
                  <td>
                    <p className="font-semibold text-ink">{x.label}</p>
                    {(x.full_name && x.full_name !== x.label) || x.weight < 1 ? (
                      <p className="text-[14px] text-muted">
                        {[x.full_name !== x.label ? x.full_name : null, x.weight < 1 ? t.bami.tontines.positions.half : null].filter(Boolean).join(" · ")}
                      </p>
                    ) : null}
                  </td>
                  <td>{award?.session_number ? `n° ${award.session_number}` : x.has_eaten ? "—" : <Badge tone="gold">{t.bami.tontines.positions.waiting}</Badge>}</td>
                  <td className="num text-right font-semibold">{award ? formatAmount(award.net, locale) : "—"}</td>
                  <td>
                    {x.guarantor ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{x.guarantor.full_name}</span>
                        <Badge tone={x.guarantor.status === "CALLED" ? "red" : x.guarantor.status === "PENDING" ? "gold" : x.guarantor.status === "ACTIVE" ? "blue" : "neutral"}>{t.bami.guarantees.statuses[x.guarantor.status]}</Badge>
                        {/* Le serveur refuse l'appel (nothing_to_call) tant que le bénéficiaire n'a aucune échéance en défaut. */}
                        {x.has_eaten && x.guarantor.status === "ACTIVE" && g && canCall && (
                          // Double regard : un premier membre du bureau demande l'appel, un second le confirme.
                          g.call_requested_by === me?.id ? (
                            <span className="text-[14px] font-semibold text-gold-ink">{r.callPending}</span>
                          ) : (
                            <Button variant="danger" className="min-h-10 px-3 text-sm" onClick={() => setCalling({ id: g.id, name: x.guarantor!.full_name ?? "" })}>
                              <ShieldAlert className="size-4" aria-hidden /> {g.call_requested_by ? r.confirmCall : r.callGuarantor}
                            </Button>
                          )
                        )}
                      </div>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {log.length > 0 && (
        <div className="rounded-card border border-line bg-white p-5 shadow-soft">
          <h3 className="font-display text-base font-bold text-ink">{r.drawLog}</h3>
          <ul className="mt-3 space-y-2 text-[15px]">
            {log.map((x) => (
              <li key={x.id} className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-semibold">{formatDate(x.created_at, locale)}</span>
                <span>· {x.kind === "order" ? (x.confirmed_by ? r.logRedraw : r.logDraw) : x.kind === "redraw_cancel" ? r.logCancel : x.kind === "redraw_request" ? r.logRequest : r.logSessionDraw}</span>
                {x.reason && <span className="text-muted">· {x.reason}</span>}
                {x.seed && <span className="num text-[13px] text-muted">· {fmt(r.logSeed, { seed: x.seed })}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <ConfirmDialog
        open={redrawing === "request"}
        title={r.redraw}
        text={r.redrawText}
        confirmLabel={r.redraw}
        danger
        reason={{ label: t.bami.common.reason, required: true }}
        onClose={() => setRedrawing(null)}
        onConfirm={async (reason) => {
          await api.redraw(tontine.id, reason);
          setNotice(r.redrawRequested);
          void draws.reload();
        }}
      />
      <ConfirmDialog
        open={redrawing === "confirm"}
        title={r.confirmRedraw}
        text={pending ? fmt(r.confirmRedrawText, { reason: pending.reason ?? "" }) : ""}
        confirmLabel={r.confirmRedraw}
        danger
        onClose={() => setRedrawing(null)}
        onConfirm={async () => {
          const res = await api.redraw(tontine.id);
          setNotice(res.pending_second_approval ? r.redrawRequested : r.redrawDone);
          void rot.reload();
          void draws.reload();
        }}
      />
      <ConfirmDialog
        open={drawing}
        title={r.draw}
        text={r.drawConfirm}
        confirmLabel={r.draw}
        onClose={() => setDrawing(false)}
        onConfirm={async () => {
          await api.drawOrder(tontine.id);
          void rot.reload();
          void draws.reload();
        }}
      />
      <ConfirmDialog
        open={!!calling}
        title={r.callGuarantor}
        text={calling ? fmt(r.callConfirm, { name: calling.name }) : ""}
        confirmLabel={r.callGuarantor}
        danger
        onClose={() => setCalling(null)}
        onConfirm={async () => {
          if (!calling) return;
          const res = await api.callGuarantee(calling.id);
          setNotice(res.pending_second_approval ? fmt(r.callRequested, { amount: formatAmount(res.amount ?? 0, locale) }) : r.called);
          void rot.reload();
          void guarantees.reload();
        }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Séances : le lot de la tontine, séance par séance
