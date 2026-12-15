"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/provider";
import { refreshSession } from "@/lib/api/client";
import { setTokens } from "@/lib/api/tokens";
import { useOrgBase } from "@/components/org/org-base";
import { Alert, ButtonLink, Spinner } from "@/components/ui";

/**
 * Arrivée depuis le site principal avec le jeton de renouvellement dans le fragment (#rt=…, voir lib/session.tsx).
 * Le fragment est effacé de l'adresse avant tout appel réseau, puis le jeton est renouvelé aussitôt : celui de
 * l'adresse ne vaut plus rien, même s'il restait dans l'historique.
 */
export default function SessionHandoff() {
  const { t } = useI18n();
  const { href } = useOrgBase();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const rt = new URLSearchParams(window.location.hash.slice(1)).get("rt");
    window.history.replaceState(null, "", window.location.pathname);
    if (!rt) {
      window.location.replace(href("/connexion"));
      return;
    }
    setTokens("", rt);
    refreshSession().then((ok) => (ok ? window.location.replace(href()) : setFailed(true)));
  }, [href]);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-4">
      {failed ? (
        <>
          <Alert tone="error">{t.handoff.failed}</Alert>
          <ButtonLink href={href("/connexion")}>{t.common.signIn}</ButtonLink>
        </>
      ) : (
        <Spinner label={t.handoff.title} />
      )}
    </main>
  );
}
