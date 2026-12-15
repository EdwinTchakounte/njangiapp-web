"use client";

import { TrendingUp } from "lucide-react";
import { IconBubble } from "@/components/ui/icon-bubble";
import { formatDate, formatXaf, useI18n } from "@/i18n/provider";
import type { TierStatus } from "@/lib/api/types";

/**
 * Palier du forfait dépassé (grille ZT-TAR-002 v0.3) : les invitations restent acceptées, le bureau est prévenu que la
 * tranche supérieure s'appliquera au prochain renouvellement. Bandeau sobre ; le texte vient du serveur (FR et EN), qui
 * ne l'envoie qu'au bureau.
 */
export function TierNoticeBanner({ notice }: { notice?: TierStatus | null }) {
  const { locale, t } = useI18n();
  if (!notice?.over) return null;
  const en = locale === "en";
  const title = notice.message ? (en ? notice.message.title_en : notice.message.title_fr) : t.admin.tierOver;
  const body = notice.message ? (en ? notice.message.body_en : notice.message.body_fr) : t.org.tierFallback;
  const renewal = notice.renewal_plan;
  return (
    <div role="status" data-testid="tier-notice" className="mb-6 rounded-card border border-gold-ink/15 bg-gold-soft px-5 py-4 text-ink">
      <p className="flex items-center gap-3 text-[16px] font-semibold text-ink">
        <IconBubble icon={TrendingUp} tone="gold" size="sm" className="bg-white" />
        {title}
      </p>
      <div className="mt-2 text-[16px] sm:pl-12">
        <p className="leading-relaxed text-ink/85">{body}</p>
        <dl className="mt-3 grid gap-2 text-[15px] sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-1.5">
          <div className="flex flex-col sm:flex-row sm:gap-1.5">
            <dt className="text-muted">{t.org.tierMembers}</dt>
            <dd className="num font-semibold">
              {notice.members} / {notice.limit}
            </dd>
          </div>
          {renewal && (
            <div className="flex flex-col sm:flex-row sm:gap-1.5">
              <dt className="text-muted">{t.org.tierRenewal}</dt>
              <dd className="font-semibold">
                {en ? renewal.name_en : renewal.name_fr} · {formatXaf(renewal.price_xaf, locale)}
              </dd>
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:gap-1.5">
            <dt className="text-muted">{t.org.tierEnds}</dt>
            <dd className="font-semibold">{formatDate(notice.ends_at, locale)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
