import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const css = readFileSync(fileURLToPath(new URL("../../app/globals.css", import.meta.url)), "utf8");

/** Every @keyframes block: name → its body (nested braces matched). */
function keyframes(src: string): Map<string, string> {
  const out = new Map<string, string>();
  const re = /@keyframes\s+([\w-]+)\s*\{/g;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    let depth = 1, i = re.lastIndex;
    while (depth > 0 && i < src.length) { if (src[i] === "{") depth++; else if (src[i] === "}") depth--; i++; }
    out.set(m[1], src.slice(re.lastIndex, i - 1));
  }
  return out;
}

describe("per-cell motion is CSS on transform and opacity only (Mosaic §7, Global Constraints: Motion)", () => {
  it("animates no other property in any of the board's keyframes", () => {
    const frames = keyframes(css);
    for (const name of ["land", "squash", "glint", "fadein", "set", "seat", "pull", "strike", "squash-throw", "shake", "pop", "glaze", "ring", "kick", "rise"]) expect(frames.has(name), name).toBe(true);
    for (const [name, body] of frames) {
      const props = [...body.matchAll(/([\w-]+)\s*:/g)].map((m) => m[1]);
      for (const p of props) expect(["transform", "translate", "scale", "opacity", "animation-timing-function"], `${name}: ${p}`).toContain(p);
    }
  });
  it("never transitions a background or a colour", () => {
    expect(css).not.toMatch(/transition(-property)?\s*:[^;]*(background|color)/);
  });
  it("draws each ghost while its moment plays and hides it once the moment ends (§7 Paid: the old ink holds only until the fade ends)", () => {
    const frames = keyframes(css);
    /** Opacity of a keyframe at progress p (from/to only, linear between). */
    const opacityAt = (name: string, p: number) => {
      const body = frames.get(name) ?? "";
      const from = Number(/from\s*\{[^}]*opacity:\s*([\d.]+)/.exec(body)?.[1]);
      const to = Number(/to\s*\{[^}]*opacity:\s*([\d.]+)/.exec(body)?.[1]);
      return from + (to - from) * p;
    };
    /** Timing functions at x outside the before phase: step-start is 1 everywhere (even at 0), step-end only at 1; easings keep 0 and 1. */
    const ease = (fn: string, x: number) => (fn === "step-start" ? 1 : fn === "step-end" ? (x >= 1 ? 1 : 0) : x);
    for (const moment of ["sent", "paid", "paid-undo", "release"]) {
      const rule = new RegExp(`\\[data-moment="${moment}"\\] > \\.bc-ghost \\{[^}]*animation:\\s*([^;]+);`).exec(css)?.[1] ?? "";
      expect(rule, moment).not.toBe("");
      const name = rule.trim().split(/\s+/)[0];
      const fn = (/(step-start|step-end|ease-in-out|ease-out|ease-in|linear|var\(--ease-[a-z]+\))/.exec(rule)?.[1] ?? "linear");
      const reverse = /\breverse\b/.test(rule);
      // After the moment (fill forwards): iteration progress 1, directed progress 0 when reversed.
      const end = opacityAt(name, ease(fn, reverse ? 0 : 1));
      // Just after the moment starts: the old cell is still drawn.
      const start = opacityAt(name, ease(fn, reverse ? 0.99 : 0.01));
      expect(end, `${moment} ghost at the end`).toBe(0);
      if (moment === "paid") expect(start, "paid ghost while the overlay fades").toBe(1);
      else expect(start, `${moment} ghost at the start`).toBeGreaterThan(0.9);
    }
  });
  it("makes every moment instant under reduced motion (no delay, no glint, no ghost)", () => {
    const blocks = css.split("@media (prefers-reduced-motion: reduce)").slice(1);
    expect(blocks.some((b) => b.includes("[data-moment], [data-moment] *") && b.includes(".bc-glint, .bc-ghost { display: none; }"))).toBe(true);
    expect(blocks.some((b) => b.includes(".caller-banner[data-play] { animation: none !important; }"))).toBe(true);
  });
  it("dims the board with one class: an opacity-only transition on the cells' dim, lifted at once on a won cell (§7 house lights)", () => {
    expect(css).toContain("[data-lights=\"down\"] .bc-dim { opacity: 0.55; }");
    expect(css).toContain("[data-lights=\"down\"] [data-won] > .bc-dim { opacity: 0; transition: none; }");
    expect(css).toMatch(/\.bc-dim \{[^}]*transition: opacity var\(--dur-lights\)/);
  });
  it("has retired the first design's deal and lift (§4)", () => {
    expect(css).not.toContain("--animate-deal");
    expect(css).not.toContain("--animate-lift");
  });
  it("lifts the house lights after Skip with one fade of at most --dur-reduced (§7 Skip)", () => {
    expect(css).toContain("[data-skip] .bc-dim { transition-duration: var(--dur-reduced); }");
  });
});

describe("Enamel phase 2 motion (Enamel §9 row 10, §10)", () => {
  it("pins the reduced-motion rule for the celebration, the stage, the fx layer and the glaze", () => {
    const blocks = css.split("@media (prefers-reduced-motion: reduce)").slice(1);
    expect(blocks.some((b) => b.includes("[data-celebrate] *, [data-stage], .fx-layer *, .board-glaze * { animation: none !important; }"))).toBe(true);
  });
  it("uses --lamp-hit in one rule, pulsed once for --dur-lamp-hit, and loops nothing", () => {
    expect(css.match(/var\(--lamp-hit\)/g)).toHaveLength(1);
    expect(css).toMatch(/\[data-stage\]::before \{[^}]*var\(--lamp-hit\)/);
    expect(css).toMatch(/\[data-stage\]\[data-kick\]::before \{ animation: lamp-hit var\(--dur-lamp-hit\) linear; \}/);
    expect(css).not.toMatch(/\binfinite\b/);
    expect(css.match(/animation-iteration-count/g)).toHaveLength(1); // the global reduced-motion reset only
  });
  it("shows the pulse as a halo above and below the frame, no stronger than before and no wider than the lamp", () => {
    const rule = /\[data-stage\]::before \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(rule).toContain("inset: -32px -16px;"); // the lamp's own reach (LAMP_POSITION): nothing scrolls sideways
    // The frame is drawn 12 px past the stage, so 20 px of the box show above and below it. The pulse is flat --lamp-hit
    // behind the board and fades to nothing over exactly those 20 px; the ends fade over the 16 px gutter.
    expect(rule).toContain("background-color: var(--lamp-hit);");
    expect(rule).not.toMatch(/gradient\([^)]*lamp-hit/);
    expect(rule).toContain("mask-image: linear-gradient(transparent, #000 20px calc(100% - 20px), transparent), linear-gradient(90deg, transparent, #000 16px calc(100% - 16px), transparent);");
    expect(rule).toContain("mask-composite: intersect;");
    // The strength is untouched: .47 of --lamp-hit, falling to nothing, once (the cap is the token's 0.32).
    expect(keyframes(css).get("lamp-hit")).toMatch(/^\s*from \{ opacity: \.47; \} to \{ opacity: 0; \}\s*$/);
  });
  it("keeps the old number's ink on its chip while a paid cell's face fades in: the ghost never takes the new ink", () => {
    // Without it the ghost's number takes the paid cell's ink (cream on a dark face and in the kit view) over its own
    // cream chip, and the number is a blank block until the fade ends.
    expect(css).toContain('[data-moment="paid"] > .bc-ghost .bc-num { color: var(--board-ink); }');
    expect(css.indexOf('[data-moment="paid"] > .bc-ghost .bc-num')).toBeGreaterThan(css.lastIndexOf("@layer components")); // unlayered: it outranks the layered paid ink
  });
  it("moves the stage, never the frame, at a landing: 2 px down and back", () => {
    expect(css).toMatch(/\[data-stage\]\[data-kick\] \{ animation: kick var\(--dur-kick\) var\(--ease-out\); \}/);
    expect(keyframes(css).get("kick")).toMatch(/40%\s*\{\s*translate: 0 2px;/);
  });
});
