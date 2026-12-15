"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { fmt, localized } from "@/i18n";
import { formatXaf, useErrorText, useI18n } from "@/i18n/provider";
import { admin, publicApi } from "@/lib/api/endpoints";
import type { OrganizationPreset, Plan } from "@/lib/api/types";
import { organizationOrigin } from "@/lib/config";
import { SLUG_PATTERN, suggestSlug } from "@/lib/slug";
import { Alert, Button, Card, Field, Input, PageTitle, Select } from "@/components/ui";

/** Création d'une réunion : le serveur pose les règles v1, les caisses et la tontine du modèle choisi, puis invite le président. */
export default function NewOrganizationPage() {
  const { locale, t } = useI18n();
  const errorText = useErrorText();
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [presidentEmail, setPresidentEmail] = useState("");
  const [presidentName, setPresidentName] = useState("");
  const [planCode, setPlanCode] = useState("test");
  const [presets, setPresets] = useState<OrganizationPreset[]>([]);
  const [preset, setPreset] = useState("standard");
  const [orgLocale, setOrgLocale] = useState<"fr" | "en">(locale);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    admin
      .plans()
      .catch(() => publicApi.plans())
      .then((all) => setPlans(all.filter((p) => p.active !== false)))
      .catch(() => setPlans([]));
    admin
      .presets()
      .then(setPresets)
      .catch(() => setPresets([]));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const org = await admin.createOrganization({
        name: name.trim(),
        slug,
        president_email: presidentEmail.trim(),
        president_name: presidentName.trim(),
        plan_code: planCode,
        locale: orgLocale,
        preset,
      });
      router.push(`/${locale}/admin/reunions/${org.id}?cree=1`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <>
      <PageTitle eyebrow="Horus-Lab" title={t.admin.newOrganization} lead={t.admin.newLead} />
      <Card className="max-w-3xl sm:p-8">
        <form onSubmit={submit} className="flex flex-col gap-5">
          {error && <Alert tone="error">{error}</Alert>}
          <Field label={t.admin.name} htmlFor="name">
            <Input
              id="name"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugTouched) setSlug(suggestSlug(e.target.value));
              }}
            />
          </Field>
          <Field label={t.admin.slug} htmlFor="slug" hint={fmt(t.admin.slugHint, { url: organizationOrigin(slug || "…") })}>
            <Input
              id="slug"
              required
              pattern={SLUG_PATTERN}
              className="font-mono"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase());
              }}
            />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t.admin.presidentName} htmlFor="president_name">
              <Input id="president_name" required value={presidentName} onChange={(e) => setPresidentName(e.target.value)} />
            </Field>
            <Field label={t.admin.presidentEmail} htmlFor="president_email">
              <Input id="president_email" type="email" required value={presidentEmail} onChange={(e) => setPresidentEmail(e.target.value)} />
            </Field>
          </div>
          <p className="-mt-2 text-sm text-muted">{t.admin.presidentHint}</p>
          {presets.length > 0 && (
            <fieldset className="flex flex-col gap-3">
              <legend className="ui-label mb-1 text-sm font-semibold text-ink">{t.admin.preset}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {presets.map((p) => {
                  const selected = p.code === preset;
                  return (
                    <label
                      key={p.code}
                      className={`flex cursor-pointer flex-col gap-2 rounded-card border p-4 transition-colors ${
                        selected ? "border-green bg-green-soft ring-1 ring-green" : "border-line hover:border-green/40"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="preset"
                          value={p.code}
                          checked={selected}
                          onChange={() => setPreset(p.code)}
                          className="accent-green"
                        />
                        <span className="font-semibold">{localized(p, locale)}</span>
                      </span>
                      <span className="text-sm text-muted">{locale === "en" ? p.description_en : p.description_fr}</span>
                      <span className="flex flex-wrap gap-1.5 text-xs text-muted">
                        <span className="rounded-chip bg-subtle px-2 py-0.5">
                          {t.admin.presetFunds} · {p.summary.funds.length}
                        </span>
                        {p.summary.loans && <span className="rounded-chip bg-subtle px-2 py-0.5">{t.admin.presetLoans}</span>}
                        {!p.summary.tontine && <span className="rounded-chip bg-subtle px-2 py-0.5">{t.admin.presetNoTontine}</span>}
                        {p.summary.location_mode === "host_rotation" && (
                          <span className="rounded-chip bg-subtle px-2 py-0.5">{t.admin.presetHost}</span>
                        )}
                        {p.summary.entry_fee > 0 && (
                          <span className="rounded-chip bg-subtle px-2 py-0.5">
                            {t.admin.presetEntryFee} · {formatXaf(p.summary.entry_fee, locale)}
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="text-sm text-muted">{t.admin.presetHint}</p>
            </fieldset>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t.admin.plan} htmlFor="plan">
              <Select id="plan" value={planCode} onChange={(e) => setPlanCode(e.target.value)}>
                {(plans.length ? plans : [{ code: "test", name_fr: "Essai gratuit", name_en: "Free trial", price_xaf: 0, duration_days: 30 } as Plan]).map((p) => (
                  <option key={p.code} value={p.code}>
                    {localized(p, locale)} · {p.price_xaf === 0 ? t.common.free : formatXaf(p.price_xaf, locale)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.admin.locale} htmlFor="org_locale">
              <Select id="org_locale" value={orgLocale} onChange={(e) => setOrgLocale(e.target.value as "fr" | "en")}>
                <option value="fr">Français</option>
                <option value="en">English</option>
              </Select>
            </Field>
          </div>
          <div className="flex justify-end border-t border-line pt-5">
            <Button type="submit" busy={busy}>
              {t.admin.create}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
