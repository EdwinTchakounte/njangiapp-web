"use client";

import { Languages } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { LOCALES } from "@/lib/routing";
import { cx } from "@/components/ui";

/** Change de langue en gardant la page : seul le premier segment (/fr, /en) de l'adresse visible change. */
export function LangSwitch({ light, className }: { light?: boolean; className?: string }) {
  const { locale, t } = useI18n();
  const other = LOCALES.find((l) => l !== locale) ?? "fr";
  const go = () => {
    const { pathname, search, hash } = window.location;
    const parts = pathname.split("/");
    if (parts[1] === locale) parts[1] = other;
    else parts.splice(1, 0, other);
    window.location.assign(parts.join("/") + search + hash);
  };
  return (
    <button
      type="button"
      onClick={go}
      aria-label={`${t.common.language} : ${other.toUpperCase()}`}
      className={cx(
        "inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition",
        light ? "text-white hover:bg-white/10" : "text-muted hover:bg-green-soft hover:text-green-strong",
        className,
      )}
    >
      <Languages className="size-4" strokeWidth={1.75} aria-hidden />
      {other.toUpperCase()}
    </button>
  );
}
