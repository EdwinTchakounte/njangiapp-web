"use client";

import { use, useEffect, useState, type FormEvent } from "react";
import { fmt } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import { auth } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import type { InvitationPreview } from "@/lib/api/types";
import { openOrganization } from "@/lib/session";
import { NarrowPage } from "@/components/shell/site-header";
import { LegalAcceptance } from "@/components/site/legal";
import { Alert, Badge, Button, Card, Field, Input, PageTitle, Spinner } from "@/components/ui";

export default function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const [preview, setPreview] = useState<InvitationPreview | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    auth
      .invitation(token)
      .then((p) => {
        setPreview(p);
        setFullName(p.full_name ?? "");
      })
      .catch((e) => (e instanceof ApiError && e.status < 500 ? setInvalid(true) : setError(errorText(e))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!preview) return;
    if (!preview.account_exists && password.length < 10) return setError(t.errors.weak_password);
    setBusy(true);
    setError(null);
    try {
      const tokens = await auth.acceptInvitation(token, { password, full_name: preview.account_exists ? undefined : fullName.trim() });
      setDone(true);
      const membership = tokens.user.memberships.find((m) => m.organization.id === preview.organization.id);
      openOrganization(membership ?? { organization: { ...preview.organization } }, locale);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <NarrowPage>
      <Card>
        {invalid ? (
          <>
            <PageTitle title={t.invitation.title} />
            <Alert tone="error">{t.invitation.invalid}</Alert>
          </>
        ) : !preview ? (
          error ? <Alert tone="error">{error}</Alert> : <Spinner label={t.common.loading} />
        ) : done ? (
          <Alert tone="success">{t.invitation.redirecting}</Alert>
        ) : (
          <>
            <PageTitle title={preview.organization.name} lead={fmt(t.invitation.lead, { name: preview.organization.name })} />
            <div className="mb-5 space-y-2 text-sm">
              <p className="text-muted">{fmt(t.invitation.forEmail, { email: preview.email })}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold">{t.invitation.as} :</span>
                {preview.roles.map((r) => (
                  <Badge key={r} tone="green">
                    {t.roles[r] ?? r}
                  </Badge>
                ))}
              </div>
              <p className="text-muted">{fmt(t.invitation.expires, { date: formatDate(preview.expires_at, locale) })}</p>
            </div>
            <form onSubmit={submit} className="flex flex-col gap-4">
              <p className="text-sm text-ink">{preview.account_exists ? t.invitation.existingLead : t.invitation.createLead}</p>
              {error && <Alert tone="error">{error}</Alert>}
              {!preview.account_exists && (
                <Field label={t.common.fullName} htmlFor="full_name">
                  <Input id="full_name" autoComplete="name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </Field>
              )}
              <Field label={t.common.password} htmlFor="password" hint={preview.account_exists ? undefined : t.common.passwordHint}>
                <Input
                  id="password"
                  type="password"
                  autoComplete={preview.account_exists ? "current-password" : "new-password"}
                  required
                  minLength={preview.account_exists ? undefined : 10}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              {!preview.account_exists && <LegalAcceptance className="text-sm text-muted" />}
              <Button type="submit" busy={busy}>
                {t.invitation.accept}
              </Button>
            </form>
          </>
        )}
      </Card>
    </NarrowPage>
  );
}
