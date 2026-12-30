import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { LatestRan } from "@/domain/breaks/feed";
import { JustRan } from "./just-ran";

const ran = (breakId: string, title: string, topLine: number): LatestRan => ({
  breakId, title, lineCount: 12, topLine, ranAt: new Date("2026-12-20T10:00:00Z"), kit: { dark: "plum", light: "lime" }, heat: 4,
  places: [{ number: topLine, place: 1 }],
  cells: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, state: "paid" as const, bonus: false })),
});

describe("JustRan (Enamel §5.6)", () => {
  it("is nothing with no ran break, and one section of result links with glazed kit boards otherwise", () => {
    expect(renderToStaticMarkup(createElement(JustRan, { items: [] }))).toBe("");
    const h = renderToStaticMarkup(createElement(JustRan, { items: [ran("b1", "Chronos 22g", 4), ran("b2", "Blade 6", 10)] }));
    expect(h).toMatch(/<section[^>]*data-testid="just-ran"/);
    expect(h).toContain(">Just ran</h2>");
    expect(h.match(/data-testid="just-ran-item"/g)).toHaveLength(2);
    expect(h).toContain('href="/b/b1/result"');
    expect(h.match(/<a /g)).toHaveLength(2);
    expect(h).toMatch(/>Line 4</);
    expect(h.match(/class="board-glaze"/g)).toHaveLength(2);
    expect(h.match(/data-testid="thumb"[^>]*style="[^"]*width:76px/g)).toHaveLength(2);
    expect(h.match(/data-tone="won"/g)).toHaveLength(2);
    expect(h).not.toMatch(/@|\$|data-flight|data-felt|won by|wins/i);
  });
  it("labels its section by its own heading", () => {
    const h = renderToStaticMarkup(createElement(JustRan, { items: [ran("b1", "Chronos 22g", 4)] }));
    const id = h.match(/<h2 id="([^"]+)"/)![1];
    expect(h).toContain(`aria-labelledby="${id}"`);
  });
});
