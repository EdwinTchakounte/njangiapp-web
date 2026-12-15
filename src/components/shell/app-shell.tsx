"use client";

/**
 * Coquille des espaces connectés (réunion, console Horus-Lab), pensée pour des adultes qui ne sont pas des habitués de
 * l'informatique : texte de base 17 px, libellés en toutes lettres, cibles de 48 px, contrastes forts.
 *
 * - Rendu blanc et doux (design/DESIGN.md §6) : barre latérale blanche à filet droit, logo en haut, chaque entrée
 *   avec sa bulle d'icône teintée selon son domaine, élément actif en bulle `green-soft`.
 * - Grand écran (≥ 1280 px) : barre latérale fixe sur toute la hauteur, groupes titrés.
 * - Tablette (1024–1279 px) : la même barre, réduite aux pictogrammes par défaut ; « Agrandir le menu » la déplie
 *   (choix mémorisé).
 * - Mobile : barre supérieure avec un bouton « Menu » qui ouvre la navigation en tiroir.
 * - Chaque page pose son titre et son fil d'Ariane avec <PageTitle> (components/ui), qui devient ici la barre
 *   supérieure collante de la page (voir ShellChrome).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ChevronsLeft, ChevronsRight, LogOut, Menu, X } from "lucide-react";
import { IconBubble } from "@/components/ui/icon-bubble";
import { BRAND } from "@/components/ui/logo";
import type { Tone } from "@/components/ui/tone";
import { useI18n } from "@/i18n/provider";
import { cx } from "@/lib/cx";
import { LangSwitch } from "./lang-switch";

export interface ShellNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  badgeLabel?: string;
  external?: boolean;
  /** Entrée racine : active seulement sur son adresse exacte. */
  exact?: boolean;
  /** Teinte de la bulle d'icône (code couleur par domaine, design/DESIGN.md §5). */
  tone?: Tone;
}

export interface ShellNavGroup {
  title?: string;
  items: ShellNavItem[];
}

export interface Crumb {
  label: string;
  href?: string;
}

interface ShellChrome {
  /** Premiers maillons du fil d'Ariane (espace, rubrique), complétés par la page. */
  base: Crumb[];
  inShell: boolean;
  openMenu: () => void;
  /** Rubrique active : son icône et sa teinte servent à l'en-tête de page. */
  section?: { icon: LucideIcon; tone: Tone };
}

const ChromeCtx = createContext<ShellChrome>({ base: [], inShell: false, openMenu: () => {} });

export function useShellChrome(): ShellChrome {
  return useContext(ChromeCtx);
}

const COLLAPSE_KEY = "njangi.sidebar";

function initials(name: string): string {
  return name
    .replace(/[^\p{L}\s-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function AppShell({
  title,
  subtitle,
  logoSrc,
  groups,
  footerLinks = [],
  user,
  userRole,
  onSignOut,
  extraActions,
  children,
}: {
  title: string;
  subtitle: string;
  /** Logo propre à l'espace (réunion) ; par défaut, initiales sur une bulle verte. */
  logoSrc?: string;
  groups: ShellNavGroup[];
  /** Liens secondaires sous la navigation (application mobile, changer de réunion). */
  footerLinks?: ShellNavItem[];
  user?: string | null;
  userRole?: string | null;
  onSignOut?: () => void;
  extraActions?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // null : aucun choix mémorisé (réduit sur tablette, déplié sur grand écran, par CSS).
  const [pref, setPref] = useState<"open" | "mini" | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    try {
      const v = window.localStorage.getItem(COLLAPSE_KEY);
      // Préférence lue après l'hydratation.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (v === "open" || v === "mini") setPref(v);
    } catch {
      /* stockage indisponible */
    }
  }, []);

  useEffect(() => {
    // Le tiroir mobile se referme après une navigation.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const toggle = useCallback((mini: boolean) => {
    const next = mini ? "open" : "mini";
    setPref(next);
    try {
      window.localStorage.setItem(COLLAPSE_KEY, next);
    } catch {
      /* stockage indisponible */
    }
  }, []);

  const all = groups.flatMap((g) => g.items);
  const matches = (i: ShellNavItem) => (i.exact ? pathname === i.href || pathname === `${i.href}/` : pathname === i.href || pathname.startsWith(`${i.href}/`));
  // L'entrée la plus précise l'emporte (/caisses/123 active « Caisses », pas le tableau de bord).
  const best = all.filter((i) => !i.external && matches(i)).sort((a, b) => b.href.length - a.href.length)[0];
  const root = all[0];
  const base: Crumb[] = [{ label: title, href: root?.href }];
  if (best && best !== root) base.push({ label: best.label, href: best.href });
  const section = best ? { icon: best.icon, tone: best.tone ?? "green" } : undefined;

  // Mode d'affichage de la barre sur grand écran : `mini` (pictogrammes), `open`, ou automatique selon la largeur.
  const widthClass = pref === "mini" ? "lg:w-[88px]" : pref === "open" ? "lg:w-[280px]" : "lg:w-[88px] xl:w-[280px]";
  const padClass = pref === "mini" ? "lg:pl-[88px]" : pref === "open" ? "lg:pl-[280px]" : "lg:pl-[88px] xl:pl-[280px]";
  // Texte de la barre : masqué en mode réduit (automatique : visible seulement à partir de xl).
  const label = pref === "mini" ? "lg:hidden" : pref === "open" ? "" : "lg:hidden xl:inline";
  const labelBlock = pref === "mini" ? "lg:hidden" : pref === "open" ? "" : "lg:hidden xl:block";
  const center = pref === "mini" ? "lg:justify-center lg:px-0" : pref === "open" ? "" : "lg:justify-center lg:px-0 xl:justify-start xl:px-2.5";

  const item = (i: ShellNavItem, inDrawer: boolean) => {
    const active = i === best;
    const body = (
      <>
        <IconBubble
          icon={i.icon}
          tone={i.tone ?? "green"}
          size="sm"
          className={cx("transition", active ? "!bg-white !text-green-strong shadow-soft" : "group-hover:scale-[1.04]")}
        />
        <span className={cx("min-w-0 flex-1 truncate", !inDrawer && label)}>{i.label}</span>
        {!!i.badge && (
          <span
            aria-label={i.badgeLabel}
            className={cx(
              "num inline-flex min-w-6 items-center justify-center rounded-full bg-orange px-1.5 text-[13px] font-bold leading-6 text-white shadow-[0_4px_10px_-4px_rgba(245,124,0,.7)]",
              !inDrawer && (pref === "mini" ? "lg:absolute lg:right-3 lg:top-0.5 lg:min-w-5 lg:text-[11px] lg:leading-5" : pref === "open" ? "" : "lg:absolute lg:right-3 lg:top-0.5 lg:min-w-5 lg:text-[11px] lg:leading-5 xl:static xl:min-w-6 xl:text-[13px] xl:leading-6"),
            )}
          >
            {i.badge}
          </span>
        )}
      </>
    );
    const cls = cx(
      "group relative flex min-h-11 items-center gap-3 rounded-control px-2.5 py-0.5 text-[15.5px] font-semibold transition-colors duration-150",
      !inDrawer && center,
      active ? "bg-green-soft text-green-strong" : "text-muted hover:bg-subtle hover:text-ink",
    );
    const titleAttr = !inDrawer ? i.label : undefined;
    return i.external ? (
      <a key={i.href} href={i.href} className={cls} title={titleAttr}>
        {body}
      </a>
    ) : (
      <Link key={i.href} href={i.href} className={cls} aria-current={active ? "page" : undefined} title={titleAttr}>
        {body}
      </Link>
    );
  };

  // Bouton « Réduire / Agrandir le menu » : en mode automatique, la barre est réduite sur tablette (lg) et dépliée sur
  // grand écran (xl) ; le bouton affiche alors l'action utile à chaque largeur.
  const collapseCls = "flex size-9 items-center justify-center rounded-full text-faint transition hover:bg-subtle hover:text-ink";
  // Réduire : petit bouton à droite du logo (barre dépliée) ; agrandir : sous l'emblème (barre réduite).
  const collapseButton = (
    <>
      {(pref === "open" || pref === null) && (
        <button type="button" onClick={() => toggle(false)} className={cx(collapseCls, "absolute right-3 top-[18px]", pref === null ? "hidden xl:flex" : "hidden lg:flex")} title={t.shell.collapse} aria-label={t.shell.collapse}>
          <ChevronsLeft className="size-5" strokeWidth={1.75} aria-hidden />
        </button>
      )}
      {(pref === "mini" || pref === null) && (
        <div className={cx("hidden justify-center pb-1 lg:flex", pref === null && "xl:hidden")}>
          <button type="button" onClick={() => toggle(true)} className={collapseCls} title={t.shell.expand} aria-label={t.shell.expand}>
            <ChevronsRight className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      )}
    </>
  );

  const sidebar = (inDrawer: boolean) => (
    <div className="relative flex h-full flex-col">
      {/* Logo NjangiApp : emblème seul en mode réduit, emblème et nom en mode déplié. */}
      <Link href={root?.href ?? "/"} className={cx("flex h-[68px] shrink-0 items-center gap-2.5 px-5", !inDrawer && (pref === "mini" ? "lg:justify-center lg:px-0" : pref === "open" ? "" : "lg:justify-center lg:px-0 xl:justify-start xl:px-5"))} aria-label={title}>
        {/* Emblème de 96 px servi tel quel : aucune optimisation à attendre. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BRAND.markSmall.src} alt="" width={40} height={40} className="size-10 shrink-0" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BRAND.wordmark.src} alt="NjangiApp" width={120} height={26} className={cx("h-[26px] w-auto", !inDrawer && labelBlock)} />
      </Link>
      {!inDrawer && collapseButton}
      {/* Espace courant (réunion ou console). */}
      <div className={cx("mx-3 mb-1 flex items-center gap-3 rounded-[16px] border border-line bg-subtle p-2", !inDrawer && (pref === "mini" ? "lg:mx-auto lg:border-0 lg:bg-transparent lg:p-0" : pref === "open" ? "" : "lg:mx-auto lg:border-0 lg:bg-transparent lg:p-0 xl:mx-3 xl:border xl:bg-subtle xl:p-2"))}>
        {logoSrc ? (
          // Logo de l'espace (fichier public de l'API).
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoSrc} alt="" width={40} height={40} className="size-10 shrink-0 rounded-[12px] bg-white object-cover" />
        ) : (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-white font-display text-[14px] font-bold text-green-strong shadow-soft" aria-hidden>
            {initials(title) || "N"}
          </span>
        )}
        <span className={cx("min-w-0", !inDrawer && labelBlock)}>
          <span className="line-clamp-2 font-display text-[15px] font-bold leading-tight text-ink">{title}</span>
          <span className="mt-0.5 block text-[11.5px] font-bold uppercase tracking-[0.12em] text-green-strong">{subtitle}</span>
        </span>
      </div>
      <nav aria-label={title} className="scrollbar-thin flex-1 space-y-4 overflow-y-auto px-3 pb-3 pt-3">
        {groups.map((g, gi) =>
          g.items.length === 0 ? null : (
            <div key={gi}>
              {g.title && <p className={cx("mb-1 px-3 text-[11.5px] font-bold uppercase tracking-[0.12em] text-faint", !inDrawer && labelBlock)}>{g.title}</p>}
              {g.title && gi > 0 && !inDrawer && <div className={cx("mx-3 mb-3 hidden border-t border-line", pref === "mini" ? "lg:block" : pref === "open" ? "" : "lg:block xl:hidden")} aria-hidden />}
              <ul className="space-y-0.5">{g.items.map((i) => <li key={i.href}>{item(i, inDrawer)}</li>)}</ul>
            </div>
          ),
        )}
        {footerLinks.length > 0 && (
          <ul className="space-y-0.5 border-t border-line pt-3">
            {footerLinks.map((i) => (
              <li key={i.href}>{item({ ...i, tone: i.tone ?? "neutral" }, inDrawer)}</li>
            ))}
          </ul>
        )}
      </nav>
      <div className="border-t border-line px-3 pb-2.5 pt-2.5">
        <div className={cx("flex items-center gap-3 px-1", !inDrawer && (pref === "mini" ? "lg:flex-col lg:px-0" : pref === "open" ? "" : "lg:flex-col lg:px-0 xl:flex-row xl:px-1"))}>
          {user && (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-green-soft font-display text-[14px] font-bold text-green-strong ring-2 ring-white" aria-hidden>
              {initials(user)}
            </span>
          )}
          <span className={cx("min-w-0 flex-1", !inDrawer && labelBlock)}>
            {user && <span className="block truncate text-[15px] font-semibold text-ink">{user}</span>}
            {userRole && <span className="block truncate text-[13.5px] text-muted">{userRole}</span>}
          </span>
        </div>
        <div className={cx("mt-1.5 flex items-center gap-1", !inDrawer && (pref === "mini" ? "lg:flex-col" : pref === "open" ? "" : "lg:flex-col xl:flex-row"))}>
          <LangSwitch />
          {extraActions}
          {onSignOut && (
            <button
              type="button"
              disabled={signingOut}
              onClick={() => {
                setSigningOut(true);
                onSignOut();
              }}
              className={cx(
                "ml-auto inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-[14.5px] font-semibold text-muted transition hover:bg-red-soft hover:text-red-ink disabled:opacity-60",
                !inDrawer && (pref === "mini" ? "lg:ml-0" : pref === "open" ? "" : "lg:ml-0 xl:ml-auto"),
              )}
              title={t.common.signOut}
            >
              <LogOut className="size-[18px]" strokeWidth={1.75} aria-hidden />
              <span className={cx(!inDrawer && label)}>{t.common.signOut}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <ChromeCtx.Provider value={{ base, inShell: true, openMenu: () => setOpen(true), section }}>
      <div className="org-ui min-h-screen bg-bg text-[17px] text-ink">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-control focus:bg-white focus:px-4 focus:py-3 focus:font-semibold">
          {t.shell.toContent}
        </a>
        <aside className={cx("fixed inset-y-0 left-0 z-40 hidden border-r border-line bg-white transition-[width] duration-200 lg:block", widthClass)}>{sidebar(false)}</aside>

        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={title}>
            <div className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" onClick={() => setOpen(false)} aria-hidden />
            <aside className="absolute inset-y-0 left-0 w-[300px] max-w-[86vw] rounded-r-sheet bg-white shadow-float animate-page-in">
              <button type="button" onClick={() => setOpen(false)} className="absolute right-3 top-4 z-10 inline-flex size-11 items-center justify-center rounded-full text-muted hover:bg-subtle" aria-label={t.shell.closeMenu}>
                <X className="size-5" strokeWidth={1.75} aria-hidden />
              </button>
              <div className="h-full">{sidebar(true)}</div>
            </aside>
          </div>
        )}

        <div className={cx("min-w-0", padClass)}>
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur-xl lg:hidden">
            <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-3.5 text-[15px] font-semibold text-ink shadow-soft" aria-expanded={open}>
              <Menu className="size-5" strokeWidth={1.75} aria-hidden /> {t.shell.openMenu}
            </button>
            <span className="min-w-0 flex-1 truncate text-right font-display text-[15.5px] font-bold text-ink">{title}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BRAND.markSmall.src} alt="" width={36} height={36} className="size-9 shrink-0" />
          </header>
          <main id="contenu" className="mx-auto w-full max-w-[1400px] px-4 pb-20 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </ChromeCtx.Provider>
  );
}
