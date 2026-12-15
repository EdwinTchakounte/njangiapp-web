"use client";

/** Onglet « Séances » d'une tontine : collecte et lot de chaque séance. */
import Link from "next/link";
import { useState } from "react";
import { Gavel, HandCoins } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import type { Session, Tontine } from "@/lib/api/types";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { useOrgBase } from "@/components/org/org-base";
import { SessionBadge } from "@/components/org/bits";
import { EmptyState, Spinner, cx , buttonClass } from "@/components/ui";
import { LoadError } from "./common";
import { TontineLotCard } from "./tontine-lot";

export function SessionsTab({ tontine }: { tontine: Tontine }) {
  const { t } = useI18n();
  const { orgId, api } = useActiveOrg();
  const { href } = useOrgBase();
  const sessions = useLoad(() => api.sessions().then((p) => p.items), [api], { cacheKey: `sessions:${orgId}` });
  const [current, setCurrent] = useState<string | null>(null);
  if (sessions.error && !sessions.data) return <LoadError error={sessions.error} />;
  if (!sessions.data) return <Spinner label={t.common.loading} />;
  const list = [...sessions.data].filter((s: Session) => s.status !== "CANCELLED").sort((a, b) => b.scheduled_on.localeCompare(a.scheduled_on));
  const live = list.find((s) => s.status === "OPEN" || s.status === "COLLECTION_CLOSED");
  const selected = list.find((s) => s.id === (current ?? live?.id ?? list[0]?.id));
  return (
    <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
      <ul className="space-y-2">
        {list.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => setCurrent(s.id)}
              className={cx(
                "flex w-full items-center justify-between gap-2 rounded-control border px-4 py-3 text-left transition",
                selected?.id === s.id ? "border-green bg-green-soft" : "border-line bg-white hover:border-green/30",
              )}
            >
              <span className="text-[16px] font-semibold text-ink">n° {s.number}</span>
              <SessionBadge status={s.status} />
            </button>
          </li>
        ))}
      </ul>
      <div className="space-y-3">
        {selected ? (
          <>
            <TontineLotCard tontine={tontine} session={selected} />
            {tontine.settings?.order === "auction" && (selected.status === "OPEN" || selected.status === "COLLECTION_CLOSED") && (
              <Link href={href(`/tontines/${tontine.id}/enchere/${selected.id}`)} className={buttonClass("primary")}>
                <Gavel className="size-5" aria-hidden /> {t.bami.tontines.lot.openAuction}
              </Link>
            )}
          </>
        ) : (
          <EmptyState icon={HandCoins} title={t.sessions.empty} />
        )}
      </div>
    </div>
  );
}
