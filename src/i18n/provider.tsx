"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { setApiLanguage } from "@/lib/api/client";
import type { Locale } from "@/lib/routing";
import { ApiError } from "@/lib/api/errors";
import type { Dict } from "./fr";

interface I18n {
  locale: Locale;
  t: Dict;
}

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ locale, dict, children }: { locale: Locale; dict: Dict; children: ReactNode }) {
  setApiLanguage(locale);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return <Ctx.Provider value={{ locale, t: dict }}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n hors de I18nProvider");
  return v;
}

/** Message lisible pour une erreur : traduction du code stable, sinon le détail du serveur, sinon un message générique. */
export function useErrorText(): (e: unknown) => string {
  const { t, locale } = useI18n();
  return (e: unknown) => {
    if (e instanceof ApiError) {
      const msg = t.errors[e.code] ?? t.bami.errors[e.code];
      if (!msg) return e.detail || t.errors.generic;
      // Un message traduit peut reprendre un champ du problème : « {maximum} » (montant en FCFA) ou « {required:n} »
      // (nombre simple).
      return msg.replace(/\{(\w+)(:n)?\}/g, (all, k: string, plain?: string) => {
        const v = e.data[k];
        if (typeof v === "number") return plain ? v.toLocaleString(locale === "en" ? "en-GB" : "fr-FR") : formatXaf(v, locale);
        return typeof v === "string" ? v : all;
      });
    }
    return t.errors.generic;
  };
}

export function formatDate(iso: string | null | undefined, locale: Locale): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

export function formatXaf(amount: number | null | undefined, locale: Locale): string {
  if (amount === null || amount === undefined) return "—";
  return `${amount.toLocaleString(locale === "en" ? "en-GB" : "fr-FR")} FCFA`;
}
