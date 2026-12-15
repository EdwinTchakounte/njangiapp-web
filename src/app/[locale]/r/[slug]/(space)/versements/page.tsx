"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useOrgBase } from "@/components/org/org-base";

/** Ancienne adresse : les versements font partie de « Cotisations ». */
export default function PaymentsRedirect() {
  const router = useRouter();
  const { href } = useOrgBase();
  useEffect(() => {
    router.replace(href("/cotisations"));
  }, [router, href]);
  return null;
}
