# Breaks UI, third design: "Enamel" (game feel)

Status: draft for the owner's review (2026-12-09), revised the same day after a builder's check; the
rulings from that check are written in as the design and listed in §14. Merges three designers' proposals
(visual world, game feel, progression) into one design. Amends `2026-10-14-mosaic-ui-design.md` ("Mosaic")
and, where named, `2026-10-13-dart-breaks-platform-design.md` ("platform"). Anything in Mosaic that §4 does
not list stands unchanged. Grounded in 100 screenshots of the running app taken today (scratch, not in the
repo) and in the code on `feat/game-feel` (baseline green, 1,227 tests). Earlier panel notes:
`.superpowers/design/`.

## 1. Intent and why

October, the owner: "Something like this should almost be game like." They wanted feel of play, a richer
visual world, and game structure with progress that feels earned. The panel answered with Mosaic, a
restrained design that banned sound, vibration, celebration and anything travelling over the board, and
deferred all earned progress. December 9, the owner, after using it: "gamify that and make it as fun as
possible with a much better and more attractive UI."

The screenshots agree: the board has character and the reveal works, but `/me`, `/host`, the ledger and the
profile read as a grey admin tool, buttons are black slabs, a short feed is a thumbnail above 500 px of
empty wall, and nothing a member or host does is answered with more than a fade.

The owner approved a new line today (§3): **everything a darts night has is now allowed, and nothing a
casino has is.** **The one memorable element:** every board is an enamel pin in its host's colours. It fills
cell by cell; when the last line is paid it gets glazed, to a cheer; and the people who run and pay for
breaks reliably earn pins of their own.

## 2. Goals, non-goals, anti-goals

Goals:

1. Every action a member takes (select, claim, send) is answered within 100 ms by motion, and by sound and
   vibration when they are on.
2. A board filling and a draw completing are celebrations the whole room shares, identical for every viewer.
3. No screen is grey: each break, result and host profile is a room in its host's colours.
4. Progress exists and is earned by reliability and taking part: badges, standing, form, seasons, a shelf.
5. The host's work is no slower than today (§11).

Non-goals: Show mine (still waits, Mosaic §13); feedback and "would buy again"; reports; messaging;
notifications; an in-app motion switch (the OS setting governs); flight prints; receipt confirmation; a
desktop-specific layout; any change to board geometry, the draw, the verifier or money handling.

Anti-goals (the design has failed if any happens): the product reads, sounds or paces like a game of chance to
a member, a host, a stranger or a lawyer; a member buys a line, or one more, because progress, sound or motion
rewarded it; a viewer feels they "nearly won", or the show differs by what the viewer holds or which place is
called; a phone buzzes for something its holder did not just do; a sound plays that the viewer did not opt
into; a host waits for an animation; standing pushes hosts to run more breaks rather than cleaner ones.

## 3. The line, as testable rules

Each rule has an id; §9 turns the K and P rules into acceptance criteria.

**Lifted (allowed from now on):**

- **L1 Sound**, only through `feel()` (§7): a switch that persists, off by default, never before a gesture.
- **L2 Vibration**, only through `feel()` and **only in direct response to the viewer's own gesture** (a tap
  on a cell, Claim, "I've sent it", Replay, Share, seating a badge, the host's Paid tap); never for a board
  filling, a draw starting, a line ticked paid or anything else another person did.
- **L3 Celebration**, twice only: when a board closes, and once when a draw is complete (a cheer or a roar,
  confetti from one lazy canvas). A prize place gets a lamp pulse, never a celebration of its own.
- **L4 Travel.** Only these may cross the board: one claim flight, one paid check mark, the dart with two
  trailing ghosts, the impact ring, the glaze pass, confetti.
- **L5 A bolder world** (§5) and **L6 earned progress** (§8): badges, host standing (the "host levels"),
  member form, seasons, a shelf.

**Kept (the legal non-negotiable: a break is a paid draw):**

- **K1 Nothing borrowed from gambling.** No wheel, reel, spin, slot or roulette pacing, card flip, pack
  opening, tap-to-reveal, scratch-off, near miss, fake-out, odds, "1 in N", jackpot or winnings language.
- **K2 The draw is an audited record, read out and thrown.** The reveal's plan, order and timings do not
  change (`reveal-plan.test.ts` untouched). The result is in the DOM first. Skip is always there.
- **K3 One room, one show, one cue set.** Every reveal cue is a pure function of the reveal plan; no viewer
  data reaches it, so the winner and a stranger get the identical show. Every prize place gets the same thud,
  vibration, ring and kick: nothing is bigger for the top spot. The crowd bed holds one constant level from
  lights-down to the end and never drops to silence before a throw.
- **K4 Nothing cycles, chases, flickers or highlights numbers in sequence, and nothing dramatises a number the
  server chose.** A random pick just lands: no flight, no whoosh, no stagger. The read-out is one continuous
  sound, never a click per number.
- **K5 Gambling-neutral copy** ("group buy", "lines"; §9 widens the audit); the platform never handles money.
- **K6 Flights, kits and crest cuts are a free fixed set**, open to all from day one: never earned, bought,
  rare, seasonal or changed by standing.
- **K7 Holder privacy.** Flights reach only viewers who already see holders (`shapeGrid` stays the one gate).
  No badge, form or standing ever sits on a cell or beside a flight.
- **K8 The host never waits.** The ledger's Paid click handler calls `feel('tick', e)` as its first statement,
  then starts the shipped transition; no optimistic state is claimed (the row changes when `paidForBuyer`
  answers, as today). No animation holds an input; a host's tap gets at most one `tick` and one 10 ms buzz.
- **K9 The floor.** 390 px in Facebook's in-app browser; WCAG 2.1 AA; shape-first states; 44 pt targets;
  `prefers-reduced-motion` honoured; animate on change, never on mount (the two shipped once-per-viewer
  exceptions stand: board full, the reveal).
- **K10 The winner's colour stays in its cell and the banner.** Confetti is kit colours and cream, falls
  across the whole board, and is never centred on a cell.

**The progression rule (new):**

- **P1** Progress rewards reliability and taking part only: paying on time, clean verified draws, shipping on
  time, checking a draw, a first break.
- **P2** Never lines bought, money spent, breaks entered as a count, or wins; no win counts, rates or runs.
  Every member badge can be earned from one break's worth of behaviour or from an action that is not a
  purchase; none grows with the number of paid breaks entered.
- **P3 The goal test.** A badge is shown before it is earned (outline, progress, checklist) only if it can be
  completed with zero new claims. Every other badge is announced only after it is earned.
- **P4 The unit is the break, never the line**, and **P5 count never scales a reward**: one claim gives one
  flight, one sound and one buzz whether it is 1 line or 5; lines ticked paid give one check mark and one pop.
  A tap on a cell is its own gesture and gets its own tick.
- **P6 Progress never touches a draw or the catalogue:** no bonus lines, discounts, early access, cosmetics.
- **P7 No urgency** (no countdown, "ends in", daily reward, or member badge for acting faster than the payment
  window; nothing lost at a season's close; nothing that lapses for not buying), **no streaks** (each badge is
  held once, nothing stacks) and **no ranking** of members against members or hosts against hosts.

## 4. What this supersedes

| Rule (source) | Was | Now |
|---|---|---|
| Mosaic §3, §7 Never: confetti, sound, vibration, flashing | Banned | Allowed under L1 to L3, §6 and §7. No strobing: one lamp pulse per throw, at most three per reveal, 1.3 s apart or more |
| Mosaic §3: "Nothing travels across the cells" | Banned outright | K4 replaces it; only the L4 pieces travel |
| Mosaic §3 "Records, not rewards"; §9 out of scope | Levels, tiers, trophies gated on the reputation plan | §8. Streaks, win counts and anything readable as odds stay out |
| Mosaic §2: "no texture, no sheen" | None | One felt texture tile; gloss at 24 px and up and one board glaze (§5.1). Still no title underline |
| Mosaic §4 type: Big Shoulders 800, at most three uses a page | 800; three | 800 and 900; five. Still sentence case, never on buttons or labels |
| Mosaic §4 lamp: alpha never above 0.20, never pulses | Hard cap | The five steps keep the cap. One exception: `--lamp-hit` 0.32 for 120 ms at each landing, result page only |
| Mosaic §4, §5: kit swatch 20 × 10; legend minis 16 px | As written | The host's crest at 20 px (§5.4); minis 20 px at 390 (16 stays at 360; Mosaic §8 budget table: legend row 8 + 20). Empty last-row slots stay `--board-wall-2` |
| Mosaic §7 Claim commits: each line drops over 160 ms, landings 50 ms apart | 50 × i, then the drop | One flight travels first and **replaces the drop**: cell i sets at 180 + 50 × i ms with the shipped squash and glint (last of five at 380). A random claim sets every cell at once. Pay sheet still at the last landing or 400 ms |
| Mosaic §7 Never list | As written | §9 here |
| Shell (shipped): header is paper on every route; `:focus-visible` is `--green` everywhere | As shipped | Header is opaque `var(--felt)` on wall routes; the focus ring is cream on felt (§5.5) |
| Mosaic §8: wall routes share `--board-wall` | One neutral wall | `/b/{id}`, `/b/{id}/result` (phase 1) and `/h/{handle}` (phase 3) take the host's felt; `/` and `/breaks` stay neutral |
| Mosaic §8: `/me` is paper, no kit | Paper | From phase 3, a wall route (neutral); each break is a strip of its host's felt; gains the shelf in phase 4 |
| Mosaic §8: `/host`, ledger, sheets "unchanged, no new motion" | Frozen | Still paper, same layout. They gain plate buttons, the crest on `/host`, the raised Paid mark, a 200 ms sheet rise, `tick` and a 10 ms buzz on the host's own tap |
| Mosaic §8, §9: result headline 40 / 40; host record sentence | Text | Poster line number (§5.6); two stat plates and standing (§8.3). The stall line stays |
| Mosaic §9: `/me` is a plain history | History only | History stays; shelf and form added. Still no totals of lines, money or wins |
| Mosaic §11: no canvas, particles, audio, vibration, texture image | Banned | One lazy confetti canvas, one lazy fx layer, lazy synth voices, one inline texture tile. Still no blur beyond the lamp, no animation library |
| Mosaic §11 budget: first-load JS, CSS unchecked | base + 4,036 B | §10: CSS gains a checked allowance in phase 1; JS becomes base + 6,144 B in phase 2 |
| First design §5: sheets and toast have no motion | Static | Rise over `--dur-sheet` on `transform` and `opacity` |
| Platform §11: buyer stats shown to hosts (breaks, lines paid, overdue, released, wins); `host_stats` headline; feedback; receipt | Specified, unbuilt | The form word only, no counts, no wins (§8.1); standing and the season sheet (§8.3). Feedback and receipt confirmation stay deferred |

Kept, restated because this design works beside them: board geometry and `columnsFor` (44.75 px cells, 1 px
wire, the box-shadow frame); every Mosaic §5 state mark; the flight palette and its frozen keys; the
visibility rule (Mosaic §6) and the OG model's typed input; the caller copy set; the reveal timeline; "N to
go"; every existing copy-audit rule and token value; five font files; the photo plate rules.

## 4a. Amendment: initials and darts replace the flight glyph (owner, 2026-12-09)

The owner saw the mockup with Mosaic's flight glyphs and rejected two things: the abstract glyph shapes, and
the flight as a member's identity and "this is yours" marker. The reworked mockup (initials tags, a drawn dart)
was approved the same day. **This section overrides every later mention of a flight glyph, a flight shape or a
flight avatar**; where §5 to §13 still say "flight" for a thing drawn on screen, read it through this section.
The word "flight" survives in code and in the database as the name of a member's colour.

- **A member's identity is a colour and their initials.** The eight colours and their frozen keys stay
  (`users.flight_colour`, `FLIGHT_COLOURS`). The four shapes are no longer drawn anywhere.
  `users.flight_shape`, its CHECK, `FLIGHT_SHAPES` and `shownFlights` stay in the schema and domain untouched
  (no migration); `data-flight` on a cell stays as it is. Nothing new reads the shape.
- **Initials** come from the handle by one pure rule, `initialsOf(handle)` in `src/domain/initials.ts`: split
  on anything that is not a letter or digit; with two parts or more, the first character of the first two
  (`treble_tess` → `TT`); otherwise the first two characters (`bullseyebex` → `BU`); upper-cased; a
  one-character handle gives one character; no handle gives an empty tag (colour only). Nothing is stored.
- **The tag replaces the glyph on the board** (member view only), top-right, in the glyph's slot: Barlow
  Condensed 600, 12 px on a 44 px cell, two characters at most. Taken and sent: the holder's colour as the tag's
  ground, the colour's ink for the letters, a 1 px ink keyline so the hatch never crosses it. Paid: letters only
  in the number's ink, straight on the flooded face. Won: the coloured tag with a 1 px cream keyline, above the
  bull. Overdue: the "!" still takes the slot. Yours is still said by the ring and the sent mark, not by the
  tag. **Your own paid line carries no tag** (ruling after the build): the face is your colour and the ring
  says it is yours, and 12 px letters inside the ring collide with a two-digit number. Below 24 px (legend minis, thumbnails) the tag is a plain colour chip with no letters, or absent.
- **Kit view** (a viewer who sees no holders) draws no glyph and no tag: the hatch, the band and the flooded
  kit-dark face already carry taken and paid. Initials are holder data and leave the server only where
  `holder` does today (`shapeGrid` stays the one gate, K7).
- **The dart.** One drawn dart (tip, barrel, shaft, a flight in the member's colour; a `<symbol>` in the
  sprite) replaces the flight glyph wherever a single member was shown by it: the caller banner on the result
  page (phase 1), the travelling piece of a chosen claim (phase 2; it points along its path), and the avatar in
  the header, on `/me` and `/account` (phase 3). The reveal's shipped dart is unchanged.
- **The picker** on `/account` offers the eight colours only, from phase 1; the stored shape is carried through
  unchanged. Its preview cells show the tag. The badge "On the oche" reads "You picked your colours."
- **Rules.** K6 reads "colours, kits and crest cuts"; K7 reads "initials reach only viewers who already see
  holders"; L4's "one claim flight" is one dart. Decision 4 stands (no prints). The colour-blind collision
  rule that shifted shapes no longer shows; initials carry the difference that shape did, and two holders with
  the same colour and initials are told apart by the List view, as two same-flight holders were before.

## 5. Visual world

**Artwork is approved before it is built.** The six crest cuts, the icon set, the ten badge pictograms, the
notched collar and the §7 sound set are not built from this text. Each is shown, and the sounds played, in one
interactive mockup, `docs/superpowers/specs/mockups/2026-12-09-enamel.html`, and the owner approves the
relevant part there before the phase that uses it merges (§13).

### 5.1 Material and light

Darts leagues hand out enamel pins, and a dartboard is already cloisonné: steel wire holding flat colour. One
material covers the board, the crest, the badges and the buttons.

- **One light, top-left.** Raised things carry a 1 px top highlight (`--edge-hi`) and a 2 px hard bottom
  edge (`--edge-lo`). Nothing blurs except the shipped lamp.
- **Two finishes.** Unglazed is flat (open cells, hatch, paper). Glazed is raised (paid cells, plates,
  crests, badges). Finish is a second cue on top of the Mosaic marks, never the only one.
- **Gloss rule (ruling).** A hard-edged gloss highlight is drawn only on things 24 px and larger (crests,
  badges, plate buttons) and once across a closed board. Cells never carry their own gloss: fifty 44 px
  triangles beside the hatch read as noise, and a shine on every paid cell nears slot-machine polish.
- **Felt.** One 128 × 128 `feTurbulence` SVG tile as a CSS data URI (`--felt-tile`, under 1 KB, its alpha baked in by
  the filter's own table rather than one flat value), set as
  `background-image` in the same `body` rule that paints `background-color: var(--felt)`. `html` and `body`
  paint the page (the 600 px `<main>` does not), so it covers the viewport and overscroll. No pseudo-element,
  no JS.

### 5.2 Tokens

No existing token changes value. New names, each mapped in `@theme inline`, pinned in `tokens.test.ts` and
mirrored in `flights.ts` `TOKENS` where the OG route needs them. Contrast computed with `src/lib/contrast.ts`.

| Token | Value | Use | Contrast |
|---|---|---|---|
| `--felt-petrol` | `#053547` | Wall for petrol kits | cream 12.2, text-2 8.4, text-3 5.9, steel 3.2 |
| `--felt-blue` | `#14246E` | Wall for blue kits | cream 13.0, text-2 8.9, text-3 6.3, steel 3.4 |
| `--felt-plum` | `#4A0E37` | Wall for plum kits | cream 13.9, text-2 9.5, text-3 6.7, steel 3.6 |
| `--felt` | `var(--board-wall)` on `html`; a felt where `[data-felt]` is set | The one page-background rule | n/a |
| `--lamp-hit` | `rgba(255,232,200,0.32)` | The landing pulse | n/a |
| `--steel-hi` | `#A9ADB5` | Rims, icons and keylines on wall and felt | 8.0 on wall; 5.8 to 6.6 on felts |
| `--pewter` | `#4A4D54` | Rims and icons on cream and paper | 7.9 on cream, 7.8 on paper |
| `--gloss` / `--gloss-full` | `rgb(255 255 255 / .20)` / `rgb(255 255 255 / .10)` | Gloss on pins and plates / the board glaze | cream on the darkest flight face under the glaze 5.4 |
| `--edge-hi` / `--edge-lo` / `--plate-edge` | `rgb(255 255 255 / .35)` / `rgb(0 0 0 / .22)` / `#D9D2C2` | Highlight; hard edge; bottom edge of cream plates | decorative |
| `--radius-card`; `--radius-plate` | 8 → 12 px in phase 3 (pinned in `tokens.test.ts`, re-pinned then); 6 px. No `--shadow-plate` token exists (owner ruling, phase 1; `tokens.test.ts` pins its absence): plates write `0 2px 0 var(--plate-edge)` or `var(--pewter)` out | Cards and strips; plate buttons, stat plates | n/a |
| `--text-poster`, `--text-stat`, `--text-count` | 56 / 52, 44 / 40, 28 / 28 | Big Shoulders sizes (§5.3) | n/a |
| `--dur-fly`, `--dur-pop`, `--dur-glaze`, `--dur-ring`, `--dur-kick`, `--dur-sheet`, `--dur-lamp-hit` | 180, 120, 480, 320, 140, 200, 120 ms | §6; added to `MOTION` as `fly`, `pop`, `glaze`, `ring`, `kick`, `sheet`, `lampHit` | n/a |

Red and green are 2.2 to 2.8:1 on the felts, so the caller banner's place rule gains a 1 px cream keyline
there (the words carry the place). Every kit light colour is 5.6:1 or better on every felt. The kit's dark
band reads tone on tone against its own felt; the kit-light pinstripe and the numbers ring keep the edge.

### 5.3 Type

Still five files: Big Shoulders is one variable file (`weight: "variable"`), so 900 costs no bytes. New
class `.font-shoulders-black { font-weight: 900; }`, used with `.font-shoulders`; the pinned rule (`"opsz"
72`, weight 800) and the four pinned sizes stay. `--text-poster` at 900: the landing headline (three lines at
most) and the result's line number. `--text-stat` at 900: the two numerals on a host profile. `--text-count`
at 800: "N to go" on feed cards (the bar's count stays `--text-checkout`). At most five Big Shoulders uses a
page; sentence case; never on buttons or labels. Cell numbers stay Barlow Condensed 600.

### 5.4 Identity (free and fixed, K6)

- **The crest.** A round two-enamel pin from the kit's dark and light colour and a free **cut**: halves,
  quarters, hoops, sash, chevron or pinstripe (15 kits × 6 cuts = 90 crests, all open from day one). Sizes
  20, 32 and 64 px; steel rim; gloss at 32 and 64. It replaces the kit swatch, and from phase 3 the black
  initial disc on `/h/{handle}`, and appears on feed cards, the `/host` title row (read from the first row of
  `listHostBreaks`, so `/host` runs no extra query and a host with no break sees none) and the link preview.
  Phases 1 to 3 draw every crest as halves. The cut needs `host_profiles.kit_cut` (migration 0006, phase
  4), when hosts pick it on `/account` beside the kit (six 44 px radios).
- **Your avatar is your flight** (phase 3), on a `--board-ring` disc, in the header, on `/me` and
  `/account`, shown only to you. Everyone else's flights still come through `shapeGrid` only.
- **Ruling: flight prints are cut.** The visual proposal's four prints (128 flights) only draw at 24 px and
  up, so they never show on the board; they cost a column, a picker and a harder collision rule, and a more
  distinctive flight is a stronger tracking key (Mosaic §6).

### 5.5 Shell, controls, board

- **The room takes the host's colour.** `/b/{id}`, `/b/{id}/result` and (phase 3) `/h/{handle}` set
  `data-felt="petrol|blue|plum"` beside `data-wall` on `<main>`; `html:has([data-felt=…])` sets `--felt`;
  `theme-color` follows through a per-route `generateViewport` (read `node_modules/next/dist/docs/` first, per
  `AGENTS.md`). That gives 15 distinct rooms from three wall hues.
- **Header** (56 px, sticky, in the root layout). On wall routes it is **opaque `var(--felt)`**, inherited
  from `html`, with a cream wordmark and no bottom border, so the board never shows through it while
  scrolling. Its paper utilities (`bg-paper`, `border-wire`, `text-ink`) move into one `.app-header` rule,
  because utilities outrank base overrides. Contents: wordmark; from phase 2 the 44 px speaker button (§7);
  then the avatar (your flight from phase 3) or "Sign in".
- **Piping.** The kit's light colour as a 3 px rule **drawn at the top of `<main>`**, directly under the
  header. The header sits outside `kitVars` and cannot read `--kit-light`; `<main>` can. It scrolls with the
  page.
- **Focus ring.** Global `:focus-visible` is `--green`: 2.45 to 2.80:1 on the felts, below the 3:1 floor.
  Under `html:has([data-felt])` the ring is `--board-cream` (12.2 to 13.9:1). Paper surfaces on those routes
  (the sticky bar, sheets, toasts) keep the green ring; cells keep their shipped ink-and-cream ring.
- **Tab bar** on wall routes: `--board-wall-2`, cream labels; the active tab is a 3 px bar plus weight 600;
  from phase 4 "My lines" carries a pip (a cream disc with an ink dot) while a badge is unseated.
- **Buttons are plates.** On wall and felt: cream plate, ink text (17.4:1), 2 px `--plate-edge` bottom, radius
  6. On paper: ink plate, 2 px `--pewter` bottom. Press is `translateY(2px)` over `--dur-press`. Handlers are
  untouched (K8). The sticky bar stays paper with a 2 px `--plate-edge` top. In phase 1 the plate rules apply
  only on the two felt routes; phase 3 lifts that scope.
- **Icons.** One family, filled silhouettes with a 1.25 px keyline in a 24 px box, as `<symbol id="icon-*">`
  in `grid/flight-sprite.tsx`: share, sound, sound-off, vibration, grid, list, check, sent, clock, shield
  (verified), box (shipped). No icon library. The three sound and vibration icons arrive in phase 2, the rest
  in phase 3.
- **Board and cells.** Geometry and every Mosaic mark are untouched. Deltas only:

| State | Mosaic face and marks | Added by Enamel |
|---|---|---|
| Open | cream | `inset 0 1px 0 rgb(0 0 0 / .10)`: recessed, unglazed |
| Taken, sent, yours, won | hatch, glyph, ring, sent mark, bull | the initials tag replaces the glyph (§4a) |
| Paid (any view) | holder's colour or kit dark | raised: `inset 0 1px 0 var(--edge-hi), inset 0 -2px 0 var(--edge-lo)` on the face overlay |
| Board closed, running draw, ran | lamp step 4 | `data-glazed` on `.board-frame`: one static diagonal band, 18 % wide, `--gloss-full`, in a self-clipping `.board-glaze` layer inside the frame (`aria-hidden`); hidden while `data-lights="down"` |
| Empty last-row slot | `--board-wall-2` | nothing |

  A full board therefore photographs differently from a filling one, in every view. The legend minis grow to
  20 px and are raised where the state is. **Ruling:** the crest in empty last-row slots is cut: columns come
  from container queries (`GRID_COLS`), so the server cannot know which slots are empty, and `.board-frame`
  holds only cells.
- **Badges** (phase 4 on) are enamel pins, 56 px on the shelf and 96 px in the detail sheet: a 3 px
  `--steel-hi` rim, a cream field with an ink pictogram, and a second enamel field in a deep colour. **Shape
  carries the family:** roundel (taking part, `--felt-petrol`), shield (reliability, `--felt-blue`), pennant
  (hosting, `--felt-plum`), bar (measured over a season, `--pewter`). Each kind appears once, never stacked or
  repeated. Never a light-tier flight colour, never red or green (those mark places), never yellow metal. Not
  yet earned (goal-test badges only): steel outline with hatch. Pins sit on a `--board-wall-2` rail, never
  directly on a host's felt. **Ruling:** cream-and-steel-only pins were too sober for this brief.

### 5.6 Key screens

**Break page `/b/{id}`** (felt, phase 1). The 390 × 664 pixel budget becomes 659 of 664 with the holder line.

```
+----------------------------------------------+
| Breaks                          (snd)  (av)  |  header, opaque felt, 56; (snd) from phase 2
|==============================================|  3 px piping, kit light, top of <main>
| Target Phil Taylor Chronos 22g               |  title 32/32, two lines max
| 24 lines, $12 a line   (c) @tripletwenty     |  media row 24; (c) crest 20
| | 1/ | 2  | 3/ | 4  | 5  | 6  | 7  | 8  |   |  frame as shipped, kit dark
| | 9# | 10 | 11 | 12#| 13#| 14#| 15 | 16 |   |  # paid: raised enamel
| | 17 | 18 | 19 | 20/| 21 | 22 | 23 | 24/|   |  / taken: hatch, unglazed
| [ ]open [/]taken [/_]sent [#]paid [o]yours   |  legend minis 20
| You have 3 and 7.        (Grid|List) [Share] |
|----------------------------------------------|
| [-] 1 [+]  [ Claim 1 random ]      15 to go  |  paper bar, 2 px plate edge
+----------------------------------------------+
```

Grid/List and Share move onto one row under the legend (they float apart today). When every line is taken
but not all are paid, the bar keeps its sentence and drops the "Open" pill beside "0 to go".

**Result `/b/{id}/result`** (felt, phase 1). The first screen is composed to be the screenshot. **Ruling:**
the visual proposal's inner 358 × 448 card is cut; a padded card would narrow the board and change
`columnsFor`. The felt page is the card.

```
+----------------------------------------------+
| (C)  Winmau Blade 6 Dual Core board          |  crest 32, title link
| Top spot:                                    |  20/24
| Line 3                                       |  poster 56/52, weight 900
| @treble_tess  wins Blade 6 Dual Core.        |
| | (1)| 2# | (3)| 4# |    glaze band          |  glazed board, bulls
| | 5# | 6# | 7# | 8# |                        |
| | 9# | 10#|                                  |  empty slots stay wall-2
| | Line 3. @treble_tess takes the top spot.   |  caller banner
| Ran 40 minutes after the board closed.       |  static line, same for all (phase 3)
| [Replay]  [Turn sound on]  [Share]           |  plates; sound plate from phase 2
| 3 1 2 8 6 ..                                 |  the order chips, as shipped
+----------------------------------------------+
```

The `h1` text stays "Top spot: line 3" (tests and screen readers), set on two lines. "Ran 40 minutes after the
board closed." is draw time minus the last `break.filled` event; it is not a `RevealStep`. The **OG image**
(`src/app/b/[id]/og/image.tsx`, Satori with static 800-weight fonts) changes two things only, in phase 3: the
host's felt as its background and the host's crest beside the handle. No raised edge, no glaze, no 900 weight.

**Feed card** (`/breaks`, `/`, `/h/{handle}`; phase 3). Each card is a strip of its host's felt; the 108 px
`card-media` slot is kept.

```
+----------------------------------------------+
|#| +--------+  Target Phil Taylor Chronos 22g |  # 6 px crest-cut edge
|#| | thumb  |  15 to go      $12 a line       |  count 28/28 Shoulders
|#| | 96 px  |  (c) @tripletwenty  Nickel host |  crest 20; standing word from phase 5
|#| +--------+                                 |  radius 12, padding 12
+----------------------------------------------+
```

Until phase 5 the card keeps the shipped "New host" / "N breaks run" line. Under a short feed, a "Just ran"
row of 64 px glazed kit boards (each links to its result; one new query) replaces the empty wall. The
landing hero thumbnail grows from 112 to 200 px on its host's felt panel.

**`/me`** (neutral wall, phase 3; shelf and form in phase 4). Component rework, not a restyle:
`src/app/me/page.tsx` and `src/components/me/*` use paper utilities (`bg-card`, `text-ink-2`, `border-wire`)
that outrank base overrides, so each card is rebuilt on wall tokens. Work first, shelf second (ruling: what a
member owes is never pushed down by decoration).

```
+----------------------------------------------+
| (FL 56)  @bullseyebex  Good form     (p)(p)  |  your flight; form word and badges from phase 4
| +------------------------------------------+ |
| | Target Phil Taylor Chronos 22g     Open  | |  strip of that host's felt
| | [3/][7/]  Sent. tripletwenty will tick...| |  your own cells, as on the board
| +------------------------------------------+ |
| Shelf                                        |
| | (P)    (P)    (:)    (:)                 | |  56 px pins; (:) outline
| | First  Tight  Mark-  On the              | |  goals: only badges that need
| | leg    group  er     oche                | |  no claim (P3)
| Earlier                                      |  the plain history, as today
| Browse        My lines (.)                   |  tab bar; pip while one is new
+----------------------------------------------+
```

Other screens, briefly:

- **Host profile** (phase 3; standing, collar, season sheet and badge rail in phase 5). A felt banner with the
  64 px crest and the handle at 40 / 40; two cream stat plates (breaks run, draws verified; numerals in
  `--text-stat`, 14 px labels); "On Breaks since Dec 2026." (the month the account was made: no date of becoming a
  host is stored) and the stall line in full-contrast text; open breaks.
- **Host surfaces** (`/host`, ledger, sheets, composer, `/account`; phase 3): paper, same layout. In the
  ledger the state word "Paid" gains a 16 px raised mini cell, so it stops reading as the black Paid action.
- **Empty states** (phase 3). Never a sentence alone on the wall: a 160 px unglazed, numberless 4 × 3 board in
  steel wire beside it. `/me` empty shows your flight at 72 px.

## 6. Game feel

### 6.1 Plumbing

- `src/lib/feel.ts` (first load, 1.2 KB gzip or less): `feel(cue, e?)`, the settings, the gesture flag, the
  vibration table, and the `AudioContext`, created and resumed synchronously inside the gesture (§7). Never
  throws, never awaited. `feel(cue)` can only make sound; `feel(cue, e)`, given the handler's own trusted
  event, may also vibrate (L2).
- Lazy, behind dynamic `import()` and out of the first load: `src/lib/feel-audio.ts` (the synth voices, 3 KB
  or less), `src/components/fx/fx-layer.tsx`, `src/components/fx/confetti.ts` (the only canvas, 1.2 KB or
  less) and the settings sheet. The fx layer is fetched at idle after hydration; until it arrives a moment
  shows its final state without travel.
- The fx layer is one fixed, `aria-hidden`, `pointer-events: none` layer outside
  `[data-testid="board-frame"]`, on `/b/{id}` and the result page only. Travelling pieces use WAAPI
  `element.animate()` on `transform` and `opacity`; endpoints are read once from `getBoundingClientRect`.
- `src/app/b/[id]/result/reveal-cues.ts`: `revealCues(plan)`, pure, plan in, cues out (K3). Hook points:
  `board.played` and the two `useLayoutEffect`s in `break-interactive.tsx`; `onStep` in `reveal.tsx`; the
  first line of the ledger's Paid click handler.

### 6.2 Moments

Mosaic §7 stands row for row; this table adds to it. Sound fires only under the §7 gate, and for a change that
arrives by the 20 s refresh only in a visible tab touched earlier in this page load. Vibration fires only in
the rows that give a pattern, inside the handler of the viewer's own gesture. The motion plays either way.

| Moment | On screen (new in bold) | Sound | Vibration (ms) | Duration, easing | Cap | Reduced motion |
|---|---|---|---|---|---|---|
| Select (each tap on a cell or the stepper) | Shipped press dip; **the brackets pop 1.15 → 1** | `tick` | 10 | `--dur-pop` `--ease-over` | 1 cell | No pop |
| Refused tap (limit, or just taken) | **The cell shakes once** | `clack` | 12, 50, 12 | `--dur-shake` | 1 cell | None |
| Claim lands, cells you chose | **One flight, whatever the number of lines, flies in a straight line from the Claim button to your lowest-numbered claimed cell and replaces the shipped drop**; each cell then sets with the shipped squash and glint | One `whoosh` at launch, one `thud` at the first landing (P5) | 16, once, at the tap | Fly `--dur-fly` `--ease-in`; cell i sets at 180 + 50 × i ms | 1 flight | Final state at once |
| Claim lands, "Claim N random" | **Nothing travels.** Every cell the server chose takes its landed state in the same frame, with the shipped squash (K4) | One `thud`; no `whoosh` | 16, once, at the tap | Shipped squash only; no stagger | 0 flights | Final state at once |
| Sniped | Shipped strike, **then one shake** | `clack` | 30, 40, 30 only as the answer to the viewer's own Claim tap; none by refresh | As shipped | 8 | Strike at once |
| I've sent it | **The pay sheet slides down**; shipped cross-fade and sent mark | `chalk`, 180 ms | 18 | Sheet `--dur-sheet` `--ease-out` | 5 | At once |
| Paid, your lines (by refresh) | **One check mark, whatever the number of lines, flies from the "Hosted by" line to your lowest-numbered cell**; shipped set and seat on every cell; **that one cell pops 1.08** | `ting`, once | None | Fly `--dur-fly`; pop `--dur-pop` | 1 mark, 1 pop | At once |
| Paid, the host's tap (ledger) | Nothing new; the row changes when the action answers, as shipped, then shows the raised mini cell | `tick` | 10 | `feel('tick', e)` is the handler's first statement (K8) | 1 | Same |
| Others claim or are paid, release, undo, lamp step | As shipped | None | None | As shipped | As shipped | As shipped |
| Board fills (once per viewer per break, as shipped) | Shipped lamp and banner; **the glaze pass: one gloss band crosses the board once and rests as `data-glazed`**; **confetti, 40 pieces** | `cheer` | None | Glaze `--dur-glaze` `--ease-out`; confetti 1.2 s | 1 band; 40 pieces | Glaze at rest, no confetti |
| Draw starts (seen live) | Shipped banner | `step` | None | As shipped | 1 | At once |
| Reveal: lights down, read-out | As shipped; the confetti chunk is preloaded here | `murmur` bed fades in and then **holds one level until the end**; **one `chalk` scrape as long as the read-out**, never a click per chip (K4) | None | Unchanged | Unchanged | Reveal does not play |
| Reveal: the beat | As shipped | The bed holds its level; `step` at the oche | None | Unchanged: 300, 300, 800 ms | n/a | n/a |
| Reveal: the throw | Shipped straight dart **plus two ghosts on the same line** (opacity .3 and .15, no rotation) | `whoosh` | None | `--dur-throw` | 1 dart, 2 ghosts | n/a |
| Reveal: the landing, **the same for every place** | Shipped squash and shake; **the lamp pulses to `--lamp-hit`**; **one cream ring grows from the cell** (fx layer); **the board drops 2 px and returns** | `thud` | 28, in a reveal the viewer started with Replay; none in the automatic first play | Pulse `--dur-lamp-hit`; ring `--dur-ring`, opacity .5 → 0; kick `--dur-kick` | 1 ring | n/a |
| Reveal: the call | Shipped banner | None | None | Unchanged | n/a | n/a |
| Reveal: the draw is complete (once, after the final call) | **Confetti, 90 pieces, across the full width of the board** | `roar` | None | Starts at the lights-up step after the final call; confetti 1.8 s, outside the plan | 90 pieces | n/a |
| Reveal: after | As shipped; nothing loops | The bed fades over 1.2 s | None | Unchanged | n/a | n/a |
| Skip | As shipped; **the fx layer clears** | All sound stops within 100 ms | None | `--dur-reduced` | n/a | Same |
| Replay | As the reveal. The button always reads "Replay" and never changes a setting | As the reveal, if sound is already on | 10 at the tap, then the landings above | As the reveal | As the reveal | Final state |
| Sound plate on the result ("Turn sound on" / "Turn sound off") | The label flips | `tick` when turned on | None | None | 1 | Same |
| Badge seated (tap a new badge on the shelf) | **The pin pops 1.15 → 1 and its gloss appears** | `ting` | 10, 50, 24 | `--dur-pop` `--ease-over` | 1 | At once |
| Share; any sheet or toast | **Rises 8 px with a fade** | `tick` (Share only) | 10 (Share only) | `--dur-sheet` `--ease-out` | 1 | At once |

Announcements are as shipped for every shipped moment; the call text announces a landing; Skip moves focus
to Replay; a seated badge announces "Marker is on your shelf."; the sound plate and speaker announce their
new state. New keyframes (all `transform` and `opacity` only): `pop`, `glaze`, `ring`, `kick`, `rise`.

### 6.3 Rulings on the game-feel proposal

- **No tap-to-watch gate.** The proposal held the result page "armed" behind "Watch with sound" so sound could
  survive a hard load from Facebook. A hold that only a tap releases is the closest thing here to a pack
  opening (K1). The reveal plays by itself once per viewer, as shipped; sound joins when it is already on.
  After a silent first play the viewer can tap "Turn sound on", then Replay: two labelled controls, so a
  viewer with sound off can always replay silently.
- **One cue set, one celebration; a level bed; an unstaged random claim** (builder check). A bigger show for
  the top spot is a jackpot tier, silence before a throw is manufactured suspense, and a flight to a cell only
  the server knows dramatises a random number.
- **The fill wave is replaced by the glaze pass.** Lifting cells column by column sits next to chase lights
  (K4). The glaze pass is one element crossing the whole board once, before any draw; no cell changes and no
  number is singled out. If counsel objects, it becomes a fade in place.
- **The camera push-in is cut; the kick is vertical.** A zoom toward a result is a suspense device, and
  scaling the stage needs clipping that Mosaic §5 forbids. The lamp does not drop when the draw starts (Mosaic
  §4).
- **Confetti** is plain strips in the kit's two colours and cream; never flight shapes, never the winner's
  colour (K10). It falls from the top edge across the whole board, is removed when finished, never runs on a
  host surface, and is the same for every viewer, at board-full too.

## 7. Sound, vibration and the settings model

**The gate.** `feel(cue, e?)` makes sound only if the sound setting is on, a trusted `pointerup` or `keydown`
has happened in this document (the gesture flag), and the tab is visible. It vibrates only if, as well, the
vibration setting is on and `e` is the trusted event of the gesture being answered. Nothing else in the
codebase may touch `AudioContext`, `Audio`, `speechSynthesis` or `navigator.vibrate` (§9).

**Settings.** `localStorage["breaks.feel"] = { v: 1, sound, haptics }`: per device, working signed out.
Defaults when nothing is stored: sound off; vibration on, but **off when `prefers-reduced-motion: reduce` is
set**. A stored choice always wins. Blocked storage means the defaults in memory. No account column. Three
controls:

- **Header speaker button** (phase 2, every route): 44 px, `aria-pressed`, the off state drawn as a slashed
  shape. One tap toggles sound for good; turning it on plays `tick` as confirmation.
- **Sound plate on the result page**, beside Replay: "Turn sound on" or "Turn sound off", the same setting.
  Replay itself never changes it.
- **"Sound and vibration" sheet** (the shipped native-dialog Sheet, lazy-loaded on first open): two switches.
  Reached from a footer link on every page (so signed-out visitors can switch vibration off) and from
  `/account`. The vibration row shows only where `navigator.vibrate` exists.

**Audio engine.** WebAudio, synthesised, zero asset bytes. `feel.ts` creates the `AudioContext` and calls
`resume()` synchronously inside the first trusted gesture made while sound is on (the speaker tap that turns
it on is one): iOS probably keeps a context suspended if it is created after an `import()` resolves. Only the
voices in `feel-audio.ts` are lazy, fetched once sound is on; a cue asked for before they arrive is dropped,
never played late. With sound off no context is ever created. Suspended on `visibilitychange`. No
silent-switch override. Master −6 dB through a compressor; four voices at most; no cue longer than 2.6 s; only
the reveal has a bed, at one gain between its fade-in and fade-out. No speech, ever.

| Cue | Recipe |
|---|---|
| `tick` / `step` | 25 ms noise, band-pass 4 kHz / sine 70 Hz, 60 ms |
| `thud` | Sine 110 → 55 Hz, 90 ms, plus a 12 ms low-passed click. One thud; there is no larger one |
| `chalk` | Noise 2.5 to 5 kHz with a 35 Hz tremolo, stretched to the length asked |
| `clack` / `ting` | Triangle 1.9 kHz, 35 ms, plus a quiet thud / sines 1320 then 1760 Hz, 70 ms each |
| `whoosh` | High-passed noise sweep 600 → 3,200 Hz, 200 ms |
| `murmur` | Brown noise, low-pass 500 Hz, slow 0.3 Hz swell, −18 dB |
| `cheer` (board full) / `roar` (draw complete) | Noise band-passed 1 to 3 kHz with a fast swell and a slow fall, 0.9 s / 2.4 s |

No cue rises in pitch, speeds up, or repeats faster as anything approaches (K1). **Approval:** the whole set
plays in the mockup (§5); the owner approves it there, the cheer and roar in particular, before phase 2
merges. Recorded crowd and a caller are an open question (§14).

**Vibration.** `navigator.vibrate` only, one call per pattern, 10 ms minimum pulse, and only for the viewer's
own gesture (L2). iOS has no Vibration API in Safari or Facebook's web view, so iOS gets sound and motion
only. No vibration carries information by itself.

## 8. Progression

Vocabulary in the UI: **badge**, **shelf**, **form** (members), **standing** (hosts), **season**. The word
"level" never appears in copy: the audit's ban stays, and the owner's "host levels" ship as standing.
Phases 4 and 5 are not planned until the owner has answered §14 questions 5 to 7.

### 8.1 Member form (private; a host sees the word for their own claimants)

Each main break gives each member at most one outcome (P4). Free and mini breaks give none.

| Outcome | Rule | Data source |
|---|---|---|
| `on_time` | Every line marked sent (or paid) inside `payment_window_hours` of its claim, later confirmed paid, no reversal | `line.claimed`, `line.sent`, `line.paid`, `line.unpaid` events |
| `late` | Any line sent or paid after the window; or a give-back more than 60 minutes after the claim | Same, plus `line.released` reason `withdrawn` |
| `no_show` | Released while overdue (reason `overdue`, or `host_dropped` past the window) | `line.released`. Its payload is `{ number, reason }` today; phase 1 adds `ownerId`. For older events the job finds the owner from the line's last `line.claimed` |
| none | A give-back inside 60 minutes of the claim | Same |

The worst line decides; holding more lines never improves an outcome. On-time uses the member's own `sent_at`,
so a slow host cannot make a buyer late. An outcome settles when the break has an active draw or the member no
longer holds a line there. **Form** reads the member's last 5 settled outcomes, leaving out any `late` or
`no_show` older than 90 days: **Good form** (all on time), **Mixed form** (one late), **Off form** (any
no-show, or two late), **No form yet** (nothing left to read). **Good form never lapses:** an on-time outcome
counts however old it is, so a member who stops buying keeps their form. Only late and no-show marks age out,
so form recovers without buying anything. It shows on `/me` with a shape glyph and a tap-through explanation,
and in the host's ledger row as the glyph and the word (from `member_stats`, in the ledger's existing query).
No counts, no lines paid, no wins.

### 8.2 Member badges

Four, each held once. None is seasonal, repeatable or tiered.

| Badge | Family | Criterion | Data source | Shown as a goal (P3) |
|---|---|---|---|---|
| On the oche | Taking part | You picked your flight | `users.flight_chosen_at` (exists) | Yes |
| Marker | Taking part | You opened "Check it yourself" on any result | **New** event `draw.checked` (server action, once per member and break) | Yes |
| First leg | Taking part | The first of your breaks to reach a verified draw with your lines paid on time | `member_outcomes`, `draws.verified_at` | No |
| Tight grouping | Reliability | The first season to close with every outcome of yours on time (one at least). Held for good | `member_outcomes`, `seasons` | No |

**Rulings.** One on-time break earns everything here that a paid claim can earn; a second adds nothing. Cut
after the builder check: **On tour** (three hosts means three paid breaks, P2); **Straight in** (paying inside
60 minutes is time pressure, P7; without the limit it is First leg again); **Opening night** (time-limited,
P7); seasonal repeats and stacked season bars (a streak, P7). No badge for confirming receipt: only a prize
recipient could earn it (P2), and receipt confirmation is not built (§8.3). "On the oche" needs no saved
payment name. No member quests: every weekly goal either needs a claim or is a chore.

### 8.3 Host standing (public) and host badges

A **counted break** is all of: kind `main`; drawn (an active, non-voided draw) and not cancelled; at least 4
distinct eligible holders (§8.5); among the **earliest three by drawn time in its ISO week** (UTC; a fourth
that week never counts); and **judgeable**: every item award is shipped or past its ship-by time. An undrawn
break, or one not yet due to ship, is left out of the ratio, never counted against the host. **Ship-by time**
is the item's `break_items.expected_ship_at` when the host set one (the column exists; the composer writes
it), else 7 days after `awards.picked_at`.

A **clean break** is a counted break with `draws.verified_at` set; drawn within 48 hours of closing (the last
`break.filled` event before the draw, not `breaks.filled_at`, which keeps the first fill); and every item
award marked shipped with tracking by its ship-by time. Receipt is no part of it.

**Standing is one ratio:** clean breaks over the host's last 20 counted breaks by drawn time. With 5 to 19
counted breaks it is over all of them; with fewer than 5 the host is a New host. No count of breaks or holders
unlocks anything beyond that one minimum.

| Standing | Needs | Mark |
|---|---|---|
| New host | Fewer than 5 counted breaks | The crest, no collar |
| Brass | 75 % or more clean | One notch on a steel collar around the crest |
| Nickel | 90 % or more clean | Two notches |
| Tungsten | 95 % or more clean, and none of the breaks in the ratio stalled over 72 hours | Three notches |

Always shown with the word ("Tungsten host"); notches are steel, never a metal colour, on a collar outside the
crest, which never changes (K6). A host with 5 or more counted breaks and under 75 % shows the crest with no
collar and no standing word; the record and stall line still show. From phase 5 the feed card's "New host" /
"N breaks run" line becomes the standing word. **Rulings:** the proposal's floors (5, 12, 30 breaks; 12, 30
holders) rewarded volume and are cut; its rolling 180 days would demote a host for hosting less. Notches beat
rings (rings mean places and "yours" on the board). All numbers here are estimates (§14).

| Host badge (each held once) | Criterion | Data source |
|---|---|---|
| Game on | First verified draw of a main break | `draws.verified_at` (exists) |
| Nine-darter | A clean break, drawn inside 2 hours of closing and shipped inside 48 hours | **Needs** `markShipped` |
| Quick checkout | A season with median closing-to-draw under 6 hours, 3 counted breaks or more | `break.filled`, `draws.created_at` |
| Chalked up | A season with median sent-to-paid under 12 hours, 3 or more | `line.sent`, `line.paid` |
| In the post | A season with every item award shipped by its ship-by time, 3 or more | **Needs** `markShipped` |
| On show | A season in which every counted break had a live lead photo when its draw was requested, 3 or more | `break_photos` (exists) |

Nine-darter's "no host-dropped lines" clause is cut: dropping an overdue buyer is the host doing the job. Host
badges may all be shown as goals; hosting is not buying. `/host` gains one dismissible strip under "N sent,
waiting for you" and a four-pip **match card** on each main break card (photos up, paid marks inside 12 hours,
draw inside 24 hours of closing, shipped). Nothing celebratory ever appears in the ledger.

### 8.4 Seasons

Calendar quarters in UTC, named plainly: "Season 1, 2027" is January to March 2027. A season is a measuring
window only: it frames the host's season sheet ("Season 1, 2027: 6 clean breaks of 7. Draws ran a median 3
hours after closing.") and is the period Tight grouping and the four season-measured host badges are judged
over. Each is earned the first time a season qualifies and then held for good. Nothing resets, repeats or
stacks; standing and form ignore seasons. No countdown, no "ends in", nothing lost at close (P7).

### 8.5 Shelf, moments, privacy

- **`/me`**: the shelf (§5.6): earned badges, then outline tiles for goal-test badges only; no totals.
  **`/h/{handle}`**: standing, the season sheet, the host's badge rail.
- **A new badge** sets the "My lines" pip (a `users` flag, so the shell runs no extra query). Nothing fires on
  load; tapping the badge seats it (§6.2), and that tap is the gesture.
- **Public:** host standing, host badges, season sheet, record. **The member only:** shelf, form. **A host,
  about their own claimants:** the form word. **Nobody:** outcome history, counts, rankings. No badge, form or
  standing ever appears on a cell, beside a flight, in the OG image or in share text.
- **Anti-abuse.** Eligible holders exclude the host, accounts under 14 days old, and accounts whose
  `line.claimed` `ip_hash` matches the host's. Free and mini breaks never count; the cap of 3 a week stops
  micro-breaks. `revoked_at` is set on `line.unpaid`, a voided draw, or (when reports exist) an upheld one.
  Residual risk: a colluding host can give an alt Good form; form is host-facing only, so the gain is small.

### 8.6 Schema and computation

Migration `0006_progress` (phase 4; forward-only; text + CHECK, uuid keys, `created_at` everywhere;
generated SQL must match, else BLOCKED: migration; applied to dev, `breaks_test`, `breaks_e2e`; README
gains its line):

- `host_profiles.kit_cut text` CHECK in the six cuts, null = halves. `users.shelf_pip boolean` default false.
- `seasons (id, year, quarter, starts_at, ends_at, closed_at)`, unique (year, quarter), seeded 2027 to 2028.
- `member_outcomes (user_id, break_id, outcome CHECK, claimed_at, sent_at, settled_at)`, key (user_id,
  break_id). Needed because a release wipes the line row. `lines.payment_outcome` stays unwritten.
- `break_outcomes (break_id PK, host_id, clean, counted, drawn_at, draw_s, paid_mark_median_s, ship_s,
  distinct_holders, reasons jsonb, computed_at)`; `member_stats (user_id PK, form CHECK, computed_at)`.
- `host_stats (user_id PK, standing CHECK, clean_last20, counted_last20, season_clean, season_counted,
  median_draw_s, standing_changed_at, computed_at)`. No lifetime totals.
- `earned_badges (id, user_id, kind CHECK, season_id null, break_id null, earned_at, evidence jsonb, seen_at,
  revoked_at)`, unique on (user_id, kind): one row per kind, so nothing can stack.
- `progress_state (id PK = 1, cursor_created_at, cursor_event_id, updated_at)`: the job's cursor.
- New events: `draw.checked` (phase 4), `award.shipped` (phase 5).

**Prerequisite (phase 5):** `markShipped(award, tracking)` for the host, with one minimal screen. The `awards`
columns exist; nothing writes them today. `confirmReceived` and auto-receive are not built: an automatic
receipt always becomes true, so neither could change whether a break is clean. Breaks drawn before
`markShipped` ships are judged on the draw facts alone, fixed at that cutover. Standing does not launch on an
interim definition of clean.

**Compute: one mechanism.** `progressStep(limit)` in `src/domain/progress/` reads events after the stored
cursor in `created_at, id` order, at most `limit` (500), recomputes the touched (member, break) and host rows
idempotently, and advances the cursor in the same transaction. The minute tick calls it once under
`withJobLock("progress")` in `runTick`, so it never reads all history in one pass. The **backfill is the same
function** looped until it returns zero events (`scripts/progress-backfill`, pinned in `migrations.test.ts`).
A season is closed once the cursor has passed its `ends_at`, so one closed late gives the same result.
`events.processed_at` stays unused. `markPaid`, claim and `markSent` are untouched (K8). Page reads are
primary-key lookups. Criterion functions take typed inputs with no line count, price, rank or winner field.

## 9. The never list (acceptance criteria)

Each row names the test that enforces it. Review checks, where no test can see: the owner has approved the
sound set and the artwork in the mockup (§5, §7); the caller copy set gains nothing; no host surface gains a
celebration. `e2e/feel.spec.ts` stubs `AudioContext` and `navigator.vibrate` and counts calls.

| # | Rule | Criterion | Enforced by |
|---|---|---|---|
| 1 | K1 | No wheel, reel, spin, card flip, pack opening, scratch-off or tap-to-reveal: the result page never holds the result behind a control | `reveal-clock.test.ts` untouched (`readGate` gives `play`, `still` or null) |
| 2 | K2 | The reveal plan is unchanged; no new `RevealStep` kind. The dart flies one straight line to its cell: no near miss, no fake-out | `reveal-plan.test.ts`, `dart.test.ts` untouched |
| 3 | K3 | `revealCues(plan)` takes the plan and nothing else; equal plans give equal cues; no cue or duration has a viewer, prize or value input. Replay as the top-spot holder and as a stranger records the same `vibrate` calls and audio starts | `reveal-cues.test.ts`, `e2e/feel.spec.ts` |
| 4 | K3 | **One cue set.** For every place in a plan the landing cues are deeply equal apart from the target cell: `thud`, vibration 28, one ring, a 2 px kick, one lamp pulse. Nothing depends on the place; the cue table holds no second thud | `reveal-cues.test.ts`, `feel-rules.test.ts` |
| 5 | K3, K10 | **One celebration.** Each reveal has exactly one `roar` and one confetti start, both after the final call; a call step carries no sound. Confetti takes the board's rectangle and `--kit-dark`, `--kit-light`, `--board-cream` only: no cell, place, holder or flight input | `reveal-cues.test.ts`, `confetti.test.ts` |
| 6 | K3 | **The bed holds.** The `murmur` gain has two ramps per reveal, in at lights-down and out after the celebration; no cue between them changes it | `reveal-cues.test.ts` |
| 7 | K4 | **A random claim is not staged.** "Claim N random" starts no flight and no `whoosh`, sets its cells at equal landing times and plays one `thud` | `board-moments.test.ts`, `e2e/feel.spec.ts` |
| 8 | K4 | Nothing cycles, flickers or highlights numbers in sequence: during the glaze pass and the reveal no cell but the impacted one gains an attribute or animation. The read-out is one `chalk` cue, never one per chip | `journey-2`, `mosaic.spec`, an allow-list for `[data-stage]`, `.fx-layer`, `.board-glaze`; `reveal-cues.test.ts` |
| 9 | K1 | No sound rises in pitch or tempo as a count falls; nothing fires on a low "to go": `feel` takes a cue name and, optionally, the gesture's event; the cue table has no parameters | `feel-rules.test.ts` |
| 10 | K1 | No lamp strobe: `--lamp-hit` is used by exactly one rule, for `--dur-lamp-hit`, at most once per throw | `motion-css.test.ts` |
| 11 | P5 | **Count never scales.** A claim of 1 chosen line and of 5 give the same numbers of flights (1), audio starts and `vibrate` calls (1). Lines ticked paid, 1 or 5, give one check mark, one pop, one `ting`. Each tap on a cell gives exactly one `tick` | `board-moments.test.ts`, `e2e/feel.spec.ts` |
| 12 | L1, L2 | `AudioContext`, `new Audio`, `navigator.vibrate` and `.vibrate(` appear only in `src/lib/feel.ts` and `src/lib/feel-audio.ts`; `speechSynthesis` nowhere in `src` | `feel-rules.test.ts` (source scan) |
| 13 | L1 | `feel()` makes no sound before the gesture flag, with the setting off or the tab hidden. A hard load of a result creates no `AudioContext`; with sound off none is ever created; with sound on it is created in the same task as the first tap. Both switches persist and are reachable signed out. Replay with sound off starts no audio and leaves the stored setting unchanged | unit, `e2e/feel.spec.ts` |
| 14 | L2 | **Vibration answers the viewer's own gesture only.** `feel` never vibrates without a trusted event; a second argument to `feel` appears only in event handlers and the Replay-started reveal runner. A page left untouched while a board fills, a draw starts, the viewer's lines are ticked paid and the first reveal plays records zero `vibrate` calls. With reduced motion set and nothing stored, no gesture vibrates | unit, source scan, `e2e/feel.spec.ts` |
| 15 | K8 | The ledger's Paid click handler calls `feel('tick', e)` as its first statement and never awaits it; the transition and the disabled-while-pending buttons are as shipped | unit |
| 16 | P1 | `BADGE_KINDS` equals the ten kinds in §8 (four member, six host) and the `earned_badges.kind` CHECK. A new badge fails until this spec changes | `progress-rules.test.ts`, `schema.test.ts` |
| 17 | P2 | No file under `src/domain/progress/` references `priceCents`, `price_cents`, `lineCount`, `winnerId`, `winner_id`, `ranking` or `.rank`; shipping facts arrive as timestamps only | source scan |
| 18 | P2, P4, P7 | An outcome does not change when the member holds more lines in the break. One on-time break in a verified draw earns First leg, and a second changes nothing on the shelf. No member badge criterion reads a time limit shorter than the payment window. No badge kind renders twice | unit |
| 19 | P7 | Good form survives any gap: one `on_time` outcome two years old still reads Good form; a `late` mark 91 days old is ignored | unit |
| 20 | P2 | Standing is a function of the last 20 counted breaks only: more clean breaks beyond 20, or more holders, never change it; an undrawn break or one not yet due to ship changes neither side of the ratio; a fourth break in an ISO week is not counted | unit |
| 21 | P3 | Only goal-test badges render before they are earned: the shelf model for a member with no claims holds exactly On the oche and Marker as goals | unit |
| 22 | K6 | No flight, kit or cut option depends on the viewer: the three option lists are constants | unit |
| 23 | K7 | `shapeGrid`, `ogModel`, feed and share-text outputs carry no badge, form or standing key; the form word reaches only the member and a host's own ledger rows | unit |
| 24 | K5 | Copy audit gains `RE.chance`: spin, wheel, reel, roulette, slot machine, scratch-off, scratch card, near miss, so close, loot, mystery, unbox, pack opening, casino, gamble, wager, stake, chance, rare, legendary, epic | `src/lib/copy-audit.test.ts` |
| 25 | K5, P7 | `RE.arcade`: xp, combo, multiplier, leaderboard, league table, trophy. `RE.urgency`: ends in, days left, last chance, hurry, don't miss | same |
| 26 | P2 | `RE.spendReward`, over the progress and feel copy modules only: more lines, lines bought, spend, spent, buy, bought, win, wins, won, winner, prize, top spot, and any money amount | same |
| 27 | K5 | `progress-copy.ts` and `feel-copy.ts` match `COPY_MODULE`. Each new rule gets bad and near-miss fixtures; every existing rule stays (`RE.streakLevel`, `RE.gold` included). A hit in existing copy is rewritten; a legal page naming what the product is not takes an `ALLOW` entry with its reason | same |

## 10. Pins that change, and pins that must not

Measured today on `feat/game-feel` from the build already in `.next` (made with the e2e settings): first-load
JS 206,803 B gzip, CSS 12,571 B, on `/b/[id]`, the only route `scripts/measure-first-load.mjs` measures.
Only 353 B of the 4,036 B allowance is left. Phase 1 is CSS and server markup and must fit inside it; the
feel layer cannot, so phase 2 carries the rise.

| Pin | Phase | Change |
|---|---|---|
| `scripts/measure-first-load.mjs`, `first-load-base.json` | 1 | **New, checked:** `ALLOWANCE_CSS` 6,144 over base 12,268 (ceiling 18,412 B). CSS was measured but unchecked |
| Same | 2 | `ALLOWANCE_JS` 4,036 → **6,144**. Base 203,120 unchanged, so the ceiling moves from 207,156 to 209,264 B, leaving 2,461 B over today's build. First load holds only `feel.ts` (1.2 KB), the speaker button and the loaders; the fx layer, the voices, confetti and the settings sheet are lazy. This design's whole first-load cost is capped at 2,400 B |
| `package.json` `budget` | 2 | Adds `--forbid data-feel-audio --forbid data-confetti-root --forbid data-fx-layer --forbid data-feel-sheet`, proving all four chunks stay lazy |
| `tokens.test.ts` | 1 | Additions only: the §5.2 tokens; cream and text-2 at 8:1 or more on each felt, text-3 at 4.5, steel at 3; the cream focus ring at 3 or more on each felt; `--pewter` at 4.5 on cream and paper; `--steel-hi` at 4.5 on wall and felts; kit lights at 4.5 on felts; `TOKENS` sync gains the felts. The "exactly one wall background" assertion is rewritten for `background-color: var(--felt)`, still exactly one. `wall.ts` gains the felt colours |
| `motion.test.ts`, `tokens.test.ts` motion | 2 | Additions only: `fly` 180, `pop` 120, `glaze` 480, `ring` 320, `kick` 140, `sheet` 200, `lampHit` 120. No existing value changes |
| `motion-css.test.ts` | 2 | The keyframe list adds `pop`, `glaze`, `ring`, `kick`, `rise`. The property allow-list is unchanged. One new pinned reduced-motion string: `[data-celebrate] *, [data-stage], .fx-layer *, .board-glaze * { animation: none !important; }` |
| `board-moments.test.ts` | 2 | `landingTimes` becomes 180 + 50 × i for chosen cells (last of five at 380 ms) and equal times for a random claim; the 160 ms drop is removed, the flight replaces it; the pay sheet's 400 ms cap and `MOMENT_CLEAR_MS` hold |
| `flights.test.ts` | 1 | Addition: every dark flight face blended with `--gloss-full` keeps 4.5:1 against cream. The lamp-step cap of 0.20 stays |
| `grid/render.test.ts` | 1 | Additions: `data-glazed`, the raised paid face. Empty slots are unchanged |
| `e2e/layout.spec.ts`, **the one deliberate change to it** | 1 | The legend row is 8 + 20 at 390 (minis 16 → 20); the assertions that the legend, the "You have" line and the board sit above the bar must still hold with it. `theme-color` on `/b/{id}` expects the seeded host's felt, not `#17161A` |
| `e2e/journey-2.spec.ts` | 1 | Its result-page `theme-color` line expects the seeded host's felt; phase 2 adds the allow-list assertion of §9 row 8 |
| `e2e/layout.spec.ts` theme-color | 3 | `/h/{h}` expects the host's felt; `/me` expects `#17161A` (was `#F6F5F1`) |
| `og.test.ts`, `og/image.test.ts` | 3 | `OgModel.kit` gains `cut` (halves until phase 4). There are no PNG snapshots (the renderer's bytes differ across platforms): the model and the element tree are asserted, for felt and crest only |
| `copy-audit.test.ts` | 2 | Additions 24 to 27 in §9. No rule removed or loosened |
| `lines/commands` tests | 1 | `line.released` payloads carry `ownerId` in `releaseLine` and `releaseForBuyer` |
| `migrations.test.ts`, `schema.test.ts` | 4 | 0006, its CHECK lists and the backfill |
| New files | 2; 4 | `feel-rules.test.ts`, `reveal-cues.test.ts`, `confetti.test.ts`, `e2e/feel.spec.ts`; `progress-rules.test.ts` |
| Docs | each | README "UI conventions" per phase; "superseded by Enamel" notes in Mosaic §3, §7, §8, §9, §11 |

Must pass untouched: `reveal-plan.test.ts`, `reveal-clock.test.ts`, `dart.test.ts`, `cell-moments.test.ts`
(`MOMENT_CAPS`, `MAX_MOVING`), `moments-render.test.ts`, `e2e/mosaic.spec.ts` (cell and pitch pixels),
`e2e/journey-2.spec.ts` (bar the two lines above), the grid-column assertions in `e2e/layout.spec.ts`, the
font-file test (five files, no 700), every existing token value and contrast floor, every existing
copy-audit rule, `claim-bar.test.ts`, the photo specs, and every axe run.

## 11. Accessibility and performance

- **WCAG 2.1 AA, axe clean** on every route in today's list plus the shelf, the settings sheet and the result
  page on each felt. **Targets** 44 px: the speaker button, the sound plate, both switches, badge tiles, cut
  radios. **Focus:** the ring is cream on felt, 12.2:1 or better (§5.5).
- **Shape first.** Raised and glazed are second cues; a badge's family is its outline; an unearned badge is an
  outline with hatch; a new badge carries the word "New"; standing is notches plus the word.
- **Sound** (1.4.2): nothing sounds without opting in; Skip, the header button and the sound plate stop it; no
  cue carries information that text or a live region does not. **Flashes** (2.3.1): at most three lamp pulses
  per reveal, more than a second apart; confetti never flashes.
- **Vibration:** only for the viewer's own gesture, never unprompted; off by default under reduced motion; its
  switch is reachable signed out from every page's footer.
- **Reduced motion:** no travel, glaze pass, ring, kick, ghosts or confetti; final states at once; the glaze
  shows at rest; one sound per event still plays if sound is on; the reveal does not play, so it is silent.
- **Announcements:** unchanged for every shipped moment; the fx layer, the glaze and the canvas are
  `aria-hidden`; new polite lines only for a seated badge and the sound controls.
- **Performance.** CSS `transform` and `opacity` first; WAAPI only for computed endpoints (at most 1 flight, 1
  mark, 1 dart and 2 ghosts, 1 ring). One canvas, for confetti only: 90 pieces, 1.8 s, DPR capped at 2, halved
  when `hardwareConcurrency` is 4 or less. The confetti chunk is preloaded at lights-down (and at idle on an
  open break page), and the celebration runs after the final call, so no landing frame carries a chunk load, a
  canvas start or a roar on top of its squash, ring and kick. No animation library, no blur, no audio assets.
- **The host's work (K8).** The ledger's Paid handler calls `feel()` first and never awaits it. The ledger and
  `/host` run no more queries than today (`member_stats` and `break_outcomes` join existing ones); the shell's
  pip costs none. `/host` and the ledger load no fx layer and no confetti chunk.

## 12. Approaches considered

**The whole design.** (A) *Enamel*: a host-coloured material world, staged feel under strict show rules,
progress from reliability. Chosen. (B) *Arcade*: XP, levels, quests, loud everywhere. Rejected: every
mechanic it leans on is a spend proxy or casino pacing. (C) *Polish*: keep Mosaic and add sound. Rejected:
the owner has now asked twice, and the grey surfaces are the complaint.

| Area | Alternatives | Chosen, and why |
|---|---|---|
| Wall | Flood the room in the host's felt; a felt banner on the neutral wall; no change | Flood. It is the largest visible change for the least code. The banner is the fallback (§14) |
| Paid cells | Gloss triangle on each; raised edge only | Raised edge. Gloss kept for 24 px and up and one board glaze (§5.1) |
| Identity | Crest cuts and flight prints; crest cuts only; neither | Cuts only. Prints never show on the board |
| Badges' look | Cream and steel only; two-tone deep enamel | Two-tone. Fun asked for; still clear of flights, places and gold |
| Sound source | Recorded room sprite (61 KB) with a caller; synthesis only | Synthesis. No clean recordings exist, and a weak voice is worse than none |
| Reveal with sound | Armed, tap to watch; plays as shipped, with a separate sound control and a plain Replay | As shipped. No hold before a result (K1). Costs sound on a first hard load |
| Reveal cues | A bigger show for the top spot; one cue set and one closing celebration | One set. A tier for the top spot is a jackpot, and the winner's phone would buzz longest |
| Board fills | Per-cell wave; one glaze pass; banner only | Glaze pass. One element, no number singled out |
| Unearned badges | Show the full set; show only goal-test badges | Goal-test only. The safest reading of "never nudge" |
| Member measure | Counts and tiers; one break's worth of behaviour | One break. One on-time break earns what fifty do |
| Host standing | Lifetime floors plus the last 20; rolling 180 days; one ratio over the last 20 with a minimum of 5 | The ratio. Volume unlocks nothing and hosting less never demotes |
| Rejected outright | Lines or money tiers ("Ton 80"), "Regular" for N entries, badges for several hosts, for paying fast or for joining early, referral badges, a last-line badge, a top-spot badge or prize shelf, random or rare drops, daily rewards, season countdowns, stacked season bars, bonus lines or early access for good form, cosmetics from standing, a host league table | Each rewards spend or wins, adds chance or urgency, or ranks people |

## 13. Delivery order

Each phase ships alone and leaves the app green. The table lists every screen and element a phase includes;
anything not listed is not in it. Artwork and sound are approved in the mockup (§5) before their phase merges.

| Phase | Screens | Elements | Pins; approval |
|---|---|---|---|
| **1. Enamel on the two pages that matter** | `/b/{id}` and `/b/{id}/result` only | The §5.2 colour, edge, radius and type tokens; `data-felt`, the felt texture on `body`, per-kit `theme-color`; the opaque felt header (`.app-header`) and the piping at the top of `<main>`; the cream focus ring; plate buttons and the sticky bar's plate edge; recessed open cells, raised paid cells, legend minis at 20 px; the initials tag in place of the flight glyph, the dart in the caller banner and the colours-only picker (§4a); the static glaze on a closed board; the halves crest (20 px on the media row, 32 px on the result); the result's poster line number; Grid/List and Share on one row; the bar without its "Open" pill at "0 to go". With no visible effect: `ownerId` added to the `line.released` payload in `src/domain/lines/commands.ts` (`releaseLine` and `releaseForBuyer`), so later progress can be computed. CSS and server markup only: no migration, no client behaviour, inside today's JS allowance | Phase 1 rows of §10; the halves crest |
| **2. Feel on those two pages** | The same two; the header on every route (speaker button); the footer link and settings sheet; the ledger's Paid tap | `feel.ts` with the synchronous `AudioContext`; settings, the speaker button, the lazy settings sheet, the three sound and vibration icons; the lazy synth voices; vibration under the own-gesture rule; the lazy fx layer; motion tokens and keyframes; select, refused tap, the single claim flight, the unstaged random claim, sniped, sent, the single paid check mark, sheet and toast rise; `revealCues`, the constant bed, ghosts, lamp pulse, ring and kick, identical for every place; the single end-of-draw roar and confetti; Replay and the sound plate; the board-full glaze pass, cheer and confetti. Carries the JS allowance change and the copy-audit additions | Phase 2 rows of §10; §9 rows 1 to 15; the sound set |
| **3. The world rolls out** | `/` (landing hero), `/breaks`, `/h/{handle}`, `/me`, `/host`, ledger, sheets, composer, `/account`, every empty state, the OG image | Feed strips and "Just ran"; the profile's felt banner and stat plates; `/me` rebuilt on the wall with the flight avatar; plates on every route and the raised Paid mark; the felt header and flight avatar on all wall routes; the remaining icons; the "Ran … after the board closed" line; OG felt and crest. No schema | Phase 3 rows of §10; the icon set |
| **4. Shelf (members)** | `/me`, the ledger row, `/account`, the tab bar | Migration 0006; `progressStep`, its tick call and the backfill; outcomes and form; `draw.checked`; the four member badges; the shelf, pip and badge seating; the form word on `/me` and in the ledger; the cut picker and the five other crest cuts wherever a crest is drawn | Phase 4 rows of §10; §9 rows 16 to 19 and 21 to 23; the cuts, the four member pictograms |
| **5. Standing (hosts)** | `/h/{handle}`, feed cards, `/host` | `markShipped` and its screen; `award.shipped`; counted and clean breaks; standing, the collar and the standing word; the season sheet; the six host badges and their rail; the match card and strip | §9 row 20; the collar, the six host pictograms |

Phases 1 to 3 need no schema. **Phases 4 and 5 need the owner's answers on thresholds (§14 questions 5 to 7)
before they are planned.** Neither has a date: the earlier 1 April 2027 deadline was self-imposed and is
dropped, because a season may be closed late by the backfill (§8.6).

## 14. Decisions taken on the owner's behalf, and open questions

Decisions (each can be overruled; the alternative is named where there is one):

1. The world is "Enamel"; break, result and profile pages take the host's felt. Alternative: a felt banner on
   the neutral wall.
2. Paid cells are raised, not glossy; gloss lives on pins, crests, buttons and one board glaze.
3. A closing board gets one glaze pass, a cheer and confetti, the same for every viewer. No per-cell wave.
4. Six crest cuts ship; flight prints do not.
5. `/me` becomes a wall page; payments stay above the shelf.
6. Badges are two-tone enamel pins, not cream and steel only.
7. Sound is off by default. Alternative: sound on, behind the first gesture.
8. No tap-to-watch gate on the result. The reveal plays as shipped; sound is there when it is already on.
9. Sound is synthesised only: no recorded crowd, no caller's voice, no speech.
10. No camera push-in; the landing kick is vertical; the lamp does not drop at draw start. Grid/List and Share
    share one row; the bar drops its "Open" pill at "0 to go".
11. "Level" never appears in copy. Host levels are standing: New host, Brass, Nickel, Tungsten.
12. The member's word is "form". Alternative if it reads as a racing term: "On time", "Mixed", "Late".
13. Badges that need a claim stay hidden until earned; a new member sees two goals.
14. "On the oche" needs a chosen flight only; hosts see a claimant's form as a word with no count behind it.
15. Standing waits for the shipping command; earlier breaks are judged on draw facts.
16. Seasons are UTC calendar quarters; Season 1, 2027 starts 1 January 2027.
17. The shelf and form are private; host standing, badges and the season sheet are public.
18. First-load JS allowance rises from 4,036 to 6,144 B (phase 2); CSS gains a checked 6,144 B allowance.
19. Big Shoulders may appear five times a page, at weights 800 and 900. No in-app motion switch.

Rulings made on 2026-12-09 after the builder check (they replace what the first draft said):

20. A random claim has no flight and no whoosh: its cells just land, with the standard thud.
21. The crowd bed holds one level through the reveal; it never ducks before a throw.
22. One cue set for every prize place; one roar with confetti after the final call, identical for every viewer
    and not centred on or coloured by the winner.
23. On tour, Straight in and Opening night are cut; Tight grouping is held once. Nothing stacks or repeats,
    and no member badge grows with paid breaks entered.
24. Good form never lapses; only late and no-show marks age out, after 90 days.
25. Standing is the clean ratio over the last 20 counted breaks, with one minimum of 5 (§8.3). Volume ladders
    are cut.
26. One flight and one check mark per action; one tick per tap on a cell. The flight replaces the 160 ms drop.
27. `feel('tick', e)` runs first in the ledger's Paid handler. Replay never changes the sound setting.
28. Ship-by time is `expected_ship_at` when set, else 7 days. Receipt confirmation and auto-receive are cut.
29. Opaque felt header; piping at the top of `<main>`; cream focus ring on felt; texture on `body`; no crest
    in empty slots.
30. `AudioContext` made synchronously in `feel.ts`; voices, fx layer, confetti and settings sheet lazy;
    confetti preloaded at lights-down.
31. Vibration answers only the viewer's own gesture, and defaults to off under reduced motion.
32. `/me` moves to phase 3 as component rework; the OG image changes its felt and crest only.
33. One batched, cursor-driven progress job, with the backfill the same code; no season deadline; the five
    phases of §13; artwork and sound approved in the mockup first.
34. Filled in while applying these rulings, each open to overrule: the Brass line at 75 % with no standing
    word below it; the reveal's landing buzz only in a Replay the viewer started; host season badges held
    once, like the members'.

Open questions only the owner can answer:

1. **Counsel's view** on the glaze pass over a closed board, and on whether a "Watch the draw with sound"
   control before the first play would be acceptable (if so, decision 8 can flip and only `readGate` moves).
2. **Sound default.** Off is polite inside Facebook; most members may then never hear it.
3. **Recordings.** Is there a real league night to record (crowd, a caller saying "Game on"), or budget to
   commission one? If so, one sprite of 70 KB or less; otherwise the design stays synthesised.
4. **Collect the set.** Should every badge be visible before it is earned? More fun; the one place this design
   chose caution over pull.
5. **Demotion in public.** Are founding hosts content that standing can fall, visibly, after bad breaks?
   (Blocks phase 5.)
6. **Real volumes and thresholds.** How many breaks does an active host run a month, with how many distinct
   buyers? The numbers in §8.3 (75, 90 and 95 %; the minimum of 5; 4 holders; 3 a week) and the 90 days in
   §8.1 should be set from that. (Blocks phases 4 and 5.)
7. **Shipping in the product.** Phase 5 asks hosts to mark shipped with tracking. Is that acceptable extra
   work, and is 7 days the right promise when a host set no date? (Blocks phase 5.)
