import { describe, expect, it } from "vitest";
import { decideRoute, slugFromHost } from "@/lib/routing";

const DOMAIN = "njangiapp.horus-lab.com";

describe("slugFromHost", () => {
  it("reconnaît le sous-domaine d'une réunion, avec ou sans port", () => {
    expect(slugFromHost("famille-ngando.njangiapp.horus-lab.com", DOMAIN)).toBe("famille-ngando");
    expect(slugFromHost("test.localhost:3610", "localhost")).toBe("test");
  });

  it("ignore l'hôte principal, les sous-domaines techniques et les niveaux multiples", () => {
    expect(slugFromHost(DOMAIN, DOMAIN)).toBeNull();
    expect(slugFromHost("api.njangiapp.horus-lab.com", DOMAIN)).toBeNull();
    expect(slugFromHost("media.njangiapp.horus-lab.com", DOMAIN)).toBeNull();
    expect(slugFromHost("a.b.njangiapp.horus-lab.com", DOMAIN)).toBeNull();
    expect(slugFromHost("evil.com", DOMAIN)).toBeNull();
    expect(slugFromHost("xnjangiapp.horus-lab.com", DOMAIN)).toBeNull();
    expect(slugFromHost("-bad-.njangiapp.horus-lab.com", DOMAIN)).toBeNull();
  });
});

describe("decideRoute", () => {
  const route = (host: string, pathname: string, extra: { orgSlugHeader?: string; acceptLanguage?: string } = {}) =>
    decideRoute({ host, pathname, orgDomain: DOMAIN, ...extra });

  it("redirige l'hôte principal sans langue vers /fr, ou /en selon le navigateur", () => {
    expect(route(DOMAIN, "/")).toEqual({ kind: "redirect", pathname: "/fr" });
    expect(route(DOMAIN, "/connexion")).toEqual({ kind: "redirect", pathname: "/fr/connexion" });
    expect(route(DOMAIN, "/admin", { acceptLanguage: "en-US,en;q=0.9" })).toEqual({ kind: "redirect", pathname: "/en/admin" });
  });

  it("laisse passer l'hôte principal avec langue", () => {
    expect(route(DOMAIN, "/fr/admin")).toEqual({ kind: "next" });
    expect(route(DOMAIN, "/en/r/test/membres")).toEqual({ kind: "next" });
  });

  it("réécrit le sous-domaine d'une réunion vers /<langue>/r/<slug>", () => {
    const host = "famille-ngando.njangiapp.horus-lab.com";
    expect(route(host, "/")).toEqual({ kind: "rewrite", pathname: "/fr/r/famille-ngando" });
    expect(route(host, "/fr/membres")).toEqual({ kind: "rewrite", pathname: "/fr/r/famille-ngando/membres" });
    expect(route(host, "/en")).toEqual({ kind: "rewrite", pathname: "/en/r/famille-ngando" });
    expect(route(host, "/regles", { acceptLanguage: "en" })).toEqual({ kind: "rewrite", pathname: "/en/r/famille-ngando/regles" });
  });

  it("ne double pas le préfixe d'une adresse déjà réécrite", () => {
    expect(route("test.njangiapp.horus-lab.com", "/fr/r/test/caisses")).toEqual({ kind: "rewrite", pathname: "/fr/r/test/caisses" });
  });

  it("donne la priorité à l'en-tête X-Org-Slug posé par nginx", () => {
    expect(route(DOMAIN, "/fr", { orgSlugHeader: "tontine-bafang" })).toEqual({ kind: "rewrite", pathname: "/fr/r/tontine-bafang" });
    // Valeur invalide : ignorée, on retombe sur l'hôte.
    expect(route(DOMAIN, "/fr", { orgSlugHeader: "../admin" })).toEqual({ kind: "next" });
  });
});
