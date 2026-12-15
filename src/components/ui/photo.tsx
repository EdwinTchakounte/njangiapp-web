"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { useI18n } from "@/i18n/provider";
import { cx } from "@/lib/cx";
import { PHOTOS, type Photo as PhotoInfo, type PhotoKey } from "@/lib/photos";

/**
 * Photo du registre, recadrée pour remplir son cadre (`className` donne la taille et le rayon). `children` se pose
 * par-dessus (légende, voile). `decorative` : image d'ambiance, ignorée des lecteurs d'écran.
 */
export function Photo({ name, className, sizes = "(min-width: 1024px) 50vw, 100vw", priority = false, decorative = false, children }: { name: PhotoKey; className?: string; sizes?: string; priority?: boolean; decorative?: boolean; children?: ReactNode }) {
  const { locale } = useI18n();
  const p: PhotoInfo = PHOTOS[name];
  return (
    <div className={cx("relative overflow-hidden bg-subtle", className)}>
      <Image src={p.src} alt={decorative ? "" : p.alt[locale]} fill sizes={sizes} priority={priority} className="object-cover" style={{ objectPosition: p.focus }} />
      {children}
    </div>
  );
}

/** Crédits des photos (auteur et licence), exigés par les licences Creative Commons. */
export function PhotoCredits() {
  const { locale, t } = useI18n();
  const link = "font-semibold text-green-strong underline-offset-4 hover:underline";
  return (
    <section id="credits-photo" aria-labelledby="credits-photo-t" className="mt-10 scroll-mt-28">
      <h2 id="credits-photo-t" className="font-display text-lg font-bold text-ink sm:text-xl">
        {t.site.photos.title}
      </h2>
      <p className="mt-3 text-[15.5px] leading-relaxed text-ink">{t.site.photos.lead}</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {Object.entries(PHOTOS).map(([key, p]) => (
          <li key={key} className="flex items-center gap-3 rounded-[18px] border border-line bg-white p-3 text-[13.5px] text-muted">
            <Photo name={key as PhotoKey} decorative sizes="72px" className="size-[72px] shrink-0 rounded-[12px]" />
            <span className="min-w-0">
              <a href={p.credit.page} className={link}>{p.credit.title}</a>
              <span className="block">{p.alt[locale]}</span>
              <span className="block">
                {p.credit.author}, <a href={p.credit.licenseUrl} className={link}>{p.credit.license}</a>
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
