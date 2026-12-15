import { describe, expect, it } from "vitest";
import { legalTexts, type LegalBlock } from "@/i18n/legal";
import { IDENTITE, LEGAL_ORDER, legalHref } from "@/lib/identite";

/** Textes d'un bloc (paragraphe ou liste). */
const texts = (b: LegalBlock) => (typeof b === "string" ? [b] : b.list);
const shape = (b: LegalBlock) => (typeof b === "string" ? "p" : `list:${b.list.length}`);
const links = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");
const brackets = (s: string) => s.match(/\[[^\]]*\]/g) ?? [];
const KINDS = ["terms", "privacy", "notice"] as const;
const LANGS = ["fr", "en"] as const;
const all = (lang: (typeof LANGS)[number]) => JSON.stringify(legalTexts[lang]);

describe("textes juridiques FR/EN", () => {
  for (const kind of KINDS) {
    it(`${kind} : mêmes sections, mêmes blocs, mêmes liens, aucun texte entre crochets`, () => {
      const fr = legalTexts.fr[kind].sections;
      const en = legalTexts.en[kind].sections;
      expect(en.map((s) => s.id)).toEqual(fr.map((s) => s.id));
      fr.forEach((s, i) => {
        expect(en[i].body.map(shape), `${kind}.${s.id}`).toEqual(s.body.map(shape));
        s.body.forEach((b, j) => {
          const f = texts(b);
          const e = texts(en[i].body[j]);
          f.forEach((t, k) => {
            expect(links(e[k]), `${kind}.${s.id}[${j}][${k}]`).toBe(links(t));
            expect(brackets(t), `fr ${kind}.${s.id}[${j}][${k}]`).toEqual([]);
            expect(brackets(e[k]), `en ${kind}.${s.id}[${j}][${k}]`).toEqual([]);
          });
        });
      });
    });
  }

  it("ne contient ni TODO, ni tiret cadratin, ni XAF, ni « filiale », et des ancres uniques", () => {
    for (const lang of LANGS) {
      const s = all(lang);
      expect(s).not.toMatch(/TODO|TBD|à compléter/i);
      expect(s).not.toContain("—");
      expect(s).not.toContain("XAF");
      expect(s).not.toMatch(/filiale|subsidiary/i);
      for (const kind of KINDS) {
        const ids = legalTexts[lang][kind].sections.map((x) => x.id);
        expect(new Set(ids).size).toBe(ids.length);
      }
    }
  });

  it("n'écrit aucun montant en dur : les prix renvoient à la page des offres", () => {
    for (const lang of LANGS) {
      const terms = JSON.stringify(legalTexts[lang].terms);
      expect(terms).not.toMatch(/\d[\d\s.,]*\s?FCFA/);
      expect(terms).toContain("{offers}");
    }
  });

  it("les mentions légales portent la raison sociale, les deux téléphones et l'e-mail", () => {
    for (const lang of LANGS) {
      const notice = JSON.stringify(legalTexts[lang].notice);
      expect(notice).toContain(IDENTITE.raisonSociale);
      for (const tel of IDENTITE.telephones) expect(notice).toContain(tel);
      expect(notice).toContain("{email}");
      expect(legalTexts[lang].ui.links.email).toBe(IDENTITE.email);
      expect(notice).toContain("Horus-Lab");
      expect(notice).toContain("Contabo GmbH");
    }
  });

  it("contient la clause essentielle : NjangiApp ne détient ni ne transfère l'argent", () => {
    expect(all("fr")).toContain("ne détient, ne reçoit, ne garde ni ne transfère jamais l'argent");
    expect(all("en")).toContain("never holds, receives, keeps or transfers the money");
  });

  it("donne une adresse préfixée par la langue à chaque page", () => {
    expect(LEGAL_ORDER.map((k) => legalHref(k, "fr"))).toEqual(["/fr/mentions-legales", "/fr/conditions", "/fr/confidentialite"]);
    expect(legalHref("privacy", "en")).toBe("/en/confidentialite");
  });
});
