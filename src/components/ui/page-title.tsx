"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { useShellChrome, type Crumb } from "@/components/shell/app-shell";
import { IconBubble } from "./icon-bubble";
import type { Tone } from "./tone";

/**
 * En-tête de page. Dans la coquille des espaces connectés (AppShell) : fil d'Ariane (espace › rubrique › `crumbs`),
 * bulle d'icône de la rubrique (reprise de la navigation, ou `icon`), titre, texte d'introduction et actions à droite.
 * Ailleurs (pages publiques), un simple titre précédé d'un sur-titre facultatif.
 */
export function PageTitle({
  title,
  lead,
  actions,
  eyebrow,
  crumbs,
  icon,
  tone,
}: {
  title: string;
  lead?: ReactNode;
  actions?: ReactNode;
  eyebrow?: string;
  /** Maillons ajoutés après ceux de la coquille (ex. la séance n° 3 dans « Séances »). */
  crumbs?: Crumb[];
  icon?: LucideIcon;
  tone?: Tone;
}) {
  const { base, inShell, section } = useShellChrome();
  if (inShell) {
    const trail = [...base, ...(crumbs ?? [])];
    // Le dernier maillon est la page elle-même : inutile de le répéter s'il porte le titre.
    const shown = trail.length > 1 && trail[trail.length - 1]?.label === title ? trail.slice(0, -1) : trail;
    const Icon = icon ?? section?.icon;
    return (
      <header className="mb-7 pb-1 pt-6 lg:pt-8">
        {shown.length > 0 && (
          <nav aria-label="Fil d'Ariane" className="mb-4">
            <ol className="flex flex-wrap items-center gap-1 text-[14.5px] text-muted">
              {shown.map((c, i) => (
                <li key={i} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight className="size-4 text-faint" aria-hidden />}
                  {c.href ? (
                    <Link href={c.href} className="rounded px-0.5 font-medium text-muted transition hover:text-green-strong">
                      {c.label}
                    </Link>
                  ) : (
                    <span className="px-0.5 font-medium text-ink">{c.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex min-w-0 items-start gap-4 xl:max-w-[64%]">
            {Icon && <IconBubble icon={Icon} tone={tone ?? section?.tone ?? "green"} size="lg" className="hidden sm:inline-flex" />}
            <div className="min-w-0">
              <h1 className="font-display text-[28px] font-extrabold leading-[1.15] tracking-[-0.025em] text-ink sm:text-[32px]">{title}</h1>
              {lead && <div className="mt-1.5 max-w-3xl text-[16.5px] leading-relaxed text-muted">{lead}</div>}
            </div>
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
        </div>
      </header>
    );
  }
  return (
    <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2.5">{eyebrow}</p>}
        <h1 className="font-display text-[28px] font-extrabold leading-[1.12] tracking-[-0.025em] text-ink sm:text-[32px]">{title}</h1>
        {lead && <div className="mt-2 max-w-2xl text-[15.5px] leading-relaxed text-muted">{lead}</div>}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </header>
  );
}
