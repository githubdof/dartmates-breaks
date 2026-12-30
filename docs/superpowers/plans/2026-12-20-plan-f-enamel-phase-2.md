# Plan F: Enamel, phase 2 (feel on the two pages) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every action on `/b/{id}` and `/b/{id}/result` is answered by motion, and by synthesised sound and vibration when the viewer has them on: one `feel()` gate, three settings controls, a lazy fx layer, one claim dart, one paid check mark, one glaze pass with a cheer, and a reveal whose cues are a pure function of its plan and identical for every prize place.

**Architecture:** `src/lib/feel.ts` is the only door to sound and vibration: a fixed cue table, the settings, the gesture flag and an `AudioContext` made synchronously inside the first trusted gesture. Everything heavy is a lazy chunk behind `import()`: the synth voices (`feel-audio.ts`), the fx layer (`fx-layer.ts`, plain DOM and WAAPI in one fixed layer outside the board frame), the confetti canvas and the settings sheet. Moments are decided by pure functions (`claimShow`, `paidShow`, `revealCues`) that tests pin; components only carry out what those return.

**Tech Stack:** Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS 4 (`@theme inline` in `src/app/tokens.css`), WebAudio, WAAPI, vitest (node environment, no DOM), Playwright with axe, pnpm, Node 24.

**Spec:** `docs/superpowers/specs/2026-12-09-game-feel-design.md` ("Enamel"). Phase 2 is the second row of its §13 table. **§4a overrides later text:** the travelling piece of a chosen claim is the drawn dart, and your own paid line carries no tag. The owner-approved mockup, `docs/superpowers/specs/mockups/2026-12-09-enamel.html`, is the reference for how each cue sounds and moves (its `Feel` module is at lines 563 to 611, `fly`, `ring` and `confetti` at 701 to 727); where it and the spec differ, the spec's rules and numbers win.

## Global Constraints

- **Scope is the phase 2 row of §13, nothing else.** No phase 3 screens, no schema, no badges, no `/account` entry for the settings sheet, no icons beyond the three sound and vibration ones.
- **The §3 rules are the legal line and are not negotiable.** K1: nothing borrowed from gambling. K3: one cue set for every prize place; cues are a pure function of the reveal plan; the bed holds one level. K4: a random claim is not staged; nothing cycles or highlights numbers in sequence. P5: count never scales a reward. L1: no sound before an opt-in and a gesture. L2: vibration only for the viewer's own gesture. K8: the host never waits. A step that cannot be built inside these rules is reported, never bent.
- **Only `src/lib/feel.ts` and `src/lib/feel-audio.ts` may contain `AudioContext`, `new Audio`, `navigator.vibrate` or `.vibrate(`; `speechSynthesis` appears nowhere in `src`.** `feel-rules.test.ts` scans for it from Task 3 on.
- **`feel(cue, e?)` takes a cue name and, optionally, a trusted event. Nothing else.** The cue table holds data only (a voice name and a vibration pattern): no function, no duration, no count, no place. A second argument to `feel` is written `e` (the handler's own event) or `tap.current` (the stored trusted event of the tap being answered, in `break-interactive.tsx` and `reveal.tsx` only).
- **First-load JS on `/b/[id]`:** measured today 206,703 B (base 203,120 B). Task 4 raises the allowance from 4,036 to 6,144 B (ceiling 209,264 B). This design's whole first-load cost is capped at 2,400 B, so the build must end at or under **209,103 B**. First load holds `feel.ts` (1,200 B gzip or less), the speaker button, the footer link and the loaders. The voices, the fx layer, the confetti and the settings sheet are lazy.
- **The four lazy markers** are the strings `data-feel-audio`, `data-fx-layer`, `data-confetti-root` and `data-feel-sheet`. Each is written only inside its own lazy module. No first-load file may contain any of them, not in a selector, a comment that survives the build, or a test id. First-load code finds the fx layer by its class, `.fx-layer`.
- **CSS:** measured today 13,768 B against an 18,412 B ceiling. Keyframes animate `transform`, `translate`, `scale` and `opacity` only (`motion-css.test.ts`'s allow-list is unchanged). No transition names a background or a colour.
- **Must pass untouched** (§10): `reveal-plan.test.ts`, `reveal-clock.test.ts`, `result/dart.test.ts`, `cell-moments.test.ts` (`MOMENT_CAPS`, `MAX_MOVING`), `moments-render.test.ts`, `claim-bar.test.ts`, `e2e/mosaic.spec.ts`, the grid-column assertions in `e2e/layout.spec.ts`, the photo specs, every axe run, the font-file test, every existing token value and contrast floor, every existing copy-audit rule. `e2e/journey-2.spec.ts` gains one block (Task 15) and loses nothing. The only edits to existing tests are the ones each task lists.
- **`e2e/journey-2.spec.ts` line 186 to 190** counts every animation whose target is inside `[data-testid="board-frame"]` (the frame element included: `closest` matches itself) during a throw and allows only the hit cell and `.bc-dim`. So: the kick and the lamp pulse run on `[data-stage]`, an ancestor of the frame; the ring runs in the fx layer; the ghosts are moved by the shipped `requestAnimationFrame` tween and create no animation; the glaze pass runs only on the break page, switched on by `[data-celebrate]`, which the result page never sets.
- **Animate on change, never on mount.** The two shipped once-per-viewer exceptions stand (board full, the reveal). A selection restored from `?pick=` does not pop.
- **Reduced motion:** no travel, glaze pass, ring, kick, ghosts, pop, shake or confetti; final states at once; one sound per event still plays if sound is on; vibration defaults to off.
- **No existing token changes value.** `--dur-drop` and `MOTION.drop` stay defined at 160 though the claim no longer reads them.
- **Selectors:** tests key on `data-*`, never on a class name. New ids: `data-testid="sound-toggle"`, `"feel-link"`, `"feel-sound"`, `"feel-haptics"`, `"sound-plate"`; `data-fx="dart" | "check" | "ring"` on fx pieces; `data-host-line`; `data-pop`; `data-staged`; `data-celebrate`; `data-stage`; `data-kick`.
- **Test snippets:** `globals` means the text of `src/app/globals.css` (`render.test.ts` and `motion-css.test.ts` already hold it as `css`; `feel-rules.test.ts` reads it at the top). `keyframes()` is the helper in `motion-css.test.ts`; copy it where a snippet uses it. `html`, `cell`, `noop` and `buttonOf` are the helpers of `moments-render.test.ts`. No unit test has rendered `AppHeader`, `Footer` or `Reveal` before: if one cannot render outside Next (its links read the pathname), pin the same fact by reading the component's source, and say so in the commit.
- **Next.js:** read `node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md` before Tasks 3, 5 and 7. `next/dynamic` with `ssr: false` is allowed only inside a Client Component; a bare `import()` in client code is its own chunk. `src/components/photos/viewer-root.tsx` is the house pattern.
- **Commits:** Conventional Commits (`type(scope): subject`), no `Co-Authored-By` and no AI attribution.
- **Gates per task:** `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test` (needs the local stack and `.env.test`; run outside the sandbox). Node 24: `source ~/.nvm/nvm.sh && nvm use 24`. E2E builds and serves the app itself on port 3000 against `breaks_e2e`; free the port first with `/usr/sbin/lsof -ti tcp:3000 -sTCP:LISTEN | xargs kill`. E2E runs at each batch gate, not in every task.

## Review Focus

1. **Stored settings that are not what we wrote.** `breaks.feel` holding bad JSON, `{"v":2}`, a string, or storage that throws on read or write: `feel` never throws, the defaults apply in memory, and a later toggle still works for the page's life. Tests in Task 3.
2. **A browser without the APIs.** No `AudioContext` (only `webkitAudioContext`, or neither), no `navigator.vibrate`, or a `vibrate` that throws: nothing throws, sound stays silent, the vibration switch is not shown. Tests in Tasks 3 and 5.
3. **A tab that goes away and comes back.** Hidden mid-reveal or mid-claim: no cue plays while hidden, none is queued to burst on return, the context is suspended, and a cue after return plays once the next gesture resumes it. Tests in Task 3.
4. **Hammering.** Twenty cell taps in a second, Replay pressed five times, Claim pressed twice: never more than four voices, never more than one dart, one check mark and one ring on screen, no `thud` or confetti after the page that asked for it is gone. Tests in Tasks 2, 7 and 15.
5. **A lazy chunk that never arrives.** The voices, the fx layer or the confetti fail to load (offline, a web view that drops the request): the promise rejection is swallowed, the next ask tries again, every moment shows its final state, and no button waits. Tests in Tasks 3 and 7.

## File structure

| File | Change | Responsibility |
|---|---|---|
| `src/app/tokens.css`, `src/lib/motion.ts` | modify | seven motion tokens |
| `src/app/globals.css` | modify | six keyframes, the reduced-motion pin, every phase 2 rule |
| `src/lib/feel-audio.ts` | create (lazy) | the synth voices, the bed, the master chain |
| `src/lib/feel.ts` | create (first load) | `feel`, the cue table, settings, gesture flag, the context |
| `src/lib/feel-copy.ts` | create | every word the feel controls show or announce |
| `src/components/shell/sound-button.tsx` | create | `useFeel`, the header speaker button |
| `src/components/shell/feel-link.tsx` | create | the footer link and the sheet's loader |
| `src/components/shell/feel-sheet.tsx` | create (lazy) | the "Sound and vibration" sheet |
| `src/components/shell/app-header.tsx`, `footer.tsx` | modify | place the two controls |
| `src/components/grid/flight-sprite.tsx` | modify | three `icon-*` symbols |
| `src/components/fx/fx-layer.ts` | create (lazy) | the fixed layer, the dart, the check mark, the ring, the shake |
| `src/components/fx/confetti.ts` | create (lazy) | the one canvas |
| `src/components/fx/use-fx.ts` | create (first load) | the idle loader |
| `src/components/grid/board-moments.ts`, `use-board-moments.ts` | modify | `landingTimes`, `claimShow`, `paidShow`, `staged` |
| `src/components/grid/cell.tsx`, `grid.tsx` | modify | the tap's event, `data-pop` |
| `src/components/stepper.tsx`, `copy-button.tsx`, `toast.tsx`, `sheet.tsx` | modify | one hook each |
| `src/components/break/break-interactive.tsx`, `claim-bar.tsx`, `pay-sheet.tsx` | modify | the break page's moments |
| `src/components/ledger/ledger-row.tsx` | modify | the Paid tap |
| `src/app/b/[id]/page.tsx` | modify | `data-host-line`, Share's cue |
| `src/app/b/[id]/result/reveal-cues.ts` | create | `revealCues(plan)` |
| `src/app/b/[id]/result/reveal.tsx`, `page.tsx`, `share-button.tsx` | modify | cues, ghosts, landing, celebration, Replay, the sound plate |
| `scripts/measure-first-load.mjs`, `first-load-base.json`, `package.json` | modify | allowance 6,144; four `--forbid` flags |
| `tests/helpers/fake-audio.ts`, `e2e/feel-helpers.ts` | create | a recording `AudioContext`; the e2e stub |
| `src/lib/feel-audio.test.ts`, `feel.test.ts`, `feel-rules.test.ts`, `src/components/fx/fx-layer.test.ts`, `confetti.test.ts`, `src/app/b/[id]/result/reveal-cues.test.ts`, `e2e/feel.spec.ts` | create | the tests §9 names, plus two for the engine |
| `README.md`, `docs/superpowers/specs/2026-10-14-mosaic-ui-design.md` | modify | conventions; superseded notes |

## Cross-task contracts

```ts
// src/lib/motion.ts (Task 1)
MOTION gains: fly: 180, pop: 120, glaze: 480, ring: 320, kick: 140, sheet: 200, lampHit: 120
MOTION_VAR gains: "--dur-fly", "--dur-pop", "--dur-glaze", "--dur-ring", "--dur-kick", "--dur-sheet", "--dur-lamp-hit"

// src/lib/feel-audio.ts (Task 2, lazy)
export type Voice = "tick" | "step" | "thud" | "clack" | "ting" | "whoosh" | "chalk" | "cheer" | "roar" | "scrape" | "scrape-end" | "murmur" | "murmur-out";
export const AUDIO: { readonly master: 0.5; readonly maxVoices: 4; readonly maxMs: 2600; readonly bed: 0.126; readonly bedInMs: 500; readonly bedOutMs: 1200; readonly stopMs: 60; readonly scrapeMaxMs: 1500 };
export const SOURCES: Readonly<Record<Voice, number>>;          // source nodes each voice starts
export function voices(ctx: AudioContext): { play(v: Voice): void; stop(): void };

// src/lib/feel.ts (Task 3, first load)
export type Cue = "tick" | "step" | "thud" | "whoosh" | "clack" | "sniped" | "claim" | "sent" | "ting" | "cheer" | "roar" | "scrape" | "scrape-end" | "murmur" | "murmur-out" | "replay";
export const CUES: Readonly<Record<Cue, readonly [voice: Voice | "", buzz?: number | readonly number[]]>>;
export type FeelEvent = { readonly isTrusted: boolean };
export function feel(cue: Cue, e?: FeelEvent): void;
export type FeelSettings = { readonly sound: boolean; readonly haptics: boolean };
export const FEEL_KEY = "breaks.feel";
export const FEEL_SERVER: FeelSettings;                          // { sound: false, haptics: false }
export function feelSettings(): FeelSettings;                    // the same object until a change
export function setFeel(patch: Partial<FeelSettings>, e?: FeelEvent): void;
export function onFeel(fn: () => void): () => void;
export function feelStop(): void;

// src/lib/feel-copy.ts (Task 3)
export const SOUND_LABEL = "Sound"; export const VIBRATION_LABEL = "Vibration";
export const FEEL_TITLE = "Sound and vibration"; export const REPLAY = "Replay";
export const SOUND_NOTE = "Thuds, chalk and the crowd. Off until you turn it on.";
export const VIBRATION_NOTE = "A short buzz when you tap. Never for what other people do.";
export const soundSaid = (on: boolean) => (on ? "Sound on." : "Sound off.");
export const vibrationSaid = (on: boolean) => (on ? "Vibration on." : "Vibration off.");
export const soundPlate = (on: boolean) => (on ? "Turn sound off" : "Turn sound on");

// src/components/shell/sound-button.tsx (Task 4)
export function useFeel(): FeelSettings;
export function SoundButton(): JSX.Element;

// src/components/fx/fx-layer.ts (Task 7, lazy)
export type Pt = { x: number; y: number };
export const centreOf: (r: { left: number; top: number; width: number; height: number }) => Pt;
export const dartTurn: (from: Pt, to: Pt) => number;             // degrees; 0 points up, clockwise
export function flyDart(from: Pt, to: Element, colour: string): void;
export function flyCheck(from: Element, to: Element): void;
export function ring(at: Element): void;
export function shake(el: Element): void;
export function celebrate(frame: Element, pieces: number, ms: number): void;
export function warm(): void;                                    // preloads the confetti chunk
export function clear(): void;                                   // every piece and the canvas, now
export function unmount(): void;

// src/components/fx/confetti.ts (Task 7, lazy)
export type Piece = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: 0 | 1 | 2; ph: number };
export const pieceCount: (asked: number, cores: number | undefined) => number;
export function confettiPieces(rect: { left: number; top: number; width: number }, count: number, rand: () => number): Piece[];
export function startConfetti(frame: Element, pieces: number, ms: number): () => void;

// src/components/fx/use-fx.ts (Task 7, first load)
export type Fx = typeof import("./fx-layer");
export function useFx(): { now(): Fx | null; ready(): Promise<Fx | null> };

// src/components/grid/board-moments.ts (Task 9, Task 11)
export function landingTimes(dropping: number, staged?: boolean): number[];          // staged defaults true
export function paySheetDelay(dropping: number, reduced: boolean, staged?: boolean): number;
export type ClaimShow = { flights: 0 | 1; dartTo: number | null; whoosh: boolean; thuds: 1; landings: number[] };
export function claimShow(drops: readonly number[], staged: boolean, reduced: boolean): ClaimShow | null;
export type PaidShow = { marks: 1; pops: 1; tings: 1; markTo: number };
export function paidShow(played: ReadonlyMap<number, CellMoment>, cells: readonly GridCell[]): PaidShow | null;
MomentState gains: staged: boolean;          // useBoardMoments returns it

// src/app/b/[id]/result/reveal-cues.ts (Task 14)
export const LANDING: { readonly ring: 1; readonly kickPx: 2; readonly lampPulses: 1; readonly buzz: 28 };
export const GHOSTS: readonly [{ readonly lagMs: 28; readonly opacity: 0.3 }, { readonly lagMs: 56; readonly opacity: 0.15 }];
export const CELEBRATION: { readonly pieces: 90; readonly ms: 1800 };
export type RevealCue = { step: number | "end"; sound?: Cue; buzz?: true; fx?: "warm" | "ghosts" | "landing" | "celebrate"; cell?: number };
export function revealCues(plan: RevealPlan): RevealCue[];
```

## §9 rows in scope, and the test that enforces each

| Row | Rule | Test (task) |
|---|---|---|
| 1 | No hold before the result | `reveal-clock.test.ts`, untouched (checked in Task 16) |
| 2 | Plan unchanged, one straight dart | `reveal-plan.test.ts`, `result/dart.test.ts`, untouched (Task 16) |
| 3 | Cues are a pure function of the plan; same show for the winner and a stranger | `reveal-cues.test.ts` "takes the plan and nothing else" (14); `e2e/feel.spec.ts` "Replay as the top-spot holder and as a stranger" (15) |
| 4 | One cue set for every place | `reveal-cues.test.ts` "every landing is the same cue" (14); `feel-rules.test.ts` "holds one thud" (3) |
| 5 | One celebration; confetti takes the board and the kit only | `reveal-cues.test.ts` "one roar, one confetti, after the final call" (14); `confetti.test.ts` (7) |
| 6 | The bed holds | `reveal-cues.test.ts` "the bed has one way in and one way out" (14); `feel-audio.test.ts` "two ramps on the bed" (2) |
| 7 | A random claim is not staged | `board-moments.test.ts` "a random claim starts no flight" (9); `e2e/feel.spec.ts` "Claim N random" (10) |
| 8 | Nothing cycles or highlights numbers in sequence | `e2e/journey-2.spec.ts` allow-list block (15); `e2e/feel.spec.ts` "the glaze pass touches no cell" (13); `reveal-cues.test.ts` "one scrape for the read-out" (14) |
| 9 | No cue takes a parameter | `feel-rules.test.ts` "the cue table is data" (3) |
| 10 | No lamp strobe | `motion-css.test.ts` "uses --lamp-hit in one rule" (1) |
| 11 | Count never scales | `board-moments.test.ts` "one flight for one line or five", "one mark for one line or five" (9, 11); `e2e/feel.spec.ts` "a claim of 1 and of 5" (10) |
| 12 | Audio and vibration APIs in two files only | `feel-rules.test.ts` source scan (3) |
| 13 | No sound before opt-in and a gesture | `feel.test.ts` gate block (3); `e2e/feel.spec.ts` "a hard load creates no context" and "Replay with sound off" (6, 15) |
| 14 | Vibration answers the viewer's own gesture only | `feel.test.ts` vibration block and `feel-rules.test.ts` second-argument scan (3); `e2e/feel.spec.ts` "an untouched page never buzzes" (13, 15) |
| 15 | The ledger's Paid tap | `feel-rules.test.ts` "the Paid tap calls feel first" (12) |
| 24 to 27 | Copy audit additions | `src/lib/copy-audit.test.ts` (6) |

---

# Batch 1: the engine and its controls (Tasks 1 to 6)

Ends with sound and vibration switchable from every page, nothing yet calling a cue but the controls themselves, the budget raised and measured.

### Task 1: Motion tokens, keyframes and the two CSS pins

**Files:**
- Modify: `src/app/tokens.css` (after `--dur-reduced`), `src/lib/motion.ts`, `src/app/globals.css`
- Test: `src/lib/motion.test.ts`, `src/app/tokens.test.ts:82-91`, `src/components/grid/motion-css.test.ts`

**Interfaces:**
- Produces: `MOTION.fly|pop|glaze|ring|kick|sheet|lampHit`; keyframes `pop`, `glaze`, `ring`, `kick`, `rise`, `lamp-hit`; the `[data-stage]` rules.

- [ ] **Step 1: Extend the three tests** (additions only)

`motion.test.ts`: the `toEqual` object gains `fly: 180, pop: 120, glaze: 480, ring: 320, kick: 140, sheet: 200, lampHit: 120`.
`tokens.test.ts`, in "has the complete motion token set": the map gains `"dur-fly": "180ms", "dur-pop": "120ms", "dur-glaze": "480ms", "dur-ring": "320ms", "dur-kick": "140ms", "dur-sheet": "200ms", "dur-lamp-hit": "120ms"`.
`motion-css.test.ts`: the keyframe name list gains `"pop", "glaze", "ring", "kick", "rise"`, and a new block:

```ts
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
  it("moves the stage, never the frame, at a landing: 2 px down and back", () => {
    expect(css).toMatch(/\[data-stage\]\[data-kick\] \{ animation: kick var\(--dur-kick\) var\(--ease-out\); \}/);
    expect(keyframes(css).get("kick")).toMatch(/40%\s*\{\s*translate: 0 2px;/);
  });
});
```

- [ ] **Step 2: Run them.** `pnpm exec vitest run src/lib/motion.test.ts src/app/tokens.test.ts src/components/grid/motion-css.test.ts`. Expected: FAIL on the missing tokens and keyframes.

- [ ] **Step 3: Add the tokens** to `tokens.css` and to `MOTION` and `MOTION_VAR` (contract above). No existing line changes.

- [ ] **Step 4: Add to `globals.css`**, after the reveal's impact block:

```css
/* ---- Enamel phase 2 (Enamel §6). transform, translate, scale and opacity only. ---- */
@keyframes pop { from { scale: var(--pop, 1.15); } }
@keyframes glaze { from { translate: -480% 0; } }
@keyframes ring { from { scale: .6; opacity: .5; } to { scale: 2.5; opacity: 0; } }
@keyframes kick { 40% { translate: 0 2px; } }
@keyframes rise { from { translate: 0 8px; opacity: 0; } }
/* .47 of --lamp-hit over the standing lamp (step 4, 0.20) composites to 0.32 at the centre: the cap Enamel §4 gives. */
@keyframes lamp-hit { from { opacity: .47; } to { opacity: 0; } }

/* The reveal's stage: an ancestor of the board frame, so nothing here animates inside the frame (journey-2). */
[data-stage]::before { content: ""; position: absolute; inset: -32px -16px; pointer-events: none; opacity: 0; background-image: radial-gradient(ellipse at center, var(--lamp-hit), transparent 70%); }
[data-stage][data-kick] { animation: kick var(--dur-kick) var(--ease-out); }
[data-stage][data-kick]::before { animation: lamp-hit var(--dur-lamp-hit) linear; }

@media (prefers-reduced-motion: reduce) {
  [data-celebrate] *, [data-stage], .fx-layer *, .board-glaze * { animation: none !important; }
}
```

The inset repeats `LAMP_POSITION` (`src/components/grid/lamp.ts`). Nothing sets `data-stage` until Task 15.

- [ ] **Step 5: Run the three files, then the gates.** Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/tokens.css src/lib/motion.ts src/app/globals.css src/lib/motion.test.ts src/app/tokens.test.ts src/components/grid/motion-css.test.ts
git commit -m "feat(motion): add the Enamel phase 2 tokens, keyframes and reduced-motion pin"
```

---

### Task 2: The synth voices (`feel-audio.ts`)

**Files:**
- Create: `src/lib/feel-audio.ts`, `tests/helpers/fake-audio.ts`
- Test: `src/lib/feel-audio.test.ts`

**Interfaces:**
- Produces: `Voice`, `AUDIO`, `SOURCES`, `voices(ctx)` (contracts above). `fakeAudio()` in `tests/helpers/fake-audio.ts` returns `{ ctx, log }` where `ctx` is typed `AudioContext` and `log` is `{ sources: { kind: "osc" | "buffer"; start: number; stop: number | null; loop: boolean }[]; ramps: { node: number; method: string; value: number; at: number }[]; gains: number; advance(ms: number): void }`. It implements only what `feel-audio.ts` calls (`createGain`, `createOscillator`, `createBufferSource`, `createBiquadFilter`, `createDynamicsCompressor`, `createBuffer`, `currentTime`, `sampleRate`, `destination`, `state`) and records every `start`, `stop` and gain-param call.

- [ ] **Step 1: Write the failing test** `src/lib/feel-audio.test.ts`

```ts
const ALL: Voice[] = ["tick", "step", "thud", "clack", "ting", "whoosh", "chalk", "cheer", "roar", "scrape", "scrape-end", "murmur", "murmur-out"];

it("starts exactly the sources SOURCES says, voice by voice", () => {
  for (const v of ALL) { const { ctx, log } = fakeAudio(); voices(ctx).play(v); expect(log.sources.length, v).toBe(SOURCES[v]); }
  expect(SOURCES).toMatchObject({ "scrape-end": 0, "murmur-out": 0 });
});
it("takes a voice name and nothing else: no length, count or pitch argument (K1, §9 row 9)", () => {
  const { ctx } = fakeAudio(); expect(voices(ctx).play.length).toBe(1); expect(voices.length).toBe(1);
});
it("keeps every one-shot inside 2.6 s (§7)", () => {
  for (const v of ALL.filter((x) => x !== "murmur" && x !== "scrape")) {
    const { ctx, log } = fakeAudio(); voices(ctx).play(v);
    for (const s of log.sources) expect((s.stop ?? Infinity) - s.start, v).toBeLessThanOrEqual(AUDIO.maxMs / 1000 + 0.06);
  }
});
it("ends a held scrape by itself after 1.5 s if nobody ends it", () => {
  const { ctx, log } = fakeAudio(); voices(ctx).play("scrape");
  for (const s of log.sources) expect(s.stop).not.toBeNull();
  expect(Math.max(...log.sources.map((s) => (s.stop as number) - s.start))).toBeLessThanOrEqual(AUDIO.scrapeMaxMs / 1000 + 0.06);
});
it("puts two ramps on the bed across a whole reveal, in and out, whatever plays between (K3, §9 row 6)", () => {
  const { ctx, log } = fakeAudio(); const v = voices(ctx);
  v.play("murmur"); const bed = log.gains - 1;
  for (const x of ["scrape", "scrape-end", "step", "whoosh", "thud", "step", "whoosh", "thud", "roar"] as const) { log.advance(400); v.play(x); }
  v.play("murmur-out");
  const onBed = log.ramps.filter((r) => r.node === bed && /Ramp/.test(r.method));
  expect(onBed.map((r) => r.value)).toEqual([AUDIO.bed, expect.closeTo(0, 3)]);
});
it("never sounds more than four voices at once, the bed included (Review Focus 4)", () => {
  const { ctx, log } = fakeAudio(); const v = voices(ctx);
  v.play("murmur"); for (let i = 0; i < 20; i++) v.play("tick");
  expect(log.sources.length).toBe(SOURCES.murmur + 3 * SOURCES.tick);
  log.advance(200); v.play("tick"); expect(log.sources.length).toBe(SOURCES.murmur + 4 * SOURCES.tick);
});
it("a second murmur while the bed is up starts nothing", () => { /* play("murmur") twice: sources === SOURCES.murmur */ });
it("stop() silences the bus within 60 ms and ends the bed and the scrape", () => { /* one linear ramp to 0 at currentTime + 0.06 on the bus; a later murmur-out adds no ramp; a later tick still plays */ });
it("goes through one master at 0.5 (−6 dB) behind a compressor", () => { /* the last gain before destination has value AUDIO.master */ });
```

- [ ] **Step 2: Run it.** `pnpm exec vitest run src/lib/feel-audio.test.ts`. Expected: FAIL (module missing).

- [ ] **Step 3: Write `tests/helpers/fake-audio.ts`** to the interface above. `advance(ms)` moves `currentTime` and frees voices whose sources have stopped.

- [ ] **Step 4: Implement `feel-audio.ts`.** Port the mockup's recipes (lines 582 to 605), with the spec's numbers where they differ:

| Voice | Recipe (§7) |
|---|---|
| `tick` | 25 ms white noise through a 4 kHz band-pass |
| `step` | sine 70 Hz, 60 ms |
| `thud` | sine 110 → 55 Hz over 90 ms, plus a 12 ms click through a low-pass |
| `clack` | triangle 1.9 kHz, 35 ms, plus the thud at a quarter of its level |
| `ting` | sines 1,320 then 1,760 Hz, 70 ms each |
| `whoosh` | white noise through a high-pass swept 600 → 3,200 Hz, 200 ms |
| `chalk` | noise band-passed 2.5 to 5 kHz with a 35 Hz tremolo, 180 ms |
| `scrape` / `scrape-end` | the `chalk` voice held; `scrape-end` fades it over 60 ms; it ends itself at `AUDIO.scrapeMaxMs` |
| `murmur` / `murmur-out` | looped brown noise through a 500 Hz low-pass; gain ramps to `AUDIO.bed` over `bedInMs`, and to 0 over `bedOutMs`. The 0.3 Hz swell moves the filter's frequency (±60 Hz), never the gain |
| `cheer` / `roar` | noise band-passed 1 to 3 kHz (two bands, as the mockup's `crowd`), fast swell, slow fall, 0.9 s / 2.4 s |

The chain (bus → compressor → master at `AUDIO.master` → destination) and the two 2 s noise buffers are built on the first `voices(ctx)` call for a context and reused. `voices` sets `document.documentElement.setAttribute("data-feel-audio", "")` when `document` exists: that literal is this chunk's lazy marker and the e2e's "voices are ready" signal. A voice asked for while `maxVoices` are sounding is dropped. No export takes a duration, a frequency or a count.

- [ ] **Step 5: Run the test, then the gates.** Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/feel-audio.ts src/lib/feel-audio.test.ts tests/helpers/fake-audio.ts
git commit -m "feat(feel): add the synthesised voices and the level bed"
```

---

### Task 3: `feel.ts`, its copy, and the rules test

**Files:**
- Create: `src/lib/feel.ts`, `src/lib/feel-copy.ts`
- Test: `src/lib/feel.test.ts`, `src/lib/feel-rules.test.ts`

**Interfaces:**
- Consumes: `voices`, `Voice` from Task 2 (through `import("./feel-audio")` only; the type is a type-only import).
- Produces: everything under `feel.ts` and `feel-copy.ts` in the contracts.

**The cue table, complete** (§6.2 and §7; a cue is the moment's name, since one sound answers gestures with different patterns):

| Cue | Voice | Vibration (ms), only with a trusted `e` |
|---|---|---|
| `tick` | `tick` | 10 |
| `step` | `step` | none |
| `thud` | `thud` | 28 |
| `whoosh` | `whoosh` | none |
| `clack` | `clack` | 12, 50, 12 |
| `sniped` | `clack` | 30, 40, 30 |
| `claim` | none | 16 |
| `sent` | `chalk` | 18 |
| `ting` | `ting` | none |
| `cheer`, `roar`, `scrape`, `scrape-end`, `murmur`, `murmur-out` | the voice of the same name | none |
| `replay` | none | 10 |

**The gate** (§7):
- Sound: the sound setting is on, a trusted `pointerup` or `keydown` has happened in this document, `document.visibilityState === "visible"`, a context exists and the voices have arrived. Otherwise the cue is dropped, never queued.
- Vibration: the vibration setting is on, `e?.isTrusted === true`, the tab is visible and `navigator.vibrate` is a function. It does not depend on the sound setting.
- The context: created and `resume()`d synchronously inside the capture-phase `pointerup` / `keydown` listener when sound is on, and inside `setFeel({ sound: true }, e)` when `e` is trusted. With sound off none is ever created. `visibilitychange` to hidden suspends it; the next trusted gesture resumes it.
- The voices: `import("./feel-audio")` once, at idle after load when the stored setting is on, and at once when sound is turned on. A failed import clears the cached promise so the next ask retries.
- The one late cue: `setFeel({ sound: true }, e)` plays `tick` when the voices arrive, if that is within 1,000 ms and sound is still on (Problems found 4).
- `setFeel({ sound: false })` calls `feelStop()` and suspends the context. `feelStop()` calls the voices' `stop()`.
- Settings: `localStorage[FEEL_KEY] = { v: 1, sound, haptics }`. Nothing stored, or anything that is not that shape: sound off; vibration on unless `prefers-reduced-motion: reduce`. A stored choice wins. Storage that throws: the same defaults, in memory.
- `feel` never throws and returns `undefined`, never a promise.

- [ ] **Step 1: Write `src/lib/feel.test.ts`.** Each test stubs the globals it needs with `vi.stubGlobal` (`document` with `addEventListener`, `visibilityState` and `documentElement`; `window`; `navigator`; `localStorage`; `matchMedia`; `AudioContext` as a class that counts constructions and `resume` / `suspend` calls), calls `vi.resetModules()`, then `await import("./feel")`. `vi.mock("./feel-audio", ...)` supplies a `voices` that records `play` and `stop`. A helper `gesture()` calls the captured `pointerup` listener with `{ isTrusted: true }`.

```ts
describe("the gate (Enamel §7, §9 row 13)", () => {
  it("makes no context and no sound with the setting off, whatever is tapped");
  it("makes no context before a gesture, even with sound stored on");
  it("makes the context inside the first trusted gesture, synchronously, and resumes it");   // constructions === 1 before the listener returns
  it("ignores an untrusted pointerup or keydown");
  it("drops a cue asked for before the voices arrive, and does not play it when they do");
  it("plays nothing while the tab is hidden, suspends the context, and queues nothing for the return");   // Review Focus 3
  it("turning sound on inside a trusted tap makes the context in that call and plays one tick once the voices arrive");
  it("drops that tick when the voices take longer than 1,000 ms or sound was turned off meanwhile");
  it("turning sound off stops the voices and suspends the context");
  it("uses webkitAudioContext when that is all there is, and stays silent with neither");              // Review Focus 2
  it("retries the voices after a failed import, and feel() does not throw meanwhile");                  // Review Focus 5
  it("returns undefined, never a promise", () => expect(feel("tick")).toBeUndefined());
});
describe("vibration answers the viewer's own gesture only (L2, §9 row 14)", () => {
  it("never vibrates without an event, or with an untrusted one", () => { feel("tick"); feel("tick", { isTrusted: false }); expect(vibrate).not.toHaveBeenCalled(); });
  it("vibrates the cue's own pattern, one call, with a trusted event, sound on or off", () => { feel("clack", T); expect(vibrate.mock.calls).toEqual([[[12, 50, 12]]]); });
  it("does not vibrate for a cue with no pattern, even with a trusted event", () => { for (const c of ["step", "whoosh", "ting", "cheer", "roar", "murmur"] as const) feel(c, T); expect(vibrate).not.toHaveBeenCalled(); });
  it("does not vibrate with the setting off, in a hidden tab, or where navigator.vibrate is missing or throws");
  it("defaults vibration off under reduced motion with nothing stored, and on otherwise; a stored choice wins either way");
});
describe("settings (Enamel §7; Review Focus 1)", () => {
  it("persists { v: 1, sound, haptics } and reads it back in a fresh module");
  it.each(["{", '{"v":2,"sound":true}', '"on"', "null", '{"v":1,"sound":"yes"}'])("falls back to the defaults for %s", ...);
  it("works in memory when storage throws on read and on write, and a toggle still notifies subscribers");
  it("returns the same snapshot object until a change, and tells subscribers once per change");
  it("FEEL_SERVER is sound off, vibration off");
});
```

- [ ] **Step 2: Write `src/lib/feel-rules.test.ts`** (it reads source with `readFileSync`, as `copy-audit.test.ts` does: every `.ts` and `.tsx` under `src`, test files excluded)

```ts
it("keeps the audio and vibration APIs in feel.ts and feel-audio.ts (§9 row 12)", () => {
  const where = (re: RegExp) => sources.filter((s) => re.test(s.text)).map((s) => s.path).sort();
  for (const re of [/\bAudioContext\b/, /\bnew Audio\b/, /navigator\.vibrate/, /\.vibrate\(/])
    expect(where(re).filter((p) => !/^src\/lib\/feel(-audio)?\.ts$/.test(p)), String(re)).toEqual([]);
  expect(where(/speechSynthesis/)).toEqual([]);
});
it("the cue table is data: a voice name and a vibration pattern, nothing to call and nothing to scale (§9 row 9)", () => {
  expect(feel.length).toBeLessThanOrEqual(2);
  for (const [cue, row] of Object.entries(CUES)) {
    expect(row.length, cue).toBeLessThanOrEqual(2);
    expect(typeof row[0], cue).toBe("string");
    for (const ms of [row[1] ?? []].flat()) { expect(typeof ms).toBe("number"); expect(ms).toBeGreaterThanOrEqual(10); }
  }
});
it("holds one thud: one cue plays it, at one vibration, and there is no larger one (§9 row 4)", () => {
  expect(Object.entries(CUES).filter(([, r]) => r[0] === "thud").map(([c]) => c)).toEqual(["thud"]);
  expect(CUES.thud[1]).toBe(28);
  expect(Object.keys(CUES).filter((c) => /thud|boom|big|top|win/i.test(c))).toEqual(["thud"]);
});
it("is the spec's table, cue for cue", () => expect(CUES).toEqual({ tick: ["tick", 10], step: ["step"], thud: ["thud", 28], whoosh: ["whoosh"], clack: ["clack", [12, 50, 12]], sniped: ["clack", [30, 40, 30]], claim: ["", 16], sent: ["chalk", 18], ting: ["ting"], cheer: ["cheer"], roar: ["roar"], scrape: ["scrape"], "scrape-end": ["scrape-end"], murmur: ["murmur"], "murmur-out": ["murmur-out"], replay: ["", 10] }));
it("passes feel a second argument only as `e` or `tap.current`, and the stored tap only on the two pages that answer one (§9 row 14)", () => {
  const calls = sources.flatMap((s) => [...s.text.matchAll(/(?<!function )\bfeel\(\s*[^,()]+,\s*([^)]+?)\s*\)/g)].map((m) => ({ path: s.path, arg: m[1] })));
  for (const c of calls) expect(["e", "tap.current"], `${c.path}: ${c.arg}`).toContain(c.arg);
  expect([...new Set(calls.filter((c) => c.arg === "tap.current").map((c) => c.path))].sort()).toEqual([]); // Tasks 10 and 15 add their file here
});
it("never awaits feel and never reads its result", () => expect(sources.filter((s) => /await\s+feel\(|=\s*feel\(|feel\([^)]*\)\s*\.then/.test(s.text)).map((s) => s.path)).toEqual([]));
it("keeps the lazy markers out of every first-load file", () => {
  const home: Record<string, RegExp> = { "data-feel-audio": /feel-audio\.ts$/, "data-fx-layer": /fx\/fx-layer\.ts$/, "data-confetti-root": /fx\/confetti\.ts$/, "data-feel-sheet": /shell\/feel-sheet\.tsx$/ };
  for (const [marker, file] of Object.entries(home)) expect(sources.filter((s) => s.text.includes(marker) && !file.test(s.path)).map((s) => s.path), marker).toEqual([]);
});
it("feel.ts reaches feel-audio only through import()", () => {
  const src = readFileSync("src/lib/feel.ts", "utf8");
  expect(src).toMatch(/import\("\.\/feel-audio"\)/);
  expect(src).not.toMatch(/^import (?!type)[^;]*feel-audio/m);
});
```

- [ ] **Step 3: Run both.** Expected: FAIL (module missing).

- [ ] **Step 4: Implement `feel-copy.ts`** exactly as the contract gives it, then **`feel.ts`** to the gate above. `CUES` is the tuple table as pinned. The listeners are attached once, at module load, when `document` exists. Keep the module small: no class, no options object, no exported helper beyond the contract.

- [ ] **Step 5: Run both tests, then the gates.** Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/feel.ts src/lib/feel-copy.ts src/lib/feel.test.ts src/lib/feel-rules.test.ts
git commit -m "feat(feel): add feel(), its gate, the settings and the rules that fence it"
```

---

### Task 4: The speaker button, the three icons, the allowance, and budget checkpoint 1

**Files:**
- Create: `src/components/shell/sound-button.tsx`
- Modify: `src/components/shell/app-header.tsx`, `src/components/grid/flight-sprite.tsx`, `src/app/globals.css`, `src/app/dev/components/page.tsx`, `scripts/measure-first-load.mjs:10`, `scripts/first-load-base.json`, `package.json` (`budget`)
- Test: `src/components/grid/render.test.ts` (additions), `tests/scripts/measure-first-load.test.ts:121,126`

**Interfaces:**
- Consumes: `feelSettings`, `setFeel`, `onFeel`, `FEEL_SERVER` (Task 3); `SOUND_LABEL`, `soundSaid`.
- Produces: `useFeel()`; `SoundButton`; symbols `#icon-sound`, `#icon-sound-off`, `#icon-vibration`.

- [ ] **Step 1: Write the failing tests.** In `render.test.ts`:

```ts
describe("the speaker button and its icons (Enamel §5.5, §7)", () => {
  it("draws three icon symbols in a 24 px box, in the current colour", () => {
    const h = html(createElement(FlightSprite));
    for (const id of ["icon-sound", "icon-sound-off", "icon-vibration"]) expect(h).toMatch(new RegExp(`<symbol id="${id}" viewBox="0 0 24 24">`));
    expect(h).toContain('id="dart"');
  });
  it("renders off on the server: a 44 px toggle named Sound, the slashed shape, no word of state in its name", () => {
    const h = html(createElement(SoundButton));
    expect(h).toContain('data-testid="sound-toggle"');
    expect(h).toContain('aria-pressed="false"');
    expect(h).toContain('aria-label="Sound"');
    expect(h).toContain('href="#icon-sound-off"');
    expect(h).toMatch(/class="[^"]*\bsize-11\b/);
  });
  it("sits in the header on every route, before the account link or Sign in", () => {
    for (const viewer of [null, { handle: "liz", displayName: null, role: "member" as const }]) {
      const h = html(createElement(AppHeader, { viewer }));
      expect(h.indexOf('data-testid="sound-toggle"')).toBeGreaterThan(h.indexOf(">Breaks<"));
      expect(h.indexOf('data-testid="sound-toggle"')).toBeLessThan(h.search(/data-testid="account-link"|Sign in/));
    }
  });
});
```

In `tests/scripts/measure-first-load.test.ts`, lines 121 and 126: `allowanceJs: 4036` becomes `allowanceJs: 6144`.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Add the three symbols to `FlightSprite`.** `icon-sound` and `icon-sound-off` are the mockup's `#i-sound` and `#i-sound-off` (mockup lines 359 and 360), path for path. `icon-vibration` has no approved drawing (Problems found 12): draw a phone silhouette (a filled rounded rectangle, 8 × 14, centred) with one arc each side, 1.25 px keyline, `currentColor`, and show all three on `/dev/components` for the owner.

- [ ] **Step 4: Implement `sound-button.tsx`** (`"use client"`). `useFeel` is `useSyncExternalStore(onFeel, feelSettings, () => FEEL_SERVER)`. `SoundButton`: a `<button type="button">`, `size-11`, `aria-pressed`, `aria-label={SOUND_LABEL}`, `onClick={(e) => setFeel({ sound: !sound }, e)}`, the icon by `<use href>`, and a polite `sr-only` status that says `soundSaid(on)` after a change and nothing on first render. It calls `setFeel` only; the confirming tick is `setFeel`'s.

- [ ] **Step 5: Place it in `AppHeader`**: inside the `ml-auto` wrapper, which becomes `ml-auto flex items-center gap-1`, before the account link or `SignInLink`. In `globals.css`, beside the other felt header rules: `html:has([data-felt]) .app-header button { color: var(--board-text); }`.

- [ ] **Step 6: Raise the allowance and add the flags.** `scripts/measure-first-load.mjs` line 10: `const ALLOWANCE_JS = 6144;`. `scripts/first-load-base.json`: `"allowanceJs": 6144` (this file is what `--check` reads; `js`, `css`, `commit` and `allowanceCss` do not change). `package.json`:

```json
"budget": "node scripts/measure-first-load.mjs --check --forbid data-photo-viewer-root --forbid data-feel-audio --forbid data-confetti-root --forbid data-fx-layer --forbid data-feel-sheet",
```

- [ ] **Step 7: Run the tests and the gates.** Expected: PASS.

- [ ] **Step 8: Budget checkpoint 1**

Run: `pnpm build && pnpm budget`
Expected: no forbidden marker; `first-load js` at or under **208,300 B** (206,703 plus 1,600: `feel.ts` 1,200, the button and `useFeel` 300, slack 100). Write the number in the commit body. Then confirm the voices are their own chunk: `grep -l "data-feel-audio" .next/static/chunks/*.js` prints exactly one file, and that file is not in `pnpm budget`'s list.

If over 208,300, in this order: (a) inline `feelSettings`' parse into one expression and drop any validation beyond the three field checks; (b) move the button's live region text behind `aria-pressed` alone (drop the status span and `soundSaid` from first load; the sheet still announces); (c) drop the idle preload of the voices (they load on the first gesture with sound on); (d) stop and report the number: the 2,400 B cap then needs the owner.

- [ ] **Step 9: Commit**

```bash
git add src/components/shell src/components/grid/flight-sprite.tsx src/components/grid/render.test.ts src/app/globals.css src/app/dev/components/page.tsx scripts package.json tests/scripts/measure-first-load.test.ts
git commit -m "feat(shell): add the header speaker button and raise the first-load allowance to 6,144 B"
```

---

### Task 5: The footer link and the lazy settings sheet

**Files:**
- Create: `src/components/shell/feel-link.tsx`, `src/components/shell/feel-sheet.tsx`
- Modify: `src/components/shell/footer.tsx`, `src/app/globals.css` (the switch)
- Test: `src/components/grid/render.test.ts` (additions)

**Interfaces:**
- Consumes: `useFeel`, `setFeel`, `feel`; `Sheet`; the copy of Task 3.
- Produces: `FeelLink()`; default export `FeelSheet({ open, onClose }: { open: boolean; onClose: () => void })`.

- [ ] **Step 1: Write the failing tests**

```ts
describe("the Sound and vibration sheet (Enamel §7)", () => {
  it("is linked from the footer of every page, as a 44 px button, and renders no sheet until asked", () => {
    const h = html(createElement(Footer));
    expect(h).toMatch(/<button[^>]*data-testid="feel-link"[^>]*>Sound and vibration<\/button>/);
    expect(h).toMatch(/data-testid="feel-link"[^>]*class="[^"]*\bmin-h-11\b/);
    expect(h).not.toContain("<dialog");
  });
  it("holds two 44 px switches with their notes; the sound switch follows the setting", () => {
    const h = html(createElement(FeelSheet, { open: true, onClose: () => {} }));
    expect(h).toMatch(/<button[^>]*role="switch"[^>]*aria-checked="false"[^>]*data-testid="feel-sound"/);
    expect(h).toContain("Thuds, chalk and the crowd. Off until you turn it on.");
    expect(h).toContain("data-feel-sheet");
  });
  it("shows no vibration switch where the browser cannot vibrate (the server, iOS)", () => {
    expect(html(createElement(FeelSheet, { open: true, onClose: () => {} }))).not.toContain('data-testid="feel-haptics"');
  });
});
```

(Attribute order in the regexes follows the JSX; write the JSX to match or loosen the regex with lookaheads.)

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement `feel-sheet.tsx`** (`"use client"`, default export). The shipped `Sheet`, title `FEEL_TITLE`; a body `<div data-feel-sheet>` (this chunk's marker); two rows, each a label, a note and a `<button type="button" role="switch" aria-checked aria-label>` 44 px high. Sound: `onClick={(e) => setFeel({ sound: !sound }, e)}`. Vibration, rendered only when `typeof navigator !== "undefined" && typeof navigator.vibrate === "function"` (read through `useSyncExternalStore` with a server snapshot of `false`, so hydration matches): `onClick={(e) => { setFeel({ haptics: !haptics }); feel("tick", e); }}`, so turning it on is felt at once. One polite status says `soundSaid` or `vibrationSaid` after a change. The switch is drawn in `globals.css` (`.switch`: a 44 × 28 px track, a knob, `[aria-checked="true"]` moves the knob with `translate`; ink on paper, state also shown by the knob's position, never colour alone).

- [ ] **Step 4: Implement `feel-link.tsx`** (`"use client"`): `const FeelSheet = dynamic(() => import("./feel-sheet"), { ssr: false })`; a button with the footer's link classes, `data-testid="feel-link"`; state `opened` (ever opened) and `open`; the sheet is rendered only once `opened`. Warm the chunk on `pointerenter`, `focus` and `touchstart`, as `ViewerButton` does. A failed load leaves the link usable.

- [ ] **Step 5: Add `<li><FeelLink /></li>` to `Footer`**, after "How draws work".

- [ ] **Step 6: Run the tests and the gates.** Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/components/shell src/components/grid/render.test.ts src/app/globals.css
git commit -m "feat(shell): add the lazy Sound and vibration sheet and its footer link"
```

---

### Task 6: Copy audit additions, the e2e stub, and the Batch 1 gate

**Files:**
- Modify: `src/lib/copy-audit.test.ts`
- Create: `e2e/feel-helpers.ts`, `e2e/feel.spec.ts`

**Interfaces:**
- Produces: `stubFeel(page)`, `feelLog(page)` in `e2e/feel-helpers.ts`:

```ts
export type FeelLog = { contexts: number; inTap: boolean[]; starts: number; vibrate: (number | number[])[]; fx: Record<string, number> };
/** Before any page script: counts AudioContext constructions (and whether each ran inside a tap's task), source starts, vibrate calls and fx pieces. */
export async function stubFeel(page: Page): Promise<void>;
export const feelLog: (page: Page) => Promise<FeelLog>;
export const resetFeelLog: (page: Page) => Promise<void>;
```

The stub is one `addInitScript`: `window.AudioContext` becomes a subclass of the real one whose constructor bumps `contexts` and pushes the tap flag; `AudioScheduledSourceNode.prototype.start` is wrapped to bump `starts`; `navigator.vibrate` is redefined to push its argument and return `true`; capture-phase `pointerup`, `keydown` and `click` listeners set the tap flag and clear it in a `setTimeout(0)`; a `MutationObserver` on `document` bumps `fx[kind]` for every added element carrying `data-fx`.

- [ ] **Step 1: Add the rules to `copy-audit.test.ts`.** Additions only. In `RE`:

```ts
chance: /\b(spin(?:s|ning)?|wheels?|reels?|roulette|slot machines?|scratch[- ]?offs?|scratch cards?|near[- ]miss(?:es)?|so close|loot|myster(?:y|ies|ious)|unbox(?:es|ed|ing)?|pack openings?|casinos?|gambl(?:e|es|ed|ing|er|ers)|wagers?|stakes?|chances?|rare|legendary|epic)\b/i,
arcade: /\b(xp|combos?|multipliers?|leaderboards?|league tables?|troph(?:y|ies))\b/i,
urgency: /\b(ends in|days? left|last chance|hurry|don't miss)\b/i,
```

Outside `RE` (the photo tests loop over `RE` with sentences that name the top spot, lines 286 to 297):

```ts
const RE_FEEL = { spendReward: /\b(more lines|lines bought|spend|spent|buy|bought|wins?|won|winner|prize|top spot)\b|[$£€]\s?\d|\b\d+\s?(?:dollars?|cents?|usd)\b/i };
const REWARD_COPY = /(progress|feel)-copy\.ts$/;
```

New tests in the Mosaic `describe`:

```ts
it("never borrows a word from a game of chance (Enamel §9 row 24)", () => expect(copyHits(RE.chance)).toEqual([]));
it("has no arcade words and no urgency (Enamel §9 row 25)", () => { expect(copyHits(RE.arcade)).toEqual([]); expect(copyHits(RE.urgency)).toEqual([]); });
it("never names spending or winning in the feel and progress copy (Enamel §9 row 26)", () => {
  const reward = segments.filter((g) => REWARD_COPY.test(g.path));
  expect(reward.some((g) => g.path === "src/lib/feel-copy.ts")).toBe(true);
  expect(copyHits(RE_FEEL.spendReward, reward)).toEqual([]);
});
it("lists feel-copy.ts and progress-copy.ts as copy modules (Enamel §9 row 27)", () => {
  expect(COPY_MODULE.test("src/lib/feel-copy.ts")).toBe(true);
  expect(COPY_MODULE.test("src/domain/progress/progress-copy.ts")).toBe(true);
  expect(REWARD_COPY.test("src/lib/feel-copy.ts") && REWARD_COPY.test("src/domain/progress/progress-copy.ts")).toBe(true);
});
```

In "catches a banned sentence and lets its near-miss through", add to `cases`:

```ts
["chance", ["Spin the wheel", "A rare colour", "Your chance", "So close", "Mystery box", "Unbox it", "Epic", "Scratch-off", "Near miss", "Pack opening", "High stakes"], ["Spindle", "Wheelhouse", "Rarely", "Chancellor", "A mistake", "Reeling it in"]],
["arcade", ["Earn XP", "Combo", "A 2x multiplier", "Leaderboard", "League table", "A trophy"], ["Expect it", "Combine them", "The league night"]],
["urgency", ["Ends in 2 hours", "3 days left", "Last chance", "Hurry", "Don't miss it"], ["Sends in a minute", "Pay within 24 hours.", "Left to right", "Days ago"]],
```

and, after the loop, the same two-sided check for `RE_FEEL.spendReward`: bad `["Buy more lines", "You spent $40", "3 wins", "Top spot", "The winner", "Costs 5 dollars"]`, near-miss `["Sound on.", "Turn sound off", "Vibration off.", "A short buzz when you tap.", "Window", "Buyer", "Wonder"]`. Add `"src/lib/feel-copy.ts"` to the `known` list of the COPY_MODULE test. A scan run while writing this plan found no hit for the three new `RE` rules in today's copy; a hit that appears is rewritten, not allow-listed.

- [ ] **Step 2: Run it.** `pnpm exec vitest run src/lib/copy-audit.test.ts`. Expected: PASS (the rules are additions and today's copy is clean); a FAIL names copy to rewrite.

- [ ] **Step 3: Write `e2e/feel-helpers.ts`** to the interface above, and the first block of `e2e/feel.spec.ts`:

```ts
test("sound is off until asked for, and a hard load makes no AudioContext (L1, §9 row 13)", ...);
//  stubFeel; goto a result page (ranBreak from helpers) signed out; expect contexts 0. Tap the board, tap Skip or Replay: still 0.
test("the speaker button turns sound on inside the tap, for good, on every route", ...);
//  on "/", "/breaks", a break and its result: the toggle is visible and 44 px. Click it: aria-pressed true, contexts 1, inTap [true],
//  html[data-feel-audio] attaches, starts >= 1 (the confirming tick), the status reads "Sound on.". Reload: still pressed, contexts 0 until the next tap, then 1.
test("both switches are reachable signed out and persist (L1, L2)", ...);
//  footer link → sheet; feel-sound and feel-haptics are role=switch, 44 px high; toggle vibration off; reload; reopen: still off;
//  localStorage["breaks.feel"] parses to { v: 1, sound: false, haptics: false }. axeViolations(page, "settings sheet") is [].
test("with reduced motion set and nothing stored, no gesture vibrates (§9 row 14)", ...);
//  emulateMedia reducedMotion; open the sheet: feel-haptics aria-checked false; click it on then off; with it off, tap anything that buzzes: vibrate [].
test("the settings sheet's code is not on the page until the link is tapped", ...);
//  no [data-feel-sheet] in the DOM and no request for its chunk before the first pointerenter on the link.
```

- [ ] **Step 4: Batch 1 gate**

Run: `source ~/.nvm/nvm.sh && nvm use 24 && pnpm lint && pnpm exec tsc --noEmit && pnpm test && pnpm build && pnpm budget`
Expected: green; `first-load js` at or under **208,500 B** (checkpoint 1 plus the footer link); `grep -l "data-feel-sheet" .next/static/chunks/*.js` prints one file that is not in the budget's list.
Then, with port 3000 free: `pnpm exec playwright test e2e/feel.spec.ts e2e/layout.spec.ts e2e/pages.spec.ts`
Expected: green. `layout.spec.ts` and `pages.spec.ts` pass untouched (the header gained a button; every axe run must still be clean).

- [ ] **Step 5: Commit**

```bash
git add src/lib/copy-audit.test.ts e2e/feel-helpers.ts e2e/feel.spec.ts
git commit -m "test(feel): widen the copy audit and pin the sound and vibration gate end to end"
```

---

# Batch 2: the fx layer and the claim (Tasks 7 to 10)

Ends with select, refused tap, the claim dart, the unstaged random claim and sniped all answering on the break page.

### Task 7: The fx layer, the confetti and their loader

**Files:**
- Create: `src/components/fx/fx-layer.ts`, `src/components/fx/confetti.ts`, `src/components/fx/use-fx.ts`
- Modify: `src/app/globals.css`
- Test: `src/components/fx/fx-layer.test.ts`, `src/components/fx/confetti.test.ts`

**Interfaces:**
- Produces: the three `fx` contracts above. Nothing calls them until Task 8.

Behaviour the tests cannot see in a node environment, so it is fixed here:
- **The layer:** one `<div class="fx-layer" aria-hidden="true" data-fx-layer>` appended to `document.body` on first use and reused: `position: fixed; inset: 0; z-index: 40; pointer-events: none; overflow: hidden`. Pieces are its children, `position: absolute; left: 0; top: 0`. `unmount()` removes it.
- **`flyDart`:** an `<svg viewBox="0 0 24 24" width="28" height="28" data-fx="dart">` holding `<use href="#dart">`, `color` the colour given, `--dart-key: var(--board-cream)`, rotated by `dartTurn(from, to)` so it points along its path; `animate()` on `transform` from `from` to the centre of `to` over `MOTION.fly` with `EASE.in`; removed when finished. A second dart removes the first.
- **`flyCheck`:** a 28 px cream disc with an ink check (mockup line 803), `data-fx="check"`, from the centre of `from` to the centre of `to`, `MOTION.fly`, `EASE.in`; one at a time.
- **`ring`:** `<i class="fx-ring" data-fx="ring">` centred on `at`; the `ring` keyframe moves it; removed on `animationend`; one at a time.
- **`shake`:** `el.animate([{ translate: "2px 0", offset: 0.25 }, { translate: "-2px 0", offset: 0.75 }, { translate: "0 0" }], MOTION.shake)`.
- **`celebrate`:** `import("./confetti")`, then `startConfetti(frame, pieces, ms)`; a second call stops the first. **`warm`:** the same import, result unused. **`clear`:** removes every piece and stops the confetti.
- **Every function is a no-op under `prefersReducedMotion()`** and when `document` is missing; none throws; endpoints are read once, with `getBoundingClientRect`.
- **`startConfetti`:** one `<canvas data-confetti-root aria-hidden="true">`, `position: fixed; inset: 0; pointer-events: none; z-index: 41`, appended to `document.body`; device pixel ratio capped at 2; colours read once from the frame, `getComputedStyle(frame).getPropertyValue` of `--kit-dark`, `--kit-light` and `--board-cream`; pieces from `confettiPieces(frame.getBoundingClientRect(), pieceCount(pieces, navigator.hardwareConcurrency), Math.random)`; physics as the mockup (lines 718 to 726); the last 350 ms fade; the canvas removes itself at `ms`; the returned function removes it at once.
- **`useFx`:** on mount, at idle (`requestIdleCallback`, or `setTimeout(…, 1)` where it is missing), `import("./fx-layer")`; `now()` gives the module or null; `ready()` gives the promise, resolving null on failure (a later `ready()` retries). On unmount it calls `clear()` and `unmount()`.

- [ ] **Step 1: Write `confetti.test.ts`**

```ts
const rect = { left: 12, top: 180, width: 365 };
const seq = () => { let i = 0; return () => ((i++ * 0.6180339887) % 1); };

it("takes the board, a piece count and a duration: three arguments, none of them a cell, a place or a person (§9 row 5)", () => {
  expect(startConfetti.length).toBe(3); expect(confettiPieces.length).toBe(3);
});
it("names the kit and cream, and no cell, place, holder, flight or win", () => {
  const src = readFileSync(fileURLToPath(new URL("./confetti.ts", import.meta.url)), "utf8");
  for (const v of ["--kit-dark", "--kit-light", "--board-cream"]) expect(src).toContain(v);
  expect(src).not.toMatch(/data-cell|data-won|\bplace\b|\bholder\b|\bflight\b|\bmine\b|\bwinner\b|#[0-9A-Fa-f]{6}/);
  expect(src).toContain("data-confetti-root");
});
it("starts every piece on the board's top edge, across its whole width, never centred on a spot (K10)", () => {
  const ps = confettiPieces(rect, 90, seq());
  expect(ps).toHaveLength(90);
  for (const p of ps) { expect(p.x).toBeGreaterThanOrEqual(12); expect(p.x).toBeLessThanOrEqual(377); expect(p.y).toBeLessThanOrEqual(180); }
  const thirds = [0, 1, 2].map((k) => ps.filter((p) => Math.floor(((p.x - 12) / 365) * 3) === k).length);
  for (const n of thirds) expect(n).toBeGreaterThanOrEqual(20);
});
it("uses three colours only, in turn", () => expect(new Set(confettiPieces(rect, 40, seq()).map((p) => p.c))).toEqual(new Set([0, 1, 2])));
it("halves the count on four cores or fewer, and only there", () => {
  expect(pieceCount(90, 8)).toBe(90); expect(pieceCount(90, 4)).toBe(45); expect(pieceCount(40, 2)).toBe(20); expect(pieceCount(90, undefined)).toBe(90);
});
it("is the same for the same rectangle and the same random source", () => expect(confettiPieces(rect, 40, seq())).toEqual(confettiPieces(rect, 40, seq())));
```

- [ ] **Step 2: Write `fx-layer.test.ts`**

```ts
it("points the dart along its path: up is 0, right is 90, down-left is 225", () => {
  expect(dartTurn({ x: 0, y: 10 }, { x: 0, y: 0 })).toBeCloseTo(0);
  expect(dartTurn({ x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(90);
  expect((dartTurn({ x: 10, y: 0 }, { x: 0, y: 10 }) + 360) % 360).toBeCloseTo(225);
});
it("finds a centre", () => expect(centreOf({ left: 10, top: 20, width: 44, height: 44 })).toEqual({ x: 32, y: 42 }));
it("does nothing and throws nothing without a document (the server, a test)", () => {
  for (const f of [() => flyDart({ x: 0, y: 0 }, {} as Element, "#000"), () => flyCheck({} as Element, {} as Element), () => ring({} as Element), () => shake({} as Element), () => celebrate({} as Element, 40, 1200), warm, clear, unmount]) expect(f).not.toThrow();
});
it("carries its lazy marker and reaches the confetti only through import()", () => {
  const src = readFileSync(fileURLToPath(new URL("./fx-layer.ts", import.meta.url)), "utf8");
  expect(src).toContain("data-fx-layer");
  expect(src).toMatch(/import\("\.\/confetti"\)/);
  expect(src).not.toMatch(/^import (?!type)[^;]*confetti/m);
});
it("the loader reaches the layer only through import(), and names no marker", () => {
  const src = readFileSync(fileURLToPath(new URL("./use-fx.ts", import.meta.url)), "utf8");
  expect(src).toMatch(/import\("\.\/fx-layer"\)/);
  expect(src).not.toMatch(/data-fx-layer|data-confetti-root/);
});
```

- [ ] **Step 3: Run both.** Expected: FAIL.

- [ ] **Step 4: Implement the three files** as fixed above. `globals.css` gains, beside the keyframes: `.fx-layer > * { position: absolute; left: 0; top: 0; will-change: transform; }` and `.fx-ring { width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; border: 2.5px solid var(--board-cream); animation: ring var(--dur-ring) var(--ease-out) both; }`.

- [ ] **Step 5: Run the tests and the gates.** Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/components/fx src/app/globals.css
git commit -m "feat(fx): add the lazy fx layer, the confetti canvas and their idle loader"
```

---

### Task 8: Select and the refused tap

**Files:**
- Modify: `src/components/grid/cell.tsx`, `src/components/grid/grid.tsx`, `src/components/stepper.tsx`, `src/components/break/claim-bar.tsx`, `src/components/break/break-interactive.tsx`, `src/app/globals.css`
- Test: `src/components/grid/render.test.ts` (additions)

**Interfaces:**
- Consumes: `feel`; `useFx` (Task 7).
- Produces: `Cell` `onPress?: (n: number, e: React.MouseEvent<HTMLButtonElement>) => void` and `pop?: boolean`; `Grid` `popped?: number | null` and the same `onPress`; `Stepper` `onTap?: (e: React.MouseEvent<HTMLButtonElement>) => void`.

Rules (§6.2 rows 1 and 2; P5):
- **Every tap that changes the selection** (on or off) calls `feel("tick", e)` once. Each press of the stepper's minus or plus calls `feel("tick", e)` once. Typing in the stepper's input makes no cue.
- **The brackets pop** (`--pop: 1.15`, `--dur-pop`, `--ease-over`) only on the cell the viewer just selected by a tap: `popped` is that cell's number, cleared when the tap deselects.
- **A refused tap** is a tap that asked for a line and could not have it: the allowance block (`toggleSelection` returns `blocked`), and a tap on a line someone else holds (taken, sent or paid, not the viewer's) while `canPick`. It calls `feel("clack", e)` and `fx.now()?.shake(e.currentTarget)`. The shipped note or popover and its announcement are unchanged. A tap on the viewer's own line, a bonus or reserved line, or any line on a board that cannot be picked from, is not refused: it keeps the shipped popover and makes no cue.

- [ ] **Step 1: Write the failing tests**

```ts
describe("select (Enamel §6.2)", () => {
  it("marks only the popped cell's brackets, and only when it is selected", () => {
    const cells = [cell(1), cell(2), cell(3)];
    const h = html(createElement(Grid, { cells, lineCount: 3, label: "L", kit: DEFAULT_KIT, onPress: noop, selected: new Set([1, 2]), popped: 2 }));
    expect(buttonOf(h, 2)).toMatch(/class="bc-brackets"[^>]*data-pop="true"/);
    expect(buttonOf(h, 1)).toContain('data-mark="brackets"'); expect(buttonOf(h, 1)).not.toContain("data-pop");
    expect(buttonOf(h, 3)).not.toContain("data-pop");
  });
  it("a selection that was not tapped (restored from ?pick=) never pops", () => {
    const h = html(createElement(Grid, { cells: [cell(1)], lineCount: 1, label: "L", kit: DEFAULT_KIT, onPress: noop, selected: new Set([1]) }));
    expect(h).not.toContain("data-pop");
  });
  it("pops in CSS only where data-pop is set", () => {
    expect(globals).toMatch(/\.bc-brackets\[data-pop\] \{ animation: pop var\(--dur-pop\) var\(--ease-over\); \}/);
    expect(globals).not.toMatch(/\.bc-brackets \{[^}]*animation/);
  });
});
```

(`buttonOf` and `cell` are the helpers `moments-render.test.ts` defines; copy them into `render.test.ts` if it has none.)

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: `Cell` and `Grid`.** `Cell`'s `onClick` becomes `(e) => onPress(cell.number, e)`; the brackets span gains `data-pop={pop || undefined}`. `Grid` passes `pop={c.number === popped}`. `MiniCells` and every other caller compile unchanged (a one-argument handler still fits). CSS: `.bc-brackets[data-pop] { animation: pop var(--dur-pop) var(--ease-over); }`.

- [ ] **Step 4: `Stepper`.** Both buttons call `onTap?.(e)` first in their `onClick`. `ClaimBar` passes `onTap={(e) => feel("tick", e)}`. `/host/new` passes nothing and is unchanged.

- [ ] **Step 5: `BreakInteractive`.** `const fx = useFx();` `const [popped, setPopped] = useState<number | null>(null);` `onPress(n, e)` follows the rules above; `Grid` gets `popped`. No other behaviour of `onPress` changes.

- [ ] **Step 6: Run the tests and the gates.** Expected: PASS, `moments-render.test.ts` untouched.

- [ ] **Step 7: Commit**

```bash
git add src/components/grid src/components/stepper.tsx src/components/break src/app/globals.css
git commit -m "feat(break): answer a tap on a cell with a tick, a pop, or a shake when it is refused"
```

---

### Task 9: The claim: one dart for lines you chose, nothing staged for a random claim

**Files:**
- Modify: `src/components/grid/board-moments.ts`, `src/components/grid/use-board-moments.ts`, `src/components/break/break-interactive.tsx`, `src/components/break/claim-bar.tsx`, `src/components/break/pay-sheet.tsx` (the retry button's event), `src/app/globals.css:275-279`
- Test: `src/components/grid/board-moments.test.ts:99-117` (rewritten block) and additions

**Interfaces:**
- Consumes: `feel`, `useFx`, `MOTION.fly`.
- Produces: `landingTimes`, `paySheetDelay`, `ClaimShow`, `claimShow`, `MomentState.staged` (contracts above). `ClaimBar`'s `onClaim`, `onStep` and `onLast` take the click's event; `PaySheet`'s `onRetry` is `(count: number, e: React.MouseEvent<HTMLButtonElement>) => void`.

Rules (§4 "Claim commits", §6.2 rows 3 and 4, K4, P5):
- **Staged** means the viewer chose the numbers: a selection (`claim-submit`) or "Take the last N" (`claim-rest`). `PendingClaim.numbers !== null`. **Unstaged** is every claim whose numbers the server picks: "Claim N random", "Claim the next N", the pay sheet's retry. `PendingClaim.numbers === null`.
- **At the tap**, staged or not: `feel("claim", e)` is the handler's first statement (16 ms, once, whatever the count).
- **Staged, when the lines land:** one dart from where the claim button was (its centre, read from `e.currentTarget` at the tap and kept in a ref: the button is gone by the time the claim answers) to the lowest-numbered landed cell, in the viewer's colour (`FLIGHT_COLOURS[p.myFlight.colour].face`); `feel("whoosh")` at launch; `feel("thud")` once, at the first landing; cell i sets at `180 + 50 × i` ms with the shipped squash and glint. The shipped 6 px tag drop is removed.
- **Unstaged:** no dart, no `whoosh`; every cell sets in the same frame with the shipped squash and glint and no stagger; `feel("thud")` once, at once.
- **Reduced motion:** as unstaged, with no squash (the shipped reduced-motion rule).
- **The checkout count** drops one per landing when staged and in one step when unstaged.
- **The pay sheet** opens at the last landing or 400 ms, whichever is first, when staged; 200 ms (`MOTION.squash + MOTION.settle`) after an unstaged claim, so the set is seen; at once under reduced motion or with nothing landing.

- [ ] **Step 1: Rewrite the "claim's timing" block of `board-moments.test.ts`** and add the show tests

```ts
describe("the claim's timing (Enamel §4, §6.2)", () => {
  it("sets chosen cells at 180 + 50 × i ms, at most 5: the flight replaces the 160 ms drop", () => {
    expect(landingTimes(3)).toEqual([180, 230, 280]);
    expect(landingTimes(9)).toEqual([180, 230, 280, 330, 380]);
    expect(landingTimes(0)).toEqual([]);
  });
  it("sets a random claim's cells at equal times: no stagger (K4)", () => {
    expect(landingTimes(3, false)).toEqual([0, 0, 0]);
    expect(landingTimes(9, false)).toEqual([0, 0, 0, 0, 0]);
  });
  it("opens the pay sheet at the last landing or at 400 ms; after the set for a random claim; at once under reduced motion", () => {
    expect(paySheetDelay(1, false)).toBe(180);
    expect(paySheetDelay(5, false)).toBe(380);
    expect(paySheetDelay(12, false)).toBe(380);
    expect(paySheetDelay(3, false, false)).toBe(MOTION.squash + MOTION.settle);
    expect(paySheetDelay(0, false)).toBe(0); expect(paySheetDelay(0, false, false)).toBe(0);
    expect(paySheetDelay(4, true)).toBe(0); expect(paySheetDelay(4, true, false)).toBe(0);
    for (let n = 0; n < 60; n++) for (const s of [true, false]) expect(paySheetDelay(n, false, s)).toBeLessThanOrEqual(400);
  });
  it("clears data-moment only after the longest moment has finished", () => {
    expect(longestMoment()).toBe(4 * MOTION.staggerOwn + MOTION.fly + MOTION.glint); // 600: the fifth glint
    expect(MOMENT_CLEAR_MS).toBeGreaterThanOrEqual(longestMoment());
  });
});

describe("the claim's show (Enamel §9 rows 7 and 11)", () => {
  it("one flight for one line or five: the same dart, whoosh and thud, to the lowest-numbered cell (P5)", () => {
    const one = claimShow([7], true, false), five = claimShow([20, 3, 9, 7, 12], true, false);
    expect(one).toEqual({ flights: 1, dartTo: 7, whoosh: true, thuds: 1, landings: [180] });
    expect(five).toEqual({ flights: 1, dartTo: 3, whoosh: true, thuds: 1, landings: [180, 230, 280, 330, 380] });
    expect([one?.flights, one?.whoosh, one?.thuds]).toEqual([five?.flights, five?.whoosh, five?.thuds]);
  });
  it("a random claim starts no flight and no whoosh, sets its cells together and plays one thud (K4)", () => {
    expect(claimShow([3, 7, 9], false, false)).toEqual({ flights: 0, dartTo: null, whoosh: false, thuds: 1, landings: [0, 0, 0] });
    expect(claimShow([4], false, false)).toEqual({ flights: 0, dartTo: null, whoosh: false, thuds: 1, landings: [0] });
  });
  it("under reduced motion nothing travels and one thud still plays", () => {
    expect(claimShow([3, 7], true, true)).toEqual({ flights: 0, dartTo: null, whoosh: false, thuds: 1, landings: [0, 0] });
  });
  it("is nothing when nothing landed", () => expect(claimShow([], true, false)).toBeNull());
  it("a run is staged only when the pending claim named its numbers", () => {
    const before = snap(board(6), { view: "kit" });
    const after = snap(board(6, (c) => (c.number === 2 || c.number === 4 ? { state: "taken", mine: true, holder: "me", flight: BLUE_KITE } : {})));
    expect(stepMoments(fresh(before), after, { numbers: [2, 4] }).staged).toBe(true);
    expect(stepMoments(fresh(before), after, { numbers: null }).staged).toBe(false);
    expect(stepMoments(fresh(before), after, null).staged).toBe(false);
    const run = stepMoments(fresh(before), after, { numbers: [2, 4] });
    expect(stepMoments(run, snap(after.cells, { struck: [9] }), null).staged).toBe(true); // a diff that moves nothing keeps the run
  });
});
```

The file's `fresh()` helper gains `staged: false`. No other existing test in the file changes.

- [ ] **Step 2: Run it.** `pnpm exec vitest run src/components/grid/board-moments.test.ts`. Expected: FAIL on the new values.

- [ ] **Step 3: `board-moments.ts`.** `landingTimes` and `paySheetDelay` to the tests; `longestMoment` reads `MOTION.fly` where it read `MOTION.drop`; `claimShow` sorts its drops; `stepMoments` sets `staged` on a moving diff (`landed.length > 0 && claim?.numbers != null`), keeps it on a diff that moves nothing, and clears it on the view-switch reset. `useBoardMoments` starts at `staged: false` and returns it.

- [ ] **Step 4: The CSS of the drop** (replaces `globals.css` lines 275 to 279)

```css
/* Claim commits (Enamel §4): the cell sets at --land with the shipped squash and glint; the tag and the ring appear
   at that moment. Unstaged by default, so every cell sets in the same frame (K4); a staged run (the viewer chose the
   lines and one dart flies first) spaces them 50 ms apart behind --dur-fly. */
[data-moment="drop"] { --land: 0ms; contain: none; z-index: 1; animation: squash calc(var(--dur-squash) + var(--dur-settle)) linear var(--land) both; }
[data-staged] [data-moment="drop"] { --land: calc(var(--i, 0) * var(--stagger-own) + var(--dur-fly)); }
[data-moment="drop"] > .bc-in > :is(.bc-tag, .bc-ring) { animation: fadein var(--land) step-end both; }
.bc-glint { position: absolute; inset: -1px; border: 1px solid color-mix(in srgb, var(--board-cream) 70%, transparent); pointer-events: none; opacity: 0; animation: glint var(--dur-glint) var(--ease-out) var(--land, 0ms) forwards; }
```

The `land` keyframe stays (the caller banner uses it).

- [ ] **Step 5: `BreakInteractive`.**
  - The grid wrapper (`gridWrap`) gains `data-staged={board.staged || undefined}`.
  - A ref `claimFrom` (`Pt | null`). `onClaim(e)` and `onLast(e)`: `feel("claim", e)` first, then `claimFrom.current = centre of e.currentTarget`, then as shipped. `onStep(e)` and `onRetry(n, e)`: `feel("claim", e)` first, then as shipped.
  - `finish`: `paySheetDelay(r.data.got.length, prefersReducedMotion(), requested.length > 0)`.
  - The landing count: `landingTimes(drops, board.staged)`; unstaged or reduced sets `landing` to 0 at once.
  - In the layout effect keyed on `board.played`: `const show = claimShow(the numbers whose moment is "drop", board.staged, prefersReducedMotion())`. With a show: if `show.dartTo !== null` and `claimFrom.current` and `p.myFlight`, `fx.now()?.flyDart(claimFrom.current, the cell element, the colour)`; if `show.whoosh`, `feel("whoosh")`; `feel("thud")` after `show.landings[0]` ms (at once when 0). The timer is cleared by the effect's cleanup, so no thud outlives the page.
- [ ] **Step 6: `ClaimBar` and `PaySheet`.** `onClaim`, `onStep`, `onLast` are typed `(e: React.MouseEvent<HTMLButtonElement>) => void` and passed straight to `onClick`. The retry button: `onClick={(e) => p.onRetry(retryCount, e)}`. `/me` passes no `onRetry` path that differs (check `my-break-card.tsx`; if it passes one, widen its handler's signature only).

- [ ] **Step 7: Run the tests and the gates.** Expected: PASS; `cell-moments.test.ts` and `moments-render.test.ts` untouched.

- [ ] **Step 8: Commit**

```bash
git add src/components/grid src/components/break src/app/globals.css
git commit -m "feat(break): fly one dart for a chosen claim and stage nothing for a random one"
```

---

### Task 10: Sniped, the claim's e2e, and the Batch 2 gate

**Files:**
- Modify: `src/components/break/break-interactive.tsx`, `src/app/globals.css`, `src/lib/feel-rules.test.ts` (the `tap.current` list)
- Test: `e2e/feel.spec.ts` (additions)

**Interfaces:**
- Consumes: `feel("sniped", …)`; `countMoment`.

Rules (§6.2 "Sniped"; P5):
- **Motion:** the shipped strike, then one shake: `[data-moment="sniped"] { --shake: 2px; animation: shake var(--dur-shake) linear var(--dur-strike) both; }`. The shipped cap of 8 holds.
- **Sound:** one `clack` per run of the board's moments that holds a sniped cell, whatever the count.
- **Vibration:** 30, 40, 30, once, only when the strike is the answer to the viewer's own claim tap. The tap's event is kept in a ref named `tap` (set in `onClaim`, `onStep`, `onLast` and `onRetry`, beside `feel("claim", e)`). A second ref, `answering`, is written in a passive effect to `claimer.pending` after every commit; the layout effect that plays a run reads it before that write, so it still says `true` in the commit where the claim's own refresh lands. The call is `feel("sniped", answering.current ? tap.current : undefined)`, written as two calls so each second argument is `tap.current` or absent. A strike that arrives by the 20 s refresh finds `answering.current === false` and makes sound only.

- [ ] **Step 1: Extend `feel-rules.test.ts`:** the `tap.current` file list becomes `["src/components/break/break-interactive.tsx"]`. Add:

```ts
it("shakes a sniped cell once, after its strike, and no harder than any other shake", () => {
  expect(globals).toMatch(/\[data-moment="sniped"\] \{ --shake: 2px; animation: shake var\(--dur-shake\) linear var\(--dur-strike\) both; \}/);
});
```

- [ ] **Step 2: Run it.** Expected: FAIL.

- [ ] **Step 3: Implement** the CSS rule and the two refs and the call, in the `board.played` layout effect of Task 9.

- [ ] **Step 4: Append to `e2e/feel.spec.ts`** (each test calls `stubFeel` first; sound is turned on through the speaker button and the test waits for `html[data-feel-audio]`; `SOURCES` is imported from `../src/lib/feel-audio`)

```ts
test("each tap on a cell gives one tick: one start and one 10 ms buzz, on and off (P5, §9 row 11)", ...);
//  three taps on open cells then one deselect: starts === 4 × SOURCES.tick, vibrate === [10, 10, 10, 10]; the last selected cell's brackets carried data-pop.
test("a refused tap clacks and shakes; it never ticks", ...);
//  another buyer holds line 2; tap it: vibrate === [[12, 50, 12]], starts === SOURCES.clack, the popover still shows.
test("a claim of 1 chosen line and of 5 gives one dart, the same audio starts and one 16 ms buzz (P5, §9 row 11)", ...);
//  two buyers on two breaks; reset the log after selecting; click claim-submit; wait for pay-sheet.
//  both: fx.dart === 1, vibrate === [16], starts === SOURCES.whoosh + SOURCES.thud. The two logs are deeply equal.
test("Claim N random starts no dart and no whoosh, and plays one thud (K4, §9 row 7)", ...);
//  stepper to 3, click claim-step: fx.dart is undefined, starts === SOURCES.thud, vibrate === [16];
//  the three cells carry data-moment="drop" and the wrapper carries no data-staged; their computed animation-delay values are equal.
test("a sniped line buzzes only as the answer to my own claim (L2)", ...);
//  B selects line 4; A claims line 4; B clicks claim-submit: B's vibrate === [16, [30, 40, 30]].
//  C selects line 5 and waits; A claims line 5; C's clock runs 21 s (the refresh): cell 5 is struck, C's vibrate === [].
test("with sound off a claim starts no audio and still flies its dart", ...);
```

- [ ] **Step 5: Batch 2 gate**

Run: `pnpm lint && pnpm exec tsc --noEmit && pnpm test && pnpm build && pnpm budget`
Expected: green; `first-load js` at or under **209,000 B**; exactly one chunk holds `data-fx-layer` and one holds `data-confetti-root`, neither in the budget's list.
Then: `pnpm exec playwright test e2e/feel.spec.ts e2e/mosaic.spec.ts e2e/layout.spec.ts e2e/journey-1.spec.ts e2e/journey-2.spec.ts`
Expected: green, all but `feel.spec.ts` untouched. `mosaic.spec.ts`'s moment recorder imports `longestMoment()`, so it follows the new 600 ms by itself.

If the budget is over 209,000 here, apply the levers of Task 16 Step 3 now, before Batch 3 adds to it.

- [ ] **Step 6: Commit**

```bash
git add src/components/break/break-interactive.tsx src/app/globals.css src/lib/feel-rules.test.ts e2e/feel.spec.ts
git commit -m "feat(break): shake and clack a sniped line, and buzz only for the viewer's own claim"
```

---

# Batch 3: sent, paid, sheets and the full board (Tasks 11 to 13)

Ends with every break-page row of §6.2 built and the page's own e2e green.

### Task 11: "I've sent it" and the single paid check mark

**Files:**
- Modify: `src/components/grid/board-moments.ts`, `src/components/break/break-interactive.tsx`, `src/components/break/claim-bar.tsx`, `src/components/break/pay-sheet.tsx`, `src/app/b/[id]/page.tsx:141-146`, `src/app/globals.css`
- Test: `src/components/grid/board-moments.test.ts` (additions), `src/components/grid/render.test.ts` (one addition)

**Interfaces:**
- Produces: `PaidShow`, `paidShow` (contract above); `ClaimBar` `onSent: (e: React.MouseEvent<HTMLButtonElement>) => void`; `PaySheet` `onSentTap?: (e: React.MouseEvent<HTMLButtonElement>) => void`.

Rules (§6.2 rows "I've sent it" and "Paid, your lines"; P5):
- **Sent:** `feel("sent", e)` is the first statement of the bar's "I've sent it" handler and of the pay sheet's `pay-sent` handler on the break page (`onSentTap`, called before `markSent`). One `chalk`, one 18 ms buzz, whatever the number of lines. `/me` passes no `onSentTap` and is unchanged. The shipped sent mark and announcement stand; the sheet's slide is Task 12.
- **Paid, by refresh:** when a run holds a `paid` moment on one or more of the viewer's own lines: one check mark flies from the "Hosted by" line (`[data-host-line]`) to the viewer's lowest-numbered such cell (`fx.now()?.flyCheck`); `feel("ting")` once, `MOTION.fly` ms later (at once under reduced motion); that one cell pops 1.08. No vibration: the host did it, not the viewer. Other people's lines turning paid make nothing new.
- **The pop** is CSS: `.board-frame > :nth-child(1 of [data-moment="paid"][data-mine]) { --pop: 1.08; animation: pop var(--dur-pop) var(--ease-over) var(--dur-fly); }` (no fill, so the cell is at rest until the mark arrives). The shipped reduced-motion rule for `[data-moment]` covers it.

- [ ] **Step 1: Write the failing tests**

```ts
describe("lines ticked paid (Enamel §6.2, §9 row 11)", () => {
  const mine = (ns: number[]) => board(12, (c) => (ns.includes(c.number) ? { state: "paid", mine: true, holder: "me", flight: BLUE_KITE } : c.number === 11 ? { state: "paid", holder: "liz", flight: LIME } : {}));
  const paid = (ns: number[]) => new Map<number, CellMoment>(ns.map((n) => [n, "paid"]));
  it("one mark for one line or five: one mark, one pop, one ting, to the lowest-numbered line (P5)", () => {
    expect(paidShow(paid([7]), mine([7]))).toEqual({ marks: 1, pops: 1, tings: 1, markTo: 7 });
    expect(paidShow(paid([9, 3, 7, 12, 5]), mine([3, 5, 7, 9, 12]))).toEqual({ marks: 1, pops: 1, tings: 1, markTo: 3 });
  });
  it("is nothing for other people's lines, for a paid line that did not move, and for any other moment", () => {
    expect(paidShow(paid([11]), mine([7]))).toBeNull();
    expect(paidShow(new Map([[7, "still"]]), mine([7]))).toBeNull();
    expect(paidShow(new Map<number, CellMoment>([[7, "paid-undo"], [3, "sent"]]), mine([3, 7]))).toBeNull();
  });
});
```

In `render.test.ts`: `expect(globals).toMatch(/\.board-frame > :nth-child\(1 of \[data-moment="paid"\]\[data-mine\]\) \{ --pop: 1\.08; animation: pop var\(--dur-pop\) var\(--ease-over\) var\(--dur-fly\); \}/);`

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement `paidShow`**, the CSS rule, and `data-host-line` on both variants of the "Hosted by" element in `page.tsx` (the `Link` at line 141 and the `span` at line 145).

- [ ] **Step 4: `BreakInteractive`.** In the `board.played` layout effect: `const paid = paidShow(board.played, p.cells)`; with one, fly the check (unless reduced or the layer or either element is missing) and time the `ting`, cleaned up with the effect. `ClaimBar`: `onSent={(e) => { feel("sent", e); pay.markSent(); }}`. `PaySheet`: `onSentTap={(e) => feel("sent", e)}`; inside `PaySheet` the `pay-sent` button's `onClick` is `(e) => { p.onSentTap?.(e); markSent(); }`.

- [ ] **Step 5: Run the tests, the gates, then `pnpm build`.** Expected: PASS, and the build accepts `:nth-child(1 of …)`. If the CSS pipeline rejects it, give that one cell `data-pop` through `Grid`'s `popped` path instead and write the rule as `[data-moment="paid"][data-pop]`; change the pin to match.

- [ ] **Step 6: Commit**

```bash
git add src/components/grid src/components/break src/app/b/\[id\]/page.tsx src/app/globals.css
git commit -m "feat(break): answer sent with chalk and a paid tick with one check mark"
```

---

### Task 12: Sheets and toasts rise, Share ticks, and the ledger's Paid tap

**Files:**
- Modify: `src/components/sheet.tsx` (one class), `src/components/toast.tsx` (one class), `src/components/copy-button.tsx`, `src/app/b/[id]/page.tsx:182`, `src/app/b/[id]/result/share-button.tsx`, `src/components/ledger/ledger-row.tsx:89`, `src/app/globals.css`
- Test: `src/lib/feel-rules.test.ts` (additions), `src/components/grid/render.test.ts` (additions)

**Interfaces:**
- Produces: `CopyButton` gains `cue?: Cue`.

Rules:
- **Rise** (§6.2 last row; §4): a `Sheet` and a toast rise 8 px with a fade over `--dur-sheet` `--ease-out` when they appear. The photo viewer is a `<dialog>` too and is not a sheet: the rule keys on a `sheet` class the `Sheet` component adds.
- **The pay sheet slides down** (§6.2 "I've sent it"), and so does every `Sheet`: the mirror of the rise, 8 px and a fade over `--dur-sheet`, by a discrete transition where the browser has one. The dialog is closed at once as today (focus returns, nothing waits); only its last frame lingers, with `pointer-events: none`.
- **Share** (the break page's and the result's): `feel("tick", e)` first in the click. Every other `CopyButton` (the pay sheet's handle) passes no cue.
- **The ledger's Paid tap** (K8, §9 row 15): `feel("tick", e)` is the first statement of the `ledger-paid` button's click handler in `ledger-row.tsx`, which serves both the per-break ledger and `/host`'s waiting sheet; then `p.onPaid()` as shipped. Never awaited; `disabled={p.pending}` and the transition are untouched; no optimistic state.

- [ ] **Step 1: Write the failing tests.** In `feel-rules.test.ts`:

```ts
it("the ledger's Paid tap calls feel('tick', e) first and never waits for it (K8, §9 row 15)", () => {
  const src = readFileSync("src/components/ledger/ledger-row.tsx", "utf8");
  expect(src).toMatch(/<Button onClick=\{\(e\) => \{ feel\("tick", e\); p\.onPaid\(\); \}\} disabled=\{p\.pending\} aria-label=\{markPaidLabel\(r\)\} data-testid="ledger-paid">Paid<\/Button>/);
  expect(src.match(/\bfeel\(/g)).toHaveLength(1);                 // one tick, one buzz, on the Paid button only
  for (const f of ["ledger-sheet.tsx", "waiting-strip.tsx"]) {
    const s = readFileSync(`src/components/ledger/${f}`, "utf8");
    expect(s).not.toMatch(/\bfeel\(|use-fx|confetti/);          // nothing celebratory, no fx, on a host surface
    expect(s).toMatch(/run\(\(\) => paidForBuyer\(/);            // the shipped transition, as shipped
  }
});
it("Share ticks; a copy button with no cue makes none", () => {
  const src = readFileSync("src/components/copy-button.tsx", "utf8");
  expect(src).toMatch(/async function copy\(e: [^)]+\) \{\s*if \(cue\) feel\(cue, e\);/);
});
```

In `render.test.ts`:

```ts
it("gives sheets and toasts their rise through one class each, and leaves the photo viewer alone", () => {
  expect(html(createElement(Sheet, { open: false, onClose: noop, title: "T", children: null }))).toMatch(/<dialog[^>]*class="sheet /);
  expect(html(createElement(Toast, { message: "Copied" }))).toMatch(/class="toast /);
  expect(globals).toMatch(/dialog\.sheet\[open\], \.toast \{ animation: rise var\(--dur-sheet\) var\(--ease-out\); \}/);
  expect(globals).not.toMatch(/(^|[\s,])dialog(\[open\])? \{[^}]*animation/m);
});
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** `Sheet`: `sheet` is the first class of the dialog. `Toast`: `toast` is the first class of the message box. `CopyButton`: `copy(e)` with `if (cue) feel(cue, e);` as its first statement, before the first `await`. The two Share buttons pass `cue="tick"`. `ledger-row.tsx` line 89 as pinned. CSS:

```css
/* Sheets and toasts (Enamel §6.2): rise 8 px with a fade as they appear. */
dialog.sheet[open], .toast { animation: rise var(--dur-sheet) var(--ease-out); }
/* Leaving: the mirror, where the browser can hold a closed dialog's last frame. Closed is closed at once; this is paint only. */
@supports (transition-behavior: allow-discrete) {
  dialog.sheet { transition: translate var(--dur-sheet) var(--ease-out), opacity var(--dur-sheet) var(--ease-out), display var(--dur-sheet) allow-discrete, overlay var(--dur-sheet) allow-discrete; }
  dialog.sheet:not([open]) { translate: 0 8px; opacity: 0; pointer-events: none; }
  dialog.sheet:not([open])::backdrop { opacity: 0; pointer-events: none; }
}
```

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS (`motion-css.test.ts`'s "never transitions a background or a colour" still holds: the list names `translate`, `opacity`, `display` and `overlay`).

- [ ] **Step 5: Commit**

```bash
git add src/components src/app/b src/app/globals.css src/lib/feel-rules.test.ts
git commit -m "feat(ui): rise sheets and toasts, tick Share, and tick the ledger's Paid tap first"
```

---

### Task 13: The board fills, the draw starts, and the Batch 3 gate

**Files:**
- Modify: `src/components/break/break-interactive.tsx:278-315`, `src/app/globals.css`
- Test: `src/components/grid/render.test.ts` (one addition), `e2e/feel.spec.ts` (additions)

**Interfaces:**
- Consumes: `feel("cheer")`, `feel("step")`, `useFx().ready()`, `MOTION.glaze`.

Rules (§6.2 "Board fills", "Draw starts"; L3; K4; K10):
- **Board fills**, once per viewer per break, in the shipped layout effect, when the stored flag says not seen: `feel("cheer")`, whether or not motion is reduced. When the shipped `play` is true as well: the grid wrapper carries `data-celebrate` for `MOTION.glaze` ms (a state flag, cleared by a timer the effect cleans up), which runs the glaze pass once; and `fx.ready().then((f) => f?.celebrate(the board frame, 40, 1200))`, skipped if the component has unmounted. Under reduced motion: the glaze at rest (as phase 1 ships it) and no confetti. No vibration.
- **The glaze pass:** `[data-celebrate] .board-glaze i { animation: glaze var(--dur-glaze) var(--ease-out) both; }`. One element crosses the board once; no cell gains an attribute, a class or an animation. `data-celebrate` is removed after the pass, so switching to List and back never replays it.
- **The draw starts**, in the shipped layout effect, when the status turns to `drawing` while the page is open: `feel("step")`. No vibration.
- **Idle preload:** while the break is `open`, `fx.ready().then((f) => f?.warm())` once after mount, so the confetti chunk is there before the board can fill.
- The host's own break page is a break page: the host sees the same moment. `/host` and the ledger load no fx layer and no confetti (pinned in Task 12).

- [ ] **Step 1: Write the failing test** in `render.test.ts`:

```ts
it("lays the glaze in one pass, only where the page asks for a celebration", () => {
  expect(globals).toMatch(/\[data-celebrate\] \.board-glaze i \{ animation: glaze var\(--dur-glaze\) var\(--ease-out\) both; \}/);
  expect(globals).not.toMatch(/^\.board-glaze i \{[^}]*animation/m);
  expect(keyframes(globals).get("glaze")).toMatch(/from\s*\{\s*translate:/);   // moves the band; no opacity, no cell
});
```

- [ ] **Step 2: Run it.** Expected: FAIL. Then implement the rule and the two effects' additions as fixed above.

- [ ] **Step 3: Append to `e2e/feel.spec.ts`**

```ts
test("the board fills: one glaze pass, one cheer, one canvas, and no cell is touched (L3, K4, §9 row 8)", ...);
//  a 4-line break filled and paid by other buyers; a first-time viewer, sound on from an earlier page of the same document
//  (client navigation from /breaks), opens it. Start a MutationObserver on [data-cell] attributes when [data-celebrate] appears.
//  While it is set: every running animation whose target is inside board-frame is inside .board-glaze; canvas[data-confetti-root] count is 1.
//  After it clears: zero recorded cell mutations; starts === SOURCES.cheer; vibrate === []; the canvas is gone within 1.5 s.
//  Reload: no data-celebrate, no canvas, no audio start (once per viewer).
test("with reduced motion the board fills with the glaze at rest and no canvas", ...);
test("an untouched page never buzzes: the board fills, my lines are ticked paid, the draw starts (L2, §9 row 14)", ...);
//  the viewer claims two lines, then reloads (a fresh document, never touched). Others fill the board; the host ticks the viewer paid
//  and starts the draw; the viewer's clock runs past each 20 s refresh. Throughout: vibrate === [] and contexts === 0.
//  fx.check === 1 for the two lines ticked together (one mark), and the lower-numbered cell is the one that animates `pop`.
test("I've sent it: one chalk and one 18 ms buzz for one line or five", ...);
test("Share ticks once and buzzes 10 ms", ...);
test("the host's Paid tap: one tick, one 10 ms buzz, the row changes when the action answers", ...);
//  host with sound on opens the ledger; click ledger-paid: vibrate === [10], starts === SOURCES.tick, the button is disabled while pending,
//  no [data-fx] piece and no canvas ever appears on /host or in the ledger.
test("a tap on the bar right after a sheet closes still lands (Review Focus)", ...);
//  open the pay sheet, click "I'll pay later", and within the same tick click the bar's owed button: the sheet reopens.
```

- [ ] **Step 4: Batch 3 gate**

Run: `pnpm lint && pnpm exec tsc --noEmit && pnpm test && pnpm test:concurrency && pnpm build && pnpm budget`
Expected: green; `first-load js` at or under **209,103 B**; `css` at or under 18,412 B.
Then: `pnpm exec playwright test e2e/feel.spec.ts e2e/layout.spec.ts e2e/pages.spec.ts e2e/mosaic.spec.ts e2e/journey-1.spec.ts e2e/journey-2.spec.ts e2e/photos.spec.ts e2e/photo-strip.spec.ts`
Expected: green, all but `feel.spec.ts` untouched. A spec that reads a sheet's position in the 200 ms after it opens would now read it mid-rise: if one fails for that reason, report it with the line; do not edit the spec.

- [ ] **Step 5: Commit**

```bash
git add src/components/break/break-interactive.tsx src/app/globals.css src/components/grid/render.test.ts e2e/feel.spec.ts
git commit -m "feat(break): glaze a full board in one pass, with a cheer and confetti"
```

---

# Batch 4: the reveal, and verification (Tasks 14 to 16)

### Task 14: `revealCues(plan)`

**Files:**
- Create: `src/app/b/[id]/result/reveal-cues.ts`
- Test: `src/app/b/[id]/result/reveal-cues.test.ts`

**Interfaces:**
- Consumes: `RevealPlan` (type only), `Cue` (type only).
- Produces: `LANDING`, `GHOSTS`, `CELEBRATION`, `RevealCue`, `revealCues` (contracts above).

**The cues, complete.** `step` is the index of a step in `plan.steps`, or `"end"` for `plan.total`.

| At | Cues |
|---|---|
| `lights-down` | `{ sound: "murmur" }`, `{ fx: "warm" }` |
| the first `chip` | `{ sound: "scrape" }` (one, for the whole read-out) |
| the step that follows the last `chip` | `{ sound: "scrape-end" }` |
| each `beat` | `{ sound: "step" }` |
| each `throw` | `{ sound: "whoosh", fx: "ghosts", cell }` |
| each `land` | `{ sound: "thud", buzz: true, fx: "landing", cell }` |
| each `call` | none |
| `lights-up` | `{ sound: "roar", fx: "celebrate" }` |
| `"end"` | `{ sound: "murmur-out" }` |

A plan with no chips has no `scrape` and no `scrape-end`. The cues are returned in step order, `"end"` last.

- [ ] **Step 1: Write the failing test**

```ts
const order = (n: number) => Array.from({ length: n }, (_, i) => ((i * 7) % n) + 1);
const PLANS = [revealPlan(order(4), [1]), revealPlan(order(4), [1, 2]), revealPlan(order(24), [1, 2, 3]), revealPlan(order(50), [1, 3]), revealPlan(order(2), [1, 2, 3]), revealPlan([], [1])];
const at = (plan: RevealPlan, kind: RevealStep["kind"]) => plan.steps.flatMap((s, i) => (s.kind === kind ? [i] : []));
const bare = ({ step: _s, cell: _c, ...rest }: RevealCue) => rest;

it("takes the plan and nothing else; equal plans give equal cues (K3, §9 row 3)", () => {
  expect(revealCues.length).toBe(1);
  for (const p of PLANS) expect(revealCues(structuredClone(p))).toEqual(revealCues(p));
  const src = readFileSync(fileURLToPath(new URL("./reveal-cues.ts", import.meta.url)), "utf8");
  expect(src).not.toMatch(/\b(viewer|mine|holder|handle|flight|prize|price|cents|award|rank|winner)\b/i);
  expect([...src.matchAll(/^import [^;]*from "([^"]+)"/gm)].map((m) => m[1]).sort()).toEqual(["./reveal-plan", "@/lib/feel"]);
  expect(src.match(/^import (?!type)/gm)).toBeNull();
});
it("a cue carries a step, a sound, a buzz flag, an fx name and a cell: no place, no size, no duration (§9 rows 3 and 4)", () => {
  for (const p of PLANS) for (const c of revealCues(p)) for (const k of Object.keys(c)) expect(["step", "sound", "buzz", "fx", "cell"]).toContain(k);
});
it("every landing is the same cue apart from its cell: one thud, 28 ms, one ring, a 2 px kick, one lamp pulse (§9 row 4)", () => {
  expect(LANDING).toEqual({ ring: 1, kickPx: 2, lampPulses: 1, buzz: 28 });
  expect(CUES.thud[1]).toBe(LANDING.buzz);
  for (const p of PLANS) {
    const cues = revealCues(p);
    const lands = at(p, "land").map((i) => cues.filter((c) => c.step === i));
    for (const l of lands) { expect(l).toHaveLength(1); expect(bare(l[0])).toEqual({ sound: "thud", buzz: true, fx: "landing" }); }
    lands.forEach((l, k) => expect(l[0].cell).toBe(p.steps[at(p, "land")[k]].number));
    const throws = at(p, "throw").map((i) => cues.filter((c) => c.step === i));
    for (const t of throws) { expect(t).toHaveLength(1); expect(bare(t[0])).toEqual({ sound: "whoosh", fx: "ghosts" }); }
    for (const i of at(p, "beat")) expect(cues.filter((c) => c.step === i).map(bare)).toEqual([{ sound: "step" }]);
    expect(cues.filter((c) => c.buzz).every((c) => c.sound === "thud")).toBe(true);
  }
});
it("two ghosts, on the dart's line, at .3 and .15, for every throw", () => expect(GHOSTS).toEqual([{ lagMs: 28, opacity: 0.3 }, { lagMs: 56, opacity: 0.15 }]));
it("one roar and one confetti start per reveal, in one cue, after the final call; a call carries no cue (§9 row 5)", () => {
  expect(CELEBRATION).toEqual({ pieces: 90, ms: 1800 });
  for (const p of PLANS) {
    const cues = revealCues(p);
    const party = cues.filter((c) => c.sound === "roar" || c.fx === "celebrate");
    expect(party).toEqual([{ step: at(p, "lights-up")[0], sound: "roar", fx: "celebrate" }]);
    for (const i of at(p, "call")) { expect(cues.filter((c) => c.step === i)).toEqual([]); expect(i).toBeLessThan(party[0].step as number); }
    expect(cues.filter((c) => c.sound === "cheer")).toEqual([]);
  }
});
it("the bed has one way in and one way out, at lights-down and after the celebration, and nothing between touches it (§9 row 6)", () => {
  for (const p of PLANS) {
    const sounds = revealCues(p).filter((c) => c.sound);
    expect(sounds[0]).toEqual({ step: 0, sound: "murmur" });
    expect(sounds[sounds.length - 1]).toEqual({ step: "end", sound: "murmur-out" });
    expect(sounds.filter((c) => c.sound === "murmur" || c.sound === "murmur-out")).toHaveLength(2);
  }
});
it("one scrape for the read-out, never one per chip (K4, §9 row 8)", () => {
  for (const p of PLANS) {
    const cues = revealCues(p), chips = at(p, "chip");
    const onChips = cues.filter((c) => typeof c.step === "number" && chips.includes(c.step));
    if (chips.length === 0) { expect(cues.filter((c) => c.sound === "scrape" || c.sound === "scrape-end")).toEqual([]); continue; }
    expect(onChips).toEqual([{ step: chips[0], sound: "scrape" }]);
    expect(cues.filter((c) => c.sound === "scrape-end")).toEqual([{ step: chips[chips.length - 1] + 1, sound: "scrape-end" }]);
  }
});
it("preloads the confetti at lights-down, so no landing frame carries a chunk load (§11)", () => {
  for (const p of PLANS) expect(revealCues(p).filter((c) => c.fx === "warm")).toEqual([{ step: 0, fx: "warm" }]);
});
```

- [ ] **Step 2: Run it.** Expected: FAIL (module missing).

- [ ] **Step 3: Implement `reveal-cues.ts`** from the table. Two type-only imports, three constants, one function; it reads `step.kind` and `step.number` and never `step.place`.

- [ ] **Step 4: Run it, then `pnpm exec vitest run "src/app/b/[id]/result"` and the gates.** Expected: PASS; `reveal-plan.test.ts`, `reveal-clock.test.ts` and `dart.test.ts` untouched.

- [ ] **Step 5: Commit**

```bash
git add "src/app/b/[id]/result/reveal-cues.ts" "src/app/b/[id]/result/reveal-cues.test.ts"
git commit -m "feat(result): derive every reveal cue from the plan alone"
```

---

### Task 15: The reveal plays its cues; Replay and the sound plate

**Files:**
- Modify: `src/app/b/[id]/result/reveal.tsx`, `src/app/b/[id]/result/page.tsx`, `src/app/b/[id]/result/share-button.tsx`, `src/app/globals.css:363-365`, `src/lib/feel-rules.test.ts`
- Test: `src/components/grid/render.test.ts` (additions), `e2e/journey-2.spec.ts` (one added block), `e2e/feel.spec.ts` (additions)

**Interfaces:**
- Consumes: `revealCues`, `GHOSTS`, `CELEBRATION` (Task 14); `feel`, `feelStop`, `setFeel`; `useFeel`; `useFx`; `REPLAY`, `soundPlate`, `soundSaid`; `GRID_MAX_W`, `gridTier` from `@/components/grid/layout`.
- Produces: `Reveal` gains `share?: ReactNode`.

Rules (§6.2 reveal rows; K2, K3; §6.3):
- **Cues:** `const cues = useMemo(() => revealCues(plan), [plan])`. In `onStep(x)`, after the shipped work, every cue whose `step` is `plan.steps.indexOf(x)` is carried out; in `onEnd`, the `"end"` cues. Carrying out a cue: `sound` goes to `feel`, with `tap.current` as the second argument only when the cue has `buzz` and `tap.current` is set; `fx: "warm"` is `fx.now()?.warm()`; `"ghosts"` arms the two ghosts for this throw; `"landing"` is `fx.now()?.ring(the cell)` and the kick; `"celebrate"` is `fx.ready().then((f) => f?.celebrate(the board frame, CELEBRATION.pieces, CELEBRATION.ms))`, dropped if this run was stopped meanwhile. No cue reads `p.cells`, `p.handleOf`, `p.view`, a place or anything about the viewer.
- **`tap`:** a ref holding the trusted event of the Replay tap that started this run, or null for the automatic first play. So the landings buzz 28 ms in a Replay and never in the first play.
- **The stage:** the shipped `data-lights` wrapper also carries `data-stage` and `mx-auto w-full ${GRID_MAX_W[gridTier(p.lineCount)]}`, so its box is the board group's box and the lamp pulse sits where the lamp does. The kick: `data-kick=""` set on it at a landing and removed after `MOTION.kick` ms (the timer joins `timers`); `stop()` removes it. The attribute's value never varies.
- **One impact for every place** (Problems found 1): `globals.css` lines 364 and 365 become one rule, `[data-impact] { --squash-to: 0.92; --shake: 2px; }`, and `impact()` sets `data-impact=""` whatever the place.
- **Ghosts:** two more copies of the shipped dart's SVG, `aria-hidden`, moved by the same `requestAnimationFrame` step with the same fixed angle, each `lagMs` behind and at its `opacity` while it is between the oche and the cell; hidden at the landing and by `stop()`. They add no animation object.
- **Skip, and any stop** (Replay restarting, leaving the page): `feelStop()`, `fx.now()?.clear()`, as well as the shipped `stop()`. A skipped reveal has no roar and no confetti.
- **Replay:** the label is `REPLAY` ("Replay"), always. `onClick={(e) => { if (prefersReducedMotion()) return; tap.current = e.nativeEvent; feel("replay", e); play(); }}`. It never calls `setFeel`. The gate's automatic play sets `tap.current = null`.
- **The sound plate:** a secondary `Button`, `data-testid="sound-plate"`, label `soundPlate(sound)`, `onClick={(e) => setFeel({ sound: !sound }, e)}`, with a polite status saying `soundSaid`. It is shown throughout, the reveal included, so it and Skip and the header button can each stop the sound. No vibration (the plate passes its event only to `setFeel`).
- **One row** (§5.6): Replay, the sound plate and Share, in that order, `flex flex-wrap gap-3`, where Replay sits today. `page.tsx` passes `share={<ShareButton value={share} />}` and no longer renders it below; `ShareButton` returns a fragment (the button, then the fallback field as a full-width row) and passes `cue="tick"`. The order `full-order`, `reveal-replay`, `share` that journey-2 checks still holds.
- **Sound in the first play:** none on a hard load (no gesture, no context). After a client navigation from a page the viewer touched with sound on, the first play has sound. That is the spec's ruling (§6.3) and needs no code.

- [ ] **Step 1: Write the failing unit tests.** In `render.test.ts`:

```ts
describe("the reveal's landing is one size (K3)", () => {
  it("squashes and shakes every place alike", () => {
    expect(globals).toContain("[data-impact] { --squash-to: 0.92; --shake: 2px; }");
    expect(globals).not.toMatch(/\[data-impact="[123]"\]/);
  });
  it("renders Replay's row with the sound plate, and the stage around the board", () => {
    const resultCells = [1, 2, 3, 4].map((n) => ({ ...cell(n, { state: "paid" }), place: n === 3 ? (1 as const) : n === 1 ? (2 as const) : null }));
    const h = html(createElement(Reveal, { breakId: "b", lineCount: 4, cells: resultCells, kit: DEFAULT_KIT, heat: 4, order: [3, 1, 4, 2], places: [1, 2], handleOf: { 1: "a", 2: "b", 3: "c", 4: "d" }, hostName: "Jim", view: "kit", headline: null, after: null, share: createElement("span", { "data-testid": "share" }) }));
    expect(h).toMatch(/data-stage[^>]*>[\s\S]*data-testid="board-frame"/);
    expect(h.indexOf('data-testid="sound-plate"')).toBeLessThan(h.indexOf('data-testid="share"'));
    expect(h).toContain(">Turn sound on<");
  });
});
```

In `feel-rules.test.ts`: the `tap.current` list becomes `["src/app/b/[id]/result/reveal.tsx", "src/components/break/break-interactive.tsx"]`, and:

```ts
it("the reveal's runner sends no viewer data to a cue and never changes the setting from Replay (K3, §9 row 13)", () => {
  const src = readFileSync("src/app/b/[id]/result/reveal.tsx", "utf8");
  expect(src).toContain("revealCues(plan)");
  expect(src).not.toMatch(/\bfeel\([^)]*(\bp\.|place|handle|view|mine)/);
  expect(src).toContain('data-testid="reveal-replay"');
  expect(src.match(/setFeel\(/g)).toHaveLength(1);              // the sound plate only
  expect(src).not.toContain("Replay the draw");
});
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement** `reveal.tsx`, `page.tsx`, `share-button.tsx` and the CSS as fixed above.

- [ ] **Step 4: Add one block to `e2e/journey-2.spec.ts`**, directly after `expect(strays).toBe(0);` (line 190). Nothing else in the file changes.

```ts
  // Enamel §9 row 8: at a landing, the only things animating on the stage are the stage itself (the 2 px kick and the
  // lamp pulse), the hit cell and the dim; the glaze is out with the lights. No other cell gained an attribute.
  const offList = await viewer.evaluate(() => document.getAnimations().filter((a) => {
    const el = (a.effect as KeyframeEffect | null)?.target;
    if (!el || !el.closest("[data-stage]")) return false;
    return !(el.matches("[data-stage]") || el.closest("[data-impact]") || el.classList.contains("bc-dim") || el.closest(".board-glaze"));
  }).length);
  expect(offList).toBe(0);
  expect(await viewer.evaluate(() => [...document.querySelectorAll("[data-cell]")].filter((c) => c.hasAttribute("data-impact") || c.hasAttribute("data-moment") || c.hasAttribute("data-pop")).length)).toBe(1);
  expect(await viewer.evaluate(() => document.querySelectorAll(".fx-layer > :not([data-fx='ring'])").length)).toBe(0);
```

- [ ] **Step 5: Append to `e2e/feel.spec.ts`**

```ts
test("Replay as the top-spot holder and as a stranger: the same buzzes and the same audio starts (K3, §9 row 3)", ...);
//  a ran break with two prize places; the holder of the top spot and a signed-out stranger, each: stubFeel, a paused clock,
//  open the result, Skip the first play, turn sound on at the plate, wait for html[data-feel-audio], reset the log, click Replay,
//  run the clock to the end of the plan plus 3 s. The two logs are deeply equal:
//  vibrate === [10, 28, 28]; starts === SOURCES.murmur + SOURCES.scrape + 2 × (SOURCES.step + SOURCES.whoosh + SOURCES.thud) + SOURCES.roar;
//  fx.ring === 2; canvas[data-confetti-root] appeared once.
test("the first play never buzzes, and on a hard load it is silent (L1, L2)", ...);
//  a first-time viewer, hard load, clock run through the whole reveal: vibrate === [], contexts === 0, starts === 0.
test("Replay with sound off starts no audio and leaves the stored setting alone (§9 row 13)", ...);
//  localStorage["breaks.feel"] is the same string before and after; contexts === 0; vibrate === [10, 28, 28].
test("Skip stops everything within 100 ms and clears the fx layer; a skipped reveal has no roar and no confetti", ...);
//  Replay with sound on; run to the first landing; click Skip: .fx-layer has no child, no canvas; running on 5 s adds no start.
test("Replay pressed five times leaves one run: one bed, one ring at a time, one canvas at the end (Review Focus 4)", ...);
test("the sound plate flips its label, announces it, and is the same setting as the header button", ...);
test("leaving mid-reveal by a client navigation removes the fx layer and the canvas and stops the sound (Review Focus)", ...);
test("the result page with the sound plate is axe clean on each felt; the plate and Replay are 44 px high", ...);
```

- [ ] **Step 6: Run the unit tests and the gates, then** `pnpm exec playwright test e2e/journey-2.spec.ts e2e/feel.spec.ts e2e/mosaic.spec.ts e2e/layout.spec.ts`. Expected: green. `journey-2`'s `boardStyles` comparison (line 208 on) proves the stage, the kick and the one-size impact leave nothing on the frame or on a cell.

- [ ] **Step 7: Commit**

```bash
git add "src/app/b/[id]/result" src/app/globals.css src/lib/feel-rules.test.ts src/components/grid/render.test.ts e2e/journey-2.spec.ts e2e/feel.spec.ts
git commit -m "feat(result): play the reveal's cues, one set for every place, with Replay and a sound plate"
```

---

### Task 16: Docs and full verification

**Files:**
- Modify: `README.md` ("UI conventions"), `docs/superpowers/specs/2026-10-14-mosaic-ui-design.md` (§3, §7, §8, §9, §11 notes)
- Create: `docs/superpowers/plans/2026-12-20-plan-f-deferred-findings.md` only if a step below records one

- [ ] **Step 1: README, "UI conventions".** One bullet for phase 2: `feel(cue, e?)` in `src/lib/feel.ts` is the only door to sound and vibration, and `feel-rules.test.ts` scans for anything else; the cue table is data and a cue takes no parameter; a second argument is the handler's own trusted event; settings live in `localStorage["breaks.feel"]`, sound off by default; the three controls; the four lazy chunks and their markers, proven by `pnpm budget`'s `--forbid` flags; the fx layer is `.fx-layer`, outside the board frame; nothing may animate inside the frame during a throw but the hit cell and the dim; `revealCues(plan)` is the only source of reveal cues; a random claim is never staged; the JS allowance is 6,144 B.

- [ ] **Step 2: Mosaic spec.** One "Superseded by Enamel (2026-12-09), phase 2" line under each of: §3 and §7 "Never" (sound, vibration, confetti; "nothing travels across the cells"); §7 "Claim commits" (the 160 ms drop and its 50 ms stagger); §8 and §9 (sheets have no motion; the ledger's Paid tap); §11 (no canvas, audio or vibration; the first-load allowance). No other text of that spec changes.

- [ ] **Step 3: Static gates, build and the final budget**

Run: `source ~/.nvm/nvm.sh && nvm use 24 && pnpm lint && pnpm exec tsc --noEmit && pnpm test && pnpm test:concurrency && pnpm build && pnpm budget`
Expected: all green; `first-load js` at or under **209,103 B** (the design's 2,400 B cap) and never over 209,264 B (the ceiling); `css` at or under 18,412 B; no forbidden marker. Put both numbers, and the gzip size of the four lazy chunks, in the PR description. Check the four: `for m in data-feel-audio data-fx-layer data-confetti-root data-feel-sheet; do grep -l "$m" .next/static/chunks/*.js; done` prints one file per marker; `feel-audio` at or under 3,072 B gzip and `confetti` at or under 1,229 B gzip (`gzip -9 -c <file> | wc -c`).

If first-load JS is over 209,103 B, in this order, measuring after each:
  (a) Move the break page's orchestration into the lazy layer: `fx-layer.ts` gains `claim(from, cell, colour)` and `paid(hostLine, cell)` that do the element look-ups and timing, so `break-interactive.tsx` keeps one call per moment.
  (b) Fold `use-fx.ts` into the two components that use it as a five-line effect, if the shared hook costs more than it saves.
  (c) Drop `FEEL_SERVER` (inline the literal) and the status span of `SoundButton` (levers of Task 4).
  (d) Take the three felts out of `TOKENS` in `src/domain/flights.ts` and keep them in `wall.ts` (phase 1's unused lever (a); phase 3 puts them back when the OG route needs them).
  (e) Between 209,103 and 209,264 B the build is green but over the design's own cap: stop and ask the owner. Over 209,264 B is a failure: report the numbers and what each lever saved. Never raise the allowance in this plan.

- [ ] **Step 4: The whole Playwright suite.** Free port 3000, then `pnpm test:e2e`.
Expected: all green; the photo specs and every axe run untouched. A failing spec is fixed in the app or reported, never skipped or edited.

- [ ] **Step 5: Confirm the untouched list is untouched**

Run: `git diff --stat 8e30c97 -- "src/app/b/[id]/result/reveal-plan.test.ts" "src/app/b/[id]/result/reveal-clock.test.ts" "src/app/b/[id]/result/dart.test.ts" src/components/grid/cell-moments.test.ts src/components/grid/moments-render.test.ts src/components/break/claim-bar.test.ts e2e/mosaic.spec.ts e2e/layout.spec.ts e2e/pages.spec.ts e2e/journey-1.spec.ts e2e/photos.spec.ts e2e/photo-strip.spec.ts "src/app/b/[id]/result/reveal-plan.ts" "src/app/b/[id]/result/reveal-clock.ts" "src/app/b/[id]/result/dart.ts"`
Expected: no output. Then `git diff 8e30c97 -- e2e/journey-2.spec.ts` shows only Task 15's added block, and `git diff 8e30c97 -- src/lib/copy-audit.test.ts src/components/grid/motion-css.test.ts src/lib/motion.test.ts` shows additions only (no removed assertion).

- [ ] **Step 6: By ear and by eye, on a phone and in the mockup side by side.** With sound on: each cue against the mockup's (tick, step, thud, clack, ting, whoosh, chalk, cheer, roar, the bed), on an iPhone in Safari and in Facebook's in-app browser, and on an Android phone for vibration. The bed's level does not move between lights-down and the end. Nothing sounds on a hard load. The dart points along its path and lands on the lowest line; a random claim shows no dart. The check mark leaves the "Hosted by" line. The glaze crosses once. The three landings look and sound alike. With reduced motion: nothing travels, the result is at once, vibration is off. Tab through both pages: the speaker button, the plate and the footer link each show a ring. Record anything the owner must hear before merge (§7: the cheer and the roar) in the PR.

- [ ] **Step 7: Commit the docs**

```bash
git add README.md docs/superpowers
git commit -m "docs(enamel): phase 2 conventions and the Mosaic notes it supersedes"
```

---

## Calls made in this plan

1. **Cues are named for the moment, not only the sound.** `claim` (buzz, no sound), `sniped` and `clack` (one voice, two patterns), `sent` (`chalk` at 180 ms, 18 ms), `replay` (buzz, no sound). One table gives each cue one voice and one pattern.
2. **The read-out's chalk is two cues, `scrape` and `scrape-end`,** and the bed is `murmur` and `murmur-out`. No cue takes a length. A held scrape ends itself after 1.5 s.
3. **Vibration does not depend on the sound setting.** It needs the vibration setting, a trusted event, a visible tab and the API.
4. **`setFeel({ sound: true }, e)` plays its confirming tick when the voices arrive,** if within 1,000 ms; every other cue asked for early is dropped.
5. **The voices are preloaded at idle when the stored setting is on,** so the first tap after a reload is heard.
6. **The context is not required to be `running` for a cue to be scheduled,** only to exist in a visible tab: a context resumed a moment ago plays the cue a few milliseconds late instead of losing it.
7. **The bed's 0.3 Hz swell moves its filter, never its gain,** so "one constant level" and "two ramps" hold exactly.
8. **Four voices at most includes the bed.**
9. **The fx layer is a plain module (`fx-layer.ts`), not a React component,** mounted on first use and removed by `useFx`'s cleanup. The ring is a CSS keyframe on an element in the layer; only the dart and the check mark use WAAPI.
10. **The confetti is loaded by the fx layer,** so first load carries one loader. Its canvas is a sibling of the layer, fixed to the viewport.
11. **A refused tap** is the allowance block, or a tap on someone else's line while the board can be picked from. A tap on your own, a bonus or a reserved line keeps its popover and makes no cue.
12. **The cell's shake on a refused tap is WAAPI in the lazy layer;** the brackets' pop needs a prop (`popped`) so a restored selection never pops.
13. **"Take the last N" is a chosen claim** (the viewer sees which lines are left) and flies a dart. "Claim the next N" on a straight fill is server-picked and is not staged, like a random claim.
14. **Unstaged is the CSS default; `data-staged` opts a run in.** A claim whose kind is unknown lands plainly.
15. **After a random claim the pay sheet opens at 200 ms,** the end of the squash, not at 0.
16. **The `whoosh` plays with a staged run even if the fx layer has not arrived;** cells still set at 180 + 50 × i.
17. **The dart is 28 px with a cream keyline, in the viewer's colour;** its origin is the claim button's centre read at the tap.
18. **The `ting` plays when the check mark arrives** (`--dur-fly` after the refresh), and at once under reduced motion.
19. **The paid cell's pop is CSS, `:nth-child(1 of …)`,** with a named fallback through `popped`.
20. **`feel("sent", e)` fires at the tap,** not when the server answers. `/me` is not a phase 2 screen and gets no cue.
21. **Sheets leave by the mirror of the rise (8 px and a fade), on every `Sheet`,** only where `transition-behavior: allow-discrete` exists. The photo viewer is left alone.
22. **The ledger's tick is on the row's Paid button only,** not on the per-line marks inside an expanded row, and it lives in `ledger-row.tsx` so both ledgers get it from one line.
23. **The stage is the wrapper around the board, sized to the board;** the lamp pulse is its `::before`, at .47 of `--lamp-hit` so the composite with the standing lamp is 0.32.
24. **Ghosts are drawn by the shipped `requestAnimationFrame` tween,** 28 and 56 ms behind, and vanish at the landing.
25. **`murmur-out` is at `plan.total`,** 300 ms after the roar starts; the bed fades under it over 1.2 s.
26. **Each beat gets a `step`,** the same for every place.
27. **A skipped reveal has no roar and no confetti;** a reveal with no prize place in the plan still ends with them.
28. **The sound plate stays on screen during the reveal;** Share joins Replay's row through a slot.
29. **The speaker's accessible name is "Sound" with `aria-pressed`;** the state is announced as "Sound on." or "Sound off.".
30. **The settings sheet is reached from the footer only in this phase;** `/account`'s entry comes with phase 3's `/account`.
31. **The glaze pass starts the band off the board's left edge and ends at its phase 1 resting place;** `data-celebrate` lasts `--dur-glaze` and is then removed.
32. **Board-full confetti waits for the fx chunk on a hard load;** the dart never waits.
33. **Extra test files** beside the four §10 names: `feel.test.ts`, `feel-audio.test.ts`, `fx-layer.test.ts`, and the helpers `tests/helpers/fake-audio.ts` and `e2e/feel-helpers.ts`.
34. **Budget targets by checkpoint:** 208,300 after Task 4; 208,500 after Task 6; 209,000 after Task 10; 209,103 at the end.

## Problems found

1. **The shipped landing is bigger for the top spot.** `globals.css:364-365` gives place 1 a 0.9 squash and a 4 px shake and places 2 and 3 a 0.92 squash and 2 px. §6.2 calls this "shipped squash and shake … the same for every place", and K3 forbids it. **Resolution:** Task 15 makes it one size (0.92, 2 px) and `data-impact` stops carrying the place. No test pins the old values.
2. **The plan itself still treats the top spot differently: an 800 ms beat against 300 ms** (`reveal-plan.ts`, `place === 1 ? tokens.beatTop : tokens.beat`). The spec keeps it ("Unchanged: 300, 300, 800 ms") and `reveal-plan.test.ts` must not change, yet §6.3 calls silence before a throw manufactured suspense and K3 says nothing is bigger for the top spot. **Resolution:** left as shipped; the cues over it are identical. The owner should put this in front of counsel with open question 1.
3. **"The cue table has no parameters" (§9 row 9) against "`chalk`, stretched to the length asked" (§7),** and against one sound needing two vibration patterns (`clack`) and one gesture needing a buzz with no sound (the claim tap, whose sounds come later). **Resolution:** Calls 1 and 2.
4. **"Turning it on plays `tick`" against "a cue asked for before the voices arrive is dropped, never played late".** The voices are fetched when sound is turned on, so the confirming tick is always early. **Resolution:** Call 4, the one exception.
5. **§9 row 14 allows a second argument to `feel` "only in event handlers and the Replay-started reveal runner",** but §6.2 wants the sniped buzz "as the answer to the viewer's own Claim tap", which arrives after a server round trip, outside any handler. **Resolution:** the tap's trusted event is kept in a ref named `tap` and passed as `tap.current`; the source scan allows that spelling in two files only.
6. **The Claim button is gone when the claim lands.** `finish()` clears the selection (`break-interactive.tsx:153`), so the bar has already turned to "owe" and the button the dart should leave from is unmounted. **Resolution:** its centre is read at the tap.
7. **The kick cannot be on the board.** `journey-2.spec.ts:188` uses `closest('[data-testid="board-frame"]')`, which matches the frame itself, and the frame's box-shadow frame cannot move without it. **Resolution:** the kick moves `[data-stage]`, the wrapper; the frame, its shadows and the lamp move with it.
8. **The lamp pulse has nowhere to live inside `Grid` for free, and layering `--lamp-hit` over the standing lamp exceeds the 0.32 cap.** **Resolution:** Call 23. If the owner prefers the mockup's stronger flash (0.32 on top of 0.20, about 0.46), it is one number in one keyframe.
9. **A random claim's pay sheet would open in the same frame the cells land** under "the last landing or 400 ms". **Resolution:** Call 15.
10. **The pay sheet cannot "slide down" as a native dialog without holding its close.** A JS delay would hold focus and the bar (K8). **Resolution:** Call 21; in a web view without discrete transitions the sheet closes at once, as today.
11. **The brackets would pop on mount for a selection restored from `?pick=`.** **Resolution:** Call 12.
12. **The vibration icon has no approved drawing.** The mockup holds `#i-sound` and `#i-sound-off` only (lines 359 and 360), and §5 says artwork is approved before it is built. **Resolution:** Task 4 draws one in the family and shows it on `/dev/components`; the owner approves it before merge.
13. **`RE.spendReward` cannot join `RE`.** The photo tests loop over every `RE` rule with sentences such as "Top-spot photo removed" (`copy-audit.test.ts:286-297`). **Resolution:** it lives in its own `RE_FEEL` object, as `RE_PHOTO` does.
14. **§10 says the allowance changes in `measure-first-load.mjs`.** The checked number is `allowanceJs` in `first-load-base.json`; the script's constant (line 10) only feeds `--write-base`. Two tests pin 4036 (`measure-first-load.test.ts:121,126`). **Resolution:** Task 4 changes all three.
15. **The budget leaves 2,561 B at the ceiling and the design allows itself 2,400.** `Cell`, `Grid`, `Stepper`, `CopyButton`, `Sheet`, `Toast` and the ledger row are shared client code, so every hook in them is first-load JS on the measured route. Nobody has measured the feel layer. **Resolution:** four checkpoints (Call 34) and the levers of Task 16 Step 3.
16. **§6.1 says the fx layer is `fx-layer.tsx` and travelling pieces use WAAPI, the dart and ghosts included (§11).** The shipped dart is a `requestAnimationFrame` tween on `style.transform` (`reveal.tsx:79-86`) and `dart.test.ts` pins its maths. **Resolution:** Calls 9 and 24.
17. **The "Hosted by" line has no hook when the host has no handle** (`page.tsx:145` is a bare `span`). **Resolution:** `data-host-line` on both variants.
18. **The 0.3 Hz swell in the `murmur` recipe contradicts "one constant level".** **Resolution:** Call 7.
19. **Row 8's "no cell gains an attribute during the glaze pass" cannot hold in the refresh that fills the board,** because the last line's own moment lands in the same commit. **Resolution:** the e2e watches from the moment `data-celebrate` appears, on a first-time viewer's load of a board that is already full.
20. **A spec that measures a sheet in its first 200 ms would read it mid-rise.** None was found by reading (`layout.spec.ts` and `pages.spec.ts` assert visibility, not position, right after opening), but nobody has run them against the rise. **Resolution:** the Batch 3 gate runs them; a failure is reported, not patched in the spec.
