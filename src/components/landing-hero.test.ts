import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { LatestRan } from "@/domain/breaks/feed";
import { LandingHero } from "./landing-hero";

const ranHero: LatestRan = {
  breakId: "b1", title: "Chronos 22g", lineCount: 12, topLine: 4, ranAt: new Date("2026-12-20T10:00:00Z"), kit: { dark: "blue", light: "yellow" }, heat: 4,
  places: [{ number: 4, place: 1 }],
  cells: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, state: "paid" as const, bonus: false })),
};

describe("LandingHero (Enamel §5.6)", () => {
  it("is one link to the result, a strip of its host's felt, with the 200 px glazed kit board and no holder", () => {
    const h = renderToStaticMarkup(createElement(LandingHero, { hero: { ...ranHero, kit: { dark: "petrol", light: "sky" } }, ran: "Ran 2 hours ago." }));
    expect(h).toMatch(/^<a[^>]*data-testid="hero"/);
    expect(h.match(/<a /g)).toHaveLength(1);
    expect(h).toContain('href="/b/b1/result"');
    expect(h).toContain('data-strip="petrol"');
    expect(h).toMatch(/^<a[^>]*class="strip /);
    expect(h).toMatch(/data-testid="thumb"[^>]*style="[^"]*width:212px/);
    expect(h.match(/class="board-glaze"/g)).toHaveLength(1);
    expect(h.match(/data-tone="won"/g)).toHaveLength(1);
    expect(h).toContain("Top spot: line 4.");
    expect(h).toContain("Ran 2 hours ago. Anyone can check the draw.");
    expect(h).not.toMatch(/data-flight|data-felt|@/);
  });
});
