"use client";

import { useState, type FormEvent } from "react";
import { useErrorText, useI18n } from "@/i18n/provider";
import { auth } from "@/lib/api/endpoints";
import { NarrowPage } from "@/components/shell/site-header";
import { Alert, Button, Card, Field, Input, PageTitle } from "@/components/ui";

export default function ForgotPage() {
  const { t } = useI18n();
  const errorText = useErrorText();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await auth.forgot(email.trim());
      setSent(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <NarrowPage>
      <Card>
        <PageTitle title={t.forgot.title} lead={t.forgot.lead} />
        {sent ? (
          <Alert tone="success">{t.forgot.sent}</Alert>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            {error && <Alert tone="error">{error}</Alert>}
            <Field label={t.common.email} htmlFor="email">
              <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Button type="submit" busy={busy}>
              {t.forgot.submit}
            </Button>
          </form>
        )}
      </Card>
    </NarrowPage>
  );
}
