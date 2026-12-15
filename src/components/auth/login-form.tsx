"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useErrorText, useI18n } from "@/i18n/provider";
import { ApiError } from "@/lib/api/errors";
import type { Me } from "@/lib/api/types";
import { useSession } from "@/lib/session";
import { Alert, Button, Field, Input } from "@/components/ui";

export function LoginForm({ onSignedIn, forgotHref }: { onSignedIn: (me: Me) => void; forgotHref: string }) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const { signIn } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onSignedIn(await signIn(email.trim(), password));
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? t.login.invalid : errorText(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {error && <Alert tone="error">{error}</Alert>}
      <Field label={t.common.email} htmlFor="email">
        <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label={t.common.password} htmlFor="password">
        <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Button type="submit" busy={busy}>
        {t.common.signIn}
      </Button>
      <Link href={forgotHref} className="text-center text-sm font-semibold text-green-strong underline-offset-4 hover:underline">
        {t.login.forgot}
      </Link>
    </form>
  );
}
