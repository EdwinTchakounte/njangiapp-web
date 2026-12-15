"use client";

import Image from "next/image";
import { CalendarDays, CheckCircle2, HandCoins, Home, User, WifiOff } from "lucide-react";
import { IconBubble } from "@/components/ui/icon-bubble";
import { BRAND } from "@/components/ui/logo";
import { useI18n } from "@/i18n/provider";
import { formatAmount } from "@/lib/format";
import { cx } from "@/lib/cx";

/** Téléphone illustratif : l'écran d'accueil de l'application (situation soldée, hors ligne, prochaine séance). */
export function PhoneMock({ className }: { className?: string }) {
  const { locale, t } = useI18n();
  const a = t.site.app;
  return (
    <div className={cx("relative mx-auto w-[270px] sm:w-[300px]", className)} aria-hidden="true">
      <div className="absolute -inset-10 -z-10 rounded-full bg-green-soft blur-[70px]" />
      <div className="rounded-[46px] border-[9px] border-ink bg-white shadow-float">
        <div className="relative flex h-[540px] flex-col overflow-hidden rounded-[37px] bg-subtle">
          <div className="absolute left-1/2 top-2 z-10 h-6 w-24 -translate-x-1/2 rounded-full bg-ink" />
          <div className="px-4 pb-2 pt-11">
            <div className="flex items-center gap-2">
              <Image src={BRAND.markSmall.src} alt="" width={64} height={64} className="size-8" />
              <Image src={BRAND.wordmark.src} alt="" width={BRAND.wordmark.w} height={BRAND.wordmark.h} className="h-auto w-[92px]" />
            </div>
            <div className="relative mt-4 overflow-hidden rounded-[20px] border border-line bg-[linear-gradient(180deg,var(--color-green-soft)_0%,#fff_80%)] p-4 shadow-soft">
              <span className="bg-brand absolute inset-x-0 top-0 h-1" />
              <p className="text-[11.5px] font-semibold text-muted">{a.phoneDue}</p>
              <p className="num mt-1 font-display text-[26px] font-extrabold text-green-strong">{formatAmount(5000, locale)}</p>
              <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-green/15 bg-green-soft px-2.5 py-0.5 text-[11px] font-bold text-green-strong">
                <CheckCircle2 className="size-3.5" strokeWidth={2} /> {a.phoneSettled}
              </span>
            </div>
          </div>
          <div className="flex-1 space-y-2.5 px-4 pt-2">
            <div className="flex items-center gap-2.5 rounded-[16px] border border-gold-ink/10 bg-gold-soft p-2.5 text-[12px] font-semibold text-gold-ink">
              <IconBubble icon={WifiOff} tone="gold" size="xs" className="bg-white" /> {a.phoneOffline}
            </div>
            <div className="rounded-[16px] border border-line bg-white p-3 shadow-soft">
              <p className="flex items-center gap-2 text-[12px] text-muted">
                <IconBubble icon={CalendarDays} tone="green" size="xs" /> {a.phoneNext}
              </p>
              <p className="mt-1.5 font-display text-[15px] font-bold text-ink">{a.phoneDate}</p>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-subtle ring-1 ring-inset ring-line">
                <div className="h-full w-[62%] rounded-full bg-orange" />
              </div>
            </div>
            <div className="space-y-2 rounded-[16px] border border-line bg-white p-3 shadow-soft">
              {[1000, 4000].map((v, i) => (
                <div key={v} className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="flex items-center gap-2 text-muted">
                    <IconBubble icon={HandCoins} tone="green" size="xs" /> {i === 0 ? t.site.heroCard.line1 : t.site.heroCard.line2}
                  </span>
                  <span className="num font-semibold text-green-strong">{formatAmount(v, locale, { sign: true })}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mx-3 mb-3 flex justify-around rounded-[18px] border border-line bg-white py-2 shadow-soft">
            {[Home, CalendarDays, HandCoins, User].map((I, i) => (
              <span key={i} className={cx("flex size-9 items-center justify-center rounded-[12px]", i === 0 ? "bg-green-soft text-green-strong" : "text-faint")}>
                <I className="size-[18px]" strokeWidth={1.75} />
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
