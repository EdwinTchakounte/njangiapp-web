"use client";

import { useI18n } from "@/i18n/provider";
import { formatRuleValue, ruleLabel } from "@/lib/rules-format";
import { Badge, Card, cx } from "@/components/ui";

/**
 * Affichage lisible d'un jeu de règles (JSON versionné côté serveur). Le rendu suit la structure reçue : clés et
 * valeurs connues sont traduites (src/lib/rules-format.ts), les autres sont affichées telles quelles. Une règle
 * ajoutée côté serveur s'affiche donc sans attendre une version du site.
 * `inactive` (chemins « section.clé » renvoyés par le serveur) : réglages sans effet pour l'instant, grisés et
 * étiquetés « Pas encore appliqué » — plus aucun réglage silencieux.
 */
/**
 * Clés techniques masquées : dans le barème des secours, le code de l'événement et son libellé dans l'autre langue
 * n'apportent rien au lecteur (l'événement s'affiche déjà dans sa langue).
 */
function hiddenKey(path: string, key: string, locale: "fr" | "en"): boolean {
  if (!path.endsWith(".events")) return false;
  return key === "code" || key === (locale === "fr" ? "label_en" : "label_fr");
}

function Entries({ data, path, inactive }: { data: Record<string, unknown>; path: string; inactive: Set<string> }) {
  const { locale, t } = useI18n();
  return (
    <dl className="divide-y divide-line">
      {Object.entries(data).filter(([k]) => !hiddenKey(path, k, locale)).map(([k, v]) => {
        const full = path ? `${path}.${k}` : k;
        const off = inactive.has(full);
        const simple = formatRuleValue(k, v, t, locale);
        return simple !== null ? (
          <div key={k} className={cx("flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-2.5", off && "opacity-60")}>
            <dt className="flex flex-wrap items-center gap-2 text-sm text-muted">
              {ruleLabel(k, t)}
              {off && <Badge tone="neutral">{t.bami.common.notApplied}</Badge>}
            </dt>
            <dd className="text-sm font-semibold text-ink">{simple}</dd>
          </div>
        ) : (
          <div key={k} className={cx("py-2.5", off && "opacity-60")}>
            <dt className="flex flex-wrap items-center gap-2 text-sm font-semibold text-muted">
              {ruleLabel(k, t)}
              {off && <Badge tone="neutral">{t.bami.common.notApplied}</Badge>}
            </dt>
            <dd className="mt-1 border-l-2 border-green-soft pl-3">
              {Array.isArray(v) ? (
                v.map((item, i) => <Entries key={i} data={(item ?? {}) as Record<string, unknown>} path={full} inactive={inactive} />)
              ) : (
                <Entries data={v as Record<string, unknown>} path={full} inactive={inactive} />
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Ordre d'affichage des sections connues ; les autres suivent. */
const ORDER = ["calendar", "contributions", "penalties", "tontine", "solidarity", "loans", "membership", "treasury", "roles"];

export function RulesView({ data, inactive = [] }: { data: Record<string, unknown>; inactive?: string[] }) {
  const { locale, t } = useI18n();
  const off = new Set(inactive);
  const sections = Object.entries(data).sort(([a], [b]) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {sections.map(([section, content]) => (
        <Card key={section}>
          <h2 className="mb-2 flex flex-wrap items-center gap-2 font-display text-lg font-bold">
            {t.rules.sections[section] ?? ruleLabel(section, t)}
            {off.has(section) && <Badge tone="neutral">{t.bami.common.notApplied}</Badge>}
          </h2>
          {content !== null && typeof content === "object" && !Array.isArray(content) ? (
            <Entries data={content as Record<string, unknown>} path={section} inactive={off} />
          ) : (
            <p className="text-sm font-semibold">{formatRuleValue(section, content, t, locale) ?? JSON.stringify(content)}</p>
          )}
        </Card>
      ))}
    </div>
  );
}
