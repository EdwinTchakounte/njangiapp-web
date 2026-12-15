"use client";

import { useState } from "react";
import { House } from "lucide-react";
import { fmt } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import type { SessionDetail } from "@/lib/api/types";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { SessionLot } from "@/components/org/session-lot";
import { Alert, Button, Field, Modal, Spinner } from "@/components/ui";
import { isMissingRoute, LoadError, MemberSelect, useDirectory } from "./common";
import { TontineLotCard } from "./tontine-lot";

/**
 * Onglet « Lot » d'une séance : un lot par tontine ouverte. Si le serveur n'a pas encore les tontines multiples, l'ancien
 * lot unique (caisse tontine) reste affiché.
 */
export function SessionLots({ session }: { session: SessionDetail }) {
  const { t } = useI18n();
  const { orgId, api } = useActiveOrg();
  const tontines = useLoad(() => api.tontines(), [api], { cacheKey: `tontines:${orgId}` });
  if (tontines.error && !tontines.data) return isMissingRoute(tontines.error) ? <SessionLot session={session} /> : <LoadError error={tontines.error} />;
  if (!tontines.data) return <Spinner label={t.common.loading} />;
  const open = tontines.data.filter((x) => x.status === "OPEN");
  if (open.length === 0) return <Alert tone="info">{t.bami.tontines.lot.noTontine}</Alert>;
  return (
    <div className="space-y-4">
      <p className="text-[16px] text-muted">{t.bami.tontines.lot.perTontine}</p>
      {open.map((x) => (
        <TontineLotCard key={x.id} tontine={x} session={session} compact />
      ))}
    </div>
  );
}

/** Hôte de la séance (réception tournante) : affichage, et changement par qui gère les séances. */
export function SessionHost({ session, onChanged }: { session: SessionDetail; onChanged: () => void }) {
  const { t } = useI18n();
  const h = t.bami.sessions;
  const errorText = useErrorText();
  const { api, can, readOnly } = useActiveOrg();
  const [open, setOpen] = useState(false);
  // Le serveur ne renvoie que l'identifiant de l'hôte : son nom vient de l'annuaire des membres.
  const members = useDirectory(open || !!session.host_membership_id);
  const hostName = members.find((m) => m.id === session.host_membership_id)?.full_name;
  const [host, setHost] = useState(session.host_membership_id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editable = can("sessions.manage") && !readOnly && session.status !== "CLOSED" && session.status !== "CANCELLED";
  if (!session.host_membership_id && !editable) return null;
  return (
    <>
      <span className="inline-flex flex-wrap items-center gap-2 text-[15px]">
        <House className="size-4 text-green-strong" aria-hidden />
        <span className="text-muted">{h.host} :</span>
        <b className="text-ink">{session.host_membership_id ? hostName ?? "…" : h.noHost}</b>
        {editable && (
          <button type="button" onClick={() => setOpen(true)} className="rounded font-semibold text-green-strong underline-offset-4 hover:underline">
            {h.changeHost}
          </button>
        )}
      </span>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={fmt(h.hostTitle, { n: session.number })}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button
              busy={busy}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  await api.setHost(session.id, host || null);
                  setOpen(false);
                  onChanged();
                } catch (e) {
                  setError(errorText(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {t.common.save}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={h.host} htmlFor="host-member">
            <MemberSelect id="host-member" value={host} onChange={setHost} members={members} placeholder={h.noHost} />
          </Field>
          {error && <Alert tone="error">{error}</Alert>}
        </div>
      </Modal>
    </>
  );
}
