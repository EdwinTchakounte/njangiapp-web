"use client";

import { Coins, PiggyBank, Repeat, Users } from "lucide-react";
import { use, useState } from "react";
import { fmt } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import { WITHDRAWAL_REFUNDS, type WithdrawalRefund } from "@/lib/api/types";
import { formatAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { LoadError } from "@/components/org/bami/common";
import { NamesTab, RotationTab, SessionsTab } from "@/components/org/bami/tontine-tabs";
import { Alert, Badge, Card, Field, PageTitle, Select, Spinner, Stat, Tabs } from "@/components/ui";

type Tab = "names" | "rotation" | "sessions";

/** Fiche d'une tontine : noms (ajout, cession, retrait), rotation (ordre, qui a bouffé, avaliseurs), lots par séance. */
export default function TontinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, locale } = useI18n();
  const b = t.bami.tontines;
  const { orgId, api, can, readOnly } = useActiveOrg();
  const errorText = useErrorText();
  const [saveError, setSaveError] = useState<string | null>(null);
  const tontine = useLoad(() => api.tontine(id), [api, id], { cacheKey: `tontine:${orgId}:${id}` });
  const [tab, setTab] = useState<Tab>("rotation");

  if (tontine.error && !tontine.data) return <div className="pt-8"><LoadError error={tontine.error} /></div>;
  if (!tontine.data) return <Spinner label={t.common.loading} />;
  const tt = tontine.data;
  const total = tt.turns ?? 0;
  const served = tt.turns_served ?? 0;

  return (
    <>
      <PageTitle
        title={tt.name}
        crumbs={[{ label: tt.name }]}
        lead={b.orders[tt.settings?.order ?? "initial_draw"]}
        actions={<Badge tone={tt.status === "OPEN" ? "green" : "neutral"}>{tt.status === "OPEN" ? b.statusOpen : b.statusClosed}</Badge>}
      />
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={Coins} tone="orange" label={b.stake} value={formatAmount(tt.stake, locale)} />
          <Stat icon={Users} tone="blue" label={b.names} value={tt.names ?? "—"} />
          <Stat icon={Repeat} label={b.turns} value={fmt(b.turnsServed, { served, total })} tone="green" />
          <Stat icon={PiggyBank} tone="teal" label={b.balance} value={formatAmount(tt.balance, locale)} />
        </div>
        <WithdrawalRefundCard
          value={tt.settings?.withdrawal_refund ?? "next_collection"}
          editable={can("funds.manage") && !readOnly && tt.status === "OPEN"}
          error={saveError}
          onChange={async (v) => {
            setSaveError(null);
            try {
              await api.updateTontine(tt.id, { settings: { withdrawal_refund: v } });
              void tontine.reload();
            } catch (err) {
              setSaveError(errorText(err));
            }
          }}
        />
        <Tabs<Tab>
          label={tt.name}
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "rotation", label: b.tabs.rotation },
            { id: "names", label: b.tabs.names, count: tt.names },
            { id: "sessions", label: b.tabs.sessions },
          ]}
        />
        {tab === "names" && <NamesTab tontine={tt} onChanged={() => void tontine.reload()} />}
        {tab === "rotation" && <RotationTab tontine={tt} />}
        {tab === "sessions" && <SessionsTab tontine={tt} />}
      </div>
    </>
  );
}

/** Réglage propre à la tontine : qui rembourse un nom retiré avant d'avoir bouffé (chaque réunion choisit). */
function WithdrawalRefundCard({ value, editable, error, onChange }: {
  value: WithdrawalRefund;
  editable: boolean;
  error: string | null;
  onChange: (v: WithdrawalRefund) => void;
}) {
  const { t } = useI18n();
  const b = t.bami.tontines;
  return (
    <Card>
      <div className="grid gap-3 sm:grid-cols-[1fr_minmax(0,22rem)] sm:items-start">
        <div>
          <h3 className="font-display text-base font-bold">{b.withdrawalRefund}</h3>
          <p className="mt-1 text-[15px] text-muted">{b.withdrawalRefundsHint[value]}</p>
        </div>
        {editable ? (
          <Field label={b.withdrawalRefundWho} htmlFor="t-refund">
            <Select id="t-refund" value={value} onChange={(e) => onChange(e.target.value as WithdrawalRefund)}>
              {WITHDRAWAL_REFUNDS.map((m) => (
                <option key={m} value={m}>
                  {b.withdrawalRefunds[m]}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          <p className="font-semibold text-ink">{b.withdrawalRefunds[value]}</p>
        )}
      </div>
      {error && <div className="mt-3"><Alert tone="error">{error}</Alert></div>}
    </Card>
  );
}
