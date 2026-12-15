"use client";

import { Check, Download, Globe, ShieldCheck, Smartphone } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { formatBytes, type ApkInfo } from "@/lib/app-release";
import { Alert } from "@/components/ui";
import { SitePage } from "./chrome";
import { PageHero, Section, Steps } from "./decor";
import { IconBubble } from "@/components/ui/icon-bubble";
import { PhoneMock } from "./phone";

export function AppPageView({ info }: { info: ApkInfo }) {
  const { locale, t } = useI18n();
  const p = t.appPage;
  return (
    <SitePage>
      <PageHero eyebrow={t.site.app.eyebrow} title={p.title} lead={p.lead} aside={<PhoneMock />}>
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:justify-start">
          {info.available ? (
            <a href="/njangiapp.apk" className="inline-flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-green px-7 text-base font-semibold text-white shadow-button transition hover:-translate-y-0.5 hover:bg-green-strong">
              <Download className="size-5" aria-hidden /> {p.download}
            </a>
          ) : (
            <span className="inline-flex h-14 cursor-not-allowed items-center justify-center gap-2 rounded-full border border-line bg-subtle px-7 text-base font-semibold text-faint">
              <Download className="size-5" aria-hidden /> {p.download}
            </span>
          )}
        </div>
        <dl className="mx-auto mt-6 flex max-w-md flex-wrap justify-center gap-x-6 gap-y-2 text-[13.5px] text-muted lg:mx-0 lg:justify-start">
          <div className="flex gap-1.5">
            <dt>{p.version}</dt>
            <dd className="num font-semibold text-ink">{info.version}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt>{p.size}</dt>
            <dd className="num font-semibold text-ink">{formatBytes(info.sizeBytes, locale)}</dd>
          </div>
          {info.updatedAt && (
            <div className="flex gap-1.5">
              <dt>{p.updated}</dt>
              <dd className="font-semibold text-ink">{formatDate(info.updatedAt, locale)}</dd>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <Smartphone className="size-4 text-green" strokeWidth={1.75} aria-hidden />
            <dd>{p.android}</dd>
          </div>
        </dl>
      </PageHero>

      <Section className="pb-0 sm:pb-0">
        {!info.available && (
          <div className="mb-8">
            <Alert tone="warning">{p.unavailable}</Alert>
          </div>
        )}
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {p.features.map((f) => (
            <li key={f} className="reveal flex items-center gap-3 rounded-[20px] border border-line bg-white p-4 text-[15px] font-semibold text-ink shadow-soft">
              <IconBubble icon={Check} tone="green" size="sm" />
              {f}
            </li>
          ))}
        </ul>
      </Section>

      <Section>
        <h2 className="type-h2 reveal mb-10 text-ink">{p.stepsTitle}</h2>
        <Steps items={p.steps} columns={4} />
        <div className="mt-8 grid gap-3 md:grid-cols-2">
          <p className="reveal flex items-start gap-3 rounded-[20px] border border-green/15 bg-green-soft p-4 text-[14.5px] text-green-strong">
            <IconBubble icon={ShieldCheck} tone="green" size="sm" className="bg-white" /> {p.safety}
          </p>
          <p className="reveal flex items-start gap-3 rounded-[20px] border border-line bg-white p-4 text-[14.5px] text-muted">
            <IconBubble icon={Globe} tone="blue" size="sm" /> {p.webAlt}
          </p>
        </div>
      </Section>
    </SitePage>
  );
}
