import { describe, it, expect } from "vitest";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contrast, readTokens } from "@/lib/contrast";
import { FELT_THEME_COLOR, PAPER_THEME_COLOR, WALL_THEME_COLOR, feltOf, feltViewport, wallViewport } from "./wall";
import { DARK_COLOURS, DEFAULT_KIT, FLIGHT_COLOURS, LAMP, LIGHT_COLOURS, TOKENS } from "@/domain/flights";

const read = (f: string) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), "utf8");
const css = read("./tokens.css");
const globals = read("./globals.css");
const fonts = read("./fonts.ts");
const t = readTokens(css);
/** `--name: value;` whatever the value (readTokens keeps `#RRGGBB` only). */
const raw = (name: string) => css.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();
/** Every .ts and .tsx under a folder, tests excluded (the walker of src/lib/feel-rules.test.ts). Paths are relative to the repo root. */
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(ts|tsx)$/.test(p) && !/\.test\.tsx?$/.test(p) ? [p] : [];
  });
}

describe("design tokens", () => {
  it("defines every design colour exactly", () => {
    expect(t).toMatchObject({
      paper: "#F6F5F1", card: "#FFFFFF", ink: "#000000", "ink-2": "#5C5A55", "wire-strong": "#86827A",
      wire: "#C9C6BE", "wire-2": "#E6E4DE", green: "#1E7A4C", red: "#C8102E",
    });
  });
  it("keeps every text pair at 4.5:1 or more", () => {
    // ["card", "ink"]: every paid cell's number is white on black, the viewer's own included (recorded erratum 1).
    const pairs: [string, string][] = [["ink", "paper"], ["ink-2", "paper"], ["ink-2", "card"], ["card", "green"], ["card", "red"], ["green", "paper"], ["red", "card"], ["card", "ink"]];
    for (const [fg, bg] of pairs) expect(contrast(t[fg], t[bg]), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
  });
  it("never puts a green number on a black cell", () => {
    // Owner ruling (recorded erratum 1): green on ink measures 3.9:1, so a paid cell that is yours keeps a white
    // number and shows "mine" with the white corner flag and "yours" in its name. Do not bring the green back.
    expect(contrast(t.green, t.ink)).toBeLessThan(4.5);
  });
  it("keeps state-bearing edges at 3:1 or more", () => {
    expect(contrast(t["wire-strong"], t.card)).toBeGreaterThanOrEqual(3);
    expect(contrast(t["wire-strong"], t.paper)).toBeGreaterThanOrEqual(3);
  });
  it("maps the tokens through @theme inline and has no tailwind config file", () => {
    expect(css).toContain("@theme inline");
    expect(css).toContain("--color-ink-2: var(--ink-2)");
    for (const f of ["tailwind.config.ts", "tailwind.config.js", "tailwind.config.mjs", "tailwind.config.cjs"]) expect(existsSync(f)).toBe(false);
  });
});

describe("Mosaic board tokens (Mosaic spec §4)", () => {
  it("adds every board colour under a new name, exactly, and the default kit", () => {
    expect(t).toMatchObject({
      "board-wall": "#17161A", "board-wall-2": "#221F26", "board-cream": "#FBF7EE", "board-cream-2": "#EEE8DA",
      "board-ink": "#15130F", "board-ink-2": "#5A5246", "board-steel": "#7A7D84", "board-ring": "#0F0E0C",
      "board-text-2": "#D4CEC3", "board-text-3": "#B3ADA3", "kit-dark": "#2340C4", "kit-light": "#F7C51B",
    });
    expect(raw("board-text")).toBe("var(--board-cream)");
  });
  it("has the lamp's five literal steps", () => {
    expect([0, 1, 2, 3, 4].map((i) => raw(`lamp-${i}`))).toEqual([
      "rgba(255,232,200,0.06)", "rgba(255,232,200,0.095)", "rgba(255,232,200,0.13)", "rgba(255,232,200,0.165)", "rgba(255,232,200,0.20)",
    ]);
  });
  it("reads cream text on the wall at 8:1 or more (Review Focus 3)", () => {
    // Spec §4: 16.8:1, 11.5:1 and 8.1:1.
    for (const fg of ["board-cream", "board-text-2", "board-text-3"]) expect(contrast(t[fg], t["board-wall"]), `${fg} on the wall`).toBeGreaterThanOrEqual(8);
  });
  it("keeps the claim-bar note (red on a cream chip) and the focused skip link (cream on the wall) legible on the wall", () => {
    expect(contrast(t.red, t["board-cream"])).toBeGreaterThanOrEqual(4.5);
    const src = readFileSync(fileURLToPath(new URL("../components/break/break-interactive.tsx", import.meta.url)), "utf8");
    expect(src).toMatch(/rounded bg-\[var\(--board-cream\)\][^"]*text-red" data-testid="bar-note"/);
    expect(src).toMatch(/focus:text-\[var\(--board-text\)\][^"]*">Skip to claim bar/);
  });
  it("keeps the steel wire at 3:1 or more on the wall and on cream (Review Focus 3)", () => {
    // Spec §4: 4.4:1 on the wall, 3.9:1 on cream.
    expect(contrast(t["board-steel"], t["board-wall"])).toBeGreaterThanOrEqual(3);
    expect(contrast(t["board-steel"], t["board-cream"])).toBeGreaterThanOrEqual(3);
  });
  it("keeps the numbers on cream and on the reserved face at 4.5:1 or more", () => {
    expect(contrast(t["board-ink"], t["board-cream"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["board-ink-2"], t["board-cream-2"])).toBeGreaterThanOrEqual(4.5); // spec: 6.3:1
  });
  it("keeps the place rings on the cream disc at the 3:1 non-text floor", () => {
    // Measured: red 5.5:1, green 4.98:1 (the spec rounds it to 5.0:1).
    expect(contrast(t.red, t["board-cream"])).toBeGreaterThanOrEqual(3);
    expect(contrast(t.green, t["board-cream"])).toBeGreaterThanOrEqual(3);
  });
  it("has the complete motion token set", () => {
    const MOTION: Record<string, string> = {
      "dur-press": "70ms", "dur-unpress": "120ms", "dur-drop": "160ms", "dur-squash": "80ms", "dur-settle": "120ms",
      "dur-glint": "220ms", "dur-others": "120ms", "dur-sent": "180ms", "dur-set": "140ms", "dur-seat": "100ms",
      "dur-release": "200ms", "dur-strike": "200ms", "dur-banner": "180ms", "dur-lights": "300ms", "dur-beat": "300ms",
      "dur-beat-top": "800ms", "dur-throw": "260ms", "dur-throw-settle": "140ms", "dur-shake": "120ms", "dur-gap": "550ms",
      "dur-lamp": "600ms", "dur-reduced": "150ms", "stagger-own": "50ms", "stagger-others": "30ms",
      "dur-fly": "180ms", "dur-pop": "120ms", "dur-glaze": "480ms", "dur-ring": "320ms", "dur-kick": "140ms", "dur-sheet": "200ms", "dur-lamp-hit": "120ms",
      "ease-in": "cubic-bezier(.55,0,1,.45)", "ease-out": "cubic-bezier(.2,.7,.3,1)", "ease-over": "cubic-bezier(.3,1.5,.5,1)", "ease-inout": "ease-in-out",
    };
    for (const [name, value] of Object.entries(MOTION)) expect(raw(name), name).toBe(value);
  });
  it("maps the board colours, the display face and its sizes through @theme inline", () => {
    for (const name of ["board-wall", "board-wall-2", "board-cream", "board-cream-2", "board-ink", "board-ink-2", "board-steel", "board-ring", "board-text", "board-text-2", "board-text-3", "kit-dark", "kit-light"]) {
      expect(css, name).toContain(`--color-${name}: var(--${name});`);
    }
    expect(css).toContain("--font-shoulders: var(--font-big-shoulders), var(--font-barlow-condensed), ui-sans-serif, sans-serif;");
    expect(raw("text-wall-title")).toBe("32px"); expect(raw("text-wall-title--line-height")).toBe("32px");
    expect(raw("text-caller")).toBe("26px"); expect(raw("text-caller--line-height")).toBe("28px");
    expect(raw("text-checkout")).toBe("22px"); expect(raw("text-checkout--line-height")).toBe("24px");
    expect(raw("text-wall-display")).toBe("40px"); expect(raw("text-wall-display--line-height")).toBe("40px");
  });
  it("paints one page background, var(--felt), where a route opts in with data-wall; a felt where it also sets data-felt", () => {
    // Board layers still use --board-wall (the house-lights dim), so count only page backgrounds.
    expect([...globals.matchAll(/background-color: var\(--felt\)/g)]).toHaveLength(1);
    expect(globals).not.toMatch(/background-color: var\(--board-wall\)/);
    expect(globals).toMatch(/html:has\(\[data-wall\]\),\s*html:has\(\[data-wall\]\) body\s*\{\s*background-color: var\(--felt\);\s*\}/);
    for (const f of ["petrol", "blue", "plum"]) expect(globals).toContain(`html:has([data-felt="${f}"]) { --felt: var(--felt-${f}); }`);
    // Outside every layer: tokens.css declares --felt on :root unlayered, which would outrank a rule in @layer base.
    const baseLayer = globals.slice(globals.indexOf("@layer base {"), globals.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(baseLayer).toContain("html:has([data-wall]) body");
    expect(baseLayer).not.toContain("--felt:");
    // The texture: on body only (html and body both painting it would double it), on every wall route from phase 3.
    // A strip paints the tile too, through the background shorthand, so this count stays 1.
    expect(globals).toMatch(/html:has\(\[data-wall\]\) body\s*\{\s*background-image: var\(--felt-tile\);\s*\}/);
    expect([...globals.matchAll(/background-image: var\(--felt-tile\)/g)]).toHaveLength(1);
    // The piping: at the very top of <main> (flow-root stops the first child's margin collapsing through it), no layout space.
    expect(globals).toMatch(/main\[data-felt\] \{\s*display: flow-root;\s*border-image: linear-gradient\(var\(--kit-light\) 3px, transparent 3px\) fill 0 \/ \/ 0 100vw;\s*\}/);
    // The shared footer keeps its contrast on the wall (its text-ink-2 would read about 2.6:1 there).
    expect(globals).toMatch(/html:has\(\[data-wall\]\) footer\s*\{\s*color: var\(--board-text-2\);\s*\}/);
  });
  it("pins Big Shoulders to its Display cut wherever it is drawn (Mosaic §4 type)", () => {
    // The opsz axis would otherwise follow the font size, and the 22 px count and the 26 px caller would draw an
    // intermediate cut. 72 is the axis maximum (Step 1).
    expect(globals).toMatch(/\.font-shoulders,\s*\.caller-banner\s*\{\s*font-variation-settings: "opsz" 72;\s*font-weight: 800;\s*\}/);
    expect(globals).not.toContain("font-optical-sizing");
  });
  it("sets theme-color to the wall on wall routes and to paper elsewhere", () => {
    expect(WALL_THEME_COLOR).toBe(t["board-wall"]);
    expect(PAPER_THEME_COLOR).toBe(t.paper);
    expect(wallViewport).toEqual({ themeColor: t["board-wall"] });
  });
  it("loads five font files: Barlow 400, 500, 600, Barlow Condensed 600, and Big Shoulders as one variable file", () => {
    expect(fonts).toMatch(/Barlow\(\{[^}]*weight: \["400", "500", "600"\]/);
    expect(fonts).toMatch(/Barlow_Condensed\(\{[^}]*weight: \["600"\]/);
    expect(fonts).toMatch(/Big_Shoulders\(\{[^}]*weight: "variable"[^}]*axes: \["opsz"\][^}]*preload: false/);
    expect(fonts).not.toMatch(/weight: \[[^\]]*"700"/);
  });
});
describe("Enamel tokens (Enamel spec §5.2)", () => {
  const FELTS = ["felt-petrol", "felt-blue", "felt-plum"] as const;

  it("adds every Enamel colour under a new name, exactly", () => {
    expect(t).toMatchObject({ "felt-petrol": "#053547", "felt-blue": "#14246E", "felt-plum": "#4A0E37", "steel-hi": "#A9ADB5", pewter: "#4A4D54", "plate-edge": "#D9D2C2" });
    expect(raw("felt")).toBe("var(--board-wall)");
    expect(raw("lamp-hit")).toBe("rgba(255,232,200,0.32)");
    expect(raw("gloss")).toBe("rgb(255 255 255 / .20)");
    expect(raw("gloss-full")).toBe("rgb(255 255 255 / .10)");
    expect(raw("edge-hi")).toBe("rgb(255 255 255 / .35)");
    expect(raw("edge-lo")).toBe("rgb(0 0 0 / .22)");
  });
  it("reads text on every felt: cream and text-2 at 8:1, text-3 at 4.5:1, steel at 3:1, steel-hi at 4.5:1", () => {
    for (const f of FELTS) {
      for (const fg of ["board-cream", "board-text-2"]) expect(contrast(t[fg], t[f]), `${fg} on ${f}`).toBeGreaterThanOrEqual(8);
      expect(contrast(t["board-text-3"], t[f]), f).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t["board-steel"], t[f]), f).toBeGreaterThanOrEqual(3);
      expect(contrast(t["steel-hi"], t[f]), f).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(t["steel-hi"], t["board-wall"])).toBeGreaterThanOrEqual(4.5);
  });
  it("needs the cream focus ring on felt: green is under 3:1 there, cream is not", () => {
    for (const f of FELTS) {
      expect(contrast(t.green, t[f]), f).toBeLessThan(3);
      expect(contrast(t["board-cream"], t[f]), f).toBeGreaterThanOrEqual(3);
    }
  });
  it("keeps pewter at 4.5:1 on cream and paper, and every kit light at 4.5:1 on every felt", () => {
    expect(contrast(t.pewter, t["board-cream"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.pewter, t.paper)).toBeGreaterThanOrEqual(4.5);
    for (const f of FELTS) for (const c of LIGHT_COLOURS) expect(contrast(FLIGHT_COLOURS[c].face, t[f]), `${c} on ${f}`).toBeGreaterThanOrEqual(4.5);
  });
  it("maps the Enamel names through @theme inline, with the plate radius and the three Big Shoulders sizes", () => {
    for (const name of ["felt", "felt-petrol", "felt-blue", "felt-plum", "steel-hi", "pewter", "plate-edge"]) expect(css, name).toContain(`--color-${name}: var(--${name});`);
    // Phase 3 (Enamel §5.2): cards and strips round to 12 px. The unused --shadow-plate is still not added (owner ruling, phase 1).
    expect(raw("radius-card")).toBe("12px"); expect(raw("radius-plate")).toBe("6px");
    expect(css).not.toContain("--shadow-plate");
    expect(raw("text-poster")).toBe("56px"); expect(raw("text-poster--line-height")).toBe("52px");
    expect(raw("text-stat")).toBe("44px"); expect(raw("text-stat--line-height")).toBe("40px");
    expect(raw("text-count")).toBe("28px"); expect(raw("text-count--line-height")).toBe("28px");
  });
  it("adds weight 900 after the pinned 800 rule, so the black class wins", () => {
    expect(globals).toContain(".font-shoulders-black { font-weight: 900; }");
    expect(globals.indexOf(".font-shoulders-black")).toBeGreaterThan(globals.indexOf('font-variation-settings: "opsz" 72;'));
  });
  it("gives each kit's dark colour a felt and a theme-color, and the wall to a break with no kit to show", () => {
    expect(FELT_THEME_COLOR).toEqual({ petrol: t["felt-petrol"], blue: t["felt-blue"], plum: t["felt-plum"] });
    for (const dark of DARK_COLOURS) expect(feltOf({ dark, light: "yellow" })).toBe(dark);
    expect(feltOf({ dark: "yellow", light: "blue" })).toBe("blue"); // tiers swapped never reaches here; the guard still answers
    expect(feltViewport({ dark: "plum", light: "lime" })).toEqual({ themeColor: "#4A0E37" });
    expect(feltViewport(null)).toEqual(wallViewport);
  });
  it("gives the header its paper look in one rule, and the felt look on every wall route", () => {
    const header = read("../components/shell/app-header.tsx");
    expect(header).toContain('className="app-header sticky top-0 z-10"');
    expect(header).not.toMatch(/bg-paper|border-wire|text-ink/);
    expect(globals).toMatch(/\.app-header \{ background-color: var\(--paper\); border-bottom: 1px solid var\(--wire\); color: var\(--ink\); \}/);
    expect(globals).toMatch(/html:has\(\[data-wall\]\) \.app-header \{ background: var\(--felt\) var\(--felt-tile\); border-bottom-width: 0; color: var\(--board-text\); \}/);
  });
  it("rings focus in cream on every wall route and keeps green on the paper surfaces of the same page; cells keep their own ring", () => {
    expect(globals).toContain("html:has([data-wall]) :focus-visible { outline-color: var(--board-cream); }");
    expect(globals).toContain("html:has([data-wall]) :is([data-sticky-bar], dialog, .bg-card, .bg-paper):not([data-tab-bar]) :focus-visible { outline-color: var(--green); }");
    expect(globals).toContain(".bc:focus-visible { outline: 2px solid var(--board-ink); outline-offset: 0; box-shadow: 0 0 0 4px var(--board-cream); z-index: 10; }");
  });
  it("restyles the tab bar on wall routes in CSS alone: wall-2, cream labels, a 3 px bar under the current tab", () => {
    expect(globals).toContain("html:has([data-wall]) [data-tab-bar] { background-color: var(--board-wall-2); border-top-color: transparent; }");
    expect(globals).toContain("html:has([data-wall]) [data-tab-bar] a { color: var(--board-text-2); font-weight: 500; text-decoration-line: none; }");
    expect(globals).toMatch(/html:has\(\[data-wall\]\) \[data-tab-bar\] a\[aria-current\] \{ color: var\(--board-text\); font-weight: 600; background: linear-gradient\(var\(--board-cream\), var\(--board-cream\)\) center bottom 9px \/ 44% 3px no-repeat; \}/);
    expect(read("../components/shell/tab-bar.tsx")).toContain('className="fixed inset-x-0 bottom-0 z-20 border-t border-wire bg-card pb-safe sm:hidden"'); // the component is untouched
    expect(contrast(t["board-text-2"], t["board-wall-2"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["board-cream"], t["board-wall-2"])).toBeGreaterThanOrEqual(4.5);
  });
  it("keeps the sticky bar's edge and the banner's keyline on felt routes only", () => {
    expect(globals).toContain("html:has([data-felt]) [data-sticky-bar] {");
    expect(globals).toContain("html:has([data-felt]) .caller-banner {");
  });
  it("draws plates on every route: ink and card on paper, cream on the wall outside paper surfaces, a 2 px press", () => {
    expect(globals).toContain(":is(.btn-primary, .btn-secondary) {\n  border-radius: var(--radius-plate);");
    expect(globals).toContain(".btn-primary { box-shadow: inset 0 1px 0 var(--edge-hi), 0 2px 0 var(--pewter); }");
    expect(globals).toContain(".btn-secondary { box-shadow: inset 0 1px 0 var(--edge-hi), 0 2px 0 var(--plate-edge); }");
    expect(globals).toContain("html:has([data-wall]) :is(.btn-primary, .btn-secondary):not(:is(.bg-card, .bg-paper, dialog) *) {");
    expect(globals).toContain("html:has([data-wall]) .btn-text:not(:is(.bg-card, .bg-paper, dialog) *) { color: var(--board-text); }");
    expect(globals).toMatch(/:is\(\.btn-primary, \.btn-secondary\):active:not\(:disabled, \[aria-disabled="true"\]\) \{ transform: translateY\(2px\); transition-duration: var\(--dur-press\);/);
    // No plate rule is scoped to a felt any more.
    expect(globals).not.toMatch(/html:has\(\[data-felt\]\)[^{\n]*\.btn-/);
    // The plate rules sit outside every layer, or the buttons' utilities would outrank them.
    const unlayered = globals.slice(globals.lastIndexOf("@layer components"));
    expect(unlayered.slice(unlayered.indexOf("\n}\n"))).toContain(".btn-primary { box-shadow:");
  });
  it("gives the ink plate a soft sheen, never a hard band across a wide button", () => {
    // Owner ruling after Batch 1: the 46 % hard stop read as a two-tone button on "Email me a code" and "New break".
    expect(globals).toContain(".btn-primary { background-image: linear-gradient(rgb(255 255 255 / .09), transparent 70%); }");
    expect(globals).not.toMatch(/\.btn-primary \{ background-image: linear-gradient\([^)]*\)[^;]*46%/);
  });
  it("restyles the filter chips on the wall in CSS alone: a cream face when selected, a quiet outlined chip otherwise", () => {
    // Owner ruling on Call 8: the shipped selected chip is ink on the near-black wall. Paper surfaces (the ledger's sheet) keep the shipped look.
    expect(globals).toContain("html:has([data-wall]) .chip:not(:is(.bg-card, .bg-paper, dialog) *) { border-color: var(--board-steel); background-color: var(--board-wall-2); color: var(--board-text); }");
    expect(globals).toContain('html:has([data-wall]) .chip[aria-checked="true"]:not(:is(.bg-card, .bg-paper, dialog) *) { border-color: var(--board-cream); background-color: var(--board-cream); color: var(--board-ink); }');
    expect(read("../components/filter-chips.tsx")).toContain('className={`chip min-h-11 shrink-0 rounded-full border px-4 text-small font-medium ${on ? "border-ink bg-ink text-card" : "border-wire-strong bg-card text-ink"}`}');
    expect(raw("board-text")).toBe("var(--board-cream)");
    expect(contrast(t["board-cream"], t["board-wall-2"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["board-ink"], t["board-cream"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["board-steel"], t["board-wall"])).toBeGreaterThanOrEqual(3);
  });
  it("sets a felt on <main> only: a strip carries data-strip, so no card can repaint the room", () => {
    const withFelt = files("src").filter((p) => !p.endsWith(".test.ts") && /data-felt=/.test(readFileSync(p, "utf8")));
    expect(withFelt.sort()).toEqual(["src/app/b/[id]/page.tsx", "src/app/b/[id]/result/page.tsx", "src/app/h/[handle]/page.tsx"]);
    for (const p of withFelt) expect(readFileSync(p, "utf8").match(/<(\w+)[^<]*data-felt=/g)!.every((m) => m.startsWith("<main"))).toBe(true);
    for (const f of ["petrol", "blue", "plum"]) expect(globals).toContain(`[data-strip="${f}"] { --strip: var(--felt-${f}); }`);
    expect(globals).toMatch(/\.strip \{[^}]*background: var\(--strip, var\(--felt-blue\)\) var\(--felt-tile\);/);
    expect(globals).toMatch(/\.strip::before \{[^}]*width: 6px;[^}]*linear-gradient\(var\(--kit-dark\) 50%, var\(--kit-light\) 50%\)/);
    expect(globals).not.toMatch(/\.strip[^{]*\{[^}]*blur|\.strip[^{]*\{[^}]*\d+px \d+px [1-9]\d*px/); // hard edges only (§5.1)
  });
  it("reads every word on a strip and on a stat plate", () => {
    for (const f of ["felt-petrol", "felt-blue", "felt-plum"]) expect(contrast(t["board-text-3"], t[f]), f).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["board-ink-2"], t["board-cream"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.green, t["board-cream"])).toBeGreaterThanOrEqual(4.5);   // the Ran pill on its cream chip
    expect(contrast(t.red, t["board-cream"])).toBeGreaterThanOrEqual(4.5);     // the Cancelled pill
  });
});
describe("flights.ts repeats tokens.css exactly (the link preview reads no CSS variables)", () => {
  const CSS_NAME: Record<keyof typeof TOKENS, string> = {
    boardWall: "board-wall", boardWall2: "board-wall-2", boardCream: "board-cream", boardCream2: "board-cream-2", boardInk: "board-ink",
    boardInk2: "board-ink-2", boardSteel: "board-steel", boardRing: "board-ring", boardText2: "board-text-2", boardText3: "board-text-3",
    red: "red", green: "green", feltPetrol: "felt-petrol", feltBlue: "felt-blue", feltPlum: "felt-plum",
  };
  it("has every board hex once in TOKENS", () => {
    for (const k of Object.keys(TOKENS) as (keyof typeof TOKENS)[]) expect(TOKENS[k], k).toBe(t[CSS_NAME[k]]);
    const named = new Set(Object.values(CSS_NAME));
    expect(Object.keys(t).filter((k) => k.startsWith("board-") && !named.has(k))).toEqual([]);
  });
  it("has the lamp's steps in LAMP and the default kit in the kit tokens", () => {
    for (const s of [0, 1, 2, 3, 4] as const) expect(LAMP[s], `lamp-${s}`).toBe(raw(`lamp-${s}`));
    expect(t["kit-dark"]).toBe(FLIGHT_COLOURS[DEFAULT_KIT.dark].face);
    expect(t["kit-light"]).toBe(FLIGHT_COLOURS[DEFAULT_KIT.light].face);
  });
});
