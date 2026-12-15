import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { Wallet } from "lucide-react";
import { Badge, IconBubble, Stat, TONE_SOFT, type Tone } from "@/components/ui";
import { BRAND } from "@/components/ui/logo";

const ROOT = join(__dirname, "..", "..");
const TONES: Tone[] = ["green", "orange", "blue", "violet", "teal", "red", "gold", "neutral"];

describe("système de design (design/DESIGN.md)", () => {
  it("chaque teinte a un fond doux et une encre assortie, déclarés dans le thème", () => {
    const css = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
    for (const tone of TONES.filter((x) => x !== "neutral")) {
      const [bg, ink] = TONE_SOFT[tone].split(" ");
      expect(css).toContain(`--color-${bg.replace("bg-", "")}:`);
      expect(css).toContain(`--color-${ink.replace("text-", "")}:`);
    }
    // Plus de fond ivoire ni d'aplats vert forêt sombre.
    expect(css).not.toMatch(/forest|ivoire|#f6f2e9|#fbf8f1/i);
    expect(css).toMatch(/--color-bg:\s*#ffffff/i);
  });

  it("IconBubble pose l'icône dans une bulle teintée, trait 1,75", () => {
    const { container } = render(<IconBubble icon={Wallet} tone="teal" />);
    const bubble = container.firstElementChild as HTMLElement;
    expect(bubble.className).toContain("bg-teal-soft");
    expect(bubble.className).toContain("text-teal-ink");
    expect(container.querySelector("svg")?.getAttribute("stroke-width")).toBe("1.75");
  });

  it("la pastille d'état suit la teinte demandée", () => {
    const { getByText } = render(<Badge tone="red">En retard</Badge>);
    expect(getByText("En retard").className).toContain("bg-red-soft");
  });

  it("la carte KPI réduit l'unité FCFA sans changer le montant lu", () => {
    const { container } = render(<Stat label="Solde" value={"5 000 FCFA"} icon={Wallet} tone="green" />);
    expect(container.textContent).toContain("5 000");
    expect(container.textContent).toContain("FCFA");
  });

  it("les fichiers du logo NjangiApp existent et l'ancienne marque a disparu", () => {
    for (const f of Object.values(BRAND)) expect(existsSync(join(ROOT, "public", f.src))).toBe(true);
    for (const f of ["src/app/icon.png", "src/app/apple-icon.png", "public/favicon.ico"]) expect(existsSync(join(ROOT, f))).toBe(true);
    const brand = readdirSync(join(ROOT, "public/brand"));
    expect(brand.some((f) => /zayra/i.test(f))).toBe(false);
  });
});
