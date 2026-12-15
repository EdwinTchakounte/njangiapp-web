import { NextResponse, type NextRequest } from "next/server";
import { ORG_DOMAIN } from "@/lib/config";
import { decideRoute } from "@/lib/routing";

/** Aiguillage par hôte : sous-domaine de réunion ou site principal (voir src/lib/routing.ts). */
export function proxy(request: NextRequest) {
  const decision = decideRoute({
    host: request.headers.get("x-forwarded-host") ?? request.headers.get("host"),
    pathname: request.nextUrl.pathname,
    orgDomain: ORG_DOMAIN,
    orgSlugHeader: request.headers.get("x-org-slug"),
    acceptLanguage: request.headers.get("accept-language"),
  });
  if (decision.kind === "next") return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = decision.pathname;
  return decision.kind === "redirect" ? NextResponse.redirect(url) : NextResponse.rewrite(url);
}

export const config = {
  // Ni les fichiers de Next.js, ni les fichiers publics (logo, icônes), ni les fichiers à extension.
  matcher: ["/((?!_next/|brand/|api/|.*\\..*).*)"],
};
