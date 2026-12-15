"use client";

import Link from "next/link";
import { BookOpen, Download, Smartphone, Users } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { formatBytes } from "@/lib/app-release";
import type { GuideInfo } from "@/lib/guides";
import { cx } from "@/lib/cx";
import { SitePage } from "./chrome";
import { IconBubble } from "@/components/ui/icon-bubble";
import { PageHero, Section } from "./decor";

const ICONS = { bureau: Users, adherent: BookOpen } as const;

export function GuidesPageView({ guides }: { guides: GuideInfo[] }) {
  const { locale, t } = useI18n();
  const p = t.guidesPage;
  return (
    <SitePage>
      <PageHero eyebrow={p.updated} title={p.title} lead={p.lead} center />

      <Section labelledBy="guides-liste" className="pt-12 sm:pt-16">
        <h2 id="guides-liste" className="sr-only">
          {p.title}
        </h2>
        <ul className="grid gap-5 md:grid-cols-2">
          {guides.map((g) => {
            const item = p.items[g.id];
            const Icon = ICONS[g.id];
            return (
              <li key={g.id} className="flex flex-col rounded-sheet border border-line bg-white p-6 shadow-soft sm:p-8">
                <IconBubble icon={Icon} tone="gold" size="lg" />
                <h3 className="type-h3 mt-5 text-ink">{item.title}</h3>
                <p className="mt-1.5 text-[15px] font-semibold text-orange-strong">
                  {p.audience} : {item.audience}
                </p>
                <p className="mt-3 flex-1 text-[16px] leading-relaxed text-muted">{item.d}</p>
                <dl className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] text-muted">
                  <div>
                    <dt className="sr-only">Pages</dt>
                    <dd className="num font-semibold text-ink">{p.pages.replace("{n}", String(g.pages))}</dd>
                  </div>
                  {g.sizeBytes && (
                    <div className="flex gap-1.5">
                      <dt>{p.size}</dt>
                      <dd className="num font-semibold text-ink">{formatBytes(g.sizeBytes, locale)}</dd>
                    </div>
                  )}
                  {g.updatedAt && (
                    <div>
                      <dd>{formatDate(g.updatedAt, locale)}</dd>
                    </div>
                  )}
                </dl>
                {g.available ? (
                  <a
                    href={g.url}
                    download
                    className="mt-6 inline-flex h-14 items-center justify-center gap-2 rounded-full bg-green px-7 text-base font-semibold text-white shadow-button transition hover:-translate-y-0.5 hover:bg-green-strong"
                  >
                    <Download className="size-5" aria-hidden="true" /> {p.download}
                  </a>
                ) : (
                  <span className={cx("mt-6 inline-flex h-14 items-center justify-center rounded-full border border-line bg-subtle px-7 text-base font-semibold text-muted")}>
                    {p.unavailable}
                  </span>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-8 flex flex-col items-start gap-5 rounded-sheet border border-green/15 bg-green-soft/60 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-4">
            <IconBubble icon={Smartphone} tone="blue" size="lg" className="bg-white" />
            <div>
              <h3 className="type-h4 text-ink">{p.appTitle}</h3>
              <p className="mt-1 text-[15.5px] text-muted">{p.appText}</p>
            </div>
          </div>
          <Link href={`/${locale}/application`} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-green px-6 font-semibold text-white shadow-button transition hover:-translate-y-0.5 hover:bg-green-strong">
            <Download className="size-5" aria-hidden="true" /> {p.appCta}
          </Link>
        </div>

        <p className="mt-8 text-center text-[15px] text-muted">
          {p.help}{" "}
          <a href={`mailto:${t.site.contactEmail}`} className="font-semibold text-green-strong underline-offset-4 hover:underline">
            {t.site.contactEmail}
          </a>
        </p>
      </Section>
    </SitePage>
  );
}
