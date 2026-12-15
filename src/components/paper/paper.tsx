import Image from "next/image";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { BRAND } from "@/components/ui/logo";

/**
 * Feuille « papier » des états (compte rendu, état financier, situation d'un adhérent) : fond blanc, ombre douce, filets
 * `line`, en-tête logo + réunion à gauche, type de document et date à droite, filet vert sous l'en-tête. Même ordre de
 * lecture que les PDF produits par l'API (docs/03-seances-cotisations-etats.md §4).
 */
export function PaperSheet({
  docType,
  organization,
  subtitle,
  meta,
  children,
  footer,
  className,
  logoUrl,
}: {
  docType: string;
  organization: string;
  subtitle?: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  logoUrl?: string | null;
}) {
  return (
    <article className={cx("paper mx-auto w-full max-w-[860px] px-5 py-7 sm:px-10 sm:py-10", className)}>
      <header className="flex flex-col gap-4 border-b-2 border-green pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          {logoUrl ? (
            // Logo de la réunion (fichier public de l'API) : <img> simple, la CSP l'autorise.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="size-12 shrink-0 rounded-full object-cover" />
          ) : (
            <Image src={BRAND.full.src} alt="NjangiApp" width={BRAND.full.w} height={BRAND.full.h} className="h-14 w-auto shrink-0" />
          )}
          <div className="min-w-0">
            <p className="line-clamp-2 font-display text-[17px] font-bold leading-tight text-ink">{organization}</p>
            {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
          </div>
        </div>
        <div className="shrink-0 sm:text-right">
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-orange-strong">{docType}</p>
          {meta && <div className="mt-1 text-[13px] text-muted">{meta}</div>}
        </div>
      </header>
      <div className="mt-6 space-y-7 text-[14px] text-ink">{children}</div>
      {footer && <footer className="mt-10 border-t border-line pt-4 text-[11.5px] text-muted">{footer}</footer>}
    </article>
  );
}

/** Titre de bloc à l'intérieur d'une feuille. */
export function PaperHeading({ children }: { children: ReactNode }) {
  return <h3 className="mb-2 font-display text-[13px] font-bold uppercase tracking-[0.12em] text-green-strong">{children}</h3>;
}

/** Tableau sobre : filets fins, une ligne sur deux légèrement teintée, montants alignés à droite. */
export function PaperTable({ head, rows, foot, numeric = [] }: { head: ReactNode[]; rows: ReactNode[][]; foot?: ReactNode[]; numeric?: number[] }) {
  const al = (i: number) => (numeric.includes(i) ? "r num" : undefined);
  return (
    <div className="-mx-1 overflow-x-auto">
      <table className="paper-table">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className={numeric.includes(i) ? "r" : undefined}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, j) => (
            <tr key={j}>
              {r.map((c, i) => (
                <td key={i} className={al(i)}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {foot && (
          <tfoot>
            <tr>
              {foot.map((c, i) => (
                <td key={i} className={al(i)}>
                  {c}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

/** Chiffres clés en tête de feuille (libellé au-dessus, montant en gros). */
export function PaperFigures({ items }: { items: { label: string; value: string; tone?: "green" | "orange" | "red" }[] }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-px overflow-hidden rounded-[14px] border border-line bg-line">
      {items.map((x) => (
        <div key={x.label} className="bg-subtle px-4 py-3">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{x.label}</dt>
          <dd className={cx("num mt-1 font-display text-[19px] font-bold", x.tone === "green" ? "text-green-strong" : x.tone === "orange" ? "text-orange-strong" : x.tone === "red" ? "text-red-ink" : "text-ink")}>{x.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Cadres de signature (président, secrétaire). */
export function SignatureBoxes({ labels }: { labels: string[] }) {
  return (
    <div className="grid gap-6 pt-2 sm:grid-cols-2">
      {labels.map((l) => (
        <div key={l}>
          <p className="text-[12px] font-semibold text-muted">{l}</p>
          <div className="mt-2 h-20 rounded-[12px] border border-dashed border-line-strong" />
        </div>
      ))}
    </div>
  );
}
