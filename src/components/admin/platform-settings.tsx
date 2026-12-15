"use client";

import { useEffect, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { useErrorText, useI18n } from "@/i18n/provider";
import { admin } from "@/lib/api/endpoints";
import type { PlatformSetting } from "@/lib/api/types";
import { Alert, Card, Field, Select, CardHeader } from "@/components/ui";

/** Réglages métier de la plateforme : libellés et choix viennent du serveur, chaque changement s'applique aussitôt. */
export function PlatformSettings() {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const [items, setItems] = useState<PlatformSetting[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    admin.settings().then(setItems).catch(() => setItems([]));
  }, []);

  if (!items?.length) return null;
  const en = locale === "en";
  return (
    <Card className="mt-6">
      <CardHeader as="h2" icon={SlidersHorizontal} tone="green" title={t.admin.settingsTitle} className="mb-3" />
      <p className="mb-4 mt-1 text-sm text-muted">{t.admin.settingsLead}</p>
      <div className="flex flex-col gap-4">
        {items.map((s) => (
          <Field key={s.key} label={en ? s.label_en : s.label_fr} htmlFor={`setting-${s.key}`}>
            <Select
              id={`setting-${s.key}`}
              value={s.value}
              disabled={busy === s.key}
              onChange={async (e) => {
                setBusy(s.key);
                setNotice(null);
                setError(null);
                try {
                  const saved = await admin.updateSetting(s.key, e.target.value);
                  setItems((all) => (all ?? []).map((x) => (x.key === s.key ? saved : x)));
                  setNotice(t.admin.settingSaved);
                } catch (err) {
                  setError(errorText(err));
                } finally {
                  setBusy(null);
                }
              }}
            >
              {s.choices.map((c) => (
                <option key={c} value={c}>
                  {(en ? s.choice_labels_en : s.choice_labels_fr)[c] ?? c}
                </option>
              ))}
            </Select>
          </Field>
        ))}
        {notice && <Alert tone="success">{notice}</Alert>}
        {error && <Alert tone="error">{error}</Alert>}
      </div>
    </Card>
  );
}
