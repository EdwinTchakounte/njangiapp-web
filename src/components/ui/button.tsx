import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

/** Bouton principal vert, secondaire blanc à filet, tertiaire texte vert, danger rouge (design/DESIGN.md §6). */
export const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-green text-white shadow-button hover:bg-green-strong disabled:bg-green/45 disabled:shadow-none",
  secondary: "border border-line bg-white text-ink shadow-[0_1px_2px_rgba(16,24,20,.04)] hover:border-line-strong hover:bg-subtle disabled:opacity-60",
  ghost: "text-green-strong hover:bg-green-soft disabled:opacity-60",
  danger: "bg-red-ink text-white hover:bg-red-ink/90 disabled:opacity-60",
};

const BASE =
  "ui-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-5 text-[15px] font-semibold transition duration-200 active:scale-[.98] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-green/40";

export function buttonClass(variant: ButtonVariant = "primary", className?: string): string {
  return cx(BASE, BUTTON_VARIANTS[variant], className);
}

export function Button({
  variant = "primary",
  busy,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; busy?: boolean }) {
  return (
    <button {...rest} disabled={rest.disabled || busy} className={cx(buttonClass(variant, className), "disabled:cursor-not-allowed disabled:active:scale-100")}>
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function ButtonLink({ href, variant = "primary", className, children }: { href: string; variant?: ButtonVariant; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={buttonClass(variant, className)}>
      {children}
    </Link>
  );
}
