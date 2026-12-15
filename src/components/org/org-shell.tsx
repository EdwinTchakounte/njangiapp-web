"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowLeftRight, BookOpen, CalendarDays, CalendarRange, FileText, HandCoins, HandHeart, Landmark, LayoutDashboard, PiggyBank, Repeat, ScrollText, Smartphone, UserRound, Users, Wallet, Banknote } from "lucide-react";
import { fmt } from "@/i18n";
import { useErrorText, useI18n } from "@/i18n/provider";
import { orgApi, publicApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import type { Dashboard, OrgContext, Permission } from "@/lib/api/types";
import { readCache, writeCache } from "@/lib/cache";
import { SITE_URL } from "@/lib/config";
import { loadDashboard } from "@/lib/dashboard";
import { useSession } from "@/lib/session";
import { Alert, Spinner } from "@/components/ui";
import { AppShell, type ShellNavGroup, type ShellNavItem } from "@/components/shell/app-shell";
import type { Tone } from "@/components/ui/tone";
import { useOrgBase } from "./org-base";
import { ActiveOrgProvider } from "./org-context";

type Failure = "notMember" | "notFound" | "suspended" | string;

/**
 * Contexte de la réunion (/org), dédoublonné : au chargement, Next.js peut monter la coquille plusieurs fois de suite ;
 * une seule requête part, les montages simultanés partagent sa réponse.
 */
const contextInflight = new Map<string, Promise<OrgContext>>();
function loadContext(orgId: string, version: number): Promise<OrgContext> {
  const key = `${orgId}:${version}`;
  const running = contextInflight.get(key);
  if (running) return running;
  const p = orgApi(orgId)
    .context()
    .finally(() => setTimeout(() => contextInflight.delete(key), 1500));
  contextInflight.set(key, p);
  return p;
}

interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  /** Affiché si l'un de ces droits est détenu (vide : tout membre). */
  any?: Permission[];
  member?: boolean;
  badge?: number;
  badgeLabel?: string;
  tone: Tone;
}

/**
 * Coquille de l'espace d'une réunion (AppShell) : barre latérale groupée « Réunion / Argent / Documents /
 * Administration », filtrée par les droits renvoyés par /org (affichage seulement : le serveur fait foi).
 *
 * Ouverture rapide sur réseau lent : la réunion et le tableau de bord déjà vus s'affichent depuis le cache pendant que
 * les réponses fraîches arrivent ; le contexte (/org) et le tableau de bord partent en même temps.
 */
export function OrgShell({ children }: { children: ReactNode }) {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { slug, href } = useOrgBase();
  const { status, me, signOut } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [failure, setFailure] = useState<Failure | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (status === "signedOut") router.replace(href("/connexion"));
  }, [status, href, router]);

  // Identifiant de la réunion : celui de l'appartenance ; le super-administrateur passe par la fiche publique.
  const membership = me?.memberships.find((m) => m.organization.slug === slug) ?? null;
  const [lookedUpId, setLookedUpId] = useState<string | null>(null);
  const needsLookup = !!me && !membership && me.is_super_admin;
  useEffect(() => {
    if (!needsLookup) return;
    publicApi
      .organization(slug)
      .then((o) => setLookedUpId(o.id))
      .catch((e) => setFailure(e instanceof ApiError && e.status === 404 ? "notFound" : errorText(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsLookup, slug]);
  const orgId = membership?.organization.id ?? (needsLookup ? lookedUpId : null);
  const notMember = !!me && !membership && !me.is_super_admin;

  const [ctx, setCtx] = useState<OrgContext | null>(null);
  useEffect(() => {
    if (!orgId) return;
    const hit = readCache<OrgContext>(`org:${orgId}`);
    const cached = hit?.value;
    // Dernier contexte connu : l'espace s'affiche sans attendre le réseau.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (cached) setCtx((c) => c ?? cached);
    // Lu il y a moins de 10 s (coquille remontée par Next.js au chargement) : inutile de le redemander.
    if (hit && version === 0 && Date.now() - hit.at < 10_000) return;
    loadContext(orgId, version)
      .then((c) => {
        writeCache(`org:${orgId}`, c);
        setCtx(c);
        setFailure(null);
      })
      .catch((e) => {
        if (e instanceof ApiError && (e.code === "organization_suspended" || e.code === "tenant_suspended")) setFailure("suspended");
        else if (e instanceof ApiError && (e.code === "membership_inactive" || e.status === 403 || e.status === 404)) setFailure("notMember");
        else if (!cached) setFailure(errorText(e));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const value = useMemo(() => {
    if (!orgId || !ctx) return null;
    const perms = new Set<Permission>(ctx.my_permissions);
    return {
      orgId,
      ctx,
      api: orgApi(orgId),
      can: (p: Permission) => perms.has("*") || perms.has(p) || !!me?.is_super_admin,
      readOnly: !!ctx.subscription?.read_only,
      reload,
    };
  }, [orgId, ctx, me, reload]);

  // Compteurs « à faire » des pastilles : ceux du tableau de bord (même requête que la page d'accueil, partagée).
  const [dash, setDash] = useState<Dashboard | null>(null);
  useEffect(() => {
    if (!value) return;
    let alive = true;
    const key = `dash:${value.orgId}`;
    const cached = readCache<Dashboard>(key)?.value;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (cached) setDash(cached);
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      loadDashboard(value.orgId, value.api, value.ctx, value.can as (p: string) => boolean)
        .then((d) => {
          writeCache(key, d);
          if (alive) setDash(d);
        })
        .catch(() => undefined);
    };
    tick();
    const timer = setInterval(tick, 60_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [value, pathname]);

  const pend = dash?.pending;
  const toTreat = (pend?.disbursements_to_approve ?? 0) + (pend?.disbursements_to_pay ?? 0);
  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: t.shell.groups.meeting,
      items: [
        { path: "", tone: "green", label: t.shell.dashboard, icon: LayoutDashboard },
        { path: "/seances", tone: "green", label: t.shell.sessions, icon: CalendarDays },
        { path: "/mon-espace", tone: "green", label: t.shell.mySituation, icon: UserRound, member: true },
        { path: "/exercice", tone: "violet", label: t.bami.nav.exercise, icon: CalendarRange, any: ["org.manage", "reports.read_all"] },
      ],
    },
    {
      title: t.shell.groups.money,
      items: [
        {
          path: "/cotisations", tone: "green",
          label: t.shell.contributions,
          icon: HandCoins,
          any: ["contributions.validate", "contributions.record", "reports.read_all"],
          badge: pend?.prepayments || undefined,
          badgeLabel: pend?.prepayments ? fmt(t.org.pendingCount, { n: pend.prepayments }) : undefined,
        },
        {
          path: "/tontines", tone: "orange",
          label: t.bami.nav.tontines,
          icon: Repeat,
          any: ["funds.read"],
        },
        { path: "/caisses", tone: "teal", label: t.shell.funds, icon: PiggyBank, any: ["funds.read"] },
        {
          path: "/prets", tone: "teal",
          label: t.bami.nav.loans,
          icon: Banknote,
          badge: (value?.can("cash.approve") && dash?.loans?.pending_approval) || undefined,
          badgeLabel: dash?.loans?.pending_approval ? fmt(t.bami.dash.todoLoans, { n: dash.loans.pending_approval }) : undefined,
        },
        { path: "/secours", tone: "red", label: t.bami.nav.solidarity, icon: HandHeart, any: ["funds.read"] },
        {
          path: "/sorties", tone: "orange",
          label: t.shell.disbursements,
          icon: ArrowLeftRight,
          any: ["cash.request", "cash.approve", "reports.read_all"],
          badge: toTreat || undefined,
          badgeLabel: toTreat ? fmt(t.dash.todoApprove, { n: toTreat }) : undefined,
        },
        { path: "/depots", tone: "teal", label: t.shell.deposits, icon: Landmark, any: ["deposits.record", "reports.read_all"] },
      ],
    },
    { title: t.shell.groups.documents, items: [{ path: "/etats", tone: "gold", label: t.shell.reports, icon: FileText }] },
    {
      title: t.shell.groups.admin,
      items: [
        { path: "/membres", tone: "blue", label: t.shell.members, icon: Users, any: ["members.read"] },
        { path: "/regles", tone: "violet", label: t.shell.rules, icon: ScrollText, any: ["rules.read"] },
      ],
    },
  ];
  const navGroups: ShellNavGroup[] = value
    ? groups.map((g) => ({
        title: g.title,
        items: g.items
          .filter((n) => (!n.any || n.any.some((p) => value.can(p))) && (!n.member || !!value.ctx.my_membership_id))
          .map((n) => ({ href: href(n.path), label: n.label, icon: n.icon, tone: n.tone, badge: n.badge, badgeLabel: n.badgeLabel, exact: n.path === "" })),
      }))
    : [];
  const multi = (me?.memberships.length ?? 0) > 1 || !!me?.is_super_admin;
  const footerLinks: ShellNavItem[] = [
    { href: `${SITE_URL}/${locale}/application`, label: t.shell.app, icon: Smartphone, external: true, tone: "blue" },
    { href: `${SITE_URL}/${locale}/guides`, label: t.shell.guides, icon: BookOpen, external: true, tone: "gold" },
    ...(multi ? [{ href: `${SITE_URL}/${locale}/reunions`, label: t.shell.switchOrg, icon: Wallet, external: true, tone: "neutral" as const }] : []),
  ];
  const orgName = ctx?.organization.name ?? membership?.organization.name ?? slug;
  const roleLabel = ctx ? ctx.my_roles.filter((r) => r !== "member").map((r) => t.roles[r] ?? r).join(", ") || t.roles.member : null;

  let body: ReactNode;
  if (notMember || failure === "notMember") body = <div className="pt-10"><Alert tone="error">{t.org.notMember}</Alert></div>;
  else if (failure === "notFound") body = <div className="pt-10"><Alert tone="error">{t.org.notFound}</Alert></div>;
  else if (failure === "suspended") body = <div className="pt-10"><Alert tone="error">{t.org.suspended}</Alert></div>;
  else if (failure) body = <div className="pt-10"><Alert tone="error">{failure}</Alert></div>;
  else if (!value) body = <div className="pt-10"><Spinner label={t.common.loading} /></div>;
  else
    body = (
      <ActiveOrgProvider value={value}>
        {value.readOnly && (
          <div className="pt-6">
            <Alert tone="warning">{t.org.readOnly}</Alert>
          </div>
        )}
        {children}
      </ActiveOrgProvider>
    );

  return (
    <AppShell
      title={orgName}
      subtitle="NjangiApp"
      groups={navGroups}
      footerLinks={value ? footerLinks : []}
      user={me?.full_name}
      userRole={roleLabel}
      onSignOut={me ? () => void signOut().then(() => router.replace(href("/connexion"))) : undefined}
    >
      {body}
    </AppShell>
  );
}
