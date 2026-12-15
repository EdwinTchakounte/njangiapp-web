"use client";

import { useEffect, useState } from "react";
import { PencilLine } from "lucide-react";
import { fmt } from "@/i18n";
import { formatDate, useErrorText, useI18n } from "@/i18n/provider";
import type { RulesVersion } from "@/lib/api/types";
import { useActiveOrg } from "@/components/org/org-context";
import { RulesEditor } from "@/components/org/rules-editor";
import { RulesView } from "@/components/org/rules-view";
import { Alert, Badge, Button, PageTitle, Spinner } from "@/components/ui";

export default function RulesPage() {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const { api, can, readOnly } = useActiveOrg();
  const [rules, setRules] = useState<RulesVersion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const canEdit = can("rules.manage") && !readOnly;

  useEffect(() => {
    api.rules().then(setRules).catch((e) => setError(errorText(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);

  return (
    <>
      <PageTitle
        title={t.rules.title}
        lead={t.rules.lead}
        actions={
          rules && (
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="green">{fmt(t.rules.version, { n: rules.version })}</Badge>
                <span className="text-sm text-muted">{fmt(t.rules.effective, { date: formatDate(rules.effective_from, locale) })}</span>
              </div>
              {canEdit && !editing && (
                <Button variant="secondary" onClick={() => setEditing(true)}>
                  <PencilLine className="size-4" aria-hidden /> {t.rulesEditor.edit}
                </Button>
              )}
            </div>
          )
        }
      />
      <div className="space-y-4">
        {notice && <Alert tone="success">{notice}</Alert>}
        {error && <Alert tone="error">{error}</Alert>}
        {!rules ? (
          !error && <Spinner label={t.common.loading} />
        ) : editing ? (
          <RulesEditor
            current={rules}
            onCancel={() => setEditing(false)}
            onSaved={(v) => {
              setEditing(false);
              setNotice(fmt(t.rulesEditor.saved, { n: v.version }));
              // La nouvelle version peut entrer en vigueur plus tard : on relit celle en vigueur aujourd'hui.
              api.rules().then(setRules).catch(() => undefined);
            }}
          />
        ) : Object.keys(rules.data ?? {}).length === 0 ? (
          <Alert>{t.rules.empty}</Alert>
        ) : (
          <RulesView data={rules.data} inactive={rules.inactive_settings} />
        )}
      </div>
    </>
  );
}
