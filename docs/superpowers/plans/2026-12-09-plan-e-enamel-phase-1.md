# Plan E: Enamel, phase 1 (the two pages that matter) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/b/{id}` and `/b/{id}/result` become a room in the host's colours: felt wall with texture, opaque felt header and piping, cream focus ring, plate buttons, recessed and raised cells, initials tags in place of flight glyphs, a drawn dart in the result's caller banner, a static glaze on a closed board, the halves crest, the poster line number, and a colours-only picker on `/account`; plus `ownerId` on `line.released` and a checked CSS allowance.

**Architecture:** Tokens first (new names in `tokens.css`, mirrored where a renderer reads no CSS). The room is one attribute, `data-felt`, on `<main>`; every shell and control change hangs off `html:has([data-felt])` in `globals.css`, so no other route changes. The board's changes are markup in `Cell` and `Grid` plus CSS; initials are computed in `Cell` from `GridCell.holder`, which the page already sends to holders only (`shapeGrid` stays the one gate). No sound, no vibration, no fx layer, no migration, no schema change, no new client state or effect.

**Tech Stack:** Next.js 16.4 (App Router, Turbopack), React 19.3, Tailwind CSS 4 (`@theme inline` in `src/app/tokens.css`, no config file), vitest 5, Playwright with axe, pnpm 12, Node 24.

**Spec:** `docs/superpowers/specs/2026-12-09-game-feel-design.md` ("Enamel"). Phase 1 is the first row of its §13 table. **§4a overrides every later mention of a flight glyph.** The owner-approved mockup, `docs/superpowers/specs/mockups/2026-12-09-enamel.html`, shows intent; where it and the spec differ on a number, the spec wins.

## Global Constraints

- **Scope is the phase 1 row of §13 and §4a's phase 1 items, nothing else.** No `feel()`, no keyframes named `pop`, `glaze`, `ring`, `kick` or `rise`, no motion tokens (`--dur-fly` and friends are phase 2), no icons, no feed, `/me`, `/host` or OG changes.
- **No existing token changes value**, with the one exception the spec's own table makes: `--radius-card` 8 → 12 px (see Problems found 4).
- **First-load JS on `/b/[id]`:** base 203,120 B, allowance 4,036 B, ceiling 207,156 B; the spec measured 206,803 B, leaving 353 B. `Cell`, `Grid`, `Button`, `ClaimBar` and `BreakInteractive` render on the client, so their markup changes are JS. This plan removes the glyph code and adds less than it removes by estimate; Task 6 and Task 12 measure it. Add no import to a client file that this plan does not name.
- **CSS:** new checked allowance, 6,144 B over base 12,268 B (ceiling 18,412 B).
- **Must pass untouched** (§10): `reveal-plan.test.ts`, `reveal-clock.test.ts`, `dart.test.ts`, `cell-moments.test.ts`, `moments-render.test.ts`, `claim-bar.test.ts`, `motion-css.test.ts`, the photo specs, every axe run, every existing token value and contrast floor, every existing copy-audit rule, the grid-column assertions in `e2e/layout.spec.ts`, and the cell and pitch pixel assertions in `e2e/mosaic.spec.ts`. The only edits to existing tests are the ones each task lists by file and line.
- **Holder privacy (K7):** a tag is drawn only in the member view, from `cell.holder`. The kit view draws no glyph and no tag whatever the data holds. No `aria-label` gains a handle or initials.
- **Stored shapes stay:** `users.flight_shape`, `FLIGHT_SHAPES`, `shownFlights`, `parseFlight`, `updateFlight` and `data-flight` are not edited.
- **Geometry stays:** `.board-frame` box-shadow stack, `columnsFor`, `GRID_COLS`, the 3.5 px bleed. The first two children of `[data-grid-rows]` are always cells (`e2e/mosaic.spec.ts` measures them).
- **Selectors:** tests key on `data-*`, never on a class name. New marks: `data-mark="tag"` with `data-tag="chip" | "letters" | "won"`, `data-glazed`, `data-testid="crest"`, `data-testid="dart"`.
- **Next.js:** read `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-viewport.md` before Task 4. A segment exports `viewport` or `generateViewport`, never both. `cacheComponents` is off in `next.config.ts`.
- **Commits:** Conventional Commits (`type(scope): subject`), no `Co-Authored-By` and no AI attribution.
- **Gates per task:** `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test` (needs the local stack and `.env.test`; run outside the sandbox). Node 24: `source ~/.nvm/nvm.sh && nvm use 24`. E2E builds and serves the app itself on port 3000 against `breaks_e2e`; free the port first with `/usr/sbin/lsof -ti tcp:3000 -sTCP:LISTEN | xargs kill`.

## Review Focus

1. **A handle that is not two tidy words.** `_x`, `a`, `7even`, `a__b`, `étoile`, an empty or null handle: the tag shows at most two characters, never a separator, never throws, and a missing handle gives a colour-only tag. Tests in Task 3.
2. **Initials never reach a stranger.** A kit-view cell given a holder and a flight by mistake still renders no tag, no `<svg>`, no `--fc`. Tests in Task 6; `e2e/mosaic.spec.ts` `expectKitView` stays as written.
3. **A host with no kit, a bad kit, a draft, a 404.** No kit or a half-set pair gives the blue felt (the default kit); a break the viewer may not see gives the neutral wall and `#17161A`, never a felt. Tests in Task 4.
4. **The glaze must not become a cell.** On a closed board with empty last-row slots and a bonus row, the glaze is the frame's last child, absolutely positioned, clipped to the frame, absent from the bonus row and from thumbnails. Tests in Task 8.
5. **Focus stays visible on every surface of a felt route.** Cream on felt, green inside the sticky bar, sheets and white cards, the shipped ink-and-cream ring on cells. CSS assertions in Task 5; the manual pass in Task 12 tabs through both pages.

## File structure

| File | Change | Responsibility |
|---|---|---|
| `src/app/tokens.css` | modify | §5.2 tokens, `--felt-tile`, type and radius mappings |
| `src/app/globals.css` | modify | felt rules, header, focus, plates, cell deltas, tag, glaze, crest-free |
| `src/domain/flights.ts` | modify | `TOKENS` gains the three felts |
| `src/app/wall.ts` | modify | `Felt`, `FELT_THEME_COLOR`, `feltOf`, `feltViewport` |
| `src/domain/initials.ts` | create | `initialsOf(handle)` |
| `src/domain/lines/commands.ts` | modify | `ownerId` on `line.released` |
| `scripts/measure-first-load.mjs`, `.d.mts`, `first-load-base.json` | modify | checked CSS allowance |
| `src/app/b/[id]/page.tsx` | modify | `data-felt`, kit vars, `generateViewport`, crest, Share slot |
| `src/app/b/[id]/result/load.ts` | create | one cached load for metadata, viewport and page |
| `src/app/b/[id]/result/page.tsx` | modify | `data-felt`, `generateViewport`, crest 32, poster |
| `src/app/b/[id]/result/poster.ts` | create | `posterParts(n)` |
| `src/components/shell/app-header.tsx` | modify | `.app-header` class |
| `src/components/button.tsx` | modify | `btn btn-<variant>` hooks |
| `src/components/grid/cell.tsx`, `cell-label.ts` | modify | tag in place of glyph; `CellData.holder` |
| `src/components/grid/grid.tsx` | modify | `data-glazed`, `.board-glaze` |
| `src/components/grid/flight-sprite.tsx` | modify | one `#dart` symbol, no flight symbols |
| `src/components/dart.tsx` | create | `Dart` |
| `src/components/crest.tsx` | create | `Crest`; `src/components/kit-swatch.tsx` deleted |
| `src/components/break/caller-banner.tsx`, `pay-sheet.tsx` | modify | dart in place of `FlightGlyph` |
| `src/components/board-legend.tsx` | modify | minis 20 px at 390 |
| `src/components/break/break-interactive.tsx`, `claim-bar.tsx`, `claim-bar-state.ts` | modify | one row for You have, Grid/List, Share; pill off at 0 to go |
| `src/app/account/flight-picker.tsx`, `preview-cells.ts`, `page.tsx` | modify | eight colours |
| `src/app/dev/components/page.tsx` | modify | fixtures carry holders; a closed board |
| `README.md`, `docs/superpowers/specs/2026-10-14-mosaic-ui-design.md` | modify | conventions; superseded notes |

`src/components/flight-glyph.tsx` stays in the tree, unused by the app: `moments-render.test.ts` imports it and must pass untouched.

## Cross-task contracts

```ts
// src/domain/flights.ts (Task 1)
TOKENS: { ...existing; readonly feltPetrol: "#053547"; readonly feltBlue: "#14246E"; readonly feltPlum: "#4A0E37" }

// src/app/wall.ts (Task 1)
export type Felt = "petrol" | "blue" | "plum";
export const FELT_THEME_COLOR: Record<Felt, string>;        // TOKENS.feltPetrol, feltBlue, feltPlum
export function feltOf(kit: Kit): Felt;                     // kit.dark when it is a dark colour, else "blue"
export function feltViewport(kit: Kit | null): Viewport;    // null: wallViewport

// src/domain/initials.ts (Task 3)
export function initialsOf(handle: string | null | undefined): string;   // "", or 1 to 2 upper-case characters

// src/components/grid/cell-label.ts (Task 6)
CellData gains: holder?: string | null;

// src/components/dart.tsx (Task 7)
export function Dart(p: { colour: FlightColour; size?: number; keyline?: string }): JSX.Element;  // size 24, keyline var(--board-ink)

// src/components/crest.tsx (Task 9)
export function Crest(p: { kit: Kit; size: 20 | 32 | 64 }): JSX.Element;

// src/app/b/[id]/result/load.ts (Task 4)
export const loadResult: (id: string) => Promise<{ caller: Caller | null; now: Date; data: { res: DrawResult; page: BreakPage; viewer: PhotoViewer; photos: BreakPhotos } | null }>;

// src/components/break/claim-bar-state.ts (Task 10)
export function barPill(i: Pick<BarInput, "status" | "openCount">): boolean;   // false only when open with 0 open lines
```

---

### Task 1: Tokens, felt colours and the pins that go with them

**Files:**
- Modify: `src/app/tokens.css`, `src/app/globals.css` (one class), `src/domain/flights.ts:95-108`, `src/app/wall.ts`
- Test: `src/app/tokens.test.ts`, `src/domain/flights.test.ts`

**Interfaces:**
- Produces: the tokens below; `TOKENS.feltPetrol|feltBlue|feltPlum`; `Felt`, `FELT_THEME_COLOR`, `feltOf`, `feltViewport` (contracts above); `.font-shoulders-black`.

- [ ] **Step 1: Write the failing tests** (additions only; no existing assertion in either file changes)

In `src/app/tokens.test.ts`, a new `describe("Enamel tokens (Enamel spec §5.2)")`:

```ts
// Extend the two existing imports: DARK_COLOURS and LIGHT_COLOURS from "@/domain/flights"; FELT_THEME_COLOR, feltOf and feltViewport from "./wall".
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
it("maps the Enamel names through @theme inline, with the radii, the plate shadow and the three Big Shoulders sizes", () => {
  for (const name of ["felt", "felt-petrol", "felt-blue", "felt-plum", "steel-hi", "pewter", "plate-edge"]) expect(css, name).toContain(`--color-${name}: var(--${name});`);
  expect(raw("radius-card")).toBe("12px"); expect(raw("radius-plate")).toBe("6px");
  expect(raw("shadow-plate")).toBe("0 2px 0 var(--edge-lo)");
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
```

In the existing `CSS_NAME` map of the "flights.ts repeats tokens.css exactly" block, add `feltPetrol: "felt-petrol", feltBlue: "felt-blue", feltPlum: "felt-plum"` (the `Record<keyof typeof TOKENS, string>` type forces it once `TOKENS` grows).

In `src/domain/flights.test.ts`, inside "the flight set":

```ts
it("keeps cream numbers at 4.5:1 on every dark face under the board glaze (Enamel §5.2)", () => {
  const tokens = readFileSync(new URL("../app/tokens.css", import.meta.url), "utf8");
  const alpha = Number(/--gloss-full:\s*rgb\(255 255 255 \/ ([\d.]+)\)/.exec(tokens)?.[1]);
  expect(alpha).toBe(0.1);
  const glazed = (hex: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - alpha) + 255 * alpha).toString(16).padStart(2, "0")).join("")}`;
  for (const c of DARK_COLOURS) expect(contrast(glazed(FLIGHT_COLOURS[c].face), CREAM), c).toBeGreaterThanOrEqual(4.5);
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `pnpm exec vitest run src/app/tokens.test.ts src/domain/flights.test.ts`
Expected: FAIL (`feltOf` is not exported; the new tokens are undefined).

- [ ] **Step 3: Add the tokens to `src/app/tokens.css`**

On `:root`, after the kit block:

```css
  /* Enamel (Enamel spec §5.2). New names only. */
  --felt-petrol: #053547;
  --felt-blue: #14246E;
  --felt-plum: #4A0E37;
  --felt: var(--board-wall);
  --lamp-hit: rgba(255,232,200,0.32);
  --steel-hi: #A9ADB5;
  --pewter: #4A4D54;
  --gloss: rgb(255 255 255 / .20);
  --gloss-full: rgb(255 255 255 / .10);
  --edge-hi: rgb(255 255 255 / .35);
  --edge-lo: rgb(0 0 0 / .22);
  --plate-edge: #D9D2C2;
  /* The felt: one 64 px noise tile, 6 % alpha baked in (Enamel §5.1). */
  --felt-tile: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.95' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .06 0'/%3E%3C/filter%3E%3Crect width='64' height='64' filter='url(%23n)'/%3E%3C/svg%3E");
```

In `@theme inline`: `--color-felt`, `--color-felt-petrol`, `--color-felt-blue`, `--color-felt-plum`, `--color-steel-hi`, `--color-pewter`, `--color-plate-edge`, each `var(--<name>)`; `--radius-card: 12px;` (was 8px); `--radius-plate: 6px;`; `--shadow-plate: 0 2px 0 var(--edge-lo);`; `--text-poster: 56px;` with `--text-poster--line-height: 52px;`; `--text-stat: 44px;` / `40px`; `--text-count: 28px;` / `28px`.

- [ ] **Step 4: Add `.font-shoulders-black { font-weight: 900; }` to `globals.css`** in `@layer base`, directly after the `.font-shoulders, .caller-banner` rule (same layer, later, so it wins).

- [ ] **Step 5: Add the three felts to `TOKENS` in `flights.ts` and the felt helpers to `wall.ts`** as in the contracts. `feltOf` narrows with `DARK_COLOURS.includes(kit.dark)`.

- [ ] **Step 6: Run the tests, then the gates**

Run: `pnpm exec vitest run src/app/tokens.test.ts src/domain/flights.test.ts && pnpm exec tsc --noEmit && pnpm lint && pnpm test`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/app/tokens.css src/app/globals.css src/domain/flights.ts src/app/wall.ts src/app/tokens.test.ts src/domain/flights.test.ts
git commit -m "feat(tokens): add the Enamel felt, edge, gloss, radius and type tokens"
```

---

### Task 2: Two pins with no screen: `ownerId` on `line.released`, and a checked CSS allowance

**Files:**
- Modify: `src/domain/lines/commands.ts:223,264`, `scripts/measure-first-load.mjs`, `scripts/measure-first-load.d.mts`, `scripts/first-load-base.json`
- Test: `src/domain/lines/commands.test.ts:348,472`, `tests/scripts/measure-first-load.test.ts`

**Interfaces:**
- Produces: `line.released` payload `{ number, reason, ownerId }`; `checkAgainstBase(m: { js: number; css: number }, base: { js: number; css?: number; allowanceJs: number; allowanceCss?: number }): { ok: boolean; over: number; overCss: number }`.

- [ ] **Step 1: Change the two payload expectations in `commands.test.ts`**

Line 348 (`releaseForBuyer`): `[{ number: 3, reason: "host_dropped", ownerId: a.id }, { number: 6, reason: "host_dropped", ownerId: a.id }]`.
Line 472 (`releaseLine`): `[{ number: 1, reason: "host_dropped", ownerId: a.id }, { number: 2, reason: "withdrawn", ownerId: a.id }]`.

- [ ] **Step 2: Run: `pnpm exec vitest run src/domain/lines/commands.test.ts`.** Expected: two FAILs on the payloads.

- [ ] **Step 3: Add `ownerId` to both `appendEvent` calls.** `releaseLine`: `ownerId: cur.ownerId` (read before the update, as `dropOrphanBonus` already uses it). `releaseForBuyer`: `ownerId: p.ownerId`. Nothing reads the field yet.

- [ ] **Step 4: Run the file again.** Expected: PASS. Run `pnpm test:concurrency` too (lines changed). Commit:

```bash
git commit -am "feat(lines): record the owner on line.released events"
```

- [ ] **Step 5: Write the failing budget tests** in `tests/scripts/measure-first-load.test.ts`. Replace the body of the existing `checkAgainstBase` test (its three cases gain `css` and `overCss: 0`) and add:

```ts
it("checks the CSS allowance when the base carries one, and ignores CSS when it does not", () => {
  const base = { js: 8_000, css: 12_268, allowanceJs: 4_036, allowanceCss: 6_144 };
  expect(checkAgainstBase({ js: 9_000, css: 18_412 }, base)).toEqual({ ok: true, over: 0, overCss: 0 });
  expect(checkAgainstBase({ js: 9_000, css: 18_500 }, base)).toEqual({ ok: false, over: 0, overCss: 88 });
  expect(checkAgainstBase({ js: 9_000, css: 99_999 }, { js: 8_000, allowanceJs: 4_036 })).toEqual({ ok: true, over: 0, overCss: 0 });
});
```

and, in the CLI block, a case that writes a base file is not needed: the CLI reads the repo's own base, so one assertion is enough: `expect(JSON.parse(readFileSync(join(__dirname, "../../scripts/first-load-base.json"), "utf8"))).toMatchObject({ js: 203120, css: 12268, allowanceJs: 4036, allowanceCss: 6144 });`

- [ ] **Step 6: Run: `pnpm exec vitest run tests/scripts/measure-first-load.test.ts`.** Expected: FAIL.

- [ ] **Step 7: Implement.** In the script: `const ALLOWANCE_CSS = 6144;`; `checkAgainstBase` returns `overCss = base.allowanceCss === undefined ? 0 : Math.max(0, m.css - ((base.css ?? 0) + base.allowanceCss))` and `ok` is both zero; `--check` prints `css base … allowance … now …` and fails with `first-load css is N B over the allowance`; `--write-base` writes `allowanceCss` too. Add `"allowanceCss": 6144` to `first-load-base.json` (no other field changes). Update the `.d.mts` signature.

- [ ] **Step 8: Run the file and the gates.** Expected: PASS. Commit:

```bash
git commit -am "build(budget): check first-load CSS against a 6,144 B allowance"
```

---

### Task 3: `initialsOf`

**Files:**
- Create: `src/domain/initials.ts`
- Test: `src/domain/initials.test.ts`

**Interfaces:**
- Produces: `initialsOf(handle: string | null | undefined): string`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { initialsOf } from "./initials";

describe("initialsOf (Enamel §4a)", () => {
  it("takes the first character of the first two parts when the handle has two or more", () => {
    expect(initialsOf("treble_tess")).toBe("TT");
    expect(initialsOf("oche-dan")).toBe("OD");
    expect(initialsOf("a_b_c")).toBe("AB");
    expect(initialsOf("a__b")).toBe("AB");
  });
  it("takes the first two characters of a one-part handle", () => {
    expect(initialsOf("bullseyebex")).toBe("BU");
    expect(initialsOf("mike22")).toBe("MI");
    expect(initialsOf("7even")).toBe("7E");
  });
  it("ignores separators at either end and gives one character for a one-character handle", () => {
    expect(initialsOf("_x")).toBe("X");
    expect(initialsOf("a_")).toBe("A");
    expect(initialsOf("a")).toBe("A");
  });
  it("gives an empty tag for no handle, and never a separator", () => {
    for (const h of [null, undefined, "", "___", " "]) expect(initialsOf(h)).toBe("");
  });
  it("counts characters, not UTF-16 units, and upper-cases letters beyond ASCII", () => {
    expect(initialsOf("étoile")).toBe("ÉT");
    expect([...initialsOf("𝒶𝒷𝒸")]).toHaveLength(2);
  });
});
```

- [ ] **Step 2: Run: `pnpm exec vitest run src/domain/initials.test.ts`.** Expected: FAIL, module not found.

- [ ] **Step 3: Implement `initialsOf`.** Split on `/[^\p{L}\p{N}]+/u`, drop empty parts; two or more parts: first code point of the first two; one part: its first two code points (`Array.from`); join and `toUpperCase()`. No dependency, no other export.

- [ ] **Step 4: Run the file and the gates.** Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/initials.ts src/domain/initials.test.ts
git commit -m "feat(domain): add initialsOf, the tag's two letters from a handle"
```

---

### Task 4: The room: `data-felt`, the felt and its texture, the piping, per-kit `theme-color`

**Files:**
- Modify: `src/app/globals.css:29-34`, `src/app/b/[id]/page.tsx:41,110`, `src/app/b/[id]/result/page.tsx`
- Create: `src/app/b/[id]/result/load.ts`
- Test: `src/app/tokens.test.ts:103-109` (the one rewritten assertion), `e2e/layout.spec.ts:95-107`, `e2e/journey-2.spec.ts:135`

**Interfaces:**
- Consumes: `feltOf`, `feltViewport` (Task 1); `kitVars` from `src/components/grid/grid.tsx`.
- Produces: `<main data-wall data-felt="petrol|blue|plum" style={kitVars(kit)}>` on both pages; `--felt` resolved on `html`; `loadResult` (contract above).

- [ ] **Step 1: Rewrite the wall-background test** in `tokens.test.ts` ("paints the wall only where a route opts in with data-wall"); keep its footer assertion:

```ts
it("paints one page background, var(--felt), where a route opts in with data-wall; a felt where it also sets data-felt", () => {
  expect([...globals.matchAll(/background-color: var\(--felt\)/g)]).toHaveLength(1);
  expect(globals).not.toMatch(/background-color: var\(--board-wall\)/);
  expect(globals).toMatch(/html:has\(\[data-wall\]\),\s*html:has\(\[data-wall\]\) body\s*\{\s*background-color: var\(--felt\);\s*\}/);
  for (const f of ["petrol", "blue", "plum"]) expect(globals).toContain(`html:has([data-felt="${f}"]) { --felt: var(--felt-${f}); }`);
  // The texture: on body only (html and body both painting it would double it), and only on felt routes in phase 1.
  expect(globals).toMatch(/html:has\(\[data-felt\]\) body\s*\{\s*background-image: var\(--felt-tile\);\s*\}/);
  expect([...globals.matchAll(/background-image: var\(--felt-tile\)/g)]).toHaveLength(1);
  expect(globals).toMatch(/html:has\(\[data-wall\]\) footer\s*\{\s*color: var\(--board-text-2\);\s*\}/);
});
```

- [ ] **Step 2: Run: `pnpm exec vitest run src/app/tokens.test.ts`.** Expected: FAIL on the new assertions.

- [ ] **Step 3: Edit `globals.css`, `@layer base`.** Replace the `html:has([data-wall])` rule with:

```css
  html:has([data-felt="petrol"]) { --felt: var(--felt-petrol); }
  html:has([data-felt="blue"]) { --felt: var(--felt-blue); }
  html:has([data-felt="plum"]) { --felt: var(--felt-plum); }
  html:has([data-wall]),
  html:has([data-wall]) body {
    background-color: var(--felt);
  }
  html:has([data-felt]) body {
    background-image: var(--felt-tile);
  }
  /* The piping (Enamel §5.5): 3 px of the kit's light colour at the top of <main>, to both screen edges. A border-image
     with an outset: it takes no layout space (the pixel budget is unchanged) and its outset never scrolls the page. */
  main[data-felt] {
    border-image: linear-gradient(var(--kit-light) 3px, transparent 3px) fill 0 / / 0 100vw;
  }
```

- [ ] **Step 4: Run the test.** Expected: PASS.

- [ ] **Step 5: Break page.** In `src/app/b/[id]/page.tsx` replace `export const viewport = wallViewport;` with

```ts
export async function generateViewport({ params }: Pick<Props, "params">): Promise<Viewport>
```

which returns `wallViewport` for a non-uuid id or a null `view`, else `feltViewport(view.page.host.kit)`; it calls the same `loadBreak(id)` (React `cache`, so no second transaction). On `<main>` add `data-felt={feltOf(grid.kit)}` and `style={kitVars(grid.kit)}`.

- [ ] **Step 6: Result page.** Create `result/load.ts` exporting `loadResult` (contract above): `cache(async (id) => …)` that reads the caller, then runs the transaction now inlined at `result/page.tsx:56-64` and returns its value as `data`. `generateMetadata`, the new `generateViewport` and the page all call it; delete the page's own transaction and `generateMetadata`'s separate one. `generateViewport` returns `wallViewport` when `data` is null, else `feltViewport(data.page.host.kit)`. `<main>` gains the same two attributes from `grid.kit`.

- [ ] **Step 7: The two e2e pins.** `e2e/layout.spec.ts`, the theme-color test: take `url` out of `wall`, assert it alone against the default kit's felt, and keep the paper list free of it:

```ts
const felt: string[] = [url];                                   // the seeded host has the default kit: blue
const wall: string[] = ["/", "/breaks", `/h/lh${run}`];
for (const path of felt) { await page.goto(path); await expect(page.locator('meta[name="theme-color"]'), path).toHaveAttribute("content", "#14246E"); }
// … the wall loop as it is …
for (const path of ["/legal/draw", "/login", ...["/", "/breaks", url, `/h/lh${run}`].filter((p) => !wall.includes(p) && !felt.includes(p))]) { /* as it is */ }
```

Rename the test "theme-color is the host's felt on a break, the wall on the other wall routes and paper elsewhere". `e2e/journey-2.spec.ts:135`: `"#17161A"` becomes `"#14246E"`, comment "the host's felt (Enamel §5.5)". No other line of either file changes in this task.

- [ ] **Step 8: Gates, then the two specs**

Run: `pnpm exec tsc --noEmit && pnpm lint && pnpm test`
Run: `pnpm exec playwright test e2e/layout.spec.ts -g "theme-color"` and `pnpm exec playwright test e2e/journey-2.spec.ts`
Expected: PASS. Then by eye at 390 and at 1024 (`pnpm dev`, a break page): the felt covers overscroll, the piping spans the viewport, `document.documentElement.scrollWidth === document.documentElement.clientWidth`. If the piping does not paint in Chromium or WebKit, replace the `border-image` with `box-shadow: inset 0 3px 0 var(--kit-light)` (column-wide above 600 px) and record it in the deferred findings.

- [ ] **Step 9: Commit**

```bash
git commit -am "feat(break): put the break and result pages on the host's felt"
```

---

### Task 5: Shell and controls on felt: header, focus ring, plates, the bar's edge, the banner's keyline

**Files:**
- Modify: `src/app/globals.css`, `src/components/shell/app-header.tsx:11,13`, `src/components/button.tsx:6-11`
- Test: `src/app/tokens.test.ts` (additions), `src/components/button.test.ts` (create)

**Interfaces:**
- Produces: class hooks `app-header`, `btn`, `btn-primary`, `btn-secondary`, `btn-text`. Every rule in this task is scoped `html:has([data-felt])`; phase 3 lifts the scope.

- [ ] **Step 1: Write the failing tests.** `src/components/button.test.ts`:

```ts
import { it, expect } from "vitest";
import { buttonClass } from "./button";
it("names each variant for the plate rules, beside its utilities", () => {
  expect(buttonClass("primary").split(" ")).toEqual(expect.arrayContaining(["btn", "btn-primary", "bg-ink"]));
  expect(buttonClass("secondary").split(" ")).toEqual(expect.arrayContaining(["btn", "btn-secondary", "bg-card"]));
  expect(buttonClass("text").split(" ")).toEqual(expect.arrayContaining(["btn", "btn-text"]));
});
```

`tokens.test.ts`, in the Enamel block:

```ts
it("gives the header its paper look in one rule, and the felt look where a route sets data-felt", () => {
  const header = read("../components/shell/app-header.tsx");
  expect(header).toContain('className="app-header sticky top-0 z-10"');
  expect(header).not.toMatch(/bg-paper|border-wire|text-ink/);
  expect(globals).toMatch(/\.app-header \{ background-color: var\(--paper\); border-bottom: 1px solid var\(--wire\); color: var\(--ink\); \}/);
  expect(globals).toMatch(/html:has\(\[data-felt\]\) \.app-header \{ background: var\(--felt\) var\(--felt-tile\); border-bottom-width: 0; color: var\(--board-text\); \}/);
});
it("rings focus in cream on felt and keeps green on the paper surfaces of the same page; cells keep their own ring", () => {
  expect(globals).toContain("html:has([data-felt]) :focus-visible { outline-color: var(--board-cream); }");
  expect(globals).toContain("html:has([data-felt]) :is([data-sticky-bar], dialog, .bg-card, .bg-paper) :focus-visible { outline-color: var(--green); }");
  expect(globals).toContain(".bc:focus-visible { outline: 2px solid var(--board-ink); outline-offset: 0; box-shadow: 0 0 0 4px var(--board-cream); z-index: 10; }");
});
it("draws plates only on felt routes: cream on the felt, ink and card inside paper, a 2 px press", () => {
  expect(globals).toContain("html:has([data-felt]) :is(.btn-primary, .btn-secondary):not(:is(.bg-card, .bg-paper, dialog) *)");
  expect(globals).toContain("0 2px 0 var(--plate-edge)");
  expect(globals).toContain("0 2px 0 var(--pewter)");
  expect(globals).toMatch(/:active:not\(:disabled, \[aria-disabled="true"\]\) \{ transform: translateY\(2px\); transition-duration: var\(--dur-press\);/);
  // Never unscoped in phase 1: every selector line that names a plate starts with the felt scope.
  for (const line of globals.split("\n").filter((l) => /\.btn-(primary|secondary)/.test(l))) expect(line.trim().startsWith("html:has([data-felt])"), line).toBe(true);
});
```

- [ ] **Step 2: Run: `pnpm exec vitest run src/components/button.test.ts src/app/tokens.test.ts`.** Expected: FAIL.

- [ ] **Step 3: `button.tsx`.** `BASE` starts with `btn`; each `VARIANT` string starts with `btn-primary`, `btn-secondary`, `btn-text`. Nothing else changes (about 30 B of JS in a shared chunk).

- [ ] **Step 4: `app-header.tsx`.** `<header className="app-header sticky top-0 z-10">`; the wordmark link loses `text-ink` (it inherits).

- [ ] **Step 5: `globals.css`.** In `@layer components`: `.app-header { background-color: var(--paper); border-bottom: 1px solid var(--wire); color: var(--ink); }`. In `@layer base`, after the global `:focus-visible` rule (so `.bc:focus-visible` in the components layer still wins on cells):

```css
  html:has([data-felt]) :focus-visible { outline-color: var(--board-cream); }
  html:has([data-felt]) :is([data-sticky-bar], dialog, .bg-card, .bg-paper) :focus-visible { outline-color: var(--green); }
```

Unlayered, at the end of the file (utilities outrank every layer, as the footer rule above already notes):

```css
/* ---------- Enamel shell on felt routes (§5.5). Phase 1 scope: html:has([data-felt]). ---------- */
html:has([data-felt]) .app-header { background: var(--felt) var(--felt-tile); border-bottom-width: 0; color: var(--board-text); }
html:has([data-felt]) .app-header a { color: var(--board-text); }
html:has([data-felt]) .app-header nav a:not([aria-current]) { color: var(--board-text-2); }
/* The account disc is ink: a steel rim keeps it off the felt until the dart avatar arrives (phase 3). */
html:has([data-felt]) .app-header [data-testid="account-link"] > span[aria-hidden] { box-shadow: 0 0 0 1.5px var(--steel-hi); }
/* The sticky bar stays paper; its top edge is a 2 px plate edge with no change in height. */
html:has([data-felt]) [data-sticky-bar] { border-top-color: var(--plate-edge); box-shadow: 0 -1px 0 var(--plate-edge); }
/* Red, green and the kit's dark are 1.4 to 2.8:1 on the felts: the banner's rule gains a 1 px cream keyline each side. */
html:has([data-felt]) .caller-banner { box-shadow: -1px 0 0 var(--board-cream), inset 1px 0 0 var(--board-cream); }

/* Plates: one top highlight, one hard 2 px edge, a hard-edged gloss on the upper 46 %. */
html:has([data-felt]) :is(.btn-primary, .btn-secondary) {
  border-radius: var(--radius-plate);
  background-image: linear-gradient(var(--gloss) 46%, transparent 46%);
  transition: transform var(--dur-unpress) var(--ease-out);
}
html:has([data-felt]) .btn-primary { box-shadow: inset 0 1px 0 var(--edge-hi), 0 2px 0 var(--pewter); }
html:has([data-felt]) .btn-secondary { box-shadow: inset 0 1px 0 var(--edge-hi), 0 2px 0 var(--plate-edge); }
html:has([data-felt]) :is(.btn-primary, .btn-secondary):not(:is(.bg-card, .bg-paper, dialog) *) {
  background-color: var(--board-cream); color: var(--board-ink); border-color: transparent;
  box-shadow: inset 0 1px 0 var(--edge-hi), 0 2px 0 var(--plate-edge);
}
html:has([data-felt]) :is(.btn-primary, .btn-secondary):active:not(:disabled, [aria-disabled="true"]) { transform: translateY(2px); transition-duration: var(--dur-press); box-shadow: inset 0 1px 0 var(--edge-hi); }
@media (prefers-reduced-motion: reduce) {
  html:has([data-felt]) :is(.btn-primary, .btn-secondary):active { transform: none; }
}
```

`motion-css.test.ts` forbids a `transition` naming a background or a colour: the plate transition is `transform` only.

- [ ] **Step 6: Run the two files and the gates.** Expected: PASS, `motion-css.test.ts` included.

- [ ] **Step 7: By eye** (`pnpm dev`, a break and a result at 390 and 1024, signed in and out): header felt with cream wordmark, Sign in and nav links legible; Share, Replay, Skip and Host tools are cream plates; Claim, "I've sent it" and "See the result" are ink plates in the bar; buttons in the pay sheet and the ledger keep paper styling with an edge; Tab shows a cream ring on felt and a green ring in the bar and sheets.

- [ ] **Step 8: Commit**

```bash
git commit -am "feat(shell): felt header, cream focus ring and plate buttons on the felt routes"
```

---

### Task 6: Cells: recessed open, raised paid, and the initials tag in place of the glyph

**Files:**
- Modify: `src/components/grid/cell.tsx`, `src/components/grid/cell-label.ts:4`, `src/app/globals.css` (board cell block, moments), `src/app/dev/components/page.tsx:34-48`
- Test: `src/components/grid/render.test.ts`, `e2e/mosaic.spec.ts:241-245`

**Interfaces:**
- Consumes: `initialsOf` (Task 3).
- Produces: `CellData.holder?: string | null`; in the member view every claimed, non-overdue `md` cell with a flight renders `<span class="bc-tag font-condensed font-semibold" data-mark="tag" data-tag="chip|letters|won">{initials}</span>`; no cell renders `<svg>`.

- [ ] **Step 1: Rewrite the glyph pins in `render.test.ts`.** Every change below is a like-for-like replacement of a glyph assertion; no other assertion in the file changes in this task.

| Test (line today) | Remove | Put in its place |
|---|---|---|
| open (101) | `not.toContain("bc-glyph")` | `not.toContain('data-mark="tag"')` |
| sniped (120) | `data-glyph="filled"` | `data-tag="chip"`, `toContain(">MI</span>")` (holder `mike`); `not.toContain("mike")` stays |
| claimed, others (131-132) | `data-glyph="filled"`, `href="#flight-kite"` | `data-mark="tag" data-tag="chip"`, `">MI</span>"`, `not.toContain("<svg")` |
| yours, not sent (143) | `data-glyph="outline"` | `data-tag="chip"` (there is no outline tag: the ring says yours) |
| yours, sent (152) | `data-glyph="filled"` | `data-tag="chip"` |
| overdue (166) | `not.toContain("bc-glyph")` | `not.toContain('data-mark="tag"')` |
| paid (177) | `data-glyph="on-face"` | `data-tag="letters"` |
| reserved (198) | `not.toContain("bc-glyph")` | `not.toContain('data-mark="tag"')` |
| won (216) | `data-glyph="won"` | `data-tag="won"` |
| kit view (233-242) | `data-glyph="kit"`, `href="#flight-standard"`, `data-glyph="kit-paid"`, `data-glyph="won-kit"` | for `claimed`, `paid`, `won`: `not.toContain('data-mark="tag"')` and `not.toContain("<svg")`; give the three fixtures `holder: "mike"` so the privacy case is real |
| kit paid on Grid (400) | `data-glyph="kit-paid"` | `not.toContain('data-mark="tag"')`, `not.toContain("<svg")` |

Rename the affected titles ("the holder's tag in their colour with an ink keyline", "kit view: the hatch, the band and the kit face; no glyph and no tag…"). Add, inside the per-size loop:

```ts
it("tag: two parts give two initials, no handle gives a colour-only tag, and the handle itself is never in the markup", () => {
  expect(at(px, cell(2, { state: "taken", flight: plum, holder: "treble_tess" }))).toContain('data-tag="chip">TT</span>');
  expect(at(px, cell(2, { state: "taken", flight: plum, holder: null }))).toContain('data-tag="chip"></span>');
  expect(at(px, cell(2, { state: "taken", flight: plum, holder: "treble_tess" }))).not.toContain("treble_tess");
});
```

and once, outside the loop:

```ts
it("legend minis and thumbnails draw no tag (under 24 px, Enamel §4a)", () => {
  const c = cell(2, { state: "taken", flight: plum, holder: "mike" });
  for (const size of ["xs", "thumb"] as const) expect(html(createElement(Cell, { cell: c, size }))).not.toContain('data-mark="tag"');
});
it("recesses open cells and raises paid ones in CSS, on the board only (Enamel §5.5)", () => {
  expect(rule('.bc[data-state="open"]:not([data-size="thumb"]) .bc-in')).toContain("box-shadow: inset 0 1px 0 rgb(0 0 0 / .10);");
  expect(rule('.bc[data-state="paid"]:not([data-won], [data-size="thumb"]) .bc-face')).toContain("box-shadow: inset 0 1px 0 var(--edge-hi), inset 0 -2px 0 var(--edge-lo);");
  expect(css).not.toMatch(/\.bc-(glyph|knock|mark)\b/);
});
```

(Move the `css` and `rule` helpers above the per-size loop; they are declared at line 335 today.)

- [ ] **Step 2: Run: `pnpm exec vitest run src/components/grid/render.test.ts`.** Expected: FAIL on every row above.

- [ ] **Step 3: `cell-label.ts`.** Add `holder?: string | null` to `CellData` with the comment "Member view only: the handle the tag's initials come from; never in a name."

- [ ] **Step 4: `cell.tsx`.** Delete `GlyphKind`, `glyphOf` and the `<svg className="bc-glyph">` block. In their place: the tag is drawn when `size === "md"`, `view === "member"`, the cell has a `flight`, is not `overdue`, and its state is `taken`, `sent` or `paid` (a won cell is `paid`); `data-tag` is `"won"` when it has a place, `"letters"` when paid, else `"chip"`; its text is `initialsOf(cell.holder)`. It sits where the glyph sat in the layer order (after `.bc-sent`, before the overdue "!"). `faceVars`, `sizeVars`, `data-flight` and every other mark are untouched. Update the two doc comments that say "glyph".

- [ ] **Step 5: `globals.css`, board cell block.** Remove the `.bc-glyph`, `.bc-knock` and `.bc-mark` rules. Add:

```css
  /* Enamel §5.5: open cells are recessed and unglazed; a paid face is raised. Never on thumbnails. */
  .bc[data-state="open"]:not([data-size="thumb"]) .bc-in { box-shadow: inset 0 1px 0 rgb(0 0 0 / .10); }
  .bc[data-state="paid"]:not([data-won], [data-size="thumb"]) .bc-face { box-shadow: inset 0 1px 0 var(--edge-hi), inset 0 -2px 0 var(--edge-lo); }
  /* The initials tag (Enamel §4a), in the glyph's slot: Barlow Condensed 600, 12 px, two characters at most. */
  .bc-tag { position: absolute; z-index: 1; top: var(--gi); right: var(--gi); box-sizing: border-box; min-width: 17px; height: 13px; padding-inline: 2px;
    border-radius: 2px; font-size: 12px; line-height: 13px; letter-spacing: .02em; text-align: center;
    background: var(--fc); color: var(--num); box-shadow: 0 0 0 1px var(--board-ink); }
  .bc-tag[data-tag="letters"] { background: none; box-shadow: none; }
  .bc-tag[data-tag="won"] { box-shadow: 0 0 0 1px var(--board-cream); }
```

In the moments blocks, `.bc-glyph` becomes `.bc-tag` in: drop (`land`), others-in (`fadein`), paid (`fadein` then `seat`, and the paid ghost's `:not(.bc-num, .bc-tag)`), release (`pull` on the ghost's tag), and the house-lights rule (`[data-lights="down"] [data-mine] > .bc-in > .bc-tag { z-index: 3; }`). The sent moment animates `.bc-sent` only, and its ghost hides every layer (`[data-moment="sent"] > .bc-ghost .bc-in > * { visibility: hidden; }`): the tag is the same before and after, so there is nothing to cross-fade. Keep every `> .bc-ghost { … animation … }` rule as it is (`motion-css.test.ts` reads them). Comments that say "flight" or "glyph" for the drawn mark now say "tag".

- [ ] **Step 6: `/dev/components`.** Give the `MEMBER` fixtures holders so the tags show: `THEM` cells `holder: "treble_tess"`, `YOU` cells `holder: "bullseyebex"`. The density board already carries `holder: "dev"`.

- [ ] **Step 7: `e2e/mosaic.spec.ts`, the won-cell sizes** (lines 241-245 only; the cell, pitch, column and scroll assertions above them are untouched):

```ts
    const tag = el.querySelector('[data-mark="tag"]');
    return { number: number ? getComputedStyle(number).fontSize : null, disc: disc !== undefined, tag: tag ? { text: tag.textContent, size: getComputedStyle(tag).fontSize, svg: el.querySelector("svg") !== null } : null };
  });
  // Under 56 px (Mosaic §5, Enamel §4a): the 26 px disc, a 14 px top-spot number, the 12 px initials tag, no glyph.
  expect(sizes).toEqual({ number: "14px", disc: true, tag: { text: "DE", size: "12px", svg: false } });
```

- [ ] **Step 8: Gates, the spec, and the first budget checkpoint**

Run: `pnpm exec tsc --noEmit && pnpm lint && pnpm test`
Run: `pnpm exec playwright test e2e/mosaic.spec.ts`
Run: `pnpm build && pnpm budget`
Expected: PASS; first-load JS at or under 207,156 B. Record the number in the commit body. If it is over, stop and report: the levers are in Problems found 10.

- [ ] **Step 9: By eye** on `/dev/components` at 390: a two-digit number never touches its tag at 44.75 px; "MW"-wide initials stay inside the cell; the won cell's tag sits over the bull's corner with its cream keyline.

- [ ] **Step 10: Commit**

```bash
git commit -am "feat(board): initials tags replace flight glyphs; recessed open and raised paid cells"
```

---

### Task 7: The dart: one symbol, the caller banner, the pay sheet's line

**Files:**
- Create: `src/components/dart.tsx`
- Modify: `src/components/grid/flight-sprite.tsx`, `src/components/break/caller-banner.tsx:3,24`, `src/components/break/pay-sheet.tsx:18,139`
- Test: `src/components/grid/render.test.ts:78-88`, `src/components/dart.test.ts` (create)

**Interfaces:**
- Produces: `<symbol id="dart" viewBox="0 0 24 24">` in the root sprite; `Dart` (contract above). `CallerBanner`'s props do not change.

- [ ] **Step 1: Write the failing tests.** Replace the `FlightSprite` block in `render.test.ts`:

```ts
describe("FlightSprite: the one drawn dart, and no flight shape (Enamel §4a)", () => {
  it("holds a single #dart symbol whose flight takes the current colour", () => {
    const h = html(createElement(FlightSprite));
    expect(h).toContain('aria-hidden="true"');
    expect(h.match(/<symbol /g)).toHaveLength(1);
    expect(h).toContain('id="dart"');
    expect(h).toContain('fill="currentColor"');
    expect(h).not.toContain('id="flight-');
    for (const s of Object.keys(FLIGHT_SHAPES) as FlightShape[]) expect(h).not.toContain(FLIGHT_SHAPES[s].path);
  });
});
```

`src/components/dart.test.ts`:

```ts
it("draws the sprite's dart in the member's colour, hidden from assistive tech, tilted 45 degrees", () => {
  const h = renderToStaticMarkup(createElement(Dart, { colour: "plum", keyline: "var(--board-cream)" }));
  expect(h).toContain('data-testid="dart"');
  expect(h).toContain('aria-hidden="true"');
  expect(h).toContain('width="24"');
  expect(h).toContain('href="#dart"');
  expect(h).toContain(`color:${FLIGHT_COLOURS.plum.face}`);
  expect(h).toContain("--dart-key:var(--board-cream)");
  expect(h).toContain("rotate(45deg)");
  expect(h).not.toMatch(/aria-label|<title|plum/i);
});
it("the caller banner shows the dart for a call with a flight and nothing for a banner without one", () => {
  const call = renderToStaticMarkup(createElement(CallerBanner, { text: "Line 23. @mike takes the top spot.", kit: DEFAULT_KIT, rule: "#2340C4", flight: { colour: "blue", shape: "kite" } }));
  expect(call).toContain('href="#dart"');
  expect(call).not.toContain(FLIGHT_SHAPES.kite.path);
  expect(renderToStaticMarkup(createElement(CallerBanner, { text: "Board's full. Game on.", kit: DEFAULT_KIT }))).not.toContain("<svg");
});
```

- [ ] **Step 2: Run both files.** Expected: FAIL.

- [ ] **Step 3: The symbol.** `FlightSprite` keeps its name, file and place in the root layout and renders one symbol, the approved mockup's dart (its `dart()` function), with tokens for the fixed parts:

```tsx
<symbol id="dart" viewBox="0 0 24 24">
  <path d="M12 .5 L10.9 7.5 H13.1 Z" fill="var(--board-cream-2)" stroke="var(--dart-key, var(--board-ink))" strokeWidth=".7" strokeLinejoin="round" />
  <rect x="10" y="7" width="4" height="7.5" rx="1.1" fill="var(--steel-hi)" stroke="var(--dart-key, var(--board-ink))" strokeWidth=".9" />
  <rect x="11.3" y="14.5" width="1.4" height="4" fill="var(--board-cream)" />
  <path d="M12 16 L17.5 19.5 V23.5 L12 21.5 L6.5 23.5 V19.5 Z" fill="currentColor" stroke="var(--dart-key, var(--board-ink))" strokeWidth="1" strokeLinejoin="round" />
</symbol>
```

- [ ] **Step 4: `Dart`.** An `<svg aria-hidden data-testid="dart" width height viewBox="0 0 24 24" className="shrink-0 overflow-visible">` holding `<use href="#dart" />`, with inline `color` (the colour's face), `--dart-key` (the keyline) and `transform: rotate(45deg)`. No hook, no "use client".

- [ ] **Step 5: Swap the two call sites.** `caller-banner.tsx`: `{flight && <Dart colour={flight.colour} keyline="var(--board-cream)" />}`. `pay-sheet.tsx:139`: `<Dart colour={p.flightLine.colour} size={20} />`; the line's copy and its `data-testid="flight-line"` do not change. Remove both `FlightGlyph` imports; leave `flight-glyph.tsx` in place.

- [ ] **Step 6: Run the files and the gates.** Expected: PASS, `moments-render.test.ts` untouched (its banner test asks only for an `<svg>`; its `FlightGlyph` test still renders the kept component).

- [ ] **Step 7: Commit**

```bash
git add -A src/components
git commit -m "feat(result): the caller's banner shows a dart in the winner's colour"
```

---

### Task 8: Legend minis at 20 px, and the static glaze on a closed board

**Files:**
- Modify: `src/components/board-legend.tsx:34`, `src/components/grid/grid.tsx:87`, `src/app/globals.css`, `src/app/dev/components/page.tsx`
- Test: `src/components/grid/render.test.ts`

**Interfaces:**
- Produces: `data-glazed` on `[data-testid="board-frame"]` exactly when `heat === 4`; `<span aria-hidden class="board-glaze"><i /></span>` as the frame's last child, then only.

- [ ] **Step 1: Write the failing tests.** In the `BoardLegend` member test replace `expect(h.match(/width:16px;height:16px/g)).toHaveLength(5);` with:

```ts
    // 16 px at 360, 20 px from 390 (Enamel §4): the wrapper sizes the mini, the cell fills it.
    expect(h.match(/class="block size-4 min-\[390px\]:size-5"/g)).toHaveLength(5);
    expect(h).not.toMatch(/width:16px|width:20px/);
    expect(h).not.toContain('data-mark="tag"');
```

In the Board block add:

```ts
it("glazes a closed board: data-glazed and one aria-hidden band, the frame's last child, and nothing on an open board", () => {
  const closed = html(createElement(Grid, { cells: fifty, lineCount: 50, label: "L", heat: 4 }));
  expect(closed).toMatch(/data-testid="board-frame"[^>]*data-glazed="true"|data-glazed="true"[^>]*data-testid="board-frame"/);
  expect(closed.match(/class="board-glaze"/g)).toHaveLength(1);
  expect(closed).toContain('<span aria-hidden="true" class="board-glaze"><i></i></span></div>');
  const frame = closed.slice(closed.indexOf("data-grid-rows"));
  expect(frame.indexOf('data-cell="50"')).toBeLessThan(frame.indexOf("board-glaze")); // every cell comes first
  for (const heat of [0, 3, null] as const) {
    const open = html(createElement(Grid, { cells: fifty, lineCount: 50, label: "L", heat }));
    expect(open).not.toContain("data-glazed");
    expect(open).not.toContain("board-glaze");
  }
});
it("keeps the glaze off the bonus row and off thumbnails", () => {
  const h = html(createElement(Grid, { cells: [cell(1), cell(2), cell(3, { state: "paid", bonus: true })], lineCount: 2, label: "L", heat: 4 }));
  expect(h.match(/board-glaze/g)).toHaveLength(1);
  expect(h.indexOf("board-glaze")).toBeLessThan(h.indexOf("board-wire"));
  expect(html(createElement(GridPreview, { count: 12, heat: 4 }))).not.toContain("board-glaze");
});
it("draws the glaze as one clipped band of --gloss-full, 18 % wide, hidden while the lights are down", () => {
  expect(rule(".board-glaze")).toMatch(/position: absolute; inset: 0; z-index: 1; overflow: hidden; pointer-events: none;/);
  expect(rule(".board-glaze i")).toMatch(/width: 18%;[^}]*background: var\(--gloss-full\);[^}]*transform: rotate\(22deg\);/);
  expect(css).toContain('[data-lights="down"] .board-glaze { opacity: 0; }');
});
```

- [ ] **Step 2: Run: `pnpm exec vitest run src/components/grid/render.test.ts`.** Expected: FAIL.

- [ ] **Step 3: Legend.** `<span aria-hidden className="block size-4 min-[390px]:size-5"><Cell cell={i.cell} view={view} size="xs" /></span>` (no `px`: an `xs` cell takes its sizes from `sizeVars` whatever its width). Update the two comments that say 16 px.

- [ ] **Step 4: Grid.** On the frame `div`: `data-glazed={heat === 4 || undefined}`; after `numbered.map(renderCell)`: `{heat === 4 && <span aria-hidden className="board-glaze"><i /></span>}`.

- [ ] **Step 5: CSS**, in the board `@layer components` block:

```css
  /* Enamel §5.5: a closed board is glazed. One static band; no cell changes. The pass that lays it is phase 2. */
  .board-glaze { position: absolute; inset: 0; z-index: 1; overflow: hidden; pointer-events: none; transition: opacity var(--dur-lights) var(--ease-out); }
  .board-glaze i { position: absolute; top: -50%; left: 58%; width: 18%; height: 200%; background: var(--gloss-full); transform: rotate(22deg); }
```

and beside the house-lights rules: `[data-lights="down"] .board-glaze { opacity: 0; }` and `[data-skip] .board-glaze { transition-duration: var(--dur-reduced); }`.

- [ ] **Step 6: `/dev/components`.** Add one section, "Closed board, glazed": the 12-line kit board with `heat={4}`.

- [ ] **Step 7: Run the file and the gates; then `pnpm exec playwright test e2e/layout.spec.ts e2e/mosaic.spec.ts`.** Expected: PASS with no edit to either spec (the legend, the "You have" line and the board still sit above the bar at 390 × 664 with the 4 px taller legend; `:scope > *` still finds two cells first).

- [ ] **Step 8: Commit**

```bash
git commit -am "feat(board): legend minis at 20 px and a static glaze on a closed board"
```

---

### Task 9: The halves crest, and the result's poster line

**Files:**
- Create: `src/components/crest.tsx`, `src/app/b/[id]/result/poster.ts`
- Delete: `src/components/kit-swatch.tsx`
- Modify: `src/app/b/[id]/page.tsx:22,131-137`, `src/app/b/[id]/result/page.tsx:42,104,118`
- Test: `src/components/grid/render.test.ts:458-465`, `src/app/b/[id]/result/poster.test.ts` (create)

**Interfaces:**
- Produces: `Crest` (contract above); `posterParts(line: number): { kicker: string; line: string }` with `kicker + " " + line === topSpotText(line)`.

- [ ] **Step 1: Write the failing tests.** Replace the `KitSwatch` block in `render.test.ts`:

```ts
describe("Crest: the host's two enamels as a round pin, halves, decorative (Enamel §5.4)", () => {
  const crest = (size: 20 | 32 | 64) => html(createElement(Crest, { kit: { dark: "plum", light: "lime" }, size }));
  it("splits dark | light inside a steel rim and says nothing to a screen reader", () => {
    const h = crest(20);
    expect(h).toContain('aria-hidden="true"');
    expect(h).toContain('data-testid="crest"');
    expect(h).toContain('width="20"'); expect(h).toContain('height="20"');
    expect(h.indexOf(FLIGHT_COLOURS.plum.face)).toBeLessThan(h.indexOf(FLIGHT_COLOURS.lime.face));
    expect(h).toContain("var(--steel-hi)");
    expect(h).not.toMatch(/aria-label|<title|plum|lime/i);
  });
  it("carries gloss at 32 and 64 only (the 24 px rule)", () => {
    expect(crest(20)).not.toContain("var(--gloss)");
    expect(crest(32)).toContain("var(--gloss)");
    expect(crest(64)).toContain("var(--gloss)");
  });
});
```

`poster.test.ts`:

```ts
it("splits the top-spot headline in two without changing its words", () => {
  expect(posterParts(3)).toEqual({ kicker: "Top spot:", line: "line 3" });
  for (const n of [1, 23, 50]) expect(`${posterParts(n).kicker} ${posterParts(n).line}`).toBe(topSpotText(n));
});
```

- [ ] **Step 2: Run both files.** Expected: FAIL.

- [ ] **Step 3: `Crest`.** One `<svg viewBox="0 0 64 64">` at `size`: a clip circle (r 28, its id from `useId`), a dark rect with a light rect over its right half, at 32 and 64 the mockup's gloss polygon `M0 0 H46 L20 42 H0 Z` in `var(--gloss)`, then the rim (`var(--steel-hi)`, stroke 5 at 20, 3 at 32 and 64) and at 32 and 64 a 1-unit `var(--board-ring)` keyline at r 26. Colours come from `FLIGHT_COLOURS[kit.dark|light].face`. No cut parameter: phases 1 to 3 draw halves.

- [ ] **Step 4: `posterParts`.** Derive both parts from `topSpotText(line)` (split at the first `": "`), so the copy has one source.

- [ ] **Step 5: Break page.** In both branches of the host line the crest leads: `<Crest kit={grid.kit} size={20} />{hostedByText(hostRef, trustText(trust))}`; remove the `KitSwatch` import and delete its file. The row stays `min-h-6` (the crest is 20 px in a 24 px row).

- [ ] **Step 6: Result page.** The crumb becomes `<p className="mt-4 flex items-center gap-2 text-small"><Crest kit={grid.kit} size={32} /><Link …>{res.breakTitle}</Link></p>`. The `h1` keeps its id, test id and text and is set on two lines:

```tsx
<h1 id="top-spot" data-testid="winner" className={TEXT}>
  <span className={`block text-headline font-semibold ${CAPTION}`}>{poster.kicker}</span>{" "}
  <span className="block font-shoulders font-shoulders-black text-poster first-letter:uppercase">{poster.line}</span>
</h1>
```

Delete the `DISPLAY` constant (no `font-extrabold` beside `font-shoulders-black`: a utility would outrank the 900). The handle line, the prize lines and everything under them are unchanged.

- [ ] **Step 7: Run the files, the gates, and `pnpm exec playwright test e2e/journey-2.spec.ts`.** Expected: PASS untouched (`winner` still contains "Top spot: line"; the order of `winner`, `full-order`, `reveal-replay`, `share` is unchanged).

- [ ] **Step 8: Commit**

```bash
git add -A src
git commit -m "feat(result): the host's crest and a poster line number"
```

---

### Task 10: Break page: one row under the legend, and no "Open" pill at "0 to go"

**Files:**
- Modify: `src/components/break/break-interactive.tsx:44-46,471-475`, `src/app/b/[id]/page.tsx:173-185`, `src/components/break/claim-bar.tsx:29-40`, `src/components/break/claim-bar-state.ts`
- Test: `src/components/break/claim-bar-state.test.ts`, `src/components/break/claim-bar-pill.test.ts` (create)

**Interfaces:**
- Produces: `barPill` (contract above); `ClaimBar` prop `pill?: boolean` (default true); `BreakInteractiveProps.share?: React.ReactNode`.

- [ ] **Step 1: Write the failing tests.** In `claim-bar-state.test.ts`:

```ts
it("drops the status pill only while the break is open with nothing left to claim", () => {
  expect(barPill({ status: "open", openCount: 0 })).toBe(false);
  expect(barPill({ status: "open", openCount: 1 })).toBe(true);
  for (const status of ["filled", "drawing", "drawn", "cancelled"] as const) expect(barPill({ status, openCount: 0 })).toBe(true);
});
```

`claim-bar-pill.test.ts` (same render helper as `claim-bar.test.ts`, with a `pill` argument):

```ts
it("0 to go: the sentence and the count stay, the Open pill goes", () => {
  const h = render({ kind: "message", text: "Every line is taken. Waiting on payments." }, "open", "0 to go", false);
  expect(h).toContain("Every line is taken. Waiting on payments.");
  expect(h).toMatch(/data-testid="to-go"[^>]*>0 to go</);
  expect(h).not.toContain(">Open<");
});
it("shows the pill when pill is not passed", () => {
  expect(render({ kind: "owe", summary: "You owe $10 to @jim" }, "open", "12 to go")).toContain(">Open<");
});
```

- [ ] **Step 2: Run both files.** Expected: FAIL.

- [ ] **Step 3: Implement the pill.** `barPill` in `claim-bar-state.ts`; `Checkout` takes `pill` and renders `<StatusPill>` only when it is true; `ClaimBar` passes its `pill` prop (default true) through; `BreakInteractive` passes `pill={barPill({ status: p.status, openCount: shownOpen })}`.

- [ ] **Step 4: The row.** In `BreakInteractive`, `{p.underBoard}` and the Grid/List `div` become one row:

```tsx
<div className="mt-1 flex items-start gap-3">
  <div className="min-w-0 flex-1">{p.underBoard}</div>
  <SegmentedControl label="Show lines as" value={view} onChange={setView} options={[{ value: "grid", label: "Grid" }, { value: "list", label: "List" }]} />
  {p.share}
</div>
```

In `page.tsx`: the "You have" `<p>` loses its own `mt-1` (the row carries it, so the line still starts 4 px under the legend); `share={share && <CopyButton value={share} label="Share" copiedLabel="Copied" testId="share" />}` moves out of the children's `flex flex-wrap` row, which keeps Edit draft, Edit photos and Host tools.

- [ ] **Step 5: Run the files and the gates; then `pnpm exec playwright test e2e/layout.spec.ts e2e/journey-1.spec.ts`.** Expected: PASS with no spec edit: "You have 3 and 9." stays on one line at 390 (about 105 px of text in about 140 px), under the legend and above the bar; `bar-meta` still contains "Open" with lines to go; `share` is still on the page.

- [ ] **Step 6: Commit**

```bash
git commit -am "feat(break): Grid/List and Share on one row; no Open pill at 0 to go"
```

---

### Task 11: The colours-only picker on `/account`

The stored shape rides in the radio's value, so `parseFlight`, `saveFlight`, `updateFlight` and their tests do not change. This is a small change; it is not the optional task the brief allowed for.

**Files:**
- Modify: `src/app/account/flight-picker.tsx`, `src/app/account/preview-cells.ts:4-26`, `src/app/account/page.tsx:26`
- Test: `src/app/account/preview-cells.test.ts`, `e2e/mosaic.spec.ts:193,197,205,285-286`, `e2e/pages.spec.ts:308,311,315,323`

**Interfaces:**
- Produces: `colourRow(shape: FlightShape): Flight[]` (eight flights, dark tier first, all with `shape`), replacing `flightGrid`; `previewCells(f: Flight, handle: string | null)`; `FlightPicker({ current, handle })`; radios `name="flight"`, `value="<colour>-<current.shape>"`, `data-testid="flight-<colour>"`.

- [ ] **Step 1: Rewrite the unit tests.** First test of `preview-cells.test.ts`:

```ts
it("offers the eight colours once each, the dark tier first, every one carrying the member's stored shape", () => {
  const row = colourRow("kite");
  expect(row.map((f) => f.colour)).toEqual([...DARK_COLOURS, ...LIGHT_COLOURS]);
  expect(new Set(row.map((f) => f.shape))).toEqual(new Set(["kite"]));
});
```

Second test: call `previewCells(PLUM_KITE, "treble_tess")` and add `expect(row.slice(1).every((c) => c.holder === "treble_tess")).toBe(true); expect(big.holder).toBe("treble_tess"); expect(row[0].holder).toBeNull();`.

- [ ] **Step 2: Run: `pnpm exec vitest run src/app/account`.** Expected: FAIL; `parse.test.ts` still passes.

- [ ] **Step 3: Implement.** `preview-cells.ts` as the contract. `FlightPicker`: one row of eight labels in the same `grid-cols-8` wire grid (the label classes, focus `z-10` and checked ring are unchanged); each shows a 20 px square in the colour's face with a 1 px `--board-ink` keyline instead of `FlightGlyph`; the sr-only name is the colour's label alone; `checked` compares colours; `setPick({ colour, shape: current.shape })`. Legend "Your colour"; button "Save colour" (its `data-testid="flight-save"` stays). `page.tsx` passes `handle={account.handle}`. The preview cells now show the tag.

- [ ] **Step 4: The e2e edits**, each a like-for-like change:

| File, line | Today | Becomes |
|---|---|---|
| `mosaic.spec.ts` 193, 197 | `getByTestId("flight-plum-pear")` | `getByTestId("flight-plum")` |
| `mosaic.spec.ts` 205 | `toHaveAttribute("data-flight", "plum-pear")` | `toHaveAttribute("data-flight", /^plum-/)` |
| `mosaic.spec.ts` 286 | `toHaveCount(32)` | `toHaveCount(8)`; the 44.75 px face, 45.75 px pitch and scroll assertions after it are untouched |
| `pages.spec.ts` 308 | `toHaveCount(32)` | `toHaveCount(8)` |
| `pages.spec.ts` 311, 315 | `getByTestId("flight-plum-kite")` | `getByTestId("flight-plum")` |
| `pages.spec.ts` 323 | `"plum-kite"` | `/^plum-/` |

Test titles that say "picks a flight" or "the flight picker" now say "colour".

- [ ] **Step 5: Gates, then `pnpm exec playwright test e2e/mosaic.spec.ts e2e/pages.spec.ts`.** Expected: PASS, the focused-cell `z-index` test included.

- [ ] **Step 6: Commit**

```bash
git commit -am "feat(account): the picker offers the eight colours; the stored shape is carried through"
```

---

### Task 12: Docs and verification

**Files:**
- Modify: `README.md` ("UI conventions"), `docs/superpowers/specs/2026-10-14-mosaic-ui-design.md` (§2, §4, §5, §8 notes)
- Create: `docs/superpowers/plans/2026-12-09-plan-e-deferred-findings.md` only if a step below records one

- [ ] **Step 1: README, "UI conventions".** Add: the Enamel tokens and that `tokens.test.ts` pins them; `data-felt` on the two felt routes and what hangs off `html:has([data-felt])`; plates are `btn-*` hooks scoped to felt routes until phase 3; a member's mark on the board is the initials tag (`src/domain/initials.ts`), member view only, and the kit view draws no glyph; `pnpm budget` now checks CSS too. Correct the sentences that say flights are drawn as shapes.

- [ ] **Step 2: Mosaic spec.** One "Superseded by Enamel (2026-12-09), phase 1" line under each of: §2 "no texture, no sheen"; §4 kit swatch 20 × 10 and the flight shapes; §5 the glyph rows of the state table and the 16 px legend minis; §8 the shared `--board-wall` for `/b/{id}` and its result. No other text of that spec changes.

- [ ] **Step 3: Static gates**

Run: `source ~/.nvm/nvm.sh && nvm use 24 && pnpm lint && pnpm exec tsc --noEmit && pnpm test && pnpm test:concurrency`
Expected: all green. (`pnpm typecheck` does not exist in this repo; `tsc --noEmit` is the equivalent.)

- [ ] **Step 4: Build and budget**

Run: `pnpm build && pnpm budget`
Expected: `first-load js … B` at or under 207,156; `css … B` at or under 18,412; no forbidden marker. Put both numbers in the PR description.

- [ ] **Step 5: E2E.** Free port 3000, then:

Run: `pnpm exec playwright test e2e/layout.spec.ts e2e/journey-2.spec.ts e2e/mosaic.spec.ts e2e/pages.spec.ts e2e/journey-1.spec.ts`
Then the whole suite once: `pnpm test:e2e` (the photo specs and every axe run must pass untouched).
Expected: all green. A failing spec is fixed or reported, never skipped.

- [ ] **Step 6: Confirm the untouched list is untouched**

Run: `git diff --stat $(git merge-base HEAD main) -- src/app/b/\[id\]/result/reveal-plan.test.ts src/app/b/\[id\]/result/reveal-clock.test.ts src/app/b/\[id\]/result/dart.test.ts src/components/grid/cell-moments.test.ts src/components/grid/moments-render.test.ts src/components/grid/motion-css.test.ts src/components/break/claim-bar.test.ts src/lib/copy-audit.test.ts e2e/photos.spec.ts e2e/photo-strip.spec.ts`
Expected: no output. Then `git diff $(git merge-base HEAD main) -- e2e/mosaic.spec.ts e2e/layout.spec.ts e2e/journey-2.spec.ts e2e/pages.spec.ts` shows only the lines Tasks 4, 6 and 11 name.

- [ ] **Step 7: By eye, both pages, at 390 × 664 and 1024, for a petrol, a blue and a plum kit.** Felt and texture to the screen edges and in overscroll; opaque header while scrolling; piping; tags readable in all eight colours for taken, sent, paid and won; no glyph in the kit view; glaze on a closed board and gone while the reveal's lights are down; crest 20 and 32; poster on two lines; Tab reaches every control with a visible ring. On `/account`: eight colours, tags in the preview. On `/me` (not a phase 1 screen): cells show a colour chip with no letters (Problems found 9).

- [ ] **Step 8: Commit the docs**

```bash
git add README.md docs/superpowers
git commit -m "docs(enamel): phase 1 conventions and the Mosaic notes it supersedes"
```

---

## Calls made in this plan

1. **Felt name is the kit's dark colour** (`feltOf(kit) = kit.dark`): petrol, blue or plum; anything else reads as blue, the default kit's.
2. **Texture rule is separate from the background-colour rule** and scoped to `[data-felt]`, on `body` only, so `/` and `/breaks` stay untextured in phase 1 and the tile is never painted twice. The tile's alpha row is `.06`, its size 64 px; the header repeats it so it matches the page.
3. **Piping is a `border-image` with an outset on `<main>`**: full-bleed, no layout height, so the 390 × 664 budget stays 659. Named fallback: an inset box-shadow, column-wide above 600 px.
4. **Header on felt has no border** (the spec's words), so it is 56 px there and 57 px elsewhere; nav links and Sign in take `--board-text` and `--board-text-2`; the ink account disc gets a 1.5 px `--steel-hi` rim.
5. **Focus:** cream on felt; green inside `[data-sticky-bar]`, `dialog`, `.bg-card` and `.bg-paper`; toasts (ink ground) take cream, which reads better there than green.
6. **Plates:** hooks are `btn btn-<variant>` class names; "on paper" means inside `.bg-card`, `.bg-paper` or a `dialog`. On felt both primary and secondary buttons are cream plates. On paper, primary is the ink plate with a `--pewter` edge and secondary keeps its card face and gains a `--plate-edge` edge. Every plate has a 1 px `--edge-hi` top highlight and a `--gloss` band on its upper 46 %, drawn as a background image (no pseudo-element). Text buttons are not plates.
7. **The sticky bar's 2 px edge** is its 1 px border recoloured plus a 1 px shadow, so the bar's height does not change.
8. **The caller banner's keyline on felt** is 1 px cream on both sides of the rule, on every banner, not only the red and green ones.
9. **Tag box:** 13 px high, at least 17 px wide, 2 px side padding, radius 2 px, 12 px text, at every board cell size, at the glyph's inset. One `chip` look for taken and sent, yours or not (no outline variant). On a won cell it keeps its place and sits above the bull.
10. **Under 24 px the tag is absent** (legend minis, thumbnails), the simpler of the two options §4a allows.
11. **The sent moment no longer cross-fades the mark** (the tag is identical before and after); only the sent mark fades in. Every other moment keeps its timing with `.bc-tag` in the glyph's place.
12. **Recess and raise are off on thumbnails**: the feed and landing are not phase 1 screens, and 12 px cells would read as noise.
13. **Glaze:** drawn when `heat === 4` (the only step a closed board takes); band at `left: 58%`, `rotate(22deg)`; it fades with the house lights over `--dur-lights` rather than cutting.
14. **Dart:** 24 px, tilted 45°, cream keyline in the banner; tip in `--board-cream-2`, barrel in `--steel-hi`. `FlightSprite` keeps its name and holds only the dart.
15. **Crest:** inline SVG with `useId` for its clip; rim and keyline weights from the mockup; placed before the "Hosted by" text, and before the title on the result.
16. **Poster:** kicker "Top spot:" at 20 / 24 in `--board-text-2`; the number line at 56 / 52, weight 900, first letter upper-cased in CSS so the `h1` text is still "Top spot: line 3". Handle and prize lines unchanged; Replay keeps its label and place (phase 2 owns it).
17. **The row under the legend** is top-aligned: "You have …" left, Grid/List and Share right. A long "You have" line wraps beside the controls instead of running full width.
18. **Picker:** one row of eight in the shipped wire grid; legend "Your colour", button "Save colour"; test ids `flight-<colour>`; the radio value keeps the `colour-shape` form with the stored shape.
19. **`--lamp-hit` is added now** (it is a colour token) and used by nothing until phase 2.
20. **`cellMetrics().glyph` and the `--g` custom property stay**, unread by the board: removing them rewrites pinned `cellMetrics` tests for no visible gain.
21. **The result page gets one cached loader** shared by metadata, viewport and page, which also removes `generateMetadata`'s second transaction.

## Problems found

1. **`e2e/mosaic.spec.ts` cannot pass untouched.** §10 lists it as untouched; §4a breaks three places in it: the won cell's `glyph: 10` (241-245), the picker's `flight-plum-pear` and `data-flight="plum-pear"` (193-205), and "32" picker cells (286). `e2e/pages.spec.ts` (308-323) changes too and is in no §10 list. **Resolution:** read §10's parenthetical as the scope: the cell, pitch, column and scroll assertions are untouched; Tasks 6 and 11 list every changed line.
2. **`moments-render.test.ts` (untouched list) imports `FlightGlyph`.** After this phase no app code does. **Resolution:** keep `src/components/flight-glyph.tsx` in the tree; delete it when that test is next opened (phase 2 rewrites the moments).
3. **The pay sheet's "This is your flight" line still drew a shape**, and §4a's list of dart placements omits it. **Resolution:** Task 7 swaps its glyph for the dart (one line). Its copy still says "flight" and is pinned by two e2e specs and the copy audit's near-miss fixture; the owner should decide the new sentence. Likewise the tampered-form error "Choose one of the 32 flights" (pinned by `parse.test.ts` and `commands.test.ts`) is left as is.
4. **`--radius-card` 8 → 12 contradicts "No existing token changes value" in the same section, and is not limited to the two pages.** `@theme inline` writes the value into every `rounded-card` utility (18 files), so it cannot be scoped to felt routes. **Resolution:** ship it globally in Task 1, as the §13 row says; if the owner wants phases 1 and 2 to leave other routes pixel-identical, move that one line to phase 3.
5. **`--shadow-plate` (`0 2px 0 var(--edge-lo)`) disagrees with §5.5**, which gives plates a `--plate-edge` or `--pewter` edge. **Resolution:** §5.5 wins for buttons; the token is defined and pinned and waits for phase 3's stat plates.
6. **"CSS only" plates need a hook the code does not have.** `Button` is utilities only, and utilities outrank layered CSS. **Resolution:** two class names per button (about 30 B of JS) and unlayered rules; the paper-or-felt test relies on `.bg-card`, `.bg-paper` and `dialog` ancestors, which phase 3 should replace with an explicit surface attribute when it lifts the scope.
7. **The felt header costs more than moving three utilities.** `text-ink` is on the wordmark link, not the header; the desktop nav links carry `text-ink` and `text-ink-2`; Sign in is a text button in ink; the avatar is an ink disc. All would be dark on felt. **Resolution:** the unlayered overrides in Task 5.
8. **The piping cannot be both full-bleed and free.** In flow it adds 3 px to a budget with 5 px left; as a shadow on the 600 px `<main>` it stops at the column on desktop. **Resolution:** Call 3.
9. **`Cell` is shared with pages outside phase 1.** `/me` cards, the `/account` preview and `/dev/components` lose the glyph too. `/me` passes no handle, so its cells show a colour chip without letters (and nothing extra on paid cells) until phase 3 rebuilds that page. **Resolution:** accept; Task 11 passes the handle on `/account`.
10. **"CSS and server markup only" is not literally possible.** `Cell`, `Grid`, `Button`, `ClaimBar` and `BreakInteractive` are in the client graph, so the tag, the glaze span, the `btn` classes, the pill prop and the Share slot are JS. By estimate the removed glyph code (`glyphOf`, the two `<use>` elements, two `FlightGlyph` call sites) pays for them, but the headroom is 353 B and nobody has measured. **Resolution:** checkpoints in Task 6 and Task 12. If over: (a) take the three felts out of `TOKENS` and keep them in `wall.ts` only until phase 3 needs them in the OG route; (b) derive the pill inside `ClaimBar` instead of a prop; (c) ask the owner to bring phase 2's allowance forward.
11. **The result page has no shared loader**, so a per-kit `theme-color` would mean a third transaction. **Resolution:** Call 21.
12. **The texture's "same `body` rule"** would texture `/` and `/breaks`, which phase 1 must not change. **Resolution:** Call 2; phase 3 can merge the rules.
13. **"`.board-frame` holds only cells" and "a `.board-glaze` layer inside the frame" are both in §5.5.** `e2e/mosaic.spec.ts` measures the frame's first two children. **Resolution:** the glaze is the last child, absolutely positioned; Task 8 pins the order.
14. **§10 says `e2e/layout.spec.ts` changes for the legend.** Nothing in that file pins the legend's height; the 16 px pin is `render.test.ts:420`. **Resolution:** the only edit to `layout.spec.ts` is the theme-color test.
