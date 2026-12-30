import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StatPlates } from "./stat-plates";

describe("StatPlates (Enamel §5.6, the host profile)", () => {
  it("shows breaks run and draws verified as two plates that read as sentences, and nothing before the first run", () => {
    expect(renderToStaticMarkup(createElement(StatPlates, { breaksRun: 0, drawsVerified: 0 }))).toBe("");
    const h = renderToStaticMarkup(createElement(StatPlates, { breaksRun: 7, drawsVerified: 1 }));
    expect(h.match(/class="stat-plate"/g)).toHaveLength(2);
    expect(h).toMatch(/data-testid="stat-run"[^>]*><b class="[^"]*font-shoulders-black[^"]*text-stat[^"]*">7<\/b> <span[^>]*>breaks run<\/span>/);
    expect(h).toMatch(/data-testid="stat-verified"[^>]*><b[^>]*>1<\/b> <span[^>]*>draw verified<\/span>/);
    expect(h).not.toMatch(/\$|%|rank|standing/i);
  });
  it("says one break and no draws as words do", () => {
    const h = renderToStaticMarkup(createElement(StatPlates, { breaksRun: 1, drawsVerified: 0 }));
    expect(h).toMatch(/>1<\/b> <span[^>]*>break run</);
    expect(h).toMatch(/>0<\/b> <span[^>]*>draws verified</);
  });
});
