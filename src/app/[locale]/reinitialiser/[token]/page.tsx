"use client";

import { use, useState, type FormEvent } from "react";
import { useErrorText, useI18n } from "@/i18n/provider";
import { auth } from "@/lib/api/endpoints";
import { NarrowPage } from "@/components/shell/site-header";
import { Alert, Button, ButtonLink, Card, Field, Input, PageTitle } from "@/components/ui";

export default function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 10) return setError(t.errors.weak_password);
    if (password !== confirm) return setError(t.reset.mismatch);
    setBusy(true);
    setError(null);
    try {
      await auth.reset(token, password);
      setDone(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <NarrowPage>
      <Card>
        <PageTitle title={t.reset.title} />
        {done ? (
          <div className="flex flex-col gap-4">
            <Alert tone="success">{t.reset.done}</Alert>
            <ButtonLink href={`/${locale}/connexion`}>{t.common.signIn}</ButtonLink>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            {error && <Alert tone="error">{error}</Alert>}
            <Field label={t.common.password} htmlFor="password" hint={t.common.passwordHint}>
              <Input id="password" type="password" autoComplete="new-password" minLength={10} required value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <Field label={t.reset.confirm} htmlFor="confirm">
              <Input id="confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </Field>
            <Button type="submit" busy={busy}>
              {t.reset.submit}
            </Button>
          </form>
        )}
      </Card>
    </NarrowPage>
  );
}
