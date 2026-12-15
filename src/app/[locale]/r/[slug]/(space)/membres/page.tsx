"use client";

import { useState, type FormEvent } from "react";
import { Copy, Mail, MessageCircle, Pencil, RotateCw, Search, UserPlus, X } from "lucide-react";
import { fmt } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import { ROLES, type Invitation, type Member, type Role } from "@/lib/api/types";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { ApprovalCapacityBanner } from "@/components/org/approval-capacity";
import { TierNoticeBanner } from "@/components/org/tier-notice";
import { Alert, Badge, Button, EmptyState, Field, Input, Modal, PageTitle, Select, Spinner } from "@/components/ui";

/** Rôles proposés : le rôle Adhérent est toujours présent et n'est pas décochable. */
const OFFICE_ROLES = ROLES.filter((r) => r !== "member");
const MEMBER_STATUSES = ["active", "suspended", "resigned", "excluded", "deceased"] as const;

function RolePicker({ value, onChange, idPrefix }: { value: Role[]; onChange: (r: Role[]) => void; idPrefix: string }) {
  const { t } = useI18n();
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="ui-label mb-1 font-semibold">{t.members.roles}</legend>
      <div className="grid gap-1 sm:grid-cols-2">
        {OFFICE_ROLES.map((r) => (
          <label key={r} htmlFor={`${idPrefix}-${r}`} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control px-2 text-[16.5px] hover:bg-white">
            <input
              id={`${idPrefix}-${r}`}
              type="checkbox"
              className="size-6 accent-[var(--color-green)]"
              checked={value.includes(r)}
              onChange={(e) => onChange(e.target.checked ? [...value, r] : value.filter((x) => x !== r))}
            />
            {t.roles[r]}
          </label>
        ))}
      </div>
      <p className="ui-hint text-muted">{t.members.memberAlways}</p>
    </fieldset>
  );
}

/**
 * Lien d'invitation à transmettre soi-même (tant que les e-mails ne partent pas) : copie et partage WhatsApp.
 */
function InvitationLink({ open, onClose, name, url, org }: { open: boolean; onClose: () => void; name: string; url: string | null; org: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const message = url ? fmt(t.members.whatsappText, { name, org, url }) : "";
  return (
    <Modal open={open} onClose={onClose} title={t.members.linkTitle}>
      {url ? (
        <div className="flex flex-col gap-5">
          <p className="text-[16.5px] leading-relaxed text-ink/85">{fmt(t.members.linkLead, { name })}</p>
          <label htmlFor="inv-link" className="sr-only">
            {t.members.linkTitle}
          </label>
          <textarea id="inv-link" readOnly value={url} rows={3} onFocus={(e) => e.currentTarget.select()} className="w-full resize-none rounded-control border border-line bg-white p-3 font-mono text-[14.5px] text-ink" />
          <div className="flex flex-col gap-2.5">
            <Button
              type="button"
              variant="secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                } catch {
                  (document.getElementById("inv-link") as HTMLTextAreaElement | null)?.select();
                  document.execCommand?.("copy");
                }
                setCopied(true);
              }}
            >
              <Copy className="size-5" aria-hidden /> {copied ? t.members.copiedLink : t.members.copy}
            </Button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="ui-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-[#1f7a43] px-5 font-semibold text-white hover:bg-[#17643a]"
            >
              <MessageCircle className="size-5" aria-hidden /> {t.members.whatsapp}
            </a>
          </div>
          <p role="status" className="sr-only">
            {copied ? t.members.copiedLink : ""}
          </p>
        </div>
      ) : (
        <p className="text-[16.5px] text-ink/85">{t.members.linkMissing}</p>
      )}
    </Modal>
  );
}

export default function MembersPage() {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { orgId, api, can, readOnly, ctx, reload: reloadOrg } = useActiveOrg();
  const members = useLoad(() => api.members(), [api], { cacheKey: `members:${orgId}` });
  const invitations = useLoad(() => api.invitations().then((l) => l.filter((i) => !i.accepted_at)), [api], { enabled: can("members.invite"), cacheKey: `invitations:${orgId}` });
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [roles, setRoles] = useState<Role[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ m: Member; roles: Role[]; status: string } | null>(null);
  const [link, setLink] = useState<{ name: string; url: string | null } | null>(null);
  const canInvite = can("members.invite") && !readOnly;
  const canManage = can("members.manage") && !readOnly;

  const reload = () => Promise.all([members.reload(), invitations.reload()]);
  const showLink = (inv: Invitation, name: string) => setLink({ name, url: inv.invitation_url ?? null });

  async function run<T>(key: string, action: () => Promise<T>, done?: string): Promise<T | null> {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      const r = await action();
      if (done) setNotice(done);
      await reload();
      return r;
    } catch (e) {
      setError(errorText(e));
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function invite(e: FormEvent) {
    e.preventDefault();
    const name = fullName.trim();
    const inv = await run("invite", () => api.invite({ email: email.trim(), full_name: name, roles: ["member", ...roles] }));
    if (inv) {
      setEmail("");
      setFullName("");
      setRoles([]);
      setInviteOpen(false);
      showLink(inv, name);
      // Palier dépassé : l'invitation est partie, le bandeau du bureau se met à jour.
      if (inv.tier_notice) reloadOrg();
    }
  }

  const q = query.trim().toLowerCase();
  const list = (members.data ?? []).filter((m) => !q || m.full_name.toLowerCase().includes(q) || (m.email ?? "").toLowerCase().includes(q));

  return (
    <>
      <PageTitle
        photo="groupe"
        title={t.members.title}
        lead={t.members.lead}
        actions={
          canInvite && (
            <Button onClick={() => setInviteOpen(true)}>
              <UserPlus className="size-5" aria-hidden /> {t.members.invite}
            </Button>
          )
        }
      />
      <TierNoticeBanner notice={ctx.tier_notice} />
      <ApprovalCapacityBanner capacity={ctx.approval_capacity} link={false} />
      <div className="flex flex-col gap-6">
        {notice && <Alert tone="success">{notice}</Alert>}
        {error && <Alert tone="error">{error}</Alert>}

        <section className="rounded-card border border-line bg-white shadow-soft">
          <div className="flex flex-col gap-3 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[17px] font-semibold text-ink">{members.data ? fmt(t.members.count, { n: members.data.length }) : t.common.loading}</p>
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
              <Input aria-label={t.members.search} placeholder={t.members.search} value={query} onChange={(e) => setQuery(e.target.value)} className="pl-11" />
            </div>
          </div>
          {members.error && !members.data ? (
            <div className="p-5">
              <Alert tone="error">{errorText(members.error)}</Alert>
            </div>
          ) : !members.data ? (
            <div className="p-5">
              <Spinner label={t.common.loading} />
            </div>
          ) : list.length === 0 ? (
            <div className="p-5">
              <EmptyState title={t.members.empty} />
            </div>
          ) : (
            <>
            <ul className="divide-y divide-line md:hidden">
              {list.map((m) => (
                <li key={m.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[17px] font-semibold text-ink">
                        {m.number != null && <span className="mr-1.5 text-muted">{m.number}.</span>}
                        {m.full_name}
                      </p>
                      {m.email && <p className="truncate text-[15px] text-muted">{m.email}</p>}
                    </div>
                    <Badge tone={m.status === "active" ? "green" : "red"}>{t.statuses[m.status] ?? m.status}</Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.roles
                      .filter((r) => r !== "member" || m.roles.length === 1)
                      .map((r) => (
                        <Badge key={r} tone={r === "member" ? "neutral" : "green"}>
                          {t.roles[r] ?? r}
                        </Badge>
                      ))}
                    {m.has_account === false && <Badge tone="orange">{t.members.noAccount}</Badge>}
                  </div>
                  {canManage && (
                    <Button variant="secondary" className="mt-3 w-full" onClick={() => setEditing({ m, roles: m.roles.filter((r) => r !== "member"), status: m.status })}>
                      <Pencil className="size-[18px]" aria-hidden /> {t.members.edit}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="data-table min-w-[760px]">
                <thead>
                  <tr>
                    <th scope="col">{t.members.colNumber}</th>
                    <th scope="col">{t.members.colName}</th>
                    <th scope="col">{t.members.colRoles}</th>
                    <th scope="col">{t.members.colStatus}</th>
                    {canManage && <th scope="col" className="!text-right">{t.common.actions}</th>}
                  </tr>
                </thead>
                <tbody>
                  {list.map((m) => (
                    <tr key={m.id}>
                      <td className="num font-semibold text-muted">{m.number ?? "—"}</td>
                      <td>
                        <span className="block font-semibold text-ink">{m.full_name}</span>
                        {m.email && <span className="block text-[15px] text-muted">{m.email}</span>}
                      </td>
                      <td>
                        <span className="flex flex-wrap gap-1.5">
                          {m.roles
                            .filter((r) => r !== "member" || m.roles.length === 1)
                            .map((r) => (
                              <Badge key={r} tone={r === "member" ? "neutral" : "green"}>
                                {t.roles[r] ?? r}
                              </Badge>
                            ))}
                        </span>
                      </td>
                      <td>
                        <span className="flex flex-wrap gap-1.5">
                          <Badge tone={m.status === "active" ? "green" : "red"}>{t.statuses[m.status] ?? m.status}</Badge>
                          {m.has_account === false && <Badge tone="orange">{t.members.noAccount}</Badge>}
                        </span>
                      </td>
                      {canManage && (
                        <td className="text-right">
                          <Button variant="secondary" className="min-h-11" onClick={() => setEditing({ m, roles: m.roles.filter((r) => r !== "member"), status: m.status })} aria-label={`${t.members.edit} : ${m.full_name}`}>
                            <Pencil className="size-[18px]" aria-hidden /> {t.members.edit}
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>

        {(invitations.data?.length ?? 0) > 0 && (
          <section className="rounded-card border border-line bg-white p-5 shadow-soft">
            <h2 className="mb-3 font-display text-[21px] font-bold text-ink">{t.members.pending}</h2>
            <ul className="divide-y divide-line">
              {invitations.data!.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <span className="text-[16.5px]">
                    <span className="font-semibold text-ink">{i.full_name ?? i.email}</span> <span className="text-muted">{i.email}</span>
                    <span className="block text-[15px] text-muted">{formatDate(i.expires_at, locale)}</span>
                  </span>
                  {canInvite && (
                    <span className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        className="min-h-11"
                        busy={busy === `resend-${i.id}`}
                        onClick={async () => {
                          const inv = await run(`resend-${i.id}`, () => api.resendInvitation(i.id));
                          if (inv) showLink(inv, i.full_name ?? i.email);
                        }}
                      >
                        <RotateCw className="size-[18px]" aria-hidden /> {t.members.resend}
                      </Button>
                      <Button variant="ghost" className="min-h-11" busy={busy === `cancel-${i.id}`} onClick={() => run(`cancel-${i.id}`, () => api.cancelInvitation(i.id), t.members.cancelInvite)}>
                        <X className="size-[18px]" aria-hidden /> {t.members.cancelInvite}
                      </Button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title={t.members.invite}>
        <form onSubmit={invite} className="flex flex-col gap-5">
          <p className="text-[16px] leading-relaxed text-muted">{t.members.inviteLead}</p>
          <Field label={t.common.fullName} htmlFor="inv_name">
            <Input id="inv_name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </Field>
          <Field label={t.common.email} htmlFor="inv_email">
            <Input id="inv_email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <RolePicker value={roles} onChange={setRoles} idPrefix="inv" />
          {error && <Alert tone="error">{error}</Alert>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setInviteOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" busy={busy === "invite"}>
              <Mail className="size-5" aria-hidden /> {t.members.send}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing ? `${t.members.editTitle} : ${editing.m.full_name}` : t.members.editTitle}>
        {editing && (
          <form
            className="flex flex-col gap-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await run(`edit-${editing.m.id}`, () => api.updateMember(editing.m.id, { roles: ["member", ...editing.roles], status: editing.status }), t.members.saved);
              if (r) {
                setEditing(null);
                // Les rôles changent la capacité d'approbation du bureau : on relit le contexte de la réunion.
                reloadOrg();
              }
            }}
          >
            <RolePicker value={editing.roles} onChange={(r) => setEditing({ ...editing, roles: r })} idPrefix={`edit-${editing.m.id}`} />
            <Field label={t.members.status} htmlFor="edit-status">
              <Select id="edit-status" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                {MEMBER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t.statuses[s] ?? s}
                  </option>
                ))}
              </Select>
            </Field>
            {error && <Alert tone="error">{error}</Alert>}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" busy={busy === `edit-${editing.m.id}`}>
                {t.common.save}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <InvitationLink open={!!link} onClose={() => setLink(null)} name={link?.name ?? ""} url={link?.url ?? null} org={ctx.organization.name} />
    </>
  );
}
