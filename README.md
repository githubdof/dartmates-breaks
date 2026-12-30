# Breaks

A group-buy tracker for a darts community. Members join a break (a shared box opening), hosts run every draw, and the result is verifiable by anyone. The platform never handles money: payment happens between members and hosts, outside the app.

## Local setup

Requirements: Node 22.12+ (see `.nvmrc`), pnpm 9+, and Docker (needed by `pnpm supabase start`).

```bash
pnpm install
pnpm supabase start            # local Postgres, Auth, Storage and Mailpit
cp .env.example .env.local     # and again as .env.test
```

Fill both env files with the keys printed by `supabase start`, then generate the draw key:

```bash
DRAW_KEY_V1=$(openssl rand -base64 32)   # paste the output into the env files
IP_HASH_KEY=$(openssl rand -base64 32)   # likewise, a separate value
```

Storage runs with the stack (`[storage]` is enabled in `supabase/config.toml`), but the four photo buckets still have to exist: create them once, as set out under "Photos and Storage" below.

Environment variables:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (direct `54322` locally) |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Supabase project access |
| `DRAW_KEY_V1` | 32 random bytes, base64; used for draw commitments |
| `IP_HASH_KEY` | 32 random bytes, base64 (`openssl rand -base64 32`); HMAC key for the IP hashes stored on events |
| `CRON_SECRET` | Shared secret protecting `/api/tick` and `/api/photos/cleanup` |
| `APP_URL` | Public base URL of the app |
| `ADMIN_EMAILS` | Optional comma-separated emails promoted to admin on sign-in |
| `BEACON` | `fake` swaps the public randomness beacon for a deterministic one. Local, CI and e2e only; never set on Vercel (the app refuses to boot when `VERCEL_ENV` is set) |
| `E2E_SECRET` | Enables the `/test/login` helper route used by e2e. Local and CI only; never set on Vercel (the route 404s and the app refuses to boot when `VERCEL_ENV` is set) |

### Test database

The tests get their own database. Never point `.env.test` at the dev database: the concurrency suite truncates every table in the database it runs against, users included. Create it with the repo's own `postgres` package (no `psql` needed; it also applies the CI auth stub):

```bash
pnpm exec tsx scripts/create-db.ts breaks_test
```

With `psql` installed, the same by hand:

```bash
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -c 'create database breaks_test'
psql postgresql://postgres:postgres@127.0.0.1:54322/breaks_test -f supabase/ci-auth-stub.sql
```

Set `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/breaks_test` in `.env.test`, then migrate it:

```bash
ENV_FILE=.env.test pnpm db:migrate
```

### E2E database

`pnpm test:e2e` runs against a third database, `breaks_e2e`, which Playwright empties before every run (`e2e/global-setup.ts` refuses any other name). Create it once with the repo's own `postgres` package (no `psql` needed), and migrate it once and again after every new migration:

```bash
pnpm exec tsx scripts/create-db.ts breaks_e2e
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/breaks_e2e pnpm db:migrate
```

Without the script, the stack's own container has `psql`: `docker exec supabase_db_plan-1-tracer-bullet psql -U postgres -c 'create database breaks_e2e'`, then `docker exec -i supabase_db_plan-1-tracer-bullet psql -U postgres -d breaks_e2e < supabase/ci-auth-stub.sql`.

The e2e builds and starts the app on port 3000 itself, so nothing may listen there first. Stop only a listener (a plain `lsof -ti tcp:3000` also matches browsers that merely hold a connection to it):

```bash
/usr/sbin/lsof -ti tcp:3000 -sTCP:LISTEN | xargs kill
```

Set `E2E_DATABASE_URL` to use another server; the database must still be called `breaks_e2e`. Sign-in for e2e users still goes through the local Supabase Auth, so their auth rows stay in the stack's own database.

Then migrate the dev database and run:

```bash
ENV_FILE=.env.local pnpm db:migrate
pnpm dev
```

Sign-in emails are caught by Mailpit at http://127.0.0.1:54324.

### Photos and Storage

Photos live in four Supabase Storage buckets (photos spec §5.5). Create them with the buckets script, once per environment:

```bash
ENV_FILE=.env.local pnpm exec tsx scripts/create-buckets.ts
```

It creates `incoming` (private, 5 MB), `photos-draft` (private), `photos` (public, `image/webp` only) and `photo-archive` (private), prints each with `ok` or `created`, then `no client policies on storage`: it fails while any `storage.objects` policy exists for `anon` or `authenticated`. It is idempotent, so a second run prints `ok` four times, and it is also run once against production (see Deploy).

The buckets:

- `incoming`: private; camera uploads land here through a signed upload URL, 5 MB per file, JPEG, PNG or WebP only.
- `photos-draft`: private; a draft break's re-encoded variants, shown to the host through signed URLs.
- `photos`: public by URL (not listable), `image/webp` only; an open break's variants.
- `photo-archive`: private, service role only; removed and hidden photos kept for retention.

`supabase/config.toml` declares them for the local stack, and `scripts/create-buckets.ts` creates or aligns them in any other environment (`src/storage/buckets.ts` `BUCKET_SETTINGS` is the source for both). No `storage.objects` policy may exist for `anon` or `authenticated`: every write is the service role or a signed upload URL, and both the script and `pnpm test:ci` fail if such a policy exists.

The preflight below includes a Storage probe: Docker, every `supabase_*` container (Kong and Storage included), auth health, Mailpit, then Storage. The e2e reaches Storage with the service-role key from `.env.local` (`e2e/db.ts`, never the app's own Storage module), fails, never skips, when Storage or a bucket is missing, and empties all four buckets before each run.

After a change to `supabase/config.toml`, run `pnpm supabase stop` then `pnpm supabase start` (stop keeps the database). Run them from the main checkout: the containers mount files from the checkout that started them, and a stack started from a worktree breaks when that worktree is removed.

### Preflight

Before testing or handing over a URL, check the stack:

1. Docker is running (`docker ps` answers). Docker and the Supabase CLI run outside the agent sandbox.
2. `docker ps -a --filter name=supabase_ --format '{{.Names}} {{.Status}}'`: every container `Up`, including kong and storage, none `Exited`.
3. Auth: `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:54321/auth/v1/health` prints `200`.
4. Mailpit: `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:54324/` prints `200`.
5. Storage: the bucket listing prints the four bucket names (`incoming`, `photo-archive`, `photos`, `photos-draft`):

   ```bash
   set -a; . ./.env.local; set +a
   curl -s -H "apikey: $SUPABASE_SERVICE_ROLE_KEY" -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
     http://127.0.0.1:54321/storage/v1/bucket | grep -o '"name":"[a-z-]*"' | sort
   ```

6. The app: `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/` prints `200` once `pnpm dev` runs.

### Photo processing and cleanup

- `sharp` is a direct, pinned dependency. Only the finalise route (`/api/photos/finalise`, Node runtime) uses it to re-encode an upload into the three WebP variants, plus the link preview (`src/app/b/[id]/og/photo.ts`, loaded on demand to turn the WebP into a PNG for the renderer); nothing else imports it.
- A second cron, `/api/photos/cleanup` (schedule `17 9 * * *` in `vercel.json`, daily at 09:17 UTC), runs in batches outside any transaction, with its own lock. It removes `incoming` files and unconsumed tickets older than 24 hours, published or draft objects with no row older than 24 hours, the photos of deleted drafts, `photo-archive` past 180 days (kept while a report on that break is open) and a cancelled break's photos 180 days after cancellation (photos spec §5.6). It is separate from the minute `/api/tick` and needs `CRON_SECRET` the same way. Hiding a photo by hand is in the runbook, [`docs/runbooks/photos.md`](docs/runbooks/photos.md) (`scripts/hide-photo.ts`).

## Scripts

| Script | What it does |
| --- | --- |
| `pnpm dev` | Start the Next.js dev server |
| `pnpm build` / `pnpm start` | Production build / serve it |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Unit and domain tests (Vitest) |
| `pnpm test:watch` | Vitest in watch mode |
| `pnpm test:concurrency` | Concurrency suite against Postgres |
| `pnpm test:e2e` | Playwright end-to-end journey |
| `pnpm budget` | Measure `/b/[id]` first-load JS and CSS from the last build and fail past either allowance (`scripts/first-load-base.json`); run after `pnpm build` |
| `pnpm test:ci` | Security checks (RLS, anon role) intended for CI |
| `pnpm db:generate` | Generate a migration from schema changes |
| `pnpm db:migrate` | Apply migrations (reads `ENV_FILE`, default `.env.local`) |
| `pnpm supabase:start` / `pnpm supabase:stop` | Start / stop the local Supabase stack |
| `pnpm exec tsx scripts/create-buckets.ts` | Create or align the four photo buckets and check Storage has no client policies |
| `pnpm exec tsx scripts/hide-photo.ts <id> <reason> [--purge]` | Hide (or purge) a photo; see docs/runbooks/photos.md |

## Tests

- Unit and domain: `pnpm test`. Needs the local database and `.env.test`.
- Concurrency: `pnpm test:concurrency`.
- End to end: `pnpm test:e2e`. Runs with `BEACON=fake` and an `E2E_SECRET` so tests can sign in through `/test/login`; neither may be set on any Vercel deploy (production or preview).
- Security posture: `pnpm test:ci`. Asserts every public table has forced RLS with no policies, and that the `anon` role reads nothing. It also checks the Storage buckets and policies, and what `anon` and a signed-in member can do, against the local stack (skipped on GitHub CI, which has no Storage). In CI it runs on a plain `postgres:16` service with a stub `auth` schema (`supabase/ci-auth-stub.sql`).

## Deploy

- Hosting: Vercel Pro (for per-minute cron) and Supabase Pro.
- Set all variables from the table above in Vercel, except `BEACON` and `E2E_SECRET`, which must never be set on Vercel, not even for preview deploys. A draw made with the fake beacon shows a "Fake beacon — development only" warning on its result page. `CRON_SECRET` must match the secret the cron request sends to `/api/tick` (`vercel.json` schedules it every minute) and to `/api/photos/cleanup` (daily, 09:17 UTC).
- Configure custom SMTP in Supabase Auth, for example Resend, so sign-in emails are deliverable.
- Email templates: in the hosted Supabase dashboard (Authentication > Email Templates), paste `supabase/templates/magic_link.html` into "Magic Link" and `supabase/templates/confirmation.html` into "Confirm signup", with the subjects from `supabase/config.toml`. Both show the 6-digit code and a link to `/auth/callback`. The local stack picks them up from `config.toml` after `pnpm supabase stop && pnpm supabase start`.
- Keep "Confirm email" ON in hosted Supabase Auth: admin promotion through `ADMIN_EMAILS` relies on a confirmed email.
- Create the photo buckets once per environment, before the photos release: `ENV_FILE=.env.production pnpm exec tsx scripts/create-buckets.ts`. It must end with `no client policies on storage`.

## Roles

- Admin: emails listed in `ADMIN_EMAILS` are promoted on sign-in (a `user.role_changed` event is recorded). Demotion is manual SQL: remove the email from `ADMIN_EMAILS` first, then `update users set role='member' where email='…';`.
- Host: until invite codes exist (Plan 4), grant the host role by hand: `update users set role='host' where email='…';`.
- Migrations are forward-only. Run them from CI or locally with the direct Postgres connection string, not the pooler on port 6543 (`ENV_FILE=.env.production pnpm db:migrate`).

## Verify a draw

Anyone can recompute a draw from its published inputs:

```bash
node --import tsx scripts/verify-draw.ts https://<host>/b/<id>/result.json
```

It prints `OK` or `MISMATCH`.

Every draw also records whether it verified when it was recorded (`draws.verified_at`, set when `verifyInputs` passes on its inputs; the host record's "draws verified" counts it). Draws recorded before migration 0004 are backfilled by running the same check over them, once per database, after migrating:

```bash
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres pnpm exec tsx scripts/verify-draws.ts
```

The test and e2e databases are emptied by their suites, so they need no backfill.

## UI conventions

- Tokens live in `src/app/tokens.css` (raw colours on `:root`, mapped through Tailwind v4 `@theme inline`); there is no `tailwind.config`. Use `bg-paper`, `text-ink-2`, `border-wire-strong`, `font-condensed`, `text-title` and friends, never Tailwind's default palette. Paper surfaces (the ledger, sheets, forms, `/host` and `/account`) keep the first design's tokens. Wall routes are `/b/{id}`, `/b/{id}/result` and `/h/{handle}` (each on its host's felt) and `/`, `/breaks` and `/me` (the neutral wall); they use the Mosaic board tokens, all new names: `--board-wall`, `--board-wall-2`, `--board-cream`, `--board-cream-2`, `--board-ink`, `--board-ink-2`, `--board-steel`, `--board-ring`, `--board-text`, `--board-text-2`, `--board-text-3`, the lamp steps `--lamp-0` … `--lamp-4`, and `--kit-dark` / `--kit-light`, set per break from the host's kit. No existing token changed value; `tokens.test.ts` pins every pair. The flight palette, the kits and the heat steps live in `src/domain/flights.ts`; its keys never reorder or rename.
- Enamel, phase 1 (`docs/superpowers/specs/2026-12-09-game-feel-design.md`), covers `/b/{id}` and `/b/{id}/result` only. Its tokens are new names beside the Mosaic ones, pinned in `tokens.test.ts`: the felts `--felt-petrol`, `--felt-blue`, `--felt-plum` and `--felt` (the one page-background colour: `--board-wall` unless a route sets a felt), `--felt-tile` (the texture), `--steel-hi`, `--pewter`, `--plate-edge`, `--gloss`, `--gloss-full`, `--edge-hi`, `--edge-lo`, `--lamp-hit`, `--radius-plate`, and the Big Shoulders sizes `text-poster`, `text-stat` and `text-count` (with `.font-shoulders-black` for weight 900). `--radius-card` is 12 px from phase 3 (it was 8).
- The two felt routes set `data-felt="petrol|blue|plum"` beside `data-wall` on `<main>` (`feltOf` in `src/app/wall.ts`: the kit's dark colour) and export `generateViewport` so `theme-color` is the felt. Everything else hangs off `html:has([data-felt])` in `globals.css`, unlayered so it outranks utilities: the textured background, the opaque felt header (`.app-header`), the kit-light piping at the top of `<main>`, the cream focus ring (green stays inside the sticky bar, dialogs, `.bg-card` and `.bg-paper`), and plate buttons. Plates are the `btn btn-primary|btn-secondary|btn-text` class hooks that `Button` adds. Phase 3 widened both scopes: see the next bullet.
- Enamel, phase 3 (every other screen). `data-felt` is set on `<main>` only, because every `html:has([data-felt=…])` rule repaints the whole page; a block in a host's felt (a feed card, the landing hero, a `/me` card) is `class="strip"` with `stripAttrs(kit)` from `src/components/strip.ts`, which sets `data-strip` and the kit variables. A scan in `tokens.test.ts` pins both. The shell rules (texture, felt header, cream focus ring, tab bar) now hang off `html:has([data-wall])`, and plates are unscoped: cream on the wall, ink inside `.bg-card`, `.bg-paper` and `dialog`. The avatar is `DartAvatar` (`src/components/dart-avatar.tsx`): the viewer's own colour, read from the session row (`Viewer.flightColour`, blue if the stored colour is unknown), imported by the header, `/me` and `/account` only. Icons are `<Icon name>` (`src/components/icon.tsx`) from the sprite in `grid/flight-sprite.tsx`; no first-load client module imports it (`pieces.test.ts`), so `CopyButton` takes Share's icon as a node from the server page (`icon`). `EmptyBoard` stands beside every empty-state sentence on `/breaks`, `/h/{handle}`, `/me` and `/host`. `ranBreaks` (`src/domain/breaks/feed.ts`) feeds both the landing hero (`latestRanBreak` is its first row) and the "Just ran" row under a feed of fewer than four strips. On paper, the ledger's green Paid word carries `paid-mark`: a 16 px raised ink cell with a cream check, CSS only, the one phase 3 change to the ledger row. The result's "Ran … after the board closed." is `ranAfterText` (`result/ran-copy.ts`) over `lastFilledBefore` (the last `break.filled` event at or before the draw, else `breaks.filled_at`, else no line); it reaches `Reveal` through its `note` slot and is no step of the reveal plan. On the result a board narrower than its column is centred through `[data-stage]`, and the caller's banner follows. The link preview is painted on `FELT_THEME_COLOR[feltOf(kit)]` with the host's halves crest drawn from boxes (`OgModel.kit.cut`, typed `CrestCut`, halves until phase 4).
- A member's mark on the board is an initials tag, not a flight shape: `initialsOf(handle)` in `src/domain/initials.ts`, drawn by `Cell` in the member view only, on board-size cells only, from the `holder` that `shapeGrid` already sends to viewers who see holders. The letters are CSS content from `data-initials`, so they are never in an accessible name. The kit view draws no glyph and no tag, and neither does your own paid line (the face is your colour and the ring says it is yours). Outside the board one member is shown by the drawn dart (`src/components/dart.tsx`, the `#dart` symbol in `grid/flight-sprite.tsx`), and a host by the halves crest (`src/components/crest.tsx`). The four flight shapes are still stored (`users.flight_shape`, `data-flight`) and no longer drawn; `/account` offers the eight colours and carries the stored shape through. User-facing copy says "colour", never "flight", for a member's identity.
- A closed board (`heat === 4`) carries `data-glazed` and one `.board-glaze` band as the frame's last child; open cells are recessed and paid faces raised, in CSS only.
- Enamel, phase 2 (game feel on `/b/{id}` and `/b/{id}/result`). `feel(cue, e?)` in `src/lib/feel.ts` is the only door to sound and vibration; it and the lazy `src/lib/feel-audio.ts` are the only files that may touch `AudioContext`, `new Audio` or `navigator.vibrate`, and `src/lib/feel-rules.test.ts` scans every source file for anything else. The cue table (`CUES`) is data, a voice name and a vibration pattern: a cue takes no parameter, so nothing can be made longer, louder or bigger for a count or a place. `feel(cue)` can only make sound, and only once the viewer has turned sound on and tapped or pressed a key in this document; `feel(cue, e)` may also vibrate, and its second argument is always the handler's own trusted event, written `e` (or `tap.current`, the stored tap being answered, in `break-interactive.tsx` and `reveal.tsx` only). Anything another person, the server or a timer did gets no event and so never vibrates.
- Settings live in `localStorage["breaks.feel"]` as `{ v: 1, sound, haptics }`, per device, signed in or not: sound is off until asked for; vibration is on unless reduced motion is set. Three controls change them: the header's speaker button on every route (`sound-toggle`), the footer's "Sound and vibration" link and its sheet (`feel-link`, `feel-sound`, `feel-haptics`), and the sound plate beside Replay on the result page (`sound-plate`). Replay always reads "Replay" and never changes a setting.
- Four chunks stay out of first-load JS, each behind `import()` and each carrying one marker string that `pnpm budget` forbids in the first load (`--forbid`): the synth voices (`data-feel-audio`), the fx layer (`data-fx-layer`), the confetti canvas (`data-confetti-root`) and the settings sheet (`data-feel-sheet`). A marker is written only inside its own lazy module; first-load code finds the fx layer by its class, `.fx-layer`. The first-load JS allowance on `/b/[id]` is 6,144 B over the base in `scripts/first-load-base.json`; never raise it to make room.
- The fx layer (`src/components/fx/fx-layer.ts`, fetched at idle through `useFx`) is one fixed, `aria-hidden` layer on `<body>`, outside the board frame. It holds the only pieces that travel: one claim dart (the drawn dart in the member's colour, 32 px, launched at 1.25 and pointing along its path), one paid check mark from the "Hosted by" line, one impact ring. A piece flies one straight line once, over `--dur-fly`, at an even pace (linear easing: eased, it sat for most of its time and then jumped). Counts never scale anything: one dart, one whoosh, one thud and one buzz for a claim of one line or five; one check mark, one pop and one ting for lines ticked paid. A random claim (and "Claim the next N" on a straight fill) is never staged: no dart, no whoosh, no stagger. Decided by the pure `claimShow` and `paidShow` in `src/components/grid/board-moments.ts`.
- A full board gets one cheer, the glaze pass and then confetti from `src/components/fx/confetti.ts` (the only canvas; kit colours and cream, across the whole board; a strip in the kit's dark carries a 1 px cream edge, so it reads on a felt of that colour). They run in sequence: `data-celebrate` on the board's wrapper holds the `.board-glaze` band at rest for a beat (`--dur-beat`), then runs it once round at an even pace over `--dur-glaze` (off the right edge, back from off the left edge, to rest, so it never jumps); then the attribute is removed and the confetti starts. No cell gains an attribute or an animation. Under reduced motion nothing travels, the glaze is at rest and there is no confetti; one sound per event still plays if sound is on.
- Every `Sheet` rises 8 px over `--dur-sheet` without fading itself: its first child is a veil (`<i aria-hidden class="sheet-veil">`) in the sheet's own colour that fades off the contents, so no text is ever dimmed while axe or a reader meets it. Sheets close at once, as shipped: no transition holds a closed dialog on screen. Toasts rise the same way.
- The reveal's sound and added motion come from one pure function, `revealCues(plan)` in `src/app/b/[id]/result/reveal-cues.ts`: plan in, cues out, no viewer, holder, prize or place input, pinned by `reveal-cues.test.ts`. One cue set for every place (the same thud, ring, 2 px kick, lamp pulse, squash and shake: `[data-impact]` carries no place), one roar and one confetti start after the final call, a crowd bed at one level from lights-down to its fade-out, one scrape for the whole read-out. `reveal.tsx` only carries the cues out. The automatic first play never vibrates; a Replay buzzes 10 ms at the tap and 28 ms at each landing. Skip, a restart or leaving the page stops all sound and clears the fx layer, so a skipped reveal has no roar and no confetti.
- During a throw nothing may animate inside `[data-testid="board-frame"]` but the hit cell and the dim (`e2e/journey-2.spec.ts`). So the kick and the lamp pulse animate `[data-stage]`, the wrapper around the board (the pulse shows as a halo above and below the frame: the board covers the rest); the ring lives in `.fx-layer`; the dart's two ghosts trail it by a fixed length on its line (`GHOSTS`, `ghostAt`), are moved by the shipped `requestAnimationFrame` tween and create no animation; the glaze pass runs only on the break page. `e2e/feel.spec.ts` stubs `AudioContext` and `navigator.vibrate` (`e2e/feel-helpers.ts`) and counts contexts, audio starts, vibrate calls and fx pieces.
- Fonts (`src/app/fonts.ts`, `next/font/google`, fetched at build time): Barlow 400, 500 and 600, Barlow Condensed 600 for cell numbers, and Big Shoulders (one variable file with the `opsz` axis, weight 800, the Display cut pinned with `font-variation-settings`, not preloaded) for titles, the caller banner, the checkout count and the result display on wall routes: five font files. The link preview reads three static TTFs from disk instead; they are not shipped to browsers. A build that cannot reach Google Fonts is BLOCKED: fonts; do not vendor the files.
- Shared components are in `src/components/`. In development, `/dev/components` shows them all, with every Mosaic §5 cell state in the member and kit views and the 50-line board at 390 (it 404s in production unless `E2E_SECRET` is set, which the e2e build sets for its density check and Vercel refuses).
- Grid shaping, holder and flight visibility and the host-only overdue flag are decided in `src/domain/breaks/grid.ts` (`shapeGrid`) on the server; client components receive the result. A cell carries a `flight` exactly when it carries a `holder` (the break's host, an admin, or a viewer holding a line there); everyone else, and the feed, the landing page, the host profile and the link preview, see the board in the host's kit, never a flight.
- Copy rules (no middle dots or bullets, gambling-neutral words, `formatMoney` for money, no default palette, no caps labels or caps chips, no "Submit", the community's state words, no exclamation marks, and the Mosaic bans: the heat words, streaks and levels, winnings and "You won", "lucky colour", betting words near a kit, the retired counts and sorts, "his") are enforced by `src/lib/copy-audit.test.ts`. The count everywhere is "N to go".
- Absolute times reach the browser as ISO plus a server fallback and render through `LocalTime` in the viewer's zone; the `tz` cookie lets the server's fallback match.
- A photo is a plate (photos spec §8.0), never the board's own language: on board surfaces it sits in a `--board-wall-2` mat with a `--board-steel` keyline, on paper surfaces (the Prizes block, `/me`, `/host`) in a `--wire-strong` keyline alone, cropped square, never tinted, and never in the caller banner or the reveal. It never takes the kit frame, the lamp or a flight colour.
- `e2e/photos.spec.ts` runs the viewer in a real browser and the photo journeys across surfaces (composer, feed, break page, `/me`, drafts, the notice after a claim), with axe on every page photos touch. Every photo is generated by `jpeg(n)` in `e2e/helpers.ts`; no image file is committed.
- `e2e/layout.spec.ts` pins the break page's pixel budget, grid columns, cell names, focus return and bar hiding in a real browser.
- The Playwright journey keys on `data-testid`; keep ids stable when restyling.
- Migration `0001_claim_mode` adds the picking mode (`pick_or_random`, `pick_only`, `straight`); `allow_random_claims` is kept in step and will be dropped later.
- Migration `0004_flights_kits` adds `users.flight_colour` and `users.flight_shape` (NOT NULL: a random flight drawn on the server when the row is created, existing rows backfilled the same way, each CHECKed against the palette keys; never derived from the user id), `users.flight_chosen_at` (null until the member picks on `/account`), `host_profiles.kit_dark` and `host_profiles.kit_light` (null together means the default kit, Blue with Yellow) and `draws.verified_at` (see "Verify a draw").
- Migration `0005_photos` adds `break_photos` (up to 8 live photos per break at positions 0..n−1, frozen from the draw request on except for an admin hide), `photo_uploads` (single-use upload tickets), `photo_notices_seen`, `prizes.slot_key` (the stable key a photo tag points at), `break_items.condition`, `breaks.first_claimed_at` (set by the first claim, never cleared; backfilled), `breaks.photos_updated_at` and `photos_updated_note`, and `breaks.deleted_at`; it drops `break_items.photo_paths`.

## Spec and plans

- Design: [`docs/superpowers/specs/`](docs/superpowers/specs/)
- Plans: [`docs/superpowers/plans/`](docs/superpowers/plans/)
