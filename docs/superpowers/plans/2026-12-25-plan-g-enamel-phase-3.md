# Plan G: Enamel, phase 3 (the world rolls out) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every screen outside the break and result pages joins the Enamel world: feed cards become strips of their host's felt with a "Just ran" row, the landing gets its poster and a felt hero panel, the host profile becomes a felt room with a 64 px crest and stat plates, `/me` is rebuilt on the wall with the dart avatar, plates and the 12 px card radius reach every route, the ledger's Paid word gains its raised mark, the result says how long after closing it ran, and the link preview takes the felt and the crest.

**Architecture:** Almost all of it is CSS and server markup. One new attribute, `data-strip`, makes any block a strip of a felt; the phase 1 rules scoped to `html:has([data-felt])` are re-scoped to `html:has([data-wall])` (shell) or unscoped (plates). New data reaches the screens through columns added to selects that already run (the session row's flight colour, the host's kit on `/me` and `/host`); two new reads exist, both off the host's path (`ranBreaks` for the feed, `lastFilledBefore` for the result). Nothing new is imported by a client module that `/b/[id]` loads first, except one class name in the ledger row.

**Tech Stack:** Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS 4 (`@theme inline` in `src/app/tokens.css`), Satori (`next/og`), vitest (node environment, no DOM), Playwright with axe, pnpm, Node 24.

**Spec:** `docs/superpowers/specs/2026-12-09-game-feel-design.md` ("Enamel"). Phase 3 is the third row of its §13 table. **§4a overrides later text:** a member is a colour and initials; wherever the spec says "flight avatar" or "your flight" it is the drawn dart in the member's colour; no flight shape is drawn anywhere. The owner-approved mockup, `docs/superpowers/specs/mockups/2026-12-09-enamel.html`, is the reference for the feed strip (`.fcard`, lines 262 to 275), the "Just ran" row (`.ran`, 283 to 286), the stat plates (`.stat`, 293 to 295), the `/me` strip (`.strip`, 314 to 324), the tab bar (326 to 329) and the avatar (78, 311); where it and the spec differ, the spec's rules and numbers win.

## Global Constraints

- **Scope is the phase 3 row of §13, nothing else.** No schema, no migration, no badges, no shelf, no form word, no standing, no collar, no season sheet, no cut picker, no pip. Where a spec sketch shows one of those (the `/me` header's form word and pins, the feed card's standing word, the profile's badge rail), the space is left out, not stubbed.
- **The §3 rules stay in force.** K7: initials reach a screen only where `holder` already does; on `/me` the only handle passed to a cell is the viewer's own. Mosaic §9 as amended by §4: no totals of lines, money or wins on `/me`. §8.3 and K8: nothing celebratory, no fx layer, no confetti and no new `feel()` call on `/host`, the ledger or any sheet. K5: gambling-neutral copy; every new sentence lives where `src/lib/copy-audit.test.ts` reads it. K6: colours, kits and the halves crest are the same for everyone. P2: nothing in this phase counts lines, money or wins.
- **`data-felt` belongs to `<main>` only.** Every rule under `html:has([data-felt="…"])` repaints the whole page, so a strip, a panel or a card must never carry `data-felt`. A block in a host's felt carries `data-strip="petrol|blue|plum"`. A source scan pins this from Task 4.
- **First-load JS on `/b/[id]`:** measured for this plan from the existing build, **208,941 B against a ceiling of 209,264 B (323 B left)**. Phase 3 may not raise it. The only planned first-load change is one class name on two spans in `src/components/ledger/ledger-row.tsx` (Task 11). That build predates the phase 2 polish now in the working tree (`break-interactive.tsx`, `reveal.tsx`, the fx layer): once that is committed, run `pnpm build && pnpm budget` before Task 1 and take its number as this plan's baseline wherever "208,941" or "checkpoint 1" is written. No new import may enter the route's first-load modules: `src/components/shell/*` (client files), `button.tsx`, `sheet.tsx`, `toast.tsx`, `copy-button.tsx`, `sticky-bar.tsx`, `filter-chips.tsx`, `segmented-control.tsx`, `stepper.tsx`, `grid/*`, `break/*`, `ledger/*`, `photos/viewer-root.tsx`, `src/lib/feel.ts`, `src/domain/flights.ts` (do not add a key to `TOKENS`). The shell, `Button`, `Sheet`, the ledger row, the pay sheet, the filter chips, `Cell` and `Dart` were confirmed there by finding their strings in the route's chunks; the others are imported by those or named first-load by Plan F. `Icon`, `DartAvatar`, `EmptyBoard`, `stripAttrs`, `JustRan`, `LandingHero` and `StatPlates` are imported by server components and by `src/components/me/*` only.
- **First-load CSS on `/b/[id]`:** measured 14,423 B against a ceiling of 18,412 B. The stylesheet is one file for every route, so all of this phase's CSS lands there. This plan's own cap is **16,000 B** at the end. Prefer one named rule in `globals.css` over a long utility string repeated across files; no arbitrary-value utility is added where a token utility exists.
- **Budget checks:** `pnpm build && pnpm budget` at the end of Tasks 2, 3, 4, 11 and 13 and at each batch gate. Over 209,264 B JS or 18,412 B CSS is a failure: stop and report the numbers. Never raise an allowance in this plan.
- **Must pass untouched** (§10): `reveal-plan.test.ts`, `reveal-clock.test.ts`, `result/dart.test.ts`, `cell-moments.test.ts`, `moments-render.test.ts`, `claim-bar.test.ts`, `e2e/mosaic.spec.ts`, `e2e/journey-2.spec.ts`, the grid-column and pixel-budget assertions in `e2e/layout.spec.ts`, `e2e/photos.spec.ts`, `e2e/photo-strip.spec.ts`, every axe run, the font-file test, every existing token value and contrast floor, every existing copy-audit rule. The only edits to existing tests are the ones in "Pins this phase changes"; anything else that fails is fixed in the app or reported.
- **What the untouched specs hold this phase to** (each read for this plan):
  - `e2e/photos.spec.ts:286-302`: on a feed card the plate and the thumbnail sit inside `card-media`, overlap by at most a third of the plate, and the title's left edge is the same with and without a photo. `:428`: a card without a photo has a `thumb` whose inline style is `width: 108px`. `:207-216`: `card-corner` has `overflow: hidden` and holds one `.board-lamp` that overflows it. So `card-media` stays 108 px wide and the 96 px and 48 px thumbnails keep their sizes.
  - `e2e/photos.spec.ts:373-391, 432-435`: a `/me` card is `data-testid="my-break"`, shows `my-photo-notice`, and holds exactly one `plate` when the break has a lead photo and none when it has not.
  - `e2e/mosaic.spec.ts:247-253`: `/dev/components` has a `thumb-sizes` section with exactly two top-spot discs (96 and 112 px). New thumbnail sizes go in a new section.
  - `e2e/feel.spec.ts:542-545, 573-576`: on `/me`, `getByRole("link", { name: title })` matches one link. A strip holds exactly one link whose name is the break's title.
  - `e2e/journey-2.spec.ts:68-85, 155-156`: `break-card` is one link to the break and contains "4 to go"; `my-break` holds `my-state` and `how-to-pay`.
- **Selectors:** tests key on `data-*`, never a class name. New ids: `data-strip`, `data-testid="avatar"`, `"just-ran"`, `"just-ran-item"`, `"empty-board"`, `"stat-run"`, `"stat-verified"`, `"host-crest"`, `"ran-after"`, `"account-feel"`, `"me-head"`. Existing ids keep their names and elements.
- **Animate on change, never on mount.** This phase adds no keyframe. `motion-css.test.ts` is not edited. The one new transition is the strip's press (`transform` over `--dur-unpress`), under the existing reduced-motion rule.
- **No existing token changes value except `--radius-card` (8 to 12 px)**, which §5.2 names and Task 1 re-pins. No new token is added: the strip's edges use `--gloss`, `--board-ring`, `--edge-hi` and `--plate-edge`.
- **Nothing blurs** (§5.1). The mockup's soft drop shadows under strips and plates (`0 16px 20px -14px …`) are not built; edges are hard.
- **Big Shoulders:** `--text-poster` at 900 for the landing headline, `--text-stat` at 900 for the two profile numerals, `--text-count` at 800 for "N to go" on feed strips, `--text-wall-display` at 800 for the profile handle. Sentence case; never on a button or a label.
- **Next.js:** read `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-viewport.md` before Task 8. `src/app/b/[id]/page.tsx:46-52` is the house pattern (a cached loader shared by `generateViewport`, `generateMetadata` and the page).
- **Test snippets:** `globals` is the text of `src/app/globals.css` and `t`, `raw`, `read`, `contrast` are the helpers already at the top of `src/app/tokens.test.ts`; `html` is `renderToStaticMarkup`; `withTx`, `makeUser` and the break fixtures are in `tests/helpers/`. A page that reads the database is not rendered in a unit test: its markup lives in a component that is.
- **Commits:** Conventional Commits (`type(scope): subject`), no `Co-Authored-By` and no AI attribution.
- **Gates per task:** `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test` (needs the local stack and `.env.test`; run outside the sandbox). Node 24: `source ~/.nvm/nvm.sh && nvm use 24`. E2E builds and serves the app itself on port 3000 against `breaks_e2e`; free the port first with `/usr/sbin/lsof -ti tcp:3000 -sTCP:LISTEN | xargs kill`. E2E runs at each batch gate, not in every task. Never print `.env.local` or `.env.test`.

## Review Focus

1. **An account row the shell did not expect.** A signed-in viewer with no handle yet (mid-onboarding), a one-character handle, a handle of digits or non-Latin letters, or a `flight_colour` that is not one of the eight keys: the header still renders on every route (the root layout must never throw), the avatar falls back to blue, `/me` cells show a colour chip with no letters, and no accessible name carries initials. Tests in Tasks 3 and 9.
2. **A host with no kit row, or a kit the palette does not know.** No `host_profiles` row, null kit columns, or tiers swapped by hand in SQL: every strip, the profile room, `theme-color` and the link preview fall back to the default kit and the blue felt, and nothing renders `data-strip="undefined"`. Tests in Tasks 4, 8 and 14.
3. **The longest words at the narrowest width.** A 20-character handle (the longest allowed) at 40 / 40 on the profile, a 120-character title (the composer's maximum) on a strip, a two-digit "to go" beside a four-digit price, at 360 and 320 px: nothing scrolls sideways, the title clamps to two lines, the handle wraps inside its column. E2E checks in Tasks 8 and 10.
4. **A draw whose closing time is odd.** No `break.filled` event at all (a break filled before events were kept), a board that filled, reopened and filled again, a draw recorded a few seconds before the last fill event (clock order), or a draw months after closing: the "Ran … after the board closed" line uses the last fill at or before the draw, falls back to `breaks.filled_at`, is left out when neither exists or the gap is negative, and never prints "0 minutes" or a negative number. Tests in Task 13.
5. **Lists at their edges.** A feed of exactly 3 and exactly 4 strips ("Just ran" shows, then does not), one ran break (a row of one), a ran break whose draw was voided or whose host is banned (never listed), a `/me` with twenty current breaks from the same host (twenty strips, one felt), a host with no breaks on `/host` (no crest, the empty board). Tests in Tasks 6, 10 and 11.

## File structure

| File | Change | Responsibility |
|---|---|---|
| `src/app/tokens.css` | modify | `--radius-card` 12 px |
| `src/app/globals.css` | modify | wall-scoped shell, plates on every route, the tab bar, `.strip`, `.stat-plate`, `.empty-board`, `.paid-mark`, `.avatar` |
| `src/auth/session.ts`, `src/auth/viewer.ts` | modify | the session row carries the flight colour |
| `src/components/dart-avatar.tsx` | create | the dart on a `--board-ring` disc |
| `src/components/avatar.tsx` | delete (Task 8) | the initial disc, no longer used |
| `src/components/shell/app-header.tsx`, `src/app/layout.tsx` | modify | the avatar in the header |
| `src/components/grid/flight-sprite.tsx` | modify | eight `icon-*` symbols |
| `src/components/icon.tsx` | create | `<use href="#icon-…">` |
| `src/components/strip.ts` | create | `stripAttrs(kit)` |
| `src/components/empty-board.tsx` | create | the unglazed 4 × 3 board |
| `src/components/break-card.tsx` | modify | the feed strip |
| `src/components/kit-thumb.tsx` | modify | `glazed` |
| `src/domain/breaks/feed.ts` | modify | `ranBreaks`; `latestRanBreak` reads it |
| `src/components/just-ran.tsx` | create | the "Just ran" row |
| `src/components/landing-hero.tsx` | create | the hero panel |
| `src/app/page.tsx`, `src/app/breaks/page.tsx` | modify | poster headline, hero, "Just ran", empty states |
| `src/components/host/stat-plates.tsx` | create | the two stat plates |
| `src/app/h/[handle]/page.tsx` | modify | the felt room, crest, plates, per-kit `theme-color` |
| `src/domain/lines/queries.ts` | modify | `MyBreak.host.kit` |
| `src/components/me/me-copy.ts`, `src/app/me/card-props.ts` | modify | `stateIcon`, `kit`, `holder` |
| `src/app/me/page.tsx`, `src/components/me/my-break-card.tsx` | modify | `/me` on the wall |
| `src/domain/breaks/queries.ts`, `src/app/host/page.tsx` | modify | the crest on `/host`, its empty state |
| `src/components/ledger/ledger-row.tsx` | modify | `paid-mark` on the two Paid words |
| `src/app/account/page.tsx` | modify | the avatar; the "Sound and vibration" entry |
| `src/domain/draws/queries.ts`, `src/app/b/[id]/result/load.ts` | modify | `lastFilledBefore`, `closedAt` |
| `src/app/b/[id]/result/ran-copy.ts` | create | `ranAfterText` |
| `src/app/b/[id]/result/reveal.tsx`, `page.tsx`, `share-button.tsx`, `verify.tsx`, `src/components/copy-button.tsx` (type only), `src/app/b/[id]/page.tsx` | modify | the note slot; share and shield icons |
| `src/domain/breaks/og.ts`, `src/app/b/[id]/og/image.tsx` | modify | `cut`, the felt, the crest |
| `src/app/dev/components/page.tsx` | modify | every new piece, for the by-eye check |
| `README.md`, `docs/superpowers/specs/2026-10-14-mosaic-ui-design.md` | modify | conventions; superseded notes |

## Cross-task contracts

```ts
// src/auth/session.ts, src/auth/viewer.ts (Task 3)
type UserRow = Pick<…, "id" | "role" | "handle" | "displayName" | "ageConfirmedAt" | "bannedAt" | "flightColour">;
export type Viewer = { id: string; handle: string | null; displayName: string | null; role: Role; email: string; flightColour: FlightColour };

// src/components/dart-avatar.tsx (Task 3)
export function DartAvatar(p: { colour: FlightColour; size: 36 | 56 | 72 }): JSX.Element;      // data-testid="avatar", aria-hidden

// src/components/icon.tsx (Task 4)
export type IconName = "share" | "shield" | "grid" | "list" | "check" | "sent" | "clock" | "box";
export function Icon(p: { name: IconName; size?: number }): JSX.Element;                         // size defaults to 20; aria-hidden

// src/components/strip.ts (Task 4)
export function stripAttrs(kit: Kit): { "data-strip": Felt; style: CSSProperties };              // feltOf(kit), kitVars(kit)

// src/components/empty-board.tsx (Task 4)
export function EmptyBoard(p: { surface?: "wall" | "paper" }): JSX.Element;                      // data-testid="empty-board", aria-hidden

// src/components/kit-thumb.tsx (Task 6)
KitThumb gains: glazed?: boolean

// src/domain/breaks/feed.ts (Task 6)
export const SHORT_FEED = 4;        // fewer strips than this and "Just ran" shows
export const JUST_RAN_MAX = 4;
export async function ranBreaks(tx: Tx, p: { limit: number; hostHandle?: string | null }): Promise<LatestRan[]>;
// latestRanBreak(tx) keeps its signature and returns (await ranBreaks(tx, { limit: 1 }))[0] ?? null

// src/components/just-ran.tsx (Task 6)
export function JustRan(p: { items: readonly LatestRan[] }): JSX.Element | null;

// src/components/landing-hero.tsx (Task 7)
export function LandingHero(p: { hero: LatestRan; ran: string }): JSX.Element;

// src/components/host/stat-plates.tsx (Task 8)
export function StatPlates(p: { breaksRun: number; drawsVerified: number }): JSX.Element | null; // null at 0 breaks run

// src/domain/lines/queries.ts (Task 9)
MyBreak["host"] gains: kit: Kit

// src/components/me/me-copy.ts (Task 9)
export type StateIcon = "clock" | "sent" | "check" | "box";
export function stateIcon(g: Pick<MyBreak, "status" | "unsent" | "sent" | "awards">): StateIcon | null;
MyBreakCardProps gains: kit: Kit; stateIcon: StateIcon | null

// src/app/me/card-props.ts (Task 9)
export function toCardProps(g: MyBreak, now: Date, zone: Zone, me: { flight: Flight; handle: string | null }, photos?: { photo: PhotoSrc | null; notice: { text: string; at: Date } | null }): MyBreakCardProps;

// src/domain/breaks/queries.ts (Task 11)
HostBreakRow gains: kit: Kit

// src/domain/draws/queries.ts (Task 13)
export async function lastFilledBefore(tx: Tx, breakId: string, at: Date): Promise<Date | null>;

// src/app/b/[id]/result/ran-copy.ts (Task 13)
export function ranAfterText(closedAt: Date | null, ranAt: Date): string | null;

// src/app/b/[id]/result/load.ts, reveal.tsx, share-button.tsx, src/components/copy-button.tsx (Task 13)
loadResult's data gains: closedAt: Date | null
Reveal Props gain: note?: ReactNode
CopyButton: label?: ReactNode (was string);  ShareButton gains: label: ReactNode

// src/domain/flights.ts, src/domain/breaks/og.ts (Task 14)
export type CrestCut = "halves";                 // a type only: no runtime export
OgModel["kit"]: Kit & { cut: CrestCut }
```

## Pins this phase changes

Every existing assertion that pins something phase 3 changes, with its replacement. Line numbers are as read on `feat/game-feel` at `71017df`. The phase 2 polish in the working tree adds about ten lines to `globals.css` above the shell and plate rules and about twenty to `render.test.ts` above line 667, and moves `reveal.tsx`'s lower half by one: where a line has moved, find it by its text.

| File and line | Pins today | Task | Replacement |
|---|---|---|---|
| `src/app/tokens.test.ts:113-115` | the texture only under `html:has([data-felt]) body`, exactly one `background-image: var(--felt-tile)` | 1 | `expect(globals).toMatch(/html:has\(\[data-wall\]\) body\s*\{\s*background-image: var\(--felt-tile\);\s*\}/)`; the count of `background-image: var(--felt-tile)` stays 1 (the strip uses the `background` shorthand) |
| `src/app/tokens.test.ts:174-175` | `raw("radius-card")` is `"8px"` | 1 | `expect(raw("radius-card")).toBe("12px")`; the comment names phase 3. `--shadow-plate` stays absent (line 176 untouched) |
| `src/app/tokens.test.ts:197` | the felt header under `html:has([data-felt]) .app-header` | 1 | the same rule text under `html:has([data-wall]) .app-header` |
| `src/app/tokens.test.ts:200-201` | the cream ring and its green exceptions under `html:has([data-felt])` | 1 | `"html:has([data-wall]) :focus-visible { outline-color: var(--board-cream); }"` and `"html:has([data-wall]) :is([data-sticky-bar], dialog, .bg-card, .bg-paper):not([data-tab-bar]) :focus-visible { outline-color: var(--green); }"` |
| `src/app/tokens.test.ts:204-210` ("draws plates only on felt routes") | every `.btn-primary`/`.btn-secondary` line starts with `html:has([data-felt])` | 2 | the test in Task 2 Step 1 ("draws plates on every route") |
| `src/auth/viewer.test.ts:14` | `toViewer(row)` equals five fields | 3 | the same object plus `flightColour: expect.stringMatching(/^(petrol\|blue\|plum\|yellow\|orange\|lime\|sky\|pink)$/)` |
| `src/components/grid/render.test.ts:561` | `AppHeader`'s viewer fixture has three fields | 3 | the fixture gains `flightColour: "plum" as const`; both assertions under it are unchanged |
| `e2e/pages.spec.ts:188` | `host-record` reads `1 break run since Mon YYYY. 1 draw verified.` on the profile | 8 | `stat-run` has text `/^1\s*break run$/`, `stat-verified` has `/^1\s*draw verified$/`, `profile-since` has `/^On Breaks since [A-Z][a-z]{2} \d{4}\.$/`. Line 143 (`"No breaks run yet."`) and 145 are unchanged |
| `e2e/layout.spec.ts:95-118` (the theme-color test, §10's deliberate change) | `/h/lh…` in the `wall` list at `#17161A`; `/me` not checked | 8, 10 | Task 8: `felt` becomes `[url, \`/h/lh${run}\`]` and `wall` becomes `["/", "/breaks"]`, so the profile is held to `#14246E`, to the felt on `html`, `body` and the header, to the piping at the top of `<main>` and to no sideways scroll. Task 10: after the `wall` loop, the signed-in layout buyer loads `/me` and `theme-color` is `#17161A`. The title gains "and My lines" |
| `src/components/me/my-break-card.test.ts:14-23` | the `owing` fixture | 9 | gains `kit: { dark: "blue", light: "yellow" }`, `stateIcon: "clock"`, and `holder: "bex_k"` on both cells |
| `src/components/me/my-break-card.test.ts:35-40` | a 40 px **paper**-surface plate | 10 | the title says "board-surface"; `expect(h).toContain('data-surface="board"')` |
| `src/components/me/my-break-card.test.ts:63-72` ("…with no kit, no lamp and no board frame") | `not.toContain("--kit-dark")`, `--wire-strong:var(--board-steel)` | 10 | the test in Task 10 Step 1 ("is a strip of its host's felt") |
| `src/app/me/card-props.test.ts:10-16` | the `g` fixture | 9 | `host` gains `kit: { dark: "plum", light: "lime" }` |
| `src/app/me/card-props.test.ts` every call | `toCardProps(g, now, zone, flight, …)` | 9 | `toCardProps(g, now, zone, me, …)` with `const me = { flight, handle: "bex_k" }` |
| `src/app/me/card-props.test.ts:23-35` | the whole props object | 9 | each cell gains `holder: "bex_k"`; the object gains `kit: { dark: "plum", light: "lime" }` and `stateIcon: "clock"` |
| `src/app/me/card-props.test.ts:51-55` | cell keys are seven names | 9 | `["bonus", "flight", "holder", "mine", "number", "overdue", "place", "state"]`, and `cells.every((c) => c.holder === "bex_k")` |
| `src/components/host/host-break-row.test.ts:8` | the `base` row fixture | 11 | gains `kit: { dark: "blue", light: "yellow" }`; no assertion changes |
| `src/domain/breaks/og.test.ts:52` and `:73` | `kit` equals `{ dark, light }` | 14 | `kit: { dark: "blue", light: "yellow", cut: "halves" }` and `{ dark: "petrol", light: "orange", cut: "halves" }`. The key lists at `:72` and `:127` are unchanged (`cut` is inside `kit`); the `toMatchObject` calls at `:141-150` pass as they are |
| `src/app/b/[id]/og/image.test.ts:19` | the model fixture's `kit: DEFAULT_KIT` | 14 | `kit: { ...DEFAULT_KIT, cut: "halves" }` (and the same spread where a test passes `kit`). The lamp assertion at `:78-85` is unchanged |

Verified to need **no** edit, and so held as regression pins: all six tests of `src/components/break-card.test.ts` (the strip keeps `card-media`, the 96 px and 48 px thumbnails, `card-corner` and one link); `e2e/pages.spec.ts:101-133` (the feed), `:156-185` (the landing hero) and `:191-230` (`/me`: the kit variables sit on the `my-break` element itself, so `card.innerHTML()` still has no `--kit-dark`); `src/lib/feel-rules.test.ts:70-79` (the ledger's Paid button line is not edited); `src/domain/breaks/feed.test.ts` (`latestRanBreak` keeps its result); `src/domain/breaks/queries.test.ts` and `src/domain/lines/queries.test.ts` (they use `toMatchObject`).

---

## Batch 1: the wall, the plates and the pieces (Tasks 1 to 4)

Ends with every route still green, the shell restyled on wall routes, plates everywhere, and each new piece on `/dev/components`.

### Task 1: The wall scope: 12 px cards, the texture, the header, the focus ring and the tab bar on every wall route

**Files:**
- Modify: `src/app/tokens.css:169`, `src/app/globals.css` (the rules at 38-40, 64-65, 426-431)
- Test: `src/app/tokens.test.ts` (four pins from the table; additions)

Rules:
- `--radius-card: 12px`.
- The texture, the felt-style header, its link and button colours, and the cream focus ring move from `html:has([data-felt])` to `html:has([data-wall])`. On a neutral wall route `--felt` is `--board-wall`, so the header is the wall's colour with a cream wordmark and no border. The sticky bar's edge and the caller banner's keyline stay under `[data-felt]`: only break and result pages have them.
- The tab bar on wall routes (§5.5): `--board-wall-2`, no top border, labels `--board-text-2` at weight 500 with no underline; the current tab `--board-text` at 600 with a 3 px cream bar, 44 % of the tab's width, 9 px above the bottom edge (a background image on the link, so no element is added). Its focus ring is cream (the `:not([data-tab-bar])` in the green exception). On paper routes the tab bar is as shipped.
- CSS only: no component file changes in this task.

- [ ] **Step 1: Write the failing tests.** Apply the four Task 1 rows of "Pins this phase changes" in `tokens.test.ts`, and add:

```ts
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
```

- [ ] **Step 2: Run them.** `pnpm test src/app/tokens.test.ts`. Expected: FAIL on the radius, the four re-scoped strings and the tab bar.

- [ ] **Step 3: Implement.** The token; re-scope the texture rule, the four `.app-header` rules and the two focus rules; delete nothing else. Add the three tab bar rules, unlayered, beside the header rules (the tab bar's `bg-card` and `border-wire` are utilities, which outrank every layer). Update the comments above each moved rule to say "wall routes".

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS. `render.test.ts` and `motion-css.test.ts` are unchanged and green.

- [ ] **Step 5: Commit**

```bash
git add src/app/tokens.css src/app/globals.css src/app/tokens.test.ts
git commit -m "feat(ui): round cards to 12 px and carry the felt header, texture, focus ring and tab bar to every wall route"
```

---

### Task 2: Plates on every route, and budget checkpoint 1

**Files:**
- Modify: `src/app/globals.css:437-454`
- Test: `src/app/tokens.test.ts:204-210` (replaced)

Rules (§5.5 "Buttons are plates"; phase 3 lifts the felt scope):
- Every primary and secondary button, on every route: radius `--radius-plate`, a 1 px `--edge-hi` top highlight, a hard 2 px bottom edge, the hard-edged gloss on the upper 46 %, press `translateY(2px)` over `--dur-press`.
- On paper (every route without `data-wall`, and inside `.bg-card`, `.bg-paper` or a `dialog` on a wall route): primary is the ink plate with a `--pewter` edge and the one-third gloss; secondary keeps its card face and takes a `--plate-edge` edge.
- On the wall, outside those paper surfaces: both are cream plates, ink text, `--plate-edge` edge.
- A text button on the wall, outside paper surfaces, is cream (`--board-text`); its `text-ink` utility would be black there. Text buttons are never plates.
- `Button`, `ButtonLink` and `buttonClass` are not edited (`button.test.ts` is untouched): the hooks are the shipped `btn`, `btn-primary`, `btn-secondary`, `btn-text`.

- [ ] **Step 1: Write the failing test.** Replace "draws plates only on felt routes" with:

```ts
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
```

- [ ] **Step 2: Run it.** Expected: FAIL.

- [ ] **Step 3: Implement.** Rewrite the plate block: the same declarations as shipped, with `html:has([data-felt])` dropped from the base, edge, gloss and press rules and replaced by `html:has([data-wall])` on the cream rule; the ink plate's one-third gloss becomes the `.btn-primary` default and the cream rule sets `background-image: linear-gradient(var(--gloss) 46%, transparent 46%)`. Add the `.btn-text` rule. Keep the reduced-motion rule, unscoped.

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS.

- [ ] **Step 5: Budget checkpoint 1.** `pnpm build && pnpm budget`. Expected: `first-load js` within 20 B of 208,941 (this task and Task 1 are CSS only); `css` at or under 14,900 B. Record both numbers in the commit body.

- [ ] **Step 6: Commit**

```bash
git add src/app/globals.css src/app/tokens.test.ts
git commit -m "feat(ui): draw plate buttons on every route"
```

---

### Task 3: The dart avatar, and the header's avatar

**Files:**
- Create: `src/components/dart-avatar.tsx`, `src/components/dart-avatar.test.ts`
- Modify: `src/auth/session.ts:12,37`, `src/auth/viewer.ts`, `src/components/shell/app-header.tsx`, `src/app/layout.tsx:37`, `src/app/globals.css:430-431`
- Test: `src/auth/viewer.test.ts:14`, `src/auth/session.test.ts` (addition), `src/components/grid/render.test.ts:561` (fixture) and additions

**Interfaces:**
- Produces: `Viewer.flightColour`, `DartAvatar` (see contracts).

Rules (§5.4, §4a):
- The avatar is the drawn dart in the member's colour on a `--board-ring` disc with a 1.5 px `--steel-hi` rim: 36 px in the header (a 24 px dart), 56 px on `/me` and `/account` (a 38 px dart), 72 px on the empty `/me` (a 48 px dart). Cream keyline. `aria-hidden`: the link's `sr-only` text already names the account.
- It is shown only to its owner: `DartAvatar` is imported only by `app-header.tsx`, `src/app/me/page.tsx`, `src/app/account/page.tsx` and the dev page.
- The colour rides on the session row: `syncUser` selects `users.flightColour` in the select it already runs. `toViewer` validates with `isFlightColour` and falls back to `"blue"`; it never calls `flightOf`, which throws, because the root layout renders on every route (Review Focus 1).
- `AppHeader` stays a server component with no new import from a client file. The CSS rule that rimmed the ink disc (`[data-testid="account-link"] > span[aria-hidden]`) is deleted; `.avatar` in `@layer components` draws the disc and rim.

- [ ] **Step 1: Write the failing tests.** `dart-avatar.test.ts`:

```ts
it("draws the dart in the member's colour on a ring disc, hidden from assistive tech, at the three sizes", () => {
  for (const [size, dart] of [[36, 24], [56, 38], [72, 48]] as const) {
    const h = renderToStaticMarkup(createElement(DartAvatar, { colour: "plum", size }));
    expect(h).toMatch(/^<span aria-hidden="true" data-testid="avatar" class="avatar"/);
    expect(h).toContain(`width:${size}px;height:${size}px`);
    expect(h).toContain(`width="${dart}"`);
    expect(h).toContain('href="#dart"');
    expect(h).toContain(`color:${FLIGHT_COLOURS.plum.face}`);
    expect(h).toContain("--dart-key:var(--board-cream)");
    expect(h).not.toMatch(/aria-label|<title|plum/i);
  }
});
it("is imported only where its owner is the viewer (§5.4: shown only to you)", () => {
  const users = files("src").filter((p) => /dart-avatar"/.test(readFileSync(p, "utf8")) && !p.endsWith(".test.ts"));
  expect(users.sort()).toEqual(["src/app/account/page.tsx", "src/app/dev/components/page.tsx", "src/app/me/page.tsx", "src/components/shell/app-header.tsx"]);
});
```

(`files` is the walker at the top of `src/lib/feel-rules.test.ts`; copy it. The second test goes green in Task 12, when the last importer exists: write it now as `it.todo` with this body in a comment, and switch it on in Task 12.) In `render.test.ts`, beside the header tests:

```ts
it("shows the signed-in viewer's own dart in the header, and Sign in to a visitor", () => {
  const h = html(createElement(AppHeader, { viewer: { handle: "liz", displayName: null, role: "member", flightColour: "plum" } }));
  expect(h).toMatch(/data-testid="account-link"[^>]*>\s*<span aria-hidden="true" data-testid="avatar"/);
  expect(h).toContain(`color:${FLIGHT_COLOURS.plum.face}`);
  expect(h).toContain("Your account, signed in as @liz");
  expect(html(createElement(AppHeader, { viewer: null }))).not.toContain('data-testid="avatar"');
});
```

In `viewer.test.ts` (Review Focus 1), beside the edited test:

```ts
it("falls back to blue for a colour the palette does not know, and never throws", () => {
  const row = { id: "u", role: "member", handle: null, displayName: null, ageConfirmedAt: null, bannedAt: null, email: "x@example.com", flightColour: "teal" };
  expect(toViewer(row).flightColour).toBe("blue");
});
```

In `session.test.ts`: `expect((await syncUser(tx, u.id, email, false)).flightColour).toMatch(/^[a-z]+$/)` on both the read path and the upsert path.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** `syncUser`'s `cols` and `UserRow` gain `flightColour`; `Viewer` and `toViewer` as above; `AppHeader`'s prop type is `Pick<Viewer, "handle" | "displayName" | "role" | "flightColour"> | null` and the layout passes the field; `DartAvatar` wraps `Dart`. CSS, inside the `@layer components` block that holds `.app-header` (never a new `@layer components` block lower in the file: Task 2's test takes everything after the last such block to be unlayered): `.avatar { display: inline-grid; place-items: center; flex: none; border-radius: 50%; background: var(--board-ring); box-shadow: 0 0 0 1.5px var(--steel-hi); }`.

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS.

- [ ] **Step 5: Budget check.** `pnpm build && pnpm budget`. Expected: `first-load js` within 20 B of checkpoint 1 (the header is server markup). If it grew by more, `DartAvatar` or `Dart` has reached a client chunk through the header: find it with `grep -l 'data-testid:"avatar"' .next/static/chunks/*.js` and move the import back to the server file.

- [ ] **Step 6: Commit**

```bash
git add src/auth src/components/dart-avatar.tsx src/components/dart-avatar.test.ts src/components/shell/app-header.tsx src/app/layout.tsx src/app/globals.css src/components/grid/render.test.ts
git commit -m "feat(ui): show the viewer's dart as their avatar in the header"
```

---

### Task 4: The pieces: strips, the empty board, the icons; and the Batch 1 gate

**Files:**
- Create: `src/components/icon.tsx`, `src/components/strip.ts`, `src/components/empty-board.tsx`, `src/components/pieces.test.ts`
- Modify: `src/components/grid/flight-sprite.tsx`, `src/app/globals.css`, `src/app/dev/components/page.tsx`
- Test: `src/app/tokens.test.ts` (additions)

**Interfaces:**
- Produces: `Icon`, `IconName`, `stripAttrs`, `EmptyBoard`; the classes `strip`, `stat-plate`, `empty-board`.

Rules:
- **A strip** (§5.6 feed card, `/me`): `class="strip"` with `stripAttrs(kit)`. Radius `--radius-card`; padding 12 px, 18 px on the left; `--board-text`; the felt named by `data-strip` under the felt tile (the `background` shorthand: `var(--strip) var(--felt-tile)`); a 1 px `--gloss` top highlight and a hard 2 px `--board-ring` bottom edge; `overflow: hidden`. Its left edge is the crest cut, 6 px wide: halves, the kit's dark colour over its light (`::before`, `linear-gradient(var(--kit-dark) 50%, var(--kit-light) 50%)`). A strip that is a link presses 2 px (`a.strip:active`). `[data-strip="petrol|blue|plum"]` sets `--strip`; a strip with no attribute is blue.
- **A stat plate** (§5.6 host profile): `class="stat-plate"`: cream, `--board-ink`, radius `--radius-plate`, `inset 0 1px 0 var(--edge-hi), 0 2px 0 var(--plate-edge)`, padding 8 12 10, numeral and label on one baseline, 8 px apart. Its label is `--board-ink-2`.
- **The empty board** (§5.6 empty states): a 160 × 119 px grid of 4 × 3 numberless slots, 1 px gaps, no frame, no kit, no lamp, no gloss, `aria-hidden`. On the wall: `--board-wall-2` slots on `--board-steel` wire. On paper (`surface="paper"`): `--card` slots on `--wire-strong` wire.
- **Icons** (§5.5): eight `<symbol id="icon-…" viewBox="0 0 24 24">` in `FlightSprite`, in the current colour. `icon-share` and `icon-shield` are the approved mockup's paths (lines 361 and 362), path for path; the shield's check takes `var(--icon-key, var(--board-wall))` where the mockup hard-codes `#17161A`. `icon-grid`, `icon-list`, `icon-check`, `icon-sent`, `icon-clock` and `icon-box` have no approved drawing: draw each as a filled silhouette with a 1.25 px keyline in the family of the sound icons, and show all eight on `/dev/components` at 24 px on the wall and on paper for the owner. `FlightSprite` is server markup in the root layout: no first-load JS.
- `/dev/components` gains four sections, none inside `thumb-sizes`: `strips` (one per felt, each with a title line), `empty-board` (both surfaces), `icons`, `avatars` (the three sizes).

- [ ] **Step 1: Write the failing tests.** `pieces.test.ts`:

```ts
it("names a strip by its host's felt and carries the kit for the cut edge, never data-felt", () => {
  expect(stripAttrs({ dark: "plum", light: "lime" })).toEqual({ "data-strip": "plum", style: { "--kit-dark": FLIGHT_COLOURS.plum.face, "--kit-light": FLIGHT_COLOURS.lime.face } });
  // Review Focus 2: a kit the palette's tiers do not know still names a felt.
  expect(stripAttrs({ dark: "yellow", light: "blue" } as Kit)["data-strip"]).toBe("blue");
  expect(Object.keys(stripAttrs(DEFAULT_KIT))).not.toContain("data-felt");
});
it("draws the empty board as twelve numberless slots, decorative, on either surface", () => {
  for (const surface of ["wall", "paper"] as const) {
    const h = renderToStaticMarkup(createElement(EmptyBoard, { surface }));
    expect(h).toMatch(/^<span aria-hidden="true" data-testid="empty-board" data-surface="(wall|paper)" class="empty-board"/);
    expect(h.match(/<i/g)).toHaveLength(12);
    expect(h).not.toMatch(/\d<\/|--kit-|board-lamp|board-glaze/);
  }
});
it("draws an icon from the sprite, decorative, and the sprite holds all eight beside the dart and the three sound icons", () => {
  expect(renderToStaticMarkup(createElement(Icon, { name: "share" }))).toBe('<svg aria-hidden="true" width="20" height="20" class="shrink-0"><use href="#icon-share"></use></svg>');
  const sprite = renderToStaticMarkup(createElement(FlightSprite));
  for (const n of ["share", "shield", "grid", "list", "check", "sent", "clock", "box", "sound", "sound-off", "vibration"]) expect(sprite, n).toContain(`id="icon-${n}"`);
  expect(sprite).toContain('d="M12 15V4M8 7.5L12 3.5l4 4M6 11.5v8h12v-8"'); // the mockup's share, path for path
  expect(sprite).not.toContain("#17161A");
});
it("keeps the new pieces out of the modules the break page loads first", () => {
  const firstLoad = [...files("src/components/shell"), ...files("src/components/grid"), ...files("src/components/break"), ...files("src/components/ledger"),
    "src/components/button.tsx", "src/components/sheet.tsx", "src/components/toast.tsx", "src/components/copy-button.tsx", "src/components/sticky-bar.tsx",
    "src/components/filter-chips.tsx", "src/components/segmented-control.tsx", "src/components/stepper.tsx"].filter((p) => !p.endsWith(".test.ts") && p !== "src/components/shell/app-header.tsx");
  for (const p of firstLoad) expect(readFileSync(p, "utf8"), p).not.toMatch(/from "@\/components\/(icon|strip|empty-board|dart-avatar|just-ran|landing-hero|host\/stat-plates)"/);
});
```

In `tokens.test.ts`:

```ts
it("sets a felt on <main> only: a strip carries data-strip, so no card can repaint the room", () => {
  const withFelt = files("src").filter((p) => !p.endsWith(".test.ts") && /data-felt=/.test(readFileSync(p, "utf8")));
  expect(withFelt.sort()).toEqual(["src/app/b/[id]/page.tsx", "src/app/b/[id]/result/page.tsx"]); // Task 8 adds the profile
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
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement** the three files, the eight symbols, the CSS (`.strip`, `.strip::before`, `.strip > *` positioned above the edge, `a.strip` press, the three `[data-strip]` rules, `.stat-plate`, `.empty-board` and its `i`, all inside the `@layer components` block that holds `.app-header`), and the four dev sections. `tokens.test.ts` has no file walker: copy `files` from `src/lib/feel-rules.test.ts`.

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS.

- [ ] **Step 5: Batch 1 gate.** `pnpm build && pnpm budget`: JS within 20 B of checkpoint 1, CSS at or under 15,400 B. Free port 3000, then `pnpm test:e2e`. Expected: all green with no spec edited (nothing in this batch changes a pinned selector; the header, focus ring and plates are restyled on `/`, `/breaks`, `/h/…`, and plates on every paper route). Then, at 390 × 664 on the e2e server or `pnpm dev`: `/`, `/breaks`, `/h/{handle}`, `/me`, `/host`, `/host/new`, `/account`, a pay sheet and the ledger. Check: no button is a flat slab; a text button on the wall is cream; the tab bar is wall-2 on wall routes and paper on `/host`; Tab moves a cream ring across the wall and a green one inside sheets and the tab bar on paper. A failing spec is fixed in the app or reported, never edited.

- [ ] **Step 6: Commit**

```bash
git add src/components/icon.tsx src/components/strip.ts src/components/empty-board.tsx src/components/pieces.test.ts src/components/grid/flight-sprite.tsx src/app/globals.css src/app/tokens.test.ts src/app/dev/components/page.tsx
git commit -m "feat(ui): add the felt strip, the stat plate, the empty board and the remaining icons"
```

---

## Batch 2: browsing (Tasks 5 to 8)

Ends with `/`, `/breaks` and `/h/{handle}` finished: three whole screens to look at.

### Task 5: Feed cards are strips of their host's felt

**Files:**
- Modify: `src/components/break-card.tsx`
- Test: `src/components/break-card.test.ts` (additions only; its six tests stay as they are)

**Interfaces:**
- Consumes: `stripAttrs`, `Crest`.

Rules (§5.6 "Feed card"):
- The card's one link is the strip: `<Link className="strip flex items-center gap-3" {...stripAttrs(b.kit)}>`. `card-media` keeps its 108 px slot, the 96 px thumbnail, and with a photo the 96 px plate and the 48 px corner board in `card-corner`.
- Title: weight 600, two lines at most. Count: `toGoText(b.open)` in `font-shoulders text-count` (28 / 28, weight 800), cream. Price: `text-small`, `--board-text-2`. Host line: the 20 px halves `Crest` before `hostedByText(hostRef, trustText(b.host))`, `--board-text-3`, as on the break page's media row. The shipped "New host" / "N breaks run" words stay until phase 5.
- No raised or recessed thumbnail cells (they are 12 px), no standing word, no badge.

- [ ] **Step 1: Write the failing tests** (added to the existing `describe`):

```ts
it("is a strip of its host's felt with the halves cut on its edge, and the room is never repainted", () => {
  const h = renderToStaticMarkup(createElement(BreakCard, { b: { ...b, kit: { dark: "plum", light: "lime" } }, cells }));
  expect(h).toMatch(/<a[^>]*class="strip [^"]*"[^>]*data-strip="plum"|<a[^>]*data-strip="plum"[^>]*class="strip /);
  expect(h).toContain(`--kit-dark:${FLIGHT_COLOURS.plum.face}`);
  expect(h).not.toContain("data-felt");
  expect(h.match(/<a /g)).toHaveLength(1);
});
it("sets the count in Big Shoulders at 28 / 28 and puts the host's crest before the host line", () => {
  const h = card({});
  expect(h).toMatch(/class="[^"]*font-shoulders[^"]*text-count[^"]*"[^>]*>12 to go</);
  expect(h.indexOf('data-testid="crest"')).toBeGreaterThan(-1);
  expect(h.indexOf('data-testid="crest"')).toBeLessThan(h.indexOf("Hosted by @jim. New host."));
  expect(h).toMatch(/data-testid="crest"[^>]*width="20"/);
});
it("says nothing about standing, badges or form (phases 4 and 5)", () => {
  expect(card({})).not.toMatch(/Brass|Nickel|Tungsten|badge|form/i);
});
```

- [ ] **Step 2: Run them.** Expected: FAIL; the six existing tests PASS.

- [ ] **Step 3: Implement.** Only `break-card.tsx` changes; drop `py-2` from the link (the strip pads) and the inline cream colours the strip now gives.

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS, all nine.

- [ ] **Step 5: Commit**

```bash
git add src/components/break-card.tsx src/components/break-card.test.ts
git commit -m "feat(feed): draw each feed card as a strip of its host's felt"
```

---

### Task 6: "Just ran", and the feed's empty states

**Files:**
- Create: `src/components/just-ran.tsx`, `src/components/just-ran.test.ts`
- Modify: `src/domain/breaks/feed.ts:90-120`, `src/components/kit-thumb.tsx`, `src/app/breaks/page.tsx`
- Test: `src/domain/breaks/feed.test.ts` (additions), `src/components/kit-thumb.test.ts` (addition), `e2e/pages.spec.ts` (addition)

**Interfaces:**
- Consumes: `EmptyBoard`.
- Produces: `ranBreaks`, `SHORT_FEED`, `JUST_RAN_MAX`, `JustRan`, `KitThumb`'s `glazed`.

Rules (§5.6: "Under a short feed, a 'Just ran' row of 64 px glazed kit boards (each links to its result; one new query) replaces the empty wall"):
- `ranBreaks(tx, { limit, hostHandle })`: main breaks with an active (not voided) draw, status `drawn`, host not banned, newest draw first, optionally one host's (`lower(handle) = lower(hostHandle)`). Three statements whatever the limit: the draws, the prize ranks (`inArray`), the thumbnail cells (`feedThumbs`). No owner, handle or flight is selected. `latestRanBreak` becomes its first row.
- `/breaks` loads `ranBreaks(tx, { limit: JUST_RAN_MAX, hostHandle: params.host })` in its existing transaction, only when the feed has fewer than `SHORT_FEED` strips.
- `JustRan`: `null` with no items; else a `<section data-testid="just-ran" aria-labelledby>` with an `h2` "Just ran" and a wrapping list (8 px gaps). Each item is an `<li data-testid="just-ran-item">` holding one link to `/b/{id}/result`, at least 44 px tall, 76 px wide: `KitThumb` at 64 with `heat={4}` and `glazed`, then "Line N" (the top line; Barlow Condensed 600, cream), then the title (two lines at most, `text-micro`, `--board-text-2`). No handle, no prize, no time.
- `KitThumb`'s `glazed` adds `<span aria-hidden class="board-glaze"><i /></span>` as the frame's last child (the shipped band); nothing else about a thumbnail changes.
- **Empty states** (§5.6: never a sentence alone on the wall): `feed-empty` keeps its `<p>`, its test id and both sentences, and sits beside an `EmptyBoard` in a row (`flex items-center gap-4`); "Just ran" follows when it has items.

- [ ] **Step 1: Write the failing tests.** In `feed.test.ts` (Review Focus 5):

```ts
it("ranBreaks lists ran main breaks newest first, up to the limit, and latestRanBreak is its first", async () => withTx(async (tx) => {
  const [a, b, c] = [await ranFixture(tx), await ranFixture(tx), await ranFixture(tx)];   // the helper the latestRanBreak tests use, drawn in this order
  const two = await ranBreaks(tx, { limit: 2 });
  expect(two.map((r) => r.breakId)).toEqual([c.id, b.id]);
  expect((await latestRanBreak(tx))?.breakId).toBe(c.id);
  expect(two[0]).toMatchObject({ topLine: c.ranking[0], heat: 4 });
  expect(two[0].places[0]).toEqual({ number: c.ranking[0], place: 1 });
  expect(JSON.stringify(two)).not.toMatch(NO_FLIGHT);
  for (const id of [a.buyerId, b.buyerId, c.buyerId]) expect(JSON.stringify(two)).not.toContain(id);
}));
it("ranBreaks leaves out a voided draw, a banned host and a mini break, and keeps to one host when asked", async () => withTx(async (tx) => {
  // one fixture each: voided, banned host, kind 'mini', and two hosts' ran breaks
  expect(ids(await ranBreaks(tx, { limit: 10 }))).toEqual([other.id, mine.id]);
  expect(ids(await ranBreaks(tx, { limit: 10, hostHandle: host.handle!.toUpperCase() }))).toEqual([mine.id]);
  expect(await ranBreaks(tx, { limit: 10, hostHandle: "nobody_here_x" })).toEqual([]);
}));
it("SHORT_FEED and JUST_RAN_MAX are 4", () => expect([SHORT_FEED, JUST_RAN_MAX]).toEqual([4, 4]));
```

`just-ran.test.ts`:

```ts
it("is nothing with no ran break, and one section of result links with glazed kit boards otherwise", () => {
  expect(renderToStaticMarkup(createElement(JustRan, { items: [] }))).toBe("");
  const h = renderToStaticMarkup(createElement(JustRan, { items: [ran("b1", "Chronos 22g", 4), ran("b2", "Blade 6", 10)] }));
  expect(h).toMatch(/<section[^>]*data-testid="just-ran"/);
  expect(h).toContain(">Just ran</h2>");
  expect(h.match(/data-testid="just-ran-item"/g)).toHaveLength(2);
  expect(h).toContain('href="/b/b1/result"');
  expect(h).toMatch(/>Line 4</);
  expect(h.match(/class="board-glaze"/g)).toHaveLength(2);
  expect(h.match(/data-testid="thumb"[^>]*style="[^"]*width:76px/g)).toHaveLength(2);
  expect(h).not.toMatch(/@|\$|data-flight|won by|wins/i);
});
```

In `kit-thumb.test.ts`: without `glazed` the markup equals today's (`toBe` against the render with `glazed: false`) and holds no `board-glaze`; with it, one `board-glaze` after the last cell.

In `e2e/pages.spec.ts`, at the end of the landing test (its host `nh${run}` has one ran break and no open one):

```ts
await visitor.goto(`/breaks?host=nh${run}`);
await expect(visitor.getByTestId("feed-empty")).toContainText(`@nh${run} has no open breaks right now.`);
await expect(visitor.getByTestId("empty-board")).toBeVisible();
const item = visitor.getByTestId("just-ran").getByTestId("just-ran-item");
await expect(item).toHaveCount(1);
await expect(item).toContainText(`Hero ${run}`);
await expect(item.locator("a")).toHaveAttribute("href", `${new URL(url).pathname}/result`);
await expect(visitor.getByTestId("just-ran").locator("[data-flight]")).toHaveCount(0);
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** `ranBreaks` generalises the body of `latestRanBreak` (same `where`, `limit`, one `inArray` for ranks, one `feedThumbs` call for all ids). `JustRan` is a server component.

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/breaks/feed.ts src/domain/breaks/feed.test.ts src/components/just-ran.tsx src/components/just-ran.test.ts src/components/kit-thumb.tsx src/components/kit-thumb.test.ts src/app/breaks/page.tsx e2e/pages.spec.ts
git commit -m "feat(feed): show a Just ran row under a short feed and a board beside the empty state"
```

---

### Task 7: The landing: the poster headline and the hero on its host's felt

**Files:**
- Create: `src/components/landing-hero.tsx`, `src/components/landing-hero.test.ts`
- Modify: `src/app/page.tsx`, `src/app/dev/components/page.tsx` (a new `thumb-enamel` section: 64 glazed and 200 glazed)
- Test: `e2e/pages.spec.ts` (addition)

**Interfaces:**
- Consumes: `stripAttrs`, `KitThumb`'s `glazed`, `LatestRan`.
- Produces: `LandingHero`.

Rules (§5.3, §5.6):
- The headline "Group buys for darts gear." is `font-shoulders font-shoulders-black text-poster` (56 / 52, weight 900), three lines at most at 320 px. It leads the page, with its sentence and the two plates; the hero panel follows, then "Open now".
- `LandingHero`: one link (`data-testid="hero"`, to the result), a strip of the ran break's host's felt, stacked: the kit board at 200 px (`glazed`, heat 4, the bulls as shipped) centred, then the title (600), "Top spot: line N." and the shipped ran line with "Anyone can check the draw." (`--board-text-2`). A 212 px board beside text does not fit a 390 px phone, so the panel is a column.
- The landing's "Open now" strips are Task 5's.

- [ ] **Step 1: Write the failing tests.** `landing-hero.test.ts`:

```ts
it("is one link to the result, a strip of its host's felt, with the 200 px glazed kit board and no holder", () => {
  const h = renderToStaticMarkup(createElement(LandingHero, { hero: { ...ranHero, kit: { dark: "petrol", light: "sky" } }, ran: "Ran 2 hours ago." }));
  expect(h).toMatch(/^<a[^>]*data-testid="hero"/);
  expect(h).toContain('href="/b/b1/result"');
  expect(h).toContain('data-strip="petrol"');
  expect(h).toMatch(/data-testid="thumb"[^>]*style="[^"]*width:212px/);
  expect(h.match(/class="board-glaze"/g)).toHaveLength(1);
  expect(h.match(/data-tone="won"/g)).toHaveLength(1);
  expect(h).toContain("Top spot: line 4.");
  expect(h).toContain("Ran 2 hours ago. Anyone can check the draw.");
  expect(h).not.toMatch(/data-flight|data-felt|@/);
});
```

In `e2e/pages.spec.ts`, in the landing test after the `hero` assertions:

```ts
await expect(visitor.getByRole("heading", { level: 1 })).toHaveText("Group buys for darts gear.");
expect(await visitor.getByRole("heading", { level: 1 }).evaluate((el) => [getComputedStyle(el).fontSize, getComputedStyle(el).fontWeight])).toEqual(["56px", "900"]);
// The 200 px board's top-spot disc keeps a cream centre inside its double ring, as the 96 and 112 px ones do.
const disc = await hero.locator('[data-place="1"] > span').evaluate((e) => e.getBoundingClientRect().width - 2 * parseFloat(getComputedStyle(e).borderTopWidth));
expect(disc).toBeGreaterThanOrEqual(1);
expect(await visitor.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** `page.tsx` reorders its sections and renders `<LandingHero hero={hero} ran={ranText(hero.ranAt, now, zone.tz)} />`; the `h1` swaps `text-wall-display font-extrabold` for the poster classes.

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/landing-hero.tsx src/components/landing-hero.test.ts src/app/page.tsx src/app/dev/components/page.tsx e2e/pages.spec.ts
git commit -m "feat(landing): set the headline as a poster and the newest ran break on its host's felt"
```

---

### Task 8: The host profile: the felt room, the 64 px crest, the stat plates; and the Batch 2 gate

**Files:**
- Create: `src/components/host/stat-plates.tsx`, `src/components/host/stat-plates.test.ts`
- Modify: `src/app/h/[handle]/page.tsx`
- Delete: `src/components/avatar.tsx`
- Test: `src/app/tokens.test.ts` (the `data-felt` scan gains the third file), `e2e/pages.spec.ts:188`, `e2e/layout.spec.ts:95-118` (both from the table) and additions

**Interfaces:**
- Consumes: `Crest`, `feltOf`, `feltViewport`, `kitVars`, `EmptyBoard`, `StatPlates`.

Rules (§4, §5.5, §5.6 "Host profile", §10):
- `<main data-wall data-felt={feltOf(profile.kit)} style={kitVars(profile.kit)}>`: the room is the host's felt, with the textured header, the piping in the kit's light colour and the cream focus ring, all from the shipped `[data-felt]` rules. `export const viewport` becomes `generateViewport`, reading the cached `loadProfile` and returning `feltViewport(d ? d.profile.kit : null)` (the wall for a 404).
- The banner is the top block of that room: the 64 px `Crest` (`data-testid="host-crest"` on its wrapper) and the handle as the `h1` in `font-shoulders text-wall-display` (40 / 40), wrapping inside its column (`min-w-0 break-words`); the display name under it when it differs.
- `StatPlates`: two stat plates in a two-column grid, 10 px apart. Each is one `<p class="stat-plate">`: the numeral in `font-shoulders font-shoulders-black text-stat`, then the label at 14 px, so it reads "7 breaks run", "7 draws verified" (`plural` for 1). `data-testid="stat-run"` and `"stat-verified"`. With no break run it renders nothing and the page keeps `<p data-testid="host-record">No breaks run yet.</p>` ("never 0 breaks run", Plan B).
- Under the plates, in full-contrast text (`--board-text`): `profile-since`, "On Breaks since Dec 2026.", now always shown (the plates carry no date); then the stall line (`host-stall`) when there is one.
- The decorative 16-cell kit board and the black initial disc are removed; `avatar.tsx` has no other user and is deleted.
- "Open breaks": Task 5's strips. With none, an `EmptyBoard` beside "No open breaks right now.". The past count line stays.
- No standing word, collar, season sheet or badge rail, and no space kept for them.

- [ ] **Step 1: Write the failing tests.** `stat-plates.test.ts`:

```ts
it("shows breaks run and draws verified as two plates that read as sentences, and nothing before the first run", () => {
  expect(renderToStaticMarkup(createElement(StatPlates, { breaksRun: 0, drawsVerified: 0 }))).toBe("");
  const h = renderToStaticMarkup(createElement(StatPlates, { breaksRun: 7, drawsVerified: 1 }));
  expect(h.match(/class="stat-plate"/g)).toHaveLength(2);
  expect(h).toMatch(/data-testid="stat-run"[^>]*><b class="[^"]*font-shoulders-black[^"]*text-stat[^"]*">7<\/b> <span[^>]*>breaks run<\/span>/);
  expect(h).toMatch(/data-testid="stat-verified"[^>]*><b[^>]*>1<\/b> <span[^>]*>draw verified<\/span>/);
  expect(h).not.toMatch(/\$|%|rank|standing/i);
});
```

In `tokens.test.ts`, the scan's expected list becomes the three pages. Apply the two e2e rows from the table. Add to the profile test in `e2e/pages.spec.ts`:

```ts
await expect(visitor.getByTestId("host-crest").getByTestId("crest")).toHaveAttribute("width", "64");
await expect(visitor.locator("main")).toHaveAttribute("data-felt", "blue");
await expect(visitor.getByTestId("stat-run")).toHaveCount(0); // nothing has run: the sentence stands in
```

and a new test (Review Focus 3):

```ts
test("the profile and the feed hold the longest handle and title at 360 and 320 with nothing scrolling sideways", async ({ browser }) => {
  // The longest the app allows, as layout.spec.ts:305-306 builds them: a 20-character handle and a 120-character title.
  const longHandle = `${"p".repeat(7)}${run}`;
  const host = await as(browser, `${longHandle}@e2e.test`, "host");
  await composeBreak(host, { title: "Taylor Chronos 24g ".repeat(7).slice(0, 120) });
  for (const width of [360, 320]) {
    const page = await (await browser.newContext({ viewport: { width, height: 640 } })).newPage();
    for (const path of [`/h/${longHandle}`, `/breaks?host=${longHandle}`]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}`).toBe(0);
    }
    const title = page.getByTestId("break-card").first().locator("[data-clamp]");
    expect((await title.boundingBox())!.height).toBeLessThanOrEqual(2 * 24 + 1);
  }
});
```

(The strip's title carries `data-clamp`, added to `break-card.tsx` in this task, so the test never keys on a class.)

- [ ] **Step 2: Run the unit tests.** Expected: FAIL.

- [ ] **Step 3: Implement** as the rules say.

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS.

- [ ] **Step 5: Batch 2 gate.** `pnpm build && pnpm budget`: JS within 20 B of checkpoint 1, CSS at or under 15,700 B. Free port 3000, then `pnpm test:e2e`. Expected: all green; `layout.spec.ts`'s theme-color test now holds `/h/…` to the felt; the photo specs and `mosaic.spec.ts` are untouched and green (the feed card geometry of `photos.spec.ts:286-302` in particular). Then at 390 × 664 and 360 × 640: `/` (with and without a ran break), `/breaks` with five strips, with two strips and "Just ran", and empty; `/h/{handle}` for a host of each felt (set kits on `/account`), with and without runs. Check: each strip's felt is its own host's; the count reads at a glance; the crest's halves match the kit; the piping sits under the header on the profile; nothing is a sentence alone on the wall.

- [ ] **Step 6: Commit**

```bash
git add src/components/host src/app/h src/app/tokens.test.ts e2e/pages.spec.ts e2e/layout.spec.ts
git rm src/components/avatar.tsx
git commit -m "feat(profile): give the host profile its felt, a 64 px crest and stat plates"
```

---

## Batch 3: members and hosts (Tasks 9 to 12)

Ends with `/me`, `/host`, the ledger and `/account` finished.

### Task 9: `/me` data: the host's kit, the viewer's handle on their own cells, the state icon

**Files:**
- Modify: `src/domain/lines/queries.ts:16,41-50,85`, `src/components/me/me-copy.ts`, `src/app/me/card-props.ts`, `src/app/me/page.tsx` (the two `toCardProps` calls only)
- Test: `src/app/me/card-props.test.ts`, `src/components/me/my-break-card.test.ts:14-23` (fixture), `src/components/me/me-copy.test.ts`, `src/domain/lines/queries.test.ts` (additions)

**Interfaces:**
- Produces: `MyBreak["host"].kit`, `stateIcon`, `StateIcon`, `toCardProps(…, me, …)`, `MyBreakCardProps.kit` and `.stateIcon`.

Rules:
- `myLines` selects `hostProfiles.kitDark` and `kitLight` in the join it already makes and returns `host.kit = kitFor(…)`. No new statement.
- `toCardProps` takes `me: { flight, handle }`; every cell gets `holder: me.handle`. These are the viewer's own lines and the viewer's own handle: no other member's handle is selected by `myLines`, so none can be passed (K7). The page reads the handle from `getSessionViewer()` (cached for the request; no query).
- `stateIcon` follows `stateLine`'s branches in the same order: cancelled, an unanswered choice and any other win give `null` (nothing decorates a win); all awards shipped gives `"box"`; unsent lines give `"clock"`; sent lines give `"sent"`; otherwise `"check"`.
- The card's markup is not changed in this task. `Cell` already draws the tag from `holder`, so the chips on `/me` gain their letters now.

- [ ] **Step 1: Write the failing tests.** Apply the Task 9 rows of the table. Add to `card-props.test.ts`:

```ts
it("carries the host's kit for the strip and the viewer's own handle for the tags, and no other member's (K7)", () => {
  const p = toCardProps(g, now, zone, me);
  expect(p.kit).toEqual({ dark: "plum", light: "lime" });
  expect(new Set(p.cells.map((c) => c.holder))).toEqual(new Set(["bex_k"]));
  expect(JSON.stringify(p)).not.toMatch(/"(ownerId|winnerId|holderId)"/);
});
it("draws a colour chip with no letters for a viewer with no handle (Review Focus 1)", () => {
  expect(toCardProps(g, now, zone, { flight, handle: null }).cells.every((c) => c.holder === null)).toBe(true);
});
```

To `me-copy.test.ts`:

```ts
it("stateIcon marks what stands, in stateLine's order, and never decorates a win", () => {
  const won = { rank: 1, itemName: "Chronos", choice: false, pickedAt: null, shippedAt: null };
  expect(stateIcon({ ...base, status: "cancelled", unsent: [5] })).toBeNull();
  expect(stateIcon({ ...base, awards: [{ ...won, choice: true }] })).toBeNull();
  expect(stateIcon({ ...base, awards: [{ ...won, shippedAt: new Date() }] })).toBe("box");
  expect(stateIcon({ ...base, awards: [won] })).toBeNull();
  expect(stateIcon({ ...base, unsent: [5], sent: [3] })).toBe("clock");
  expect(stateIcon({ ...base, sent: [3] })).toBe("sent");
  expect(stateIcon(base)).toBe("check");
});
```

To `queries.test.ts`, in the `myLines` block: a host who picked petrol with sky gives `host.kit` `{ dark: "petrol", light: "sky" }`; a host with no `host_profiles` row gives `{ dark: "blue", light: "yellow" }` (Review Focus 2).

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS; `my-break-card.test.ts` passes with only its fixture changed.

- [ ] **Step 5: Commit**

```bash
git add src/domain/lines src/components/me src/app/me
git commit -m "feat(me): pass each break's kit and the viewer's own handle to My lines"
```

---

### Task 10: `/me` on the wall

**Files:**
- Modify: `src/app/me/page.tsx`, `src/components/me/my-break-card.tsx`
- Test: `src/components/me/my-break-card.test.ts:35-40, 63-72` (table) and additions, `e2e/layout.spec.ts` (the `/me` theme-color lines), `e2e/pages.spec.ts` (additions)

**Interfaces:**
- Consumes: `DartAvatar`, `stripAttrs`, `Icon`, `EmptyBoard` is not used here (the empty `/me` shows the dart).

Rules (§4, §5.6 "`/me`", §5.4):
- `<main data-wall …>` with cream text, and `export const viewport = wallViewport`.
- The head (`data-testid="me-head"`): `DartAvatar` at 56 in the viewer's stored colour (`myFlight`, already loaded) and the `h1`, `@handle`, in `font-shoulders text-wall-title`; with no handle the `h1` reads "My lines". The document title stays "My lines". No form word, no pins.
- Each current break is a strip: `<li data-testid="my-break" className="strip space-y-3" {...stripAttrs(p.kit)}>`. The kit variables sit on that element, never deeper. Inside, in this order, as today: the lead plate (`surface="board"`, 40 px) with the title link and the status pill; the photo notice; the viewer's cells; the state line with its icon; the unpaid note; what is owed; the actions; the note line.
  - The title is the strip's only link named by the title. No "Open the board" plate.
  - The pill is the shipped `StatusPill` on a cream chip (`<span className="rounded-full bg-[var(--board-cream)]">`), the pattern the break page's draft pill uses.
  - Cells: the board cell at 42 px on `--board-steel` wire, `aria-label="Your lines"`, as shipped; the `--wire-strong` override goes.
  - State line: `<Icon name={p.stateIcon} size={16} />` before the words when there is one; `my-state` keeps holding exactly the sentence.
  - "How to pay …" is a cream plate (Task 2's rule); "Give back unpaid lines" and "Keep" are cream text buttons; the confirm box is `rounded-card` with a `--board-steel` border and no paper face.
  - The pay sheet is the shipped paper sheet.
- **No totals**: nothing on the page adds lines, money or wins across breaks. "You owe $10." stays per break, as shipped.
- "Earlier" stays the plain history in a paper card (`bg-card text-ink`), as the result page's "Full order" sits on felt.
- Empty: `me-empty` keeps its sentence and link, beside `DartAvatar` at 72.

- [ ] **Step 1: Write the failing tests.** Apply the two `my-break-card.test.ts` rows; the second becomes:

```ts
it("is a strip of its host's felt: the kit on the strip's own element, your lines on steel wire with your initials, no lamp and no board frame", () => {
  const h = html({ ...owing, kit: { dark: "plum", light: "lime" } });
  const root = h.match(/^<li[^>]*>/)![0];
  expect(root).toContain('data-testid="my-break"');
  expect(root).toContain('data-strip="plum"');
  expect(root).toContain(`--kit-dark:${FLIGHT_COLOURS.plum.face}`);
  expect(h.slice(root.length)).not.toContain("--kit-dark");          // pages.spec reads the card's innerHTML
  expect(h).not.toContain("data-felt");
  expect(h).toContain('aria-label="Line 3, yours, sent"');
  expect(h.match(/data-flight="yellow-kite"/g)).toHaveLength(2);
  expect(h.match(/data-initials="BK"/g)).toHaveLength(2);
  expect(h).not.toMatch(/aria-label="[^"]*(BK|bex_k)/);                // initials are never in a name (K7)
  expect(h).not.toContain('data-testid="lamp"');
  expect(h).not.toContain('data-testid="board-frame"');
});
it("holds one link named by the title, the state's icon before its words, and no paper utility on the strip", () => {
  const h = html(owing);
  expect(h.match(/<a /g)).toHaveLength(1);
  expect(h).toMatch(/href="#icon-clock"[\s\S]*data-testid="my-state">Unpaid\.</);
  expect(h).not.toMatch(/class="[^"]*\b(bg-card|border-wire|text-ink-2)\b/);
  expect(html({ ...owing, stateIcon: null })).not.toContain("#icon-");
});
it("shows no total across breaks: one amount, this break's (Mosaic §9, Enamel §4)", () => {
  expect(html(owing).match(/\$\d/g)).toEqual(["$5"]);
});
```

In `e2e/layout.spec.ts`, inside the theme-color test after the `wall` loop:

```ts
const me = await signedIn(browser, `${buyerHandle}@e2e.test`);
await me.goto("/me");
await expect(me.locator('meta[name="theme-color"]'), "/me").toHaveAttribute("content", "#17161A");
```

In `e2e/pages.spec.ts`, in the My lines test after the `mine` assertions:

```ts
await expect(card).toHaveAttribute("data-strip", "blue");
await expect(buyer.getByTestId("me-head").getByTestId("avatar")).toBeVisible();
await expect(buyer.getByRole("heading", { level: 1 })).toHaveText(`@mb${run}`);
expect(await mine.first().locator('[data-mark="tag"]').evaluate((el) => getComputedStyle(el, "::before").content)).toBe(`"${`MB${run}`.slice(0, 2)}"`);
expect(await buyer.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(23, 22, 26)");
```

and a new test (Review Focus 3 and 5): a member with a line in each of twenty open breaks of one host loads `/me` at 360 × 640: twenty `my-break` strips, all `data-strip="blue"`, no sideways scroll, and `axeViolations` is empty; a second member with no line sees `me-empty` beside an `avatar` 72 px wide. Seed the twenty breaks through `e2e/db.ts`, not the composer.

- [ ] **Step 2: Run the unit tests.** Expected: FAIL.

- [ ] **Step 3: Implement.** `MyBreakCard`'s hooks, handlers, refs and effects are not edited: only its returned markup.

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/me src/components/me e2e/layout.spec.ts e2e/pages.spec.ts
git commit -m "feat(me): rebuild My lines on the wall, each break a strip of its host's felt"
```

---

### Task 11: Host surfaces: the crest on `/host`, its empty state, the raised Paid mark; budget checkpoint 2

**Files:**
- Modify: `src/domain/breaks/queries.ts:92-100`, `src/app/host/page.tsx`, `src/components/ledger/ledger-row.tsx:86,92`, `src/app/globals.css`
- Test: `src/components/host/host-break-row.test.ts:8` (fixture), `src/domain/breaks/queries.test.ts`, `src/components/grid/render.test.ts`, `src/lib/feel-rules.test.ts` (additions)

**Interfaces:**
- Consumes: `Crest`, `EmptyBoard`.
- Produces: `HostBreakRow.kit`.

Rules (§4 "Mosaic §8: `/host`, ledger, sheets", §5.6 "Host surfaces", §6.2 "Paid, the host's tap", §11):
- `/host`, the ledger, the sheets, the composer and `/account` stay paper with the same layout. They already have plates (Task 2) and 12 px cards (Task 1).
- **The crest on `/host`** sits in the title row before "Your breaks", 32 px, from the kit that `listHostBreaks` now returns on each row through a `leftJoin(hostProfiles, …)` in its one statement: `/host` runs no more queries than today. A host with no break has no row and so no crest; the empty state stands there instead.
- **Empty** `/host`: "No breaks yet. Start one with New break." beside `EmptyBoard` with `surface="paper"`.
- **The Paid mark:** the two green "Paid" words in a ledger row (the settled row, line 92, and the just-marked row beside Undo, line 86) gain the class `paid-mark`, and nothing else in that file changes. CSS (`.paid-mark::before`, in the `@layer components` block that holds `.app-header`) draws a 16 px raised mini cell before the word: `--ink` face, a 1 px `--edge-hi` top highlight, a 2 px `--pewter` bottom edge, 6 px from the word. The word stays green at weight 600. No motion: the mark appears with the word when `paidForBuyer` answers, as shipped (K8).
- Nothing celebratory: no `feel` call is added, no fx, no confetti, no new copy. The ledger's "No claims yet. Share the break to get it moving." is a row in a paper list and stays as it is.

- [ ] **Step 1: Write the failing tests.** In `render.test.ts`, in the `LedgerRow` block:

```ts
it("marks both Paid words with the raised mini cell, and changes nothing else in the row", () => {
  const paid = row({ ownerId: "b", handle: "bob", numbers: [7], paid: [7], status: "paid" });
  expect(html(createElement(LedgerRow, props(paid)))).toMatch(/<span class="paid-mark [^"]*text-green[^"]*">Paid<\/span>/);
  expect(html(createElement(LedgerRow, props(alice, { recentlyPaid: true })))).toMatch(/<span class="paid-mark [^"]*text-green[^"]*">Paid<\/span>/);
  expect(html(createElement(LedgerRow, props(alice)))).not.toContain("paid-mark");   // the black Paid action is a button, not the word
  expect(css).toMatch(/\.paid-mark::before \{[^}]*width: 16px; height: 16px;[^}]*background: var\(--ink\);[^}]*box-shadow: inset 0 1px 0 var\(--edge-hi\), 0 2px 0 var\(--pewter\);/);
  expect(css).not.toMatch(/\.paid-mark[^{]*\{[^}]*(animation|transition)/);
});
```

In `feel-rules.test.ts`:

```ts
it("adds nothing but a class name to the ledger row in phase 3: one feel call, no icon, no avatar, no strip (K8, §11)", () => {
  const src = readFileSync("src/components/ledger/ledger-row.tsx", "utf8");
  expect(src.match(/\bfeel\(/g)).toHaveLength(1);
  expect(src.match(/paid-mark/g)).toHaveLength(2);
  expect(src.match(/^import /gm)).toHaveLength(7);
  for (const f of ["src/app/host/page.tsx", "src/components/ledger/ledger-sheet.tsx", "src/components/ledger/waiting-strip.tsx"]) expect(readFileSync(f, "utf8"), f).not.toMatch(/\bfeel\(|use-fx|confetti|DartAvatar/);
});
```

In `queries.test.ts`, in the `listHostBreaks` block: every row of a host who picked plum with lime carries `kit: { dark: "plum", light: "lime" }`; a host with no kit row gets the default; and (Review Focus 5) a host with no break gets `[]`.

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.** In `host/page.tsx`: `{rows[0] && <Crest kit={rows[0].kit} size={32} />}` inside the title row's left group.

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS; `feel-rules.test.ts:70-79` passes unedited.

- [ ] **Step 5: Budget checkpoint 2.** `pnpm build && pnpm budget`. Expected: `first-load js` at most 40 B over checkpoint 1 and never over 209,264 B; CSS at or under 15,900 B. If JS is over the ceiling: `pnpm exec node scripts/measure-first-load.mjs --json` lists the chunks; grep them for `data-testid:"avatar"`, `#icon-`, `empty-board`, `data-strip` to find what leaked into a first-load module, and move that import to its server parent. The two `paid-mark` strings are the only bytes this plan intends there.

- [ ] **Step 6: Commit**

```bash
git add src/domain/breaks/queries.ts src/domain/breaks/queries.test.ts src/app/host/page.tsx src/components/host/host-break-row.test.ts src/components/ledger/ledger-row.tsx src/app/globals.css src/components/grid/render.test.ts src/lib/feel-rules.test.ts
git commit -m "feat(host): put the crest on Your breaks and a raised mark beside the ledger's Paid word"
```

---

### Task 12: `/account`: the avatar and the "Sound and vibration" entry; and the Batch 3 gate

**Files:**
- Modify: `src/app/account/page.tsx`
- Test: `src/components/dart-avatar.test.ts` (switch on the import scan from Task 3), `e2e/pages.spec.ts` (addition)

**Interfaces:**
- Consumes: `DartAvatar`, `FeelLink` (as shipped, no prop added).

Rules (§5.4, §7 "Reached from a footer link on every page … and from `/account`"):
- Under the `h1`, a row with `DartAvatar` at 56 in `account.flight.colour`. It follows a saved colour on the page's own refresh; the picker's live preview is unchanged.
- After the kit picker and before Sign out, a section `data-testid="account-feel"`: an `h2` "Sound and vibration" (`FEEL_TITLE`), one line of help, `SOUND_NOTE`, and `<FeelLink />`. `FeelLink` is not edited (it is first-load code): the page holds two of them, the footer's and this one, each with its own lazily mounted sheet, and tests reach this one through the section.
- Nothing else on `/account`, in the composer or in any sheet changes in this task: their plates and radius came with Tasks 1 and 2 and are checked at the gate.

- [ ] **Step 1: Write the failing e2e addition**, in the first test of `e2e/pages.spec.ts` (the member on `/account`):

```ts
await expect(page.locator("main").getByTestId("avatar")).toBeVisible();
const entry = page.getByTestId("account-feel");
await expect(entry.getByRole("heading", { level: 2 })).toHaveText("Sound and vibration");
await entry.getByTestId("feel-link").click();
await expect(page.getByTestId("feel-sheet")).toBeVisible();
await page.getByTestId("feel-sound").click();
await page.getByTestId("feel-sheet").getByRole("button", { name: "Close" }).click();
await expect(page.getByTestId("sound-toggle")).toHaveAttribute("aria-pressed", "true");
expect(await page.evaluate(() => JSON.parse(localStorage.getItem("breaks.feel")!).sound)).toBe(true);
```

Switch the `it.todo` import scan in `dart-avatar.test.ts` to `it`.

- [ ] **Step 2: Run the unit test.** Expected: FAIL until the page imports `DartAvatar`.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS.

- [ ] **Step 5: Batch 3 gate.** `pnpm build && pnpm budget` (as checkpoint 2). Free port 3000, then `pnpm test:e2e`. Expected: all green; `feel.spec.ts`, `journey-2.spec.ts`, `photos.spec.ts` and `mosaic.spec.ts` untouched and green, their `/me`, `/host` and `/account` steps included, and every axe run on `/me` clean. Then at 390 × 664: `/me` with strips from two hosts of different felts, an owing strip with its give-back confirm open, the pay sheet over it, "Earlier" open, and empty; `/host` with rows and empty; the per-break ledger and the waiting sheet with a row just marked paid and a settled row; `/host/new`; `/account` with the sheet open. Check: on `/me` what is owed reads before anything decorative; the Paid word can no longer be mistaken for the black Paid button; no host surface moved.

- [ ] **Step 6: Commit**

```bash
git add src/app/account/page.tsx src/components/dart-avatar.test.ts e2e/pages.spec.ts
git commit -m "feat(account): show the avatar and open Sound and vibration from the account page"
```

---

## Batch 4: the result, the link preview, the close-out (Tasks 13 to 15)

### Task 13: The result: "Ran … after the board closed", the share and shield icons; budget checkpoint 3

**Files:**
- Create: `src/app/b/[id]/result/ran-copy.ts`, `src/app/b/[id]/result/ran-copy.test.ts`
- Modify: `src/domain/draws/queries.ts`, `src/app/b/[id]/result/load.ts`, `src/app/b/[id]/result/page.tsx`, `src/app/b/[id]/result/reveal.tsx` (one prop, one line), `src/app/b/[id]/result/share-button.tsx`, `src/app/b/[id]/result/verify.tsx:37`, `src/components/copy-button.tsx` (the `label` type only), `src/app/b/[id]/page.tsx:182`
- Create: `src/domain/draws/queries.test.ts` (the folder has none)
- Test: `src/lib/feel-rules.test.ts` (addition), `e2e/pages.spec.ts` (addition)

**Interfaces:**
- Consumes: `Icon`.
- Produces: `lastFilledBefore`, `ranAfterText`, `loadResult().data.closedAt`, `Reveal`'s `note`, `CopyButton`'s `label: ReactNode`, `ShareButton`'s `label`.

Rules (§5.6 "Result"):
- **The line.** "Ran 40 minutes after the board closed.": the active draw's `createdAt` minus the board's closing time. Closing time is the latest `break.filled` event at or before the draw (`lastFilledBefore`, one statement in the result's transaction: `max(created_at)` over `events` for the break and type), else `page.break.filledAt`, else none. `ranAfterText(closedAt, ranAt)`:
  - `null` when `closedAt` is null or after `ranAt`;
  - under one minute: "Ran less than a minute after the board closed.";
  - under 60 minutes: "Ran N minutes after the board closed." ("1 minute");
  - under 48 hours: "Ran N hours after the board closed." (whole hours, rounded down; "1 hour");
  - else "Ran N days after the board closed.".
  It is static, the same for every viewer, and not a `RevealStep`: `reveal-plan.ts` and `revealCues` are not touched. It is passed to `Reveal` as `note` and rendered in a `data-reveal-text` block between the caller banner and the order chips (`<p data-testid="ran-after" class="mt-2 text-small" …>` in `--board-text-2`), so it waits with the rest of the result's text while the reveal plays and no new element animates.
- **Icons** (the mockup's two placements). Share: the break page's `CopyButton` and the result's `ShareButton` take their label as a node built in the server page, `<><Icon name="share" />Share</>`; `CopyButton`'s `label` prop becomes `ReactNode`, a type-only change, so no first-load byte is added. "Check it yourself": `<Icon name="shield" size={22} />` before the words in `verify.tsx`'s summary (a result-only client file).
- The "Ran {time}. Requested by …" paragraph under the board stays as shipped.

- [ ] **Step 1: Write the failing tests.** `ran-copy.test.ts` (Review Focus 4):

```ts
const ran = new Date("2026-12-20T20:00:00Z");
const ago = (ms: number) => new Date(ran.getTime() - ms);
const MIN = 60_000, H = 60 * MIN, D = 24 * H;
it("says how long after closing the draw ran, in the largest whole unit", () => {
  expect(ranAfterText(ago(40 * MIN), ran)).toBe("Ran 40 minutes after the board closed.");
  expect(ranAfterText(ago(MIN), ran)).toBe("Ran 1 minute after the board closed.");
  expect(ranAfterText(ago(59 * MIN + 59_000), ran)).toBe("Ran 59 minutes after the board closed.");
  expect(ranAfterText(ago(H), ran)).toBe("Ran 1 hour after the board closed.");
  expect(ranAfterText(ago(47 * H + 59 * MIN), ran)).toBe("Ran 47 hours after the board closed.");
  expect(ranAfterText(ago(48 * H), ran)).toBe("Ran 2 days after the board closed.");
  expect(ranAfterText(ago(90 * D), ran)).toBe("Ran 90 days after the board closed.");
});
it("never prints zero or a negative gap, and says nothing without a closing time", () => {
  expect(ranAfterText(ago(0), ran)).toBe("Ran less than a minute after the board closed.");
  expect(ranAfterText(ago(59_000), ran)).toBe("Ran less than a minute after the board closed.");
  expect(ranAfterText(new Date(ran.getTime() + 5_000), ran)).toBeNull();
  expect(ranAfterText(null, ran)).toBeNull();
});
```

In the new `src/domain/draws/queries.test.ts` (insert the `events` rows directly with explicit `createdAt` values, one second apart: `appendEvent` stamps the transaction's time):

```ts
it("lastFilledBefore is the last fill at or before the draw: a refill counts, a later fill and another break's do not", async () => withTx(async (tx) => {
  // events for one break: break.filled at t1, break.unfilled at t2, break.filled at t3; another break filled at t3 + 1 s
  expect(await lastFilledBefore(tx, b.id, t4)).toEqual(t3);
  expect(await lastFilledBefore(tx, b.id, t2)).toEqual(t1);
  expect(await lastFilledBefore(tx, b.id, new Date(t1.getTime() - 1))).toBeNull();
  expect(await lastFilledBefore(tx, neverFilled.id, t4)).toBeNull();
}));
```

In `feel-rules.test.ts`:

```ts
it("keeps the reveal a function of its plan: the ran-after line is a slot, and no cue, step or viewer input was added (K2, K3)", () => {
  const src = readFileSync("src/app/b/[id]/result/reveal.tsx", "utf8");
  expect(src).toMatch(/<div data-reveal-text>\{p\.note\}<\/div>/);
  expect(readFileSync("src/app/b/[id]/result/ran-copy.ts", "utf8")).not.toMatch(/feel|viewer|caller|holder|handle|place/i);
  expect(readFileSync("src/components/copy-button.tsx", "utf8")).not.toMatch(/from "@\/components\/icon"|from "\.\/icon"/);
});
```

In `e2e/pages.spec.ts`, in the landing test (its break is ran), as the visitor:

```ts
await visitor.emulateMedia({ reducedMotion: "reduce" });
await visitor.goto(`${new URL(url).pathname}/result`);
await expect(visitor.getByTestId("ran-after")).toHaveText(/^Ran (less than a minute|\d+ minutes?) after the board closed\.$/);
await expect(visitor.getByTestId("share")).toHaveText("Share");
await expect(visitor.getByTestId("share").locator('use[href="#icon-share"]')).toHaveCount(1);
await expect(visitor.getByTestId("verify-fold").locator('use[href="#icon-shield"]')).toHaveCount(1);
```

- [ ] **Step 2: Run the unit tests.** Expected: FAIL.

- [ ] **Step 3: Implement.** `loadResult` calls `lastFilledBefore(tx, id, res.draw.createdAt)` inside its transaction and returns `closedAt: fill ?? page.break.filledAt ?? null`. The page passes `note={text && <p …>{text}</p>}`.

- [ ] **Step 4: Run the tests and the gates.** Expected: PASS; `reveal-plan.test.ts`, `reveal-cues.test.ts`, `reveal-clock.test.ts` and `copy-audit.test.ts` green and unedited (`ran-copy.ts` matches `COPY_MODULE` by its name).

- [ ] **Step 5: Budget checkpoint 3.** `pnpm build && pnpm budget`. Expected: `first-load js` within 20 B of checkpoint 2 (the Share label travels in the page's server payload; `copy-button.tsx` gained a type). If it grew, the icon reached `copy-button.tsx` or `break-interactive.tsx`: move it back to `page.tsx`.

- [ ] **Step 6: Commit**

```bash
git add "src/app/b/[id]" src/domain/draws src/components/copy-button.tsx src/lib/feel-rules.test.ts e2e/pages.spec.ts
git commit -m "feat(result): say how long after closing the draw ran, and add the share and shield icons"
```

---

### Task 14: The link preview: the host's felt and crest

**Files:**
- Modify: `src/domain/flights.ts` (one exported type), `src/domain/breaks/og.ts`, `src/app/b/[id]/og/image.tsx:86,108-111`
- Test: `src/domain/breaks/og.test.ts:52,73`, `src/app/b/[id]/og/image.test.ts:19` (table) and additions

**Interfaces:**
- Produces: `CrestCut`, `OgModel["kit"].cut`.

Rules (§5.6: the OG image "changes two things only … the host's felt as its background and the host's crest beside the handle. No raised edge, no glaze, no 900 weight"; §10):
- `ogModel` returns `kit: { ...grid.kit, cut: "halves" }`. `CrestCut` is a type alias; no runtime constant is added to `flights.ts`, which the break page loads first.
- The image's root background is the host's felt, `FELT_THEME_COLOR[feltOf(m.kit)]` from `src/app/wall.ts`, under the same lamp gradient. No texture (the renderer has no turbulence filter).
- Beside "Hosted by …", the 40 × 20 two-square swatch becomes a 40 px halves crest drawn with boxes, not SVG: a circle (`borderRadius: "50%"`, `overflow: "hidden"`) with a 3 px `TOKENS.boardSteel` rim, its left half the kit's dark face and its right half the light. No gloss, no keyline. `TOKENS` gains no key.
- Nothing else in the image changes: fonts, weights, sizes, the board, the plate, the frame.

- [ ] **Step 1: Write the failing tests.** Apply the three table rows. Add to `image.test.ts`:

```ts
it("paints the host's felt behind the lamp and draws the halves crest beside the host, with no gloss and no 900 weight", () => {
  for (const [dark, felt] of [["petrol", TOKENS.feltPetrol], ["blue", TOKENS.feltBlue], ["plum", TOKENS.feltPlum]] as const) {
    const root = expand(ogImage(model({ kit: { dark, light: "lime", cut: "halves" }, heat: 2 }))) as El;
    expect(root.props.style?.background).toBe(felt);
    expect(root.props.style?.backgroundImage).toBe(`radial-gradient(ellipse at 26% 50%, ${LAMP[2]}, transparent 70%)`);
    const crest = find(root, (e) => e.props.style?.borderRadius === "50%" && e.props.style?.width === 40)!;
    expect(crest.props.style).toMatchObject({ height: 40, overflow: "hidden", border: `3px solid ${TOKENS.boardSteel}` });
    expect((crest.props.children as El[]).map((c) => c.props.style?.background)).toEqual([FLIGHT_COLOURS[dark].face, FLIGHT_COLOURS.lime.face]);
  }
  const text = JSON.stringify(expand(ogImage(model({}))));
  expect(text).not.toMatch(/"fontWeight":900|gloss|rgb\(255 255 255/);
});
it("falls back to the blue felt for a kit the palette does not know (Review Focus 2)", () => {
  const root = expand(ogImage(model({ kit: { dark: "yellow", light: "blue", cut: "halves" } as never }))) as El;
  expect(root.props.style?.background).toBe(TOKENS.feltBlue);
});
```

(`find` walks an expanded element tree; write it beside `expand` if the file has none.) Add to `og.test.ts`:

```ts
it("carries the crest's cut inside the kit and no badge, form or standing key (§9 row 23)", () => {
  const m = ogModel(page(lines), now)!;
  expect(m.kit.cut).toBe("halves");
  expect(JSON.stringify(m)).not.toMatch(/badge|form|standing/i);
});
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run the tests and the gates,** then `OG_PREVIEW=1 pnpm test "src/app/b/[id]/og/image.test.ts"` and look at the PNGs in `.superpowers/og-preview/` (never committed): each kit's felt, the crest round and whole, the title still cream on every felt. If the renderer clips the crest wrongly (a square, or a missing half), fall back to two half-discs with their own corner radii and say so in the commit.

- [ ] **Step 5: Commit**

```bash
git add src/domain/flights.ts src/domain/breaks/og.ts src/domain/breaks/og.test.ts "src/app/b/[id]/og"
git commit -m "feat(og): paint the link preview on the host's felt with their crest"
```

---

### Task 15: Docs and full verification

**Files:**
- Modify: `README.md` ("UI conventions"), `docs/superpowers/specs/2026-10-14-mosaic-ui-design.md` (§4, §8, §9 notes)
- Create: `docs/superpowers/plans/2026-12-25-plan-g-deferred-findings.md` only if a step below records one

- [ ] **Step 1: README, "UI conventions".** Rewrite the first bullet's surface lists: paper surfaces are the ledger, sheets, forms, `/host` and `/account`; wall routes are `/b/{id}`, `/b/{id}/result`, `/h/{handle}` (host's felt) and `/`, `/breaks`, `/me` (neutral). Change "`--radius-card` is still 8 px" to 12 px. Add one bullet for phase 3: `data-felt` is set on `<main>` only and a block in a host's felt is `class="strip"` with `stripAttrs(kit)` (`data-strip`), pinned by a scan in `tokens.test.ts`; the shell rules hang off `html:has([data-wall])` and plates are unscoped; the avatar is `DartAvatar`, the viewer's own colour from the session row, imported in three places only; icons are `<Icon name>` from the sprite and never imported by a first-load client module; `EmptyBoard` stands beside every empty-state sentence; `ranBreaks` feeds the hero and "Just ran"; the ledger's Paid word carries `paid-mark`; the result's "Ran … after the board closed" is `ranAfterText`, a slot outside the reveal plan; the link preview takes `FELT_THEME_COLOR` and `OgModel.kit.cut`.

- [ ] **Step 2: Mosaic spec.** One "Superseded by Enamel (2026-12-09), phase 3" line under each of: §4 and §5 (the kit swatch on the link preview; the neutral header); §8 (`/h/{handle}` on the neutral wall; `/me` on paper with no kit; `/host`, ledger and sheets "unchanged"); §9 (the host record sentence on the profile; `/me` as a plain history only). No other text of that spec changes.

- [ ] **Step 3: Static gates, build and the final budget**

Run: `source ~/.nvm/nvm.sh && nvm use 24 && pnpm lint && pnpm exec tsc --noEmit && pnpm test && pnpm test:concurrency && pnpm build && pnpm budget`
Expected: all green; `first-load js` at or under **209,264 B** and at most 40 B over the 208,941 B this plan started from; `css` at or under **16,000 B** (this plan's cap) and never over 18,412 B; no forbidden marker. Put both numbers in the PR description. Between 16,000 and 18,412 B of CSS the build is green but over the plan's cap: report which rules cost most (`gzip -9` of the diff's added CSS) and ask the owner before merging, because phases 4 and 5 need the rest. Never raise an allowance.

- [ ] **Step 4: The whole Playwright suite.** Free port 3000, then `pnpm test:e2e`.
Expected: all green; every axe run clean. A failing spec is fixed in the app or reported, never skipped or edited beyond the table.

- [ ] **Step 5: Confirm the untouched list is untouched**

Run: `git diff --stat 71017df -- "src/app/b/[id]/result/reveal-plan.test.ts" "src/app/b/[id]/result/reveal-clock.test.ts" "src/app/b/[id]/result/dart.test.ts" "src/app/b/[id]/result/reveal-cues.test.ts" src/components/grid/cell-moments.test.ts src/components/grid/moments-render.test.ts src/components/grid/motion-css.test.ts src/components/break/claim-bar.test.ts src/components/button.test.ts src/lib/copy-audit.test.ts src/lib/motion.test.ts e2e/mosaic.spec.ts e2e/journey-1.spec.ts e2e/journey-2.spec.ts e2e/photos.spec.ts e2e/photo-strip.spec.ts e2e/feel.spec.ts "src/app/b/[id]/result/reveal-plan.ts" "src/app/b/[id]/result/reveal-cues.ts" src/components/shell/tab-bar.tsx src/components/shell/nav-links.tsx src/components/shell/feel-link.tsx src/components/button.tsx src/components/sheet.tsx src/lib/feel.ts`
Expected: no output beyond what the phase 2 polish in the working tree had already changed before Task 1 (record that baseline with the same command before starting). Then `git diff 71017df -- e2e/layout.spec.ts` shows only the theme-color test, and `git diff 71017df -- src/app/tokens.test.ts src/components/break-card.test.ts src/lib/feel-rules.test.ts` shows the table's edits and additions only.

- [ ] **Step 6: Phone-width screenshots of every screen the phase changed.** With the e2e build serving (or `pnpm dev` on seeded data), at 390 × 664 and again at 360 × 640, save to `.superpowers/screens/phase-3/` (ignored by git) with `pnpm exec playwright screenshot --viewport-size=390,664 --full-page <url> <file>` for public pages and a signed-in context for the rest:
  - `/` with a ran break and open breaks; `/` with neither.
  - `/breaks` with five or more strips; with two strips and "Just ran"; empty; filtered to a host with nothing open.
  - `/h/{handle}` on petrol, blue and plum, with runs (plates) and without (the sentence); with no open break.
  - `/me` with strips from two felts (unpaid, sent, paid, ran with a win), the give-back confirm open, the pay sheet open, "Earlier" open; `/me` empty.
  - `/host` with every group; `/host` empty; the waiting sheet; the per-break ledger with unpaid, just-paid and settled rows; a ledger row expanded.
  - `/host/new` top and bottom; a draft's edit page; the Edit photos sheet.
  - `/account` as a member and as a host; the "Sound and vibration" sheet from it.
  - `/b/{id}` and `/b/{id}/result` once each, to confirm they did not move (the 390 × 664 budget is `layout.spec.ts`'s); the result's first screen with the ran-after line.
  - The OG PNGs from Task 14 Step 4; `/dev/components`.
  Look at each beside the mockup's Feed and My lines scenes. Check, and note anything off in the PR: no grey admin surface is left on a wall route; every felt is its host's; nothing is a sentence alone on the wall; no button is a flat slab; the tab bar's current tab reads without colour; `/me` shows no total; no host surface gained anything celebratory; nothing blurs.

- [ ] **Step 7: Owner approvals before merge (§5, §13).** In the PR, link `/dev/components` and ask the owner to approve the six icons drawn without a mockup (grid, list, check, sent, clock, box) and the vibration icon still waiting from phase 2. List "Calls made" items 3, 7, 9, 14 and 19 as the ones most worth a second look.

- [ ] **Step 8: Commit the docs**

```bash
git add README.md docs/superpowers
git commit -m "docs(enamel): phase 3 conventions and the Mosaic notes it supersedes"
```

---

## Calls made in this plan

1. **A strip is `data-strip`, never `data-felt`,** and one class, `.strip`, serves the feed card, the landing hero and the `/me` card. `data-felt` stays on `<main>` and is pinned there.
2. **The texture now covers every wall route** (the spec's one `body` rule; the mockup textures the whole device), merging the rule phase 1 kept separate.
3. **The cream focus ring applies on every wall route,** not only on felts: strips put felt on the neutral wall, where green is under 3:1. Green stays inside paper surfaces; the tab bar on a wall route takes cream.
4. **The header avatar is 36 px** (a 24 px dart), the mockup's size; `/me` and `/account` use 56 and the empty `/me` 72, the spec's sizes. The mockup's 64 px `/me` avatar is not used.
5. **The flight colour rides on the session row** (`syncUser`'s existing select); an unknown colour falls back to blue instead of throwing in the root layout.
6. **The tab bar's current tab** is a 3 px cream bar, 44 % of the tab wide, 9 px above the bottom edge, with weight 600 against 500; CSS only, the component is untouched.
7. **Plates on paper are scoped by ancestor** (`.bg-card`, `.bg-paper`, `dialog`), as in phase 1, not by a new surface attribute: `Sheet` and `StickyBar` are first-load code with 323 B left. Text buttons on the wall turn cream by the same test.
8. **Feed filter chips and the host select keep their shipped look.** The spec's phase 3 row does not name them and `FilterChips` is first-load code shared with the ledger.
9. **"Just ran" shows on `/breaks` only, when fewer than 4 strips are listed, with up to 4 boards;** with a host filter it lists that host's ran breaks. Each item shows the glazed 64 px kit board, "Line N" and the title: no handle, prize or time. It reads three statements, not the spec's "one new query".
10. **`latestRanBreak` is the first row of `ranBreaks`,** so the hero and the row cannot disagree.
11. **Thumbnail cells are never raised or recessed** (12 px cells); only "Just ran" and the hero board carry the static glaze band.
12. **The landing leads with the poster headline;** the hero panel follows, stacked (board over text), because a 212 px board beside text does not fit 390 px.
13. **On the profile the room is the felt and the "banner" is its top block,** not a card: §4 and §10 make the whole route felt. The decorative 16-cell kit board is removed with the initial disc.
14. **Stat plates show only once a break has run;** before that the shipped "No breaks run yet." stays ("never 0 breaks run"). The line under them keeps the shipped words "On Breaks since Dec 2026." and is always shown (see Problem 9).
15. **Stat plates use a literal `0 2px 0 var(--plate-edge)`;** `--shadow-plate` stays undefined, as the owner ruled in phase 1.
16. **`/me`'s `h1` is the viewer's handle** beside the avatar; the document title stays "My lines". No "Open the board" plate: the title is the strip's one link.
17. **`/me`'s status pill is the shipped `StatusPill` on a cream chip;** "Earlier" stays a paper card on the wall, as "Full order" does on the result.
18. **The crest on `/host` comes from the first row of `listHostBreaks`,** so `/host` runs no extra query; a host with no break sees the empty board and no crest.
19. **Icon placements:** share on both Share plates and shield on "Check it yourself" (the mockup's two); clock, sent, check and box before the state line on `/me` strips (`stateIcon`); grid and list are drawn and shown on `/dev/components` but placed nowhere (see Problem 6). A win gets no icon.
20. **The raised Paid mark is a 16 px ink square with a `--edge-hi` top and a `--pewter` bottom edge,** drawn by CSS before both green "Paid" words through one class; the ledger's per-line mini cells are untouched.
21. **The ledger's "No claims yet" row and its other in-list empty rows stay as shipped:** each is a row in a paper list, not a sentence alone on the wall, and the file is first-load code.
22. **The `/account` entry is a second `FeelLink` under its own heading,** reached in tests through `account-feel`; `FeelLink` gains no prop.
23. **"Ran … after the board closed" counts from the last `break.filled` event at or before the draw,** falls back to `breaks.filled_at`, and is omitted when neither exists or the gap is negative. Units: minutes under an hour, whole hours under 48, then days. It sits between the caller banner and the order chips, in a `data-reveal-text` block.
24. **The link preview's crest is drawn with boxes** (Satori), rimmed in `--board-steel`, with no gloss; the felt has no texture; `TOKENS` gains no key.
25. **`OgModel.kit.cut` is typed `"halves"`** (`CrestCut`), a type with no runtime list; phase 4 widens it with the picker.
26. **Empty board:** twelve numberless slots, 160 × 119 px, steel wire on `--board-wall-2` on the wall and `--wire-strong` on card on paper; no frame, kit, lamp or gloss.
27. **CSS cap for this plan: 16,000 B** of the 18,412 B ceiling, leaving room for phases 4 and 5.
28. **Extra test files** beside the edits §10 names: `dart-avatar.test.ts`, `pieces.test.ts`, `just-ran.test.ts`, `landing-hero.test.ts`, `stat-plates.test.ts`, `ran-copy.test.ts`.

## Problems found

1. **The CSS budget is a phase 3 constraint the spec does not name.** The stylesheet is one file for every route, so every rule this phase adds for `/me`, the feed and the profile is first-load CSS on `/b/[id]`: 14,423 B measured, 18,412 B ceiling, 3,989 B left for phases 3, 4 and 5 together. **Resolution:** Call 27, checkpoints at each batch gate, and the "one named rule over repeated utility strings" constraint.
2. **Only 323 B of first-load JS is left** (208,941 of 209,264 B, measured from the existing build), and the ledger row, the filter chips, `Sheet`, `Button`, `CopyButton` and the shell's client files are all in the break page's first load (confirmed by finding their test ids in the route's chunks). **Resolution:** this plan adds one class name there and nothing else; restyling is CSS; new components are server-side or `/me`-only; three budget checkpoints.
3. **A felt strip cannot use `data-felt`.** Every phase 1 rule is `html:has([data-felt="…"])`, so one feed card with `data-felt="plum"` would turn the whole `/breaks` page plum, header included. **Resolution:** Call 1, pinned by a source scan.
4. **`/host` cannot draw its crest without the host's kit, and §11 says `/host` runs no more queries than today.** `hostKit` exists but is a separate statement. **Resolution:** Call 18. If the owner wants the crest for a host with no breaks too, it costs one primary-key lookup.
5. **"At most five Big Shoulders uses a page" (§5.3) against a count in Big Shoulders on every feed strip (§5.6).** A feed of six strips uses it seven times. **Resolution:** built as §5.6 draws it; read the limit as five roles a page (title, count, numeral, poster, caller), not five instances. The owner should confirm, or the count goes back to Barlow Condensed.
6. **Six of the eight remaining icons have no approved drawing and the spec gives none a place.** The mockup holds share and shield only (lines 361 and 362); §5 says artwork is approved before it is built. Grid and list belong on the break page's Grid/List control, which is first-load client code on a page that is not in this phase. **Resolution:** Call 19; all eight are drawn in the sprite (server markup) and shown on `/dev/components` for approval; grid and list wait for a phase with JS headroom or a ruling that the control keeps words.
7. **`e2e/mosaic.spec.ts` (untouched) pins the hero's old size.** Lines 247 to 253 measure exactly two top-spot discs in the dev page's `thumb-sizes` section and its comment says the landing hero is 112 px. **Resolution:** that section stays as it is; the 200 px and 64 px boards go in a new section and the 200 px disc is measured on the real landing page in `pages.spec.ts` (Task 7).
8. **The untouched photo specs fix the feed strip's geometry.** `photos.spec.ts:286-302` and `:428` hold `card-media` to 108 px, the thumbnail's inline width to 108 px and the title's left edge to one value with or without a photo. **Resolution:** the strip keeps the media slot exactly (as §5.6 says) and pads around it.
9. **"Hosting since Dec 2026." is not a fact the database holds.** `HostProfile.since` is `users.created_at`, the month the person joined; the host role is granted later by hand. **Resolution:** Call 14 keeps the true sentence. If the owner wants "Hosting since", it needs the date of the `user.role_changed` event or of the first break.
10. **The mockup's strips and plates carry blurred drop shadows** (`0 16px 20px -14px`), and §5.1 says nothing blurs except the lamp. **Resolution:** hard edges only; the strip's bottom edge is `--board-ring`, because `--edge-lo` (black at 22 %) does not show on the wall.
11. **The spec's raised edge does not show on the ledger's Paid face.** Paid on paper is `--ink`; `--edge-lo` on black is invisible. **Resolution:** Call 20 (the ink plate's edges).
12. **Wall text colours need unlayered overrides again.** The tab bar (`bg-card border-wire`), text buttons (`text-ink`) and the status pill carry paper utilities that outrank layered CSS, as the header did in phase 1. **Resolution:** Tasks 1 and 2 for the first two; the pill sits on a cream chip.
13. **The avatar needs data the shell does not load.** `syncUser` selects no flight column and `Viewer` has none (`src/auth/session.ts:12,37`). **Resolution:** Call 5; `viewer.test.ts` and one `render.test.ts` fixture change.
14. **`FeelLink` cannot be reused on `/account` without a duplicate test id.** It hard-codes `data-testid="feel-link"` and is first-load code. **Resolution:** Call 22.
15. **`Reveal` has no place for the ran-after line.** The banner, the chips and Replay's row are all inside the client component. **Resolution:** one `note` slot; it is result-only code, off the measured route.
16. **The strip's cut edge on a strip of the same host's room.** On `/h/{handle}` the open breaks are strips of the felt the room already is, so they are told from the room only by their top highlight, bottom edge and cut. **Resolution:** accepted; check it by eye at the Batch 2 gate, and if it reads flat, the profile's strips take `--board-wall-2` behind the tile (one rule).
17. **`break-card.test.ts`'s first test is named "exactly today's card".** It still passes (it compares two renders of the same code), but its name will be wrong. **Resolution:** left untouched in this plan; rename when the file is next opened.
