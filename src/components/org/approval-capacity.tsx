"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { IconBubble } from "@/components/ui/icon-bubble";
import { useI18n } from "@/i18n/provider";
import type { ApprovalCapacity } from "@/lib/api/types";
import { useActiveOrg } from "./org-context";
import { useOrgBase } from "./org-base";

/**
 * Conseil pour le président, sur un ton neutre : dans le pire cas (demandeur et bénéficiaire tous deux approbateurs
 * habituels), le bureau manquerait d'approbateurs distincts. Message du serveur, lien vers la page Membres.
 */
export function ApprovalCapacityBanner({ capacity, link = true }: { capacity?: ApprovalCapacity | null; link?: boolean }) {
  const { t } = useI18n();
  const { can } = useActiveOrg();
  const { href } = useOrgBase();
  if (!capacity || capacity.ok || !can("org.manage")) return null;
  return (
    <div role="status" className="mb-6 flex flex-col gap-3 rounded-card border border-blue-ink/12 bg-blue-soft px-5 py-4 text-ink sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3 text-[16px]">
        <IconBubble icon={Info} tone="blue" size="sm" className="bg-white" />
        <div>
          <p className="font-semibold text-ink">{t.org.capacityTitle}</p>
          <p className="mt-0.5 text-ink/85">{capacity.message ?? t.org.capacityFallback}</p>
        </div>
      </div>
      {link && (
        <Link href={href("/membres")} className="inline-flex min-h-11 shrink-0 items-center rounded-control border border-line bg-white px-4 font-semibold text-ink shadow-soft hover:border-line-strong">
          {t.org.manageBureau}
        </Link>
      )}
    </div>
  );
}
