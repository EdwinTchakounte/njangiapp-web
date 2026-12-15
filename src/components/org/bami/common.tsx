"use client";

import { useState, type ReactNode } from "react";
import { useErrorText, useI18n } from "@/i18n/provider";
import { ApiError } from "@/lib/api/errors";
import type { DirectoryMember } from "@/lib/api/types";
import { formatAmount } from "@/lib/format";
import { useLoad } from "@/lib/use-load";
import { useActiveOrg } from "@/components/org/org-context";
import { Alert, Button, Field, Input, Modal, Select, cx } from "@/components/ui";

/**
 * Erreur de chargement d'une partie du lot 4. Une route encore absente du serveur (404 sur le chemin lui-même, avant
 * toute donnée) affiche un message neutre plutôt qu'une erreur technique.
 */
export function LoadError({ error }: { error: unknown }) {
  const { t } = useI18n();
  const errorText = useErrorText();
  if (isMissingRoute(error)) return <Alert tone="info">{t.bami.common.noRoute}</Alert>;
  return <Alert tone="error">{errorText(error)}</Alert>;
}

/** Route inconnue du serveur : 404 / 405 de FastAPI sans message métier (« Not Found »), pas une donnée introuvable. */
export function isMissingRoute(e: unknown): boolean {
  return e instanceof ApiError && (e.status === 404 || e.status === 405) && /^(Not Found|Method Not Allowed)?$/.test(e.detail ?? "");
}

/**
 * Membres actifs (numéro et nom) pour choisir un bénéficiaire, un avaliseur ou un hôte : l'annuaire de la réunion,
 * lisible par tout membre (un adhérent choisit aussi son avaliseur).
 */
export function useDirectory(enabled = true): DirectoryMember[] {
  const { orgId, api } = useActiveOrg();
  const res = useLoad(() => api.directory(), [api], { enabled, cacheKey: `directory:${orgId}` });
  return res.data ?? [];
}

export function MemberSelect({
  id,
  value,
  onChange,
  members,
  exclude = [],
  placeholder,
  required,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  members: Pick<DirectoryMember, "id" | "number" | "full_name">[];
  exclude?: string[];
  placeholder: string;
  required?: boolean;
}) {
  return (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} required={required}>
      <option value="">{placeholder}</option>
      {members
        .filter((m) => !exclude.includes(m.id))
        .map((m) => (
          <option key={m.id} value={m.id}>
            {m.number ? `${m.number}. ` : ""}
            {m.full_name}
          </option>
        ))}
    </Select>
  );
}

/** Ligne libellé / montant d'un récapitulatif (aperçu avant validation). */
export function SumRow({ label, value, strong, tone }: { label: ReactNode; value: number | null | undefined; strong?: boolean; tone?: "minus" | "plus" }) {
  const { locale } = useI18n();
  return (
    <div className={cx("flex items-baseline justify-between gap-4 py-2", strong && "border-t border-line pt-3")}>
      <span className={cx("text-[16px]", strong ? "font-bold text-ink" : "text-ink")}>{label}</span>
      <span className={cx("num text-[17px] font-semibold", strong && "text-[20px] font-extrabold text-ink", tone === "minus" && "text-orange-strong")}>
        {tone === "minus" && value ? "−" : ""}
        {formatAmount(value ?? 0, locale)}
      </span>
    </div>
  );
}

/** Fenêtre de confirmation avec motif facultatif ou obligatoire (remplace window.prompt / window.confirm). */
export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel,
  reason,
  danger,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  text: ReactNode;
  confirmLabel: string;
  reason?: { label: string; required?: boolean };
  danger?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = () => {
    setValue("");
    setError(null);
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      footer={
        <>
          <Button variant="secondary" type="button" onClick={close}>
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            variant={danger ? "danger" : "primary"}
            busy={busy}
            disabled={!!reason?.required && !value.trim()}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                await onConfirm(value.trim());
                close();
              } catch (e) {
                setError(errorText(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-[16px] leading-relaxed text-ink">
        <div>{text}</div>
        {reason && (
          <Field label={reason.label} htmlFor="confirm-reason">
            <Input id="confirm-reason" value={value} onChange={(e) => setValue(e.target.value)} required={reason.required} />
          </Field>
        )}
        {error && <Alert tone="error">{error}</Alert>}
      </div>
    </Modal>
  );
}

/** Choix exclusif présenté en cartes cliquables (plus lisible qu'une liste déroulante pour quelques options). */
export function ChoiceCards<T extends string>({
  name,
  value,
  onChange,
  options,
}: {
  name: string;
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string; hint?: string }[];
}) {
  return (
    <div role="radiogroup" className="grid gap-2">
      {options.map((o) => (
        <label
          key={o.id}
          className={cx(
            "flex cursor-pointer items-start gap-3 rounded-control border px-4 py-3 transition",
            value === o.id ? "border-green bg-green-soft" : "border-line bg-white hover:border-green/40",
          )}
        >
          <input type="radio" name={name} className="mt-1 size-5 accent-[var(--color-green)]" checked={value === o.id} onChange={() => onChange(o.id)} />
          <span>
            <span className="block text-[16px] font-semibold text-ink">{o.label}</span>
            {o.hint && <span className="mt-0.5 block text-[14px] text-muted">{o.hint}</span>}
          </span>
        </label>
      ))}
    </div>
  );
}

/** Case à cocher lisible. */
export function CheckRow({ id, label, hint, checked, onChange }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex min-h-12 cursor-pointer items-start gap-3 rounded-control px-1 py-1 hover:bg-subtle">
      <input id={id} type="checkbox" className="mt-1 size-5 accent-[var(--color-green)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block text-[16px] font-semibold text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-[14px] text-muted">{hint}</span>}
      </span>
    </label>
  );
}
