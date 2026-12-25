import { test, expect, type Browser, type Page } from "@playwright/test";
import { axeViolations, composeBreak, gotoReady, loginAs, ranBreak, signedIn } from "./helpers";
import { feelLog, resetFeelLog, stubFeel } from "./feel-helpers";
import { setFlight, setKit } from "./db";
import { SOURCES } from "../src/lib/feel-audio";

// Sound and vibration, end to end (Enamel §9 rows 13 and 14). Every test stubs the audio and vibration APIs before
// the first navigation and counts what the page did with them. Each makes its own users; `run` keeps them unique.
const run = Date.now();

/** A signed-out page with the stub in place. */
async function visitor(browser: Browser, o: { reducedMotion?: "reduce" | "no-preference" } = {}): Promise<Page> {
  const page = await (await browser.newContext({ reducedMotion: o.reducedMotion ?? "no-preference" })).newPage();
  await stubFeel(page);
  return page;
}
/** A tap that lands on no control: the footer's own padding. It is still a trusted gesture in the document. */
const tapNowhere = (page: Page) => page.locator("footer").click({ position: { x: 2, y: 2 } });
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("breaks.feel") ?? "null") as unknown);
const voicesReady = (page: Page) => page.locator("html[data-feel-audio]").waitFor({ state: "attached" });

test("sound is off until asked for, and a hard load makes no AudioContext (L1, §9 row 13)", async ({ browser }) => {
  const host = await signedIn(browser, `fh1${run}@e2e.test`, "host");
  const { url } = await ranBreak(browser, host);
  const page = await visitor(browser);
  await gotoReady(page, `${url}/result`);
  await expect(page.getByTestId("sound-toggle")).toHaveAttribute("aria-pressed", "false");
  expect((await feelLog(page)).contexts).toBe(0);
  // Tap the board, then Skip (the first reveal is playing) or Replay: sound was never asked for, so still nothing.
  await page.getByTestId("board-frame").click();
  const skip = page.getByTestId("reveal-skip");
  if (await skip.isVisible()) await skip.click();
  await page.getByTestId("reveal-replay").click();
  await tapNowhere(page);
  const log = await feelLog(page);
  expect([log.contexts, log.starts]).toEqual([0, 0]);
  expect(await page.locator("html[data-feel-audio]").count()).toBe(0); // the voices were never fetched
  expect(await stored(page)).toBeNull(); // and nothing was stored on the viewer's behalf
});

test("the speaker button turns sound on inside the tap, for good, on every route", async ({ browser }) => {
  const host = await signedIn(browser, `fh2${run}@e2e.test`, "host");
  const { url } = await ranBreak(browser, host);
  const open = await composeBreak(host, { title: `Feel open ${run}`, lineCount: 4 });
  const page = await visitor(browser);
  const toggle = page.getByTestId("sound-toggle");

  const routes = ["/", "/breaks", open, `${url}/result`];
  for (const [i, route] of routes.entries()) {
    await gotoReady(page, route);
    await expect(toggle, route).toBeVisible();
    const box = await toggle.boundingBox();
    expect([box?.width, box?.height], route).toEqual([44, 44]);
    await expect(toggle).toHaveAccessibleName("Sound");

    if (i === 0) {
      await expect(toggle).toHaveAttribute("aria-pressed", "false");
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByRole("status").filter({ hasText: "Sound on." })).toHaveCount(1);
      let log = await feelLog(page);
      expect([log.contexts, log.inTap]).toEqual([1, [true]]); // made in the task of the tap that turned it on
      await voicesReady(page);
      await expect.poll(async () => (await feelLog(page)).starts).toBeGreaterThanOrEqual(1); // the confirming tick
      expect(await stored(page)).toMatchObject({ v: 1, sound: true });

      // For good: a reload keeps it. The page makes no context by itself; the next tap anywhere makes it.
      await gotoReady(page, route);
      await expect(toggle).toHaveAttribute("aria-pressed", "true");
      log = await feelLog(page);
      expect([log.contexts, log.starts]).toEqual([0, 0]);
    } else {
      // Another route, the same setting: on already, and still no context until this document is tapped.
      await expect(toggle, route).toHaveAttribute("aria-pressed", "true");
      expect((await feelLog(page)).contexts, route).toBe(0);
    }
    await tapNowhere(page);
    const log = await feelLog(page);
    expect([log.contexts, log.inTap], route).toEqual([1, [true]]);
    await voicesReady(page);
  }

  // And off again, for good.
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("status").filter({ hasText: "Sound off." })).toHaveCount(1);
  expect(await stored(page)).toMatchObject({ v: 1, sound: false });
  await gotoReady(page, "/");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await tapNowhere(page);
  expect((await feelLog(page)).contexts).toBe(0);
});

test("both switches are reachable signed out and persist (L1, L2)", async ({ browser }) => {
  const page = await visitor(browser);
  await gotoReady(page, "/");
  const openSheet = async () => { await page.getByTestId("feel-link").click(); await expect(page.getByTestId("feel-sheet")).toBeVisible(); };
  await openSheet();
  const sound = page.getByTestId("feel-sound"), haptics = page.getByTestId("feel-haptics");
  for (const sw of [sound, haptics]) {
    await expect(sw).toHaveRole("switch");
    const box = await sw.boundingBox();
    expect(box?.height).toBe(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
  }
  await expect(sound).toHaveAccessibleName("Sound");
  await expect(haptics).toHaveAccessibleName("Vibration");
  await expect(sound).toHaveAttribute("aria-checked", "false"); // sound is off until asked for
  await expect(haptics).toHaveAttribute("aria-checked", "true"); // vibration is on unless reduced motion is set
  expect(await axeViolations(page, "settings sheet")).toEqual([]);

  await haptics.click();
  await expect(haptics).toHaveAttribute("aria-checked", "false");
  await expect(page.getByTestId("feel-sheet").getByRole("status")).toHaveText("Vibration off.");
  expect((await feelLog(page)).vibrate).toEqual([]); // turning it off is not answered with a buzz
  expect(await stored(page)).toEqual({ v: 1, sound: false, haptics: false });

  await gotoReady(page, "/");
  await openSheet();
  await expect(haptics).toHaveAttribute("aria-checked", "false");
  await expect(sound).toHaveAttribute("aria-checked", "false");
  expect(await stored(page)).toEqual({ v: 1, sound: false, haptics: false });

  // The sound switch is the header button's setting: one moves the other, and it too is made inside the tap.
  await sound.click();
  await expect(sound).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("feel-sheet").getByRole("status")).toHaveText("Sound on.");
  const log = await feelLog(page);
  expect([log.contexts, log.inTap]).toEqual([1, [true]]);
  await page.getByTestId("feel-sheet").getByRole("button", { name: "Close" }).click();
  await expect(page.getByTestId("sound-toggle")).toHaveAttribute("aria-pressed", "true");
  expect(await stored(page)).toEqual({ v: 1, sound: true, haptics: false });
});

test("with reduced motion set and nothing stored, no gesture vibrates (§9 row 14)", async ({ browser }) => {
  const page = await visitor(browser, { reducedMotion: "reduce" });
  await gotoReady(page, "/");
  await page.getByTestId("feel-link").click();
  const haptics = page.getByTestId("feel-haptics");
  await expect(haptics).toHaveAttribute("aria-checked", "false");
  expect(await stored(page)).toBeNull();
  // Taps on the other controls, with the default in force: nothing.
  await page.getByTestId("feel-sound").click();
  await page.getByTestId("feel-sound").click();
  expect((await feelLog(page)).vibrate).toEqual([]);
  // A choice the viewer makes wins over the default, and is felt at once, in answer to that tap.
  await haptics.click();
  await expect(haptics).toHaveAttribute("aria-checked", "true");
  expect((await feelLog(page)).vibrate).toEqual([10]);
  // Off again: that tap and every one after it is silent in the hand.
  await haptics.click();
  await expect(haptics).toHaveAttribute("aria-checked", "false");
  await page.getByTestId("feel-sound").click();
  await page.getByTestId("feel-sheet").getByRole("button", { name: "Close" }).click();
  await page.getByTestId("sound-toggle").click();
  expect((await feelLog(page)).vibrate).toEqual([10]);
  expect(await stored(page)).toMatchObject({ v: 1, haptics: false });
});

test("the settings sheet's code is not on the page until the link is tapped", async ({ browser }) => {
  const page = await visitor(browser);
  const scripts: { url: string; text: Promise<string> }[] = [];
  page.on("response", (r) => { if (/\.js(\?|$)/.test(r.url())) scripts.push({ url: r.url(), text: r.text().catch(() => "") }); });
  const withMarker = async () => (await Promise.all(scripts.map(async (s) => ((await s.text).includes("data-feel-sheet") ? s.url : "")))).filter(Boolean);

  await gotoReady(page, "/");
  await page.waitForLoadState("networkidle");
  expect(scripts.length).toBeGreaterThan(0);
  expect(await withMarker()).toEqual([]);
  expect(await page.locator("[data-feel-sheet]").count()).toBe(0);
  expect(await page.locator("dialog").count()).toBe(0);

  // The first pointerenter warms the chunk; nothing of the sheet is rendered until the tap.
  await page.getByTestId("feel-link").hover();
  await expect.poll(async () => (await withMarker()).length).toBe(1);
  expect(await page.locator("[data-feel-sheet]").count()).toBe(0);
  await page.getByTestId("feel-link").click();
  await expect(page.locator("[data-feel-sheet]")).toBeVisible();
});

// ---- The break page's moments (Enamel §6.2; §9 rows 7, 11 and 14). ----

/** What the board did, recorded in the page from its first byte: every cell that dropped, the one dart, every shake. */
type Seen = {
  /** Each cell as it took data-moment="drop": its landing delay as computed, and whether the run was staged. */
  drops: { n: number; delay: string; staged: boolean }[];
  /** Each dart as it joined the page: its colour and the two ends of its one straight line. */
  darts: { colour: string; transforms: string[]; easing: string; ms: number }[];
  /** The cell of every element.animate() call on a board cell (the refused tap's shake). */
  shakes: string[];
  /** Every cell seen running the `pop` keyframe on itself (the one cell that pops as the paid check mark arrives). */
  pops: string[];
  /** The board-full celebration: how often data-celebrate went on and off, and what happened while it was on. */
  full: { on: number; off: number; glaze: boolean; cellChanges: string[]; strays: string[]; canvases: number };
};
async function watchBoard(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const seen: Seen = { drops: [], darts: [], shakes: [], pops: [], full: { on: 0, off: 0, glaze: false, cellChanges: [], strays: [], canvases: 0 } };
    (window as unknown as { __seen: Seen }).__seen = seen;
    let celebrating = false;
    new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "attributes") {
          const el = r.target as Element, n = Number(el.getAttribute("data-cell"));
          if (r.attributeName === "data-celebrate") {
            celebrating = el.hasAttribute("data-celebrate");
            if (celebrating) seen.full.on++; else seen.full.off++;
          } else if (celebrating && el.closest("[data-cell]")) seen.full.cellChanges.push(`${el.closest("[data-cell]")?.getAttribute("data-cell")}: ${r.attributeName}`);
          if (r.attributeName === "data-moment" && el.getAttribute("data-moment") === "drop" && !seen.drops.some((d) => d.n === n)) seen.drops.push({ n, delay: getComputedStyle(el).animationDelay, staged: !!el.closest("[data-staged]") });
        }
        for (const node of r.addedNodes) {
          if (node instanceof HTMLCanvasElement && node.hasAttribute("data-confetti-root")) seen.full.canvases++;
          if (!(node instanceof SVGElement) || node.getAttribute("data-fx") !== "dart") continue;
          const effect = node.getAnimations()[0]?.effect as KeyframeEffect | null;
          const frames = effect?.getKeyframes() ?? [], timing = effect?.getTiming();
          seen.darts.push({ colour: node.style.color, transforms: frames.map((k) => String(k.transform)), easing: String(timing?.easing), ms: Number(timing?.duration) });
        }
      }
    }).observe(document, { attributes: true, childList: true, subtree: true });
    // Every frame: which cell is popping, and, while the board celebrates, what is animating inside the frame.
    const sample = () => {
      for (const a of document.getAnimations()) {
        const el = (a.effect as KeyframeEffect | null)?.target, name = (a as CSSAnimation).animationName ?? "";
        if (!el) continue;
        const n = el.getAttribute("data-cell");
        if (name === "pop" && n && !seen.pops.includes(n)) seen.pops.push(n);
        if (!celebrating || !el.closest('[data-testid="board-frame"]')) continue;
        if (el.closest(".board-glaze")) seen.full.glaze ||= name === "glaze";
        else seen.full.strays.push(`${el.className} ${name}`);
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...a: Parameters<typeof animate>) {
      if (this.matches("button[data-cell]")) seen.shakes.push(this.getAttribute("data-cell") ?? "");
      return animate.apply(this, a);
    };
  });
}
const seen = (page: Page) => page.evaluate(() => JSON.parse(JSON.stringify((window as unknown as { __seen: Seen }).__seen)) as Seen);

/** A signed-in member with the stub and the board watcher in place before the first navigation. */
async function member(browser: Browser, email: string, o: { reducedMotion?: "reduce" | "no-preference"; role?: "member" | "host" } = {}): Promise<Page> {
  const page = await (await browser.newContext({ reducedMotion: o.reducedMotion ?? "no-preference" })).newPage();
  await stubFeel(page);
  await watchBoard(page);
  await loginAs(page, email, o.role);
  return page;
}
/** Sound on through the speaker button, its voices ready and the confirming tick played; then the log starts again. */
async function soundOn(page: Page): Promise<void> {
  await page.getByTestId("sound-toggle").click();
  await voicesReady(page);
  await expect.poll(async () => (await feelLog(page)).starts).toBeGreaterThanOrEqual(1);
  await resetFeelLog(page);
}
/** Opens a break with the fx layer fetched (it loads at idle) and, unless told not to, sound on and its voices ready. */
async function onBreak(page: Page, url: string, o: { sound?: boolean } = {}): Promise<void> {
  await gotoReady(page, url);
  if (o.sound !== false) await soundOn(page);
  await page.waitForLoadState("networkidle");
  await resetFeelLog(page);
}
const centre = async (page: Page, testId: string) => {
  const b = await page.getByTestId(testId).boundingBox();
  if (!b) throw new Error(`${testId} is not on the page`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
/** `translate(Xpx, Ypx) rotate(Ddeg) scale(S)` → the piece's centre (the dart is 32 px square), its turn and its scale. */
const flown = (transform: string) => {
  const m = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\) rotate\((-?[\d.]+)deg\) scale\(([\d.]+)\)/.exec(transform);
  if (!m) throw new Error(`not a flight: ${transform}`);
  return { x: Number(m[1]) + 16, y: Number(m[2]) + 16, turn: Number(m[3]), scale: Number(m[4]) };
};

test("each tap on a cell gives one tick: one start and one 10 ms buzz, on and off (P5, §9 row 11)", async ({ browser }) => {
  const host = await signedIn(browser, `ft1${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Feel taps ${run}`, lineCount: 12 });
  const page = await member(browser, `ft1b${run}@e2e.test`);
  await onBreak(page, url);

  for (const n of [3, 7, 9]) await page.getByTestId(`cell-${n}`).click();
  // The brackets pop on the cell just tapped, and on no other.
  await expect(page.locator('[data-testid="cell-9"] [data-mark="brackets"]')).toHaveAttribute("data-pop", "true");
  await expect(page.locator("[data-pop]")).toHaveCount(1);
  await page.getByTestId("cell-7").click(); // off again: its own gesture, its own tick
  await expect(page.getByTestId("cell-7")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("[data-pop]")).toHaveCount(0);
  let log = await feelLog(page);
  expect(log.vibrate).toEqual([10, 10, 10, 10]);
  expect(log.starts).toBe(4 * SOURCES.tick);
  expect((await seen(page)).shakes).toEqual([]);

  // The stepper: one tick for each press of plus or minus, none for typing.
  await page.getByTestId("cell-3").click();
  await page.getByTestId("cell-9").click();
  await resetFeelLog(page);
  await page.getByRole("button", { name: "Increase Number of lines" }).click();
  await page.getByRole("button", { name: "Increase Number of lines" }).click();
  await page.getByRole("button", { name: "Decrease Number of lines" }).click();
  await page.getByRole("textbox", { name: "Number of lines" }).fill("3");
  log = await feelLog(page);
  expect(log.vibrate).toEqual([10, 10, 10]);
  expect(log.starts).toBe(3 * SOURCES.tick);

  // A selection restored from the URL is not a tap: nothing pops, ticks or buzzes.
  await gotoReady(page, `${url}?pick=3,7`);
  await expect(page.getByTestId("cell-3")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-pop]")).toHaveCount(0);
  log = await feelLog(page);
  expect([log.vibrate, log.starts]).toEqual([[], 0]);
});

test("a refused tap clacks and shakes; it never ticks", async ({ browser }) => {
  const host = await signedIn(browser, `ft2${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Feel refused ${run}`, lineCount: 12 });
  const other = await signedIn(browser, `ft2a${run}@e2e.test`);
  await gotoReady(other, url);
  await other.getByTestId("cell-2").click();
  await other.getByTestId("claim-submit").click();
  await other.getByRole("button", { name: "I'll pay later" }).click();

  const page = await member(browser, `ft2b${run}@e2e.test`);
  await onBreak(page, url);
  // A held line is aria-disabled, which Playwright will not click unforced; the tap is still a real, trusted one.
  await page.getByTestId("cell-2").click({ force: true });
  await expect(page.getByTestId("cell-note")).toBeVisible(); // the shipped popover still says whose it is
  let log = await feelLog(page);
  expect(log.vibrate).toEqual([[12, 50, 12]]);
  expect(log.starts).toBe(SOURCES.clack);
  expect((await seen(page)).shakes).toEqual(["2"]);
  await expect(page.getByTestId("cell-2")).not.toHaveAttribute("aria-pressed", "true");

  // The viewer's own line is not a refusal: the popover, and no cue.
  await page.getByTestId("cell-5").click();
  await page.getByTestId("claim-submit").click();
  await page.getByRole("button", { name: "I'll pay later" }).click();
  await expect(page.getByTestId("cell-5")).toHaveAttribute("data-mine", "true");
  await resetFeelLog(page);
  await page.getByTestId("cell-5").click({ force: true });
  await expect(page.getByTestId("cell-note")).toBeVisible();
  log = await feelLog(page);
  expect([log.vibrate, log.starts]).toEqual([[], 0]);
  expect((await seen(page)).shakes).toEqual(["2"]);
});

test("a claim of 1 chosen line and of 5 gives one dart, the same audio starts and one 16 ms buzz (P5, §9 row 11)", async ({ browser }) => {
  const host = await signedIn(browser, `ft3${run}@e2e.test`, "host");
  const claimOf = async (tag: string, lines: number[]) => {
    const url = await composeBreak(host, { title: `Feel claim ${tag} ${run}`, lineCount: 24 });
    const page = await member(browser, `ft3${tag}${run}@e2e.test`);
    await onBreak(page, url);
    for (const n of lines) await page.getByTestId(`cell-${n}`).click();
    const from = await centre(page, "claim-submit");
    const to = await centre(page, `cell-${Math.min(...lines)}`);
    await resetFeelLog(page);
    await page.getByTestId("claim-submit").click();
    await expect(page.getByTestId("pay-sheet")).toBeVisible();
    await page.waitForTimeout(700); // past the fifth landing (380 ms): anything that scaled with the count has happened by now
    const face = await page.getByTestId(`cell-${Math.min(...lines)}`).evaluate((el) => {
      const probe = document.createElement("i"); probe.style.color = (el as HTMLElement).style.getPropertyValue("--face"); return probe.style.color;
    });
    return { log: await feelLog(page), seen: await seen(page), from, to, face, page };
  };
  const one = await claimOf("a", [7]);
  const five = await claimOf("b", [20, 3, 9, 14, 12]);

  for (const c of [one, five]) {
    expect(c.log.fx).toEqual({ dart: 1 });
    expect(c.log.vibrate).toEqual([16]);
    expect(c.log.starts).toBe(SOURCES.whoosh + SOURCES.thud);
    // One straight line from where the claim button was to the lowest-numbered line, pointing along it, in my colour.
    expect(c.seen.darts).toHaveLength(1);
    const [a, b] = c.seen.darts[0].transforms.map(flown);
    expect(Math.abs(a.x - c.from.x) + Math.abs(a.y - c.from.y)).toBeLessThan(1.5);
    expect(Math.abs(b.x - c.to.x) + Math.abs(b.y - c.to.y)).toBeLessThan(1.5);
    expect(a.turn).toBeCloseTo(b.turn, 5);
    expect(a.turn).toBeCloseTo((Math.atan2(c.to.x - c.from.x, c.from.y - c.to.y) * 180) / Math.PI, 0);
    expect([a.scale, b.scale]).toEqual([1.25, 1]); // 40 px at launch, 32 px as it lands
    expect(c.seen.darts[0].easing).toBe("linear"); // in flight for the whole 180 ms, never waiting and then jumping
    expect(c.seen.darts[0].ms).toBe(180);
    expect(c.face).toMatch(/^rgb/);
    expect(c.seen.darts[0].colour).toBe(c.face);
    expect(c.seen.drops.every((d) => d.staged)).toBe(true);
    await expect(c.page.locator("[data-fx]")).toHaveCount(0); // the dart is gone once it has landed
  }
  expect(one.log).toEqual(five.log); // count never scales
  // The cells set behind the dart, 50 ms apart in line order.
  expect(one.seen.drops).toEqual([{ n: 7, delay: "0.18s", staged: true }]);
  expect(five.seen.drops.sort((a, b) => a.n - b.n).map((d) => [d.n, d.delay])).toEqual([[3, "0.18s"], [9, "0.23s"], [12, "0.28s"], [14, "0.33s"], [20, "0.38s"]]);
});

test("Claim N random starts no dart and no whoosh, and plays one thud (K4, §9 row 7)", async ({ browser }) => {
  const host = await signedIn(browser, `ft4${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Feel random ${run}`, lineCount: 24, mode: "Pick or random" });
  const page = await member(browser, `ft4b${run}@e2e.test`);
  await onBreak(page, url);
  await page.getByRole("button", { name: "Increase Number of lines" }).click();
  await page.getByRole("button", { name: "Increase Number of lines" }).click();
  await expect(page.getByTestId("claim-step")).toHaveText("Claim 3 random");
  await resetFeelLog(page);
  await page.getByTestId("claim-step").click();
  await expect(page.getByTestId("pay-sheet")).toBeVisible();
  await page.waitForTimeout(700);

  const log = await feelLog(page), s = await seen(page);
  expect(log.fx.dart).toBeUndefined();
  expect(log.fx).toEqual({});
  expect(log.starts).toBe(SOURCES.thud);
  expect(log.vibrate).toEqual([16]);
  // The three lines the server picked set in the same frame: no run is staged, and no cell waits for another.
  expect(s.darts).toEqual([]);
  expect(s.drops).toHaveLength(3);
  expect(s.drops.map((d) => [d.delay, d.staged])).toEqual([["0s", false], ["0s", false], ["0s", false]]);
  await expect(page.locator("[data-staged]")).toHaveCount(0);
  await expect(page.locator('button[data-cell][data-mine="true"]')).toHaveCount(3);
});

test("a sniped line buzzes only as the answer to my own claim (L2)", async ({ browser }) => {
  test.setTimeout(120_000);
  const host = await signedIn(browser, `ft5${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Feel sniped ${run}`, lineCount: 12 });
  const a = await signedIn(browser, `ft5a${run}@e2e.test`);
  const b = await member(browser, `ft5b${run}@e2e.test`);
  const c = await member(browser, `ft5c${run}@e2e.test`);
  const take = async (n: number) => {
    await gotoReady(a, url);
    await a.getByTestId(`cell-${n}`).click();
    await a.getByTestId("claim-submit").click();
    await a.getByRole("button", { name: "I'll pay later" }).click();
  };

  // B wants line 4; A takes it first; B claims: the strike is the answer to B's own tap, so it buzzes.
  await onBreak(b, url);
  await b.getByTestId("cell-4").click();
  await take(4);
  await resetFeelLog(b);
  await b.getByTestId("claim-submit").click();
  await expect(b.getByTestId("cell-4")).toHaveAttribute("data-struck", "true");
  await b.waitForTimeout(500);
  let log = await feelLog(b);
  expect(log.vibrate).toEqual([16, [30, 40, 30]]);
  expect(log.starts).toBe(SOURCES.clack);
  expect(log.fx).toEqual({});

  // C wants line 5 and only waits; A takes it; the 20 s refresh brings the strike: a clack, and nothing in the hand.
  await onBreak(c, url);
  await c.getByTestId("cell-5").click();
  await resetFeelLog(c);
  await take(5);
  await expect(c.getByTestId("cell-5")).toHaveAttribute("data-struck", "true", { timeout: 30_000 });
  await c.waitForTimeout(500);
  log = await feelLog(c);
  expect(log.vibrate).toEqual([]);
  expect(log.starts).toBe(SOURCES.clack);
});

test("with sound off a claim starts no audio and still flies its dart", async ({ browser }) => {
  const host = await signedIn(browser, `ft6${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Feel silent ${run}`, lineCount: 12 });
  const page = await member(browser, `ft6b${run}@e2e.test`);
  await onBreak(page, url, { sound: false });
  await page.getByTestId("cell-6").click();
  await page.getByTestId("claim-submit").click();
  await expect(page.getByTestId("pay-sheet")).toBeVisible();
  await page.waitForTimeout(500);
  const log = await feelLog(page);
  expect([log.contexts, log.starts]).toEqual([0, 0]);
  expect(log.vibrate).toEqual([10, 16]); // the tap on the cell, then the claim
  expect(log.fx).toEqual({ dart: 1 });
  expect(await page.locator("html[data-feel-audio]").count()).toBe(0);
});

test("under reduced motion a chosen claim flies nothing and still sounds its one thud", async ({ browser }) => {
  const host = await signedIn(browser, `ft7${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Feel reduced ${run}`, lineCount: 12 });
  const page = await member(browser, `ft7b${run}@e2e.test`, { reducedMotion: "reduce" });
  await onBreak(page, url);
  await page.getByTestId("cell-3").click();
  await page.getByTestId("cell-8").click();
  await resetFeelLog(page);
  await page.getByTestId("claim-submit").click();
  await expect(page.getByTestId("pay-sheet")).toBeVisible();
  await page.waitForTimeout(500);
  const log = await feelLog(page);
  expect(log.fx).toEqual({});
  expect(log.starts).toBe(SOURCES.thud); // no whoosh: nothing flew
  expect(log.vibrate).toEqual([]); // vibration defaults to off with reduced motion
});

// ---- Sent, paid, sheets and the full board (Enamel §6.2; §9 rows 8, 11, 14 and 15). ----

const later = (page: Page) => page.getByRole("button", { name: "I'll pay later" }).click();
/** Selects `lines` on an open break and claims them; the pay sheet is left open. */
async function claimLines(page: Page, lines: number[]): Promise<void> {
  for (const n of lines) await page.getByTestId(`cell-${n}`).click();
  await page.getByTestId("claim-submit").click();
  await expect(page.getByTestId("pay-sheet")).toBeVisible();
}
/** The host ticks one buyer's row paid in the break's ledger (opened if it is not). */
async function tickPaid(host: Page, url: string, handle: string): Promise<void> {
  if (!(await host.getByTestId("ledger-row").first().isVisible().catch(() => false))) {
    await gotoReady(host, url);
    await host.getByTestId("host-tools").click();
  }
  const row = host.getByTestId("ledger-row").filter({ hasText: handle });
  await row.getByTestId("ledger-paid").click();
  await expect(row.getByTestId("ledger-undo")).toBeVisible();
}
/** The 20 s refresh, now: the page's clock (installed before it loaded) jumps past the interval. */
const refreshNow = (page: Page) => page.clock.fastForward(20_500);

/**
 * A 4-line break that closes while `viewer` is away: the viewer takes line 1 on the open board, another buyer takes the
 * rest, the host ticks both paid. The viewer has never seen it full.
 */
async function closedBreak(browser: Browser, tag: string, viewer: Page, viewerHandle: string): Promise<{ url: string; title: string }> {
  const host = await signedIn(browser, `${tag}h${run}@e2e.test`, "host");
  const title = `Feel full ${tag} ${run}`;
  const url = await composeBreak(host, { title, lineCount: 4 });
  await gotoReady(viewer, url);
  await claimLines(viewer, [1]);
  await later(viewer);
  const other = await signedIn(browser, `${tag}o${run}@e2e.test`);
  await gotoReady(other, url);
  await other.getByTestId("claim-rest").click();
  await expect(other.getByTestId("pay-sheet")).toBeVisible();
  await tickPaid(host, url, viewerHandle);
  await tickPaid(host, url, `${tag}o${run}`);
  await expect(host.getByTestId("run-draw")).toBeVisible(); // every line is paid: the board is closed
  return { url, title };
}

test("the board fills: one glaze pass, one cheer, one canvas, and no cell is touched (L3, K4, §9 row 8)", async ({ browser }) => {
  const handle = `fb1v${run}`;
  const page = await member(browser, `${handle}@e2e.test`);
  const { url, title } = await closedBreak(browser, "fb1", page, handle);

  // Sound on in this document, on another page; then a client navigation, so the first sight of the full board is in
  // a document the viewer has touched.
  await gotoReady(page, "/me");
  await soundOn(page);
  await page.getByRole("link", { name: title }).click();
  await page.waitForURL(url);
  await expect(page.getByTestId("caller")).toBeVisible();
  await expect.poll(async () => (await seen(page)).full.off).toBe(1); // the pass ran and was taken away again
  await expect.poll(async () => (await seen(page)).full.canvases).toBe(1);
  await expect(page.locator("canvas[data-confetti-root]")).toHaveCount(0, { timeout: 2_000 }); // 1.2 s, then gone

  const s = await seen(page), log = await feelLog(page);
  expect(s.full).toEqual({ on: 1, off: 1, glaze: true, cellChanges: [], strays: [], canvases: 1 });
  expect(s.pops).toEqual([]);
  expect(log.starts).toBe(SOURCES.cheer);
  expect(log.vibrate).toEqual([]); // nobody's gesture filled the board
  expect(log.fx).toEqual({}); // nothing flew: the glaze is the board's own, the confetti is a canvas
  await expect(page.locator("[data-celebrate]")).toHaveCount(0);
  await expect(page.locator("[data-glazed]")).toHaveCount(1); // the glaze rests where phase 1 put it

  // Once per viewer: a reload shows the full board still.
  await gotoReady(page, url);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(900);
  expect((await seen(page)).full).toEqual({ on: 0, off: 0, glaze: false, cellChanges: [], strays: [], canvases: 0 });
  expect((await feelLog(page)).starts).toBe(0);
  await expect(page.locator("canvas[data-confetti-root]")).toHaveCount(0);
});

test("with reduced motion the board fills with the glaze at rest and no canvas", async ({ browser }) => {
  const handle = `fb2v${run}`;
  const page = await member(browser, `${handle}@e2e.test`, { reducedMotion: "reduce" });
  const { url, title } = await closedBreak(browser, "fb2", page, handle);
  await gotoReady(page, "/me");
  await soundOn(page);
  await page.getByRole("link", { name: title }).click();
  await page.waitForURL(url);
  await expect(page.getByTestId("caller")).toBeVisible();
  await expect.poll(async () => (await feelLog(page)).starts).toBe(SOURCES.cheer); // one sound for the event still plays
  await page.waitForTimeout(900);
  expect((await seen(page)).full).toEqual({ on: 0, off: 0, glaze: false, cellChanges: [], strays: [], canvases: 0 });
  await expect(page.locator("[data-glazed] .board-glaze")).toHaveCount(1);
  const log = await feelLog(page);
  expect([log.starts, log.vibrate, log.fx]).toEqual([SOURCES.cheer, [], {}]);
});

test("an untouched page never buzzes: my lines are ticked paid, the board fills, the draw starts (L2, §9 row 14)", async ({ browser }) => {
  test.setTimeout(120_000);
  const host = await signedIn(browser, `fb3h${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Feel untouched ${run}`, lineCount: 4 });
  const handle = `fb3v${run}`;
  const page = await member(browser, `${handle}@e2e.test`);
  await page.clock.install();
  await gotoReady(page, url);
  await claimLines(page, [3, 2]);
  await later(page);
  // A fresh document that the viewer never touches again.
  await gotoReady(page, url);
  await page.waitForLoadState("networkidle");
  const quiet = async (when: string) => {
    const log = await feelLog(page);
    expect([log.vibrate, log.contexts, log.starts], when).toEqual([[], 0, 0]);
  };

  const other = await signedIn(browser, `fb3o${run}@e2e.test`);
  await gotoReady(other, url);
  await other.getByTestId("claim-rest").click();
  await expect(other.getByTestId("pay-sheet")).toBeVisible();

  // The host ticks the viewer's two lines together: one check mark, and the lower line is the one cell that pops.
  await tickPaid(host, url, handle);
  await refreshNow(page);
  await expect(page.getByTestId("cell-3")).toHaveAttribute("data-state", "paid");
  await page.waitForTimeout(600);
  expect((await feelLog(page)).fx).toEqual({ check: 1 });
  expect((await seen(page)).pops).toEqual(["2"]);
  await expect(page.locator("[data-fx]")).toHaveCount(0); // the mark is gone once it has landed
  await quiet("ticked paid");

  // The last lines are ticked: the board closes in front of the viewer.
  await tickPaid(host, url, `fb3o${run}`);
  await refreshNow(page);
  await expect(page.locator("[data-glazed]")).toHaveCount(1);
  await expect.poll(async () => (await seen(page)).full.canvases).toBe(1);
  expect((await seen(page)).full.on).toBe(1);
  await quiet("board full");

  // The host starts the draw.
  await host.getByTestId("run-draw").click();
  await expect(host.getByTestId("finish-draw")).toBeVisible();
  await refreshNow(page);
  await expect(page.getByTestId("caller")).toContainText("oche");
  await page.waitForTimeout(300);
  await quiet("draw starts");
  expect((await feelLog(page)).fx).toEqual({ check: 1 }); // and nothing else ever flew
});

test("lines ticked paid give one check mark, one pop and one ting, for one line or five (P5, §9 row 11)", async ({ browser }) => {
  test.setTimeout(120_000);
  const host = await signedIn(browser, `fb4h${run}@e2e.test`, "host");
  const paidOf = async (tag: string, lines: number[]) => {
    const url = await composeBreak(host, { title: `Feel paid ${tag} ${run}`, lineCount: 12 });
    const handle = `fb4${tag}${run}`;
    const page = await member(browser, `${handle}@e2e.test`);
    await page.clock.install();
    await onBreak(page, url);
    await setFlight(handle, { colour: "plum", shape: "standard" }); // a dark face: its paid ink is cream
    await claimLines(page, lines);
    await later(page);
    await page.waitForTimeout(700); // the claim's own dart and landings are over
    // The old number, as each paid cell's ghost joins the page: its ink and the chip it sits on.
    await page.evaluate(() => {
      const inks: string[] = [];
      (window as unknown as { __inks: string[] }).__inks = inks;
      new MutationObserver(() => {
        for (const num of document.querySelectorAll('[data-moment="paid"] > .bc-ghost .bc-num')) {
          const cs = getComputedStyle(num);
          inks.push(`${cs.color} on ${cs.backgroundColor}`);
        }
      }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-moment"] });
    });
    await gotoReady(host, url);
    await host.getByTestId("host-tools").click();
    await tickPaid(host, url, handle);
    await resetFeelLog(page);
    await refreshNow(page);
    await expect(page.getByTestId(`cell-${lines[0]}`)).toHaveAttribute("data-state", "paid");
    await page.waitForTimeout(700);
    // While the face fades in the old number holds in its old ink on its cream chip: never cream on cream, a blank block.
    const inks = await page.evaluate(() => (window as unknown as { __inks: string[] }).__inks);
    expect(inks.length, tag).toBeGreaterThanOrEqual(lines.length);
    expect([...new Set(inks)], tag).toEqual(["rgb(21, 19, 15) on rgb(251, 247, 238)"]);
    return { log: await feelLog(page), pops: (await seen(page)).pops };
  };
  const one = await paidOf("a", [7]);
  const five = await paidOf("b", [11, 4, 9, 6, 12]);
  for (const c of [one, five]) {
    expect(c.log.fx).toEqual({ check: 1 });
    expect(c.log.starts).toBe(SOURCES.ting);
    expect(c.log.vibrate).toEqual([]); // the host did it, not the viewer
  }
  expect(one.log).toEqual(five.log); // count never scales
  expect([one.pops, five.pops]).toEqual([["7"], ["4"]]); // one cell: the lowest-numbered line
});

test("a chosen claim's bar goes from the selection straight to You owe: the idle bar never shows in between", async ({ browser }) => {
  const host = await signedIn(browser, `fb6h${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Feel bar ${run}`, lineCount: 12 });
  const page = await member(browser, `fb6v${run}@e2e.test`);
  await onBreak(page, url, { sound: false });
  for (const n of [3, 7, 10]) await page.getByTestId(`cell-${n}`).click();
  await expect(page.getByTestId("claim-submit")).toBeVisible();
  // Every bar the page commits from here on. A bar shown for one frame is still a node added to the document.
  await page.evaluate(() => {
    const bars: string[] = [];
    (window as unknown as { __bars: string[] }).__bars = bars;
    const has = (id: string) => !!document.querySelector(`[data-testid="${id}"]`);
    const kind = () => (has("claim-submit") ? "selection" : has("owed") ? "owe" : has("claim-step") || has("claim-rest") ? "idle" : "other");
    new MutationObserver(() => { const k = kind(); if (k !== bars[bars.length - 1]) bars.push(k); }).observe(document.body, { childList: true, subtree: true });
  });
  await page.getByTestId("claim-submit").click();
  await expect(page.getByTestId("pay-sheet")).toBeVisible();
  await later(page);
  await page.waitForTimeout(600); // the refreshed props have landed: the server's owe has replaced the provisional one
  await expect(page.getByTestId("owed")).toHaveText("You owe $15 to @e2e-host");
  const bars = await page.evaluate(() => (window as unknown as { __bars: string[] }).__bars);
  expect(bars.filter((k) => k !== "selection")).toEqual(["owe"]); // never "idle": no stepper, no "Take the last N"
  // The provisional owe is the bar's only until the server's arrives: giving the lines back leaves the idle bar.
  await page.getByTestId("owed").click();
  await page.getByRole("button", { name: "Give back these lines" }).click();
  await page.getByRole("button", { name: "Give back 3 lines" }).click();
  await expect(page.getByTestId("claim-step")).toBeVisible();
  await expect(page.getByTestId("owed")).toHaveCount(0);
});

test("I've sent it: one chalk and one 18 ms buzz for one line or five, from the sheet and from the bar", async ({ browser }) => {
  const host = await signedIn(browser, `fb5h${run}@e2e.test`, "host");
  const sentOf = async (tag: string, lines: number[], from: "sheet" | "bar") => {
    const url = await composeBreak(host, { title: `Feel sent ${tag} ${run}`, lineCount: 12 });
    const page = await member(browser, `fb5${tag}${run}@e2e.test`);
    await onBreak(page, url);
    await claimLines(page, lines);
    await page.waitForTimeout(700);
    await resetFeelLog(page);
    if (from === "sheet") {
      // The handle's copy button carries no cue: only Share ticks.
      await page.getByTestId("pay-sheet").getByRole("button", { name: /^Copy/ }).first().click();
      const quiet = await feelLog(page);
      expect([quiet.vibrate, quiet.starts]).toEqual([[], 0]);
      await page.getByTestId("pay-sent").click();
    } else {
      await later(page);
      await page.getByTestId("bar-sent").click();
    }
    await expect(page.getByTestId("sent-note")).toBeVisible();
    await page.waitForTimeout(400);
    return feelLog(page);
  };
  const one = await sentOf("a", [5], "sheet");
  const five = await sentOf("b", [2, 4, 6, 8, 10], "bar");
  for (const log of [one, five]) {
    expect(log.vibrate).toEqual([18]);
    expect(log.starts).toBe(SOURCES.chalk);
    expect(log.fx).toEqual({});
  }
  expect(one).toEqual(five);
});

test("Share ticks once and buzzes 10 ms", async ({ browser }) => {
  const host = await signedIn(browser, `fb6h${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Feel share ${run}`, lineCount: 4 });
  const page = await member(browser, `fb6v${run}@e2e.test`);
  await onBreak(page, url);
  await page.getByTestId("share").click();
  await page.waitForTimeout(300);
  const log = await feelLog(page);
  expect(log.vibrate).toEqual([10]);
  expect(log.starts).toBe(SOURCES.tick);
});

test("the host's Paid tap: one tick, one 10 ms buzz, the row changes when the action answers, and nothing celebrates (K8, §9 row 15)", async ({ browser }) => {
  const host = await member(browser, `fb7h${run}@e2e.test`, { role: "host" });
  const scripts: { url: string; text: Promise<string> }[] = [];
  host.on("response", (r) => { if (/\.js(\?|$)/.test(r.url())) scripts.push({ url: r.url(), text: r.text().catch(() => "") }); });
  const lazyFx = async (from: number) => (await Promise.all(scripts.slice(from).map(async (s) => (/data-fx-layer|data-confetti-root/.test(await s.text) ? s.url : "")))).filter(Boolean);

  const url = await composeBreak(host, { title: `Feel ledger ${run}`, lineCount: 4 });
  const buyer = await signedIn(browser, `fb7b${run}@e2e.test`);
  await gotoReady(buyer, url);
  await claimLines(buyer, [1, 2]);

  await onBreak(host, url);
  await host.getByTestId("host-tools").click();
  await expect(host.getByTestId("ledger-paid")).toBeVisible();
  await host.waitForTimeout(300);
  await resetFeelLog(host);
  // Was the row's button disabled while the action was out, and was Undo there before it answered?
  await host.evaluate(() => {
    const w = window as unknown as { __row: { disabled: boolean } };
    w.__row = { disabled: false };
    new MutationObserver(() => { if (document.querySelector('[data-testid="ledger-row"] button[disabled]')) w.__row.disabled = true; })
      .observe(document.body, { attributes: true, attributeFilter: ["disabled"], subtree: true });
  });
  await host.getByTestId("ledger-paid").click();
  await expect(host.getByTestId("ledger-undo")).toBeVisible();
  await host.waitForTimeout(300);
  const log = await feelLog(host);
  expect(log.vibrate).toEqual([10]);
  expect(log.starts).toBe(SOURCES.tick);
  expect(log.fx).toEqual({});
  expect(await host.evaluate(() => (window as unknown as { __row: { disabled: boolean } }).__row.disabled)).toBe(true);
  await expect(host.locator("[data-fx], canvas[data-confetti-root], [data-celebrate]")).toHaveCount(0);

  // /host is a host surface: it never fetches the fx layer or the confetti, and shows no piece.
  const from = scripts.length;
  await gotoReady(host, "/host");
  await host.waitForLoadState("networkidle");
  await host.waitForTimeout(500);
  expect(scripts.length).toBeGreaterThan(from);
  expect(await lazyFx(from)).toEqual([]);
  await expect(host.locator(".fx-layer, [data-fx], canvas[data-confetti-root]")).toHaveCount(0);
});

test("a tap on the bar right after a sheet closes still lands (Review Focus)", async ({ browser }) => {
  const host = await signedIn(browser, `fb8h${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Feel sheet ${run}`, lineCount: 4 });
  const page = await member(browser, `fb8v${run}@e2e.test`);
  await onBreak(page, url, { sound: false });
  await claimLines(page, [3]);
  await page.waitForTimeout(400); // the sheet has risen
  const owed = await centre(page, "owed"); // under the open sheet, where the bar already says what is owed
  await page.evaluate(() => {
    const w = window as unknown as { __closes: number };
    w.__closes = 0;
    const d = document.querySelector('dialog[data-testid="pay-sheet"]') as HTMLDialogElement;
    new MutationObserver(() => { if (!d.open) w.__closes++; }).observe(d, { attributes: true, attributeFilter: ["open"] });
  });
  await later(page);
  await page.mouse.click(owed.x, owed.y); // at once: a closed sheet is gone, and nothing of it is in the way
  await expect(page.locator('dialog[data-testid="pay-sheet"][open]')).toHaveCount(1);
  await expect(page.getByTestId("pay-sheet")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __closes: number }).__closes)).toBe(1); // it did close in between
});

// ---- The reveal (Enamel §6.2, the reveal rows; §9 rows 3, 13 and 14). Played in real time: the audio clock is real,
// and a stepped page clock would stack every cue of a run on one instant of it. ----

/** A 4-line break with a top spot and a 2nd place, run to its end. `holder` takes every line, so holds both places. */
async function ranTwoPlaces(browser: Browser, tag: string, holder: Page): Promise<{ url: string; hostHandle: string }> {
  const hostHandle = `${tag}h${run}`;
  const host = await signedIn(browser, `${hostHandle}@e2e.test`, "host");
  await host.goto("/host/new");
  await host.fill("input[name=title]", `Feel reveal ${tag} ${run}`);
  await host.fill("input[name=prize1]", "Chronos 22g");
  await host.selectOption("select[name=prize1Condition]", "new_in_box");
  await host.getByRole("button", { name: "Add 2nd place" }).click();
  await host.fill("input[name=prize2]", "Flight pack");
  await host.selectOption("select[name=prize2Condition]", "new_opened");
  await host.fill("input[name=venmo]", "@e2e-host");
  await host.fill("input[name=lineCount]", "4");
  await host.fill("input[name=linePrice]", "5");
  await host.fill("input[name=maxLinesPerUser]", "4");
  await host.getByTestId("composer-open").click();
  await host.waitForURL(/\/b\/[0-9a-f-]{36}$/);
  const url = host.url();
  await gotoReady(holder, url);
  await holder.getByTestId("claim-rest").click();
  await expect(holder.getByTestId("pay-sheet")).toBeVisible();
  await gotoReady(host, url);
  await host.getByTestId("host-tools").click();
  await host.getByTestId("ledger-paid").click();
  await host.getByTestId("run-draw").click();
  await host.getByTestId("finish-draw").click();
  await host.getByTestId("ledger-result").waitFor();
  return { url, hostHandle };
}
/** One whole reveal of that break, by its cue table: the bed, one scrape, a step, a whoosh and a thud for each of the two places, one roar. */
const REVEAL_STARTS = SOURCES.murmur + SOURCES.scrape + 2 * (SOURCES.step + SOURCES.whoosh + SOURCES.thud) + SOURCES.roar;
/** Marks the break's reveal as already seen by this browser (a string: see the note on init scripts), so a load shows the result and Replay. */
const seenReveal = (page: Page, url: string) => page.addInitScript(`try { localStorage.setItem("breaks.reveal.${url.split("/b/")[1]}", "1"); } catch (e) {}`);
/** The result with Replay on screen and the fx layer fetched. */
async function onResult(page: Page, url: string): Promise<void> {
  await seenReveal(page, url);
  await gotoReady(page, `${url}/result`);
  await expect(page.getByTestId("reveal-replay")).toBeVisible();
  await page.waitForLoadState("networkidle");
}
/** Sound on at the result's plate, its voices ready and the confirming tick played; then the log starts again. */
async function plateOn(page: Page): Promise<void> {
  await page.getByTestId("sound-plate").click();
  await voicesReady(page);
  await expect.poll(async () => (await feelLog(page)).starts).toBeGreaterThanOrEqual(1);
  await resetFeelLog(page);
}
const canvases = async (page: Page) => (await seen(page)).full.canvases;
/** A reveal to its own end, in real time: until Replay is back, the confetti has started and its canvas has gone again. */
async function toTheEnd(page: Page): Promise<void> {
  await expect(page.getByTestId("reveal-replay")).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => canvases(page)).toBeGreaterThanOrEqual(1);
  await expect(page.locator("canvas[data-confetti-root]")).toHaveCount(0, { timeout: 5_000 });
}
async function replay(page: Page): Promise<void> {
  await page.getByTestId("reveal-replay").click();
  await expect(page.getByTestId("reveal-skip")).toBeVisible();
}

test("Replay as the top-spot holder and as a stranger: the same buzzes and the same audio starts (K3, §9 row 3)", async ({ browser }) => {
  test.setTimeout(120_000);
  const holder = await member(browser, `fr1v${run}@e2e.test`);
  const { url } = await ranTwoPlaces(browser, "fr1", holder);
  const stranger = await visitor(browser);
  await watchBoard(stranger);

  const shows: unknown[] = [];
  for (const page of [holder, stranger]) {
    await onResult(page, url);
    await plateOn(page);
    await replay(page);
    await toTheEnd(page);
    const log = await feelLog(page);
    shows.push({ vibrate: log.vibrate, starts: log.starts, contexts: log.contexts, fx: log.fx, canvases: await canvases(page) });
  }
  // They are not the same page: the holder sees who holds each line, the stranger sees the kit. The show is the same.
  await expect(holder.locator('[data-view="member"]')).toHaveCount(1);
  await expect(stranger.locator('[data-view="kit"]')).toHaveCount(1);
  // 10 ms at the tap, then 28 ms at each of the two landings, 2nd place and the top spot alike; one ring each; one
  // confetti start. The context was made before the log was reset, by the plate's tap.
  expect(shows[0]).toEqual({ vibrate: [10, 28, 28], starts: REVEAL_STARTS, contexts: 0, fx: { ring: 2 }, canvases: 1 });
  expect(shows[1]).toEqual(shows[0]);
});

test("the first play never buzzes, and on a hard load it is silent (L1, L2, §9 row 14)", async ({ browser }) => {
  test.setTimeout(120_000);
  const holder = await signedIn(browser, `fr2v${run}@e2e.test`);
  const { url } = await ranTwoPlaces(browser, "fr2", holder);

  // A hard load by a first-time viewer who touches nothing: the reveal plays through by itself.
  const page = await visitor(browser);
  await watchBoard(page);
  await gotoReady(page, `${url}/result`);
  await expect(page.getByTestId("reveal-skip")).toBeVisible();
  await toTheEnd(page);
  let log = await feelLog(page);
  expect([log.vibrate, log.contexts, log.starts]).toEqual([[], 0, 0]);
  expect(await canvases(page)).toBe(1); // it did play, to its one celebration

  // Sound on in a document the viewer has touched, then a client navigation to the result: the first play has its
  // sound, the whole set, and still no buzz. Nobody tapped Replay.
  const second = await visitor(browser);
  await watchBoard(second);
  await gotoReady(second, url);
  await soundOn(second);
  await second.waitForLoadState("networkidle");
  await second.waitForTimeout(1500); // anything the break page itself plays for a first-time viewer is over
  await resetFeelLog(second);
  const before = await canvases(second);
  await second.getByTestId("bar-result").click();
  await second.waitForURL(`${url}/result`);
  await expect(second.getByTestId("reveal-skip")).toBeVisible();
  await expect(second.getByTestId("reveal-replay")).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => canvases(second)).toBe(before + 1);
  log = await feelLog(second);
  expect([log.vibrate, log.starts, log.fx]).toEqual([[], REVEAL_STARTS, { ring: 2 }]);
});

test("Replay with sound off starts no audio and leaves the stored setting alone (§9 row 13)", async ({ browser }) => {
  const holder = await signedIn(browser, `fr3v${run}@e2e.test`);
  const { url } = await ranTwoPlaces(browser, "fr3", holder);
  const raw = (page: Page) => page.evaluate(() => localStorage.getItem("breaks.feel"));

  for (const storedOff of [false, true]) {
    const page = await visitor(browser);
    await watchBoard(page);
    // Nothing stored at all, then a stored choice of sound off (vibration left on).
    if (storedOff) await page.addInitScript(`try { localStorage.setItem("breaks.feel", '{"v":1,"sound":false,"haptics":true}'); } catch (e) {}`);
    await onResult(page, url);
    const before = await raw(page);
    expect(before).toBe(storedOff ? '{"v":1,"sound":false,"haptics":true}' : null);
    await expect(page.getByTestId("reveal-replay")).toHaveText("Replay");
    await replay(page);
    await toTheEnd(page);
    const log = await feelLog(page);
    expect([log.contexts, log.starts], String(storedOff)).toEqual([0, 0]);
    expect(log.vibrate).toEqual([10, 28, 28]); // the tap, then each landing: vibration does not wait for sound
    expect(await raw(page)).toBe(before);
    await expect(page.getByTestId("sound-plate")).toHaveText("Turn sound on");
    await expect(page.getByTestId("sound-toggle")).toHaveAttribute("aria-pressed", "false");
    expect(await page.locator("html[data-feel-audio]").count()).toBe(0); // the voices were never fetched
  }
});

test("Skip stops the sound and clears the fx layer; a skipped reveal has no roar and no confetti", async ({ browser }) => {
  const holder = await signedIn(browser, `fr4v${run}@e2e.test`);
  const { url } = await ranTwoPlaces(browser, "fr4", holder);
  const page = await visitor(browser);
  await watchBoard(page);
  await onResult(page, url);
  await plateOn(page);
  await replay(page);
  // To the first landing: its ring is in the layer and the stage is kicking.
  await expect(page.locator("[data-impact]")).toHaveCount(1);
  expect((await feelLog(page)).fx).toEqual({ ring: 1 });
  await page.getByTestId("reveal-skip").click();
  await expect(page.getByTestId("reveal-replay")).toBeFocused();
  await expect(page.locator(".fx-layer > *, canvas[data-confetti-root], [data-kick], [data-impact]")).toHaveCount(0);
  await expect(page.locator("[data-won]")).toHaveCount(2); // the result, at once
  const at = await feelLog(page);
  // What had sounded by then: the bed, the scrape, and one place's step, whoosh and thud.
  expect(at.starts).toBe(SOURCES.murmur + SOURCES.scrape + SOURCES.step + SOURCES.whoosh + SOURCES.thud);
  expect(at.vibrate).toEqual([10, 28]);
  // The rest of the plan, and the celebration after it, would have fallen inside these seconds.
  await page.waitForTimeout(4000);
  const later = await feelLog(page);
  expect([later.starts, later.vibrate, later.fx]).toEqual([at.starts, [10, 28], { ring: 1 }]);
  expect(await canvases(page)).toBe(0);
});

test("Replay hammered five times leaves one show, and never reaches the sound plate (Review Focus 4)", async ({ browser }) => {
  const holder = await signedIn(browser, `fr5v${run}@e2e.test`);
  const { url } = await ranTwoPlaces(browser, "fr5", holder);
  const page = await visitor(browser);
  await watchBoard(page);
  await onResult(page, url);
  await plateOn(page);
  // The most rings on screen at any frame from here on.
  await page.evaluate(() => {
    const w = window as unknown as { __rings: number };
    w.__rings = 0;
    const sample = () => { w.__rings = Math.max(w.__rings, document.querySelectorAll('[data-fx="ring"]').length); requestAnimationFrame(sample); };
    requestAnimationFrame(sample);
  });
  // Five taps on the same spot. Replay goes out of reach as the reveal starts, and keeps its place in the row.
  await page.getByTestId("reveal-replay").click({ clickCount: 5, delay: 40 });
  await expect(page.getByTestId("reveal-skip")).toBeVisible();
  await expect(page.getByTestId("sound-plate")).toHaveText("Turn sound off");
  await expect(page.getByTestId("reveal-replay")).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => canvases(page)).toBe(1);
  const log = await feelLog(page);
  // However many of the five landed before Replay left (each is the viewer's own tap: 10 ms), the show ran once.
  expect(log.vibrate.slice(-2)).toEqual([28, 28]);
  expect(log.vibrate.filter((v) => v === 28)).toHaveLength(2);
  expect(log.vibrate.slice(0, -2).every((v) => v === 10)).toBe(true);
  expect(log.fx).toEqual({ ring: 2 });
  expect(await page.evaluate(() => (window as unknown as { __rings: number }).__rings)).toBe(1);
  expect(await canvases(page)).toBe(1);
  await expect(page.locator("[data-won]")).toHaveCount(2);
  // No tap changed the setting.
  await expect(page.getByTestId("sound-plate")).toHaveText("Turn sound off");
  expect(await stored(page)).toMatchObject({ v: 1, sound: true });

  // Replay again while the last run's confetti is still falling: that run's leftovers go at once, and one show plays.
  await expect(page.locator("canvas[data-confetti-root]")).toHaveCount(1);
  await resetFeelLog(page);
  await replay(page);
  await expect(page.locator("canvas[data-confetti-root]")).toHaveCount(0);
  await toTheEnd(page);
  const again = await feelLog(page);
  expect([again.vibrate, again.starts, again.fx]).toEqual([[10, 28, 28], REVEAL_STARTS, { ring: 2 }]);
  expect(await canvases(page)).toBe(2);
});

test("the sound plate flips its label, announces it, and is the same setting as the header button", async ({ browser }) => {
  const holder = await signedIn(browser, `fr6v${run}@e2e.test`);
  const { url } = await ranTwoPlaces(browser, "fr6", holder);
  const page = await visitor(browser);
  await onResult(page, url);
  const plate = page.getByTestId("sound-plate"), toggle = page.getByTestId("sound-toggle");
  await expect(plate).toHaveText("Turn sound on");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");

  await plate.click();
  await expect(plate).toHaveText("Turn sound off");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("status").filter({ hasText: "Sound on." })).toHaveCount(1);
  let log = await feelLog(page);
  expect([log.contexts, log.inTap]).toEqual([1, [true]]); // made inside the plate's tap
  await voicesReady(page);
  await expect.poll(async () => (await feelLog(page)).starts).toBe(SOURCES.tick); // the confirming tick
  expect(await stored(page)).toMatchObject({ v: 1, sound: true });

  // The header button is the same setting: it moves the plate, and the plate moves it.
  await toggle.click();
  await expect(plate).toHaveText("Turn sound on");
  await plate.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await plate.click();
  await expect(plate).toHaveText("Turn sound on");
  await expect(page.getByRole("status").filter({ hasText: "Sound off." })).toHaveCount(2); // the header's, then the plate's
  expect(await stored(page)).toMatchObject({ v: 1, sound: false });
  log = await feelLog(page);
  expect(log.vibrate).toEqual([]); // neither control buzzes: each hands its tap to the setting alone
  expect(log.contexts).toBe(1);

  // It stays on screen through the reveal, and turning it off there stops the sound.
  await plate.click();
  await replay(page);
  await expect(plate).toBeVisible();
  await expect(plate).toHaveText("Turn sound off");
  await page.waitForTimeout(400);
  await plate.click();
  await expect(plate).toHaveText("Turn sound on");
  const off = (await feelLog(page)).starts;
  await toTheEndSilently(page);
  expect((await feelLog(page)).starts).toBe(off);
});
/** As toTheEnd, for a page without the board watcher: the run ends and its canvas comes and goes. */
async function toTheEndSilently(page: Page): Promise<void> {
  await expect(page.getByTestId("reveal-replay")).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(2500);
  await expect(page.locator("canvas[data-confetti-root]")).toHaveCount(0);
}

test("leaving mid-reveal by a client navigation removes the fx layer and the canvas and stops the sound (Review Focus 4)", async ({ browser }) => {
  const holder = await signedIn(browser, `fr7v${run}@e2e.test`);
  const { url } = await ranTwoPlaces(browser, "fr7", holder);
  const page = await visitor(browser);
  await watchBoard(page);
  await onResult(page, url);
  await plateOn(page);
  await replay(page);
  await expect(page.locator("[data-impact]")).toHaveCount(1);
  await page.getByRole("banner").getByRole("link", { name: "Breaks", exact: true }).click();
  await page.waitForURL((u) => u.pathname === "/");
  await expect(page.locator(".fx-layer, [data-fx], canvas[data-confetti-root]")).toHaveCount(0);
  const at = await feelLog(page);
  expect(at.vibrate).toEqual([10, 28]);
  await page.waitForTimeout(4000); // the second throw, its landing and the celebration would have fallen in here
  const later = await feelLog(page);
  expect([later.starts, later.vibrate, later.fx]).toEqual([at.starts, [10, 28], { ring: 1 }]);
  expect(await canvases(page)).toBe(0);
  await expect(page.locator(".fx-layer, [data-fx], canvas[data-confetti-root]")).toHaveCount(0);
});

test("the result page with the sound plate is axe clean on each felt; the plate and Replay are 44 px high", async ({ browser }) => {
  test.setTimeout(120_000);
  const holder = await signedIn(browser, `fr8v${run}@e2e.test`);
  const { url, hostHandle } = await ranTwoPlaces(browser, "fr8", holder);
  const page = await visitor(browser);
  await seenReveal(page, url);
  const found: string[] = [];
  for (const kit of [{ dark: "petrol", light: "yellow" }, { dark: "blue", light: "orange" }, { dark: "plum", light: "lime" }] as const) {
    await setKit(hostHandle, kit);
    await gotoReady(page, `${url}/result`);
    await expect(page.locator("main[data-felt]")).toHaveAttribute("data-felt", kit.dark);
    await expect(page.getByTestId("reveal-replay")).toBeVisible();
    for (const id of ["reveal-replay", "sound-plate", "share"]) expect((await page.getByTestId(id).boundingBox())?.height, `${kit.dark} ${id}`).toBe(44);
    // One row, in order: Replay, the plate, Share.
    const xs = await Promise.all(["reveal-replay", "sound-plate", "share"].map(async (id) => (await page.getByTestId(id).boundingBox())!));
    expect(new Set(xs.map((b) => b.y)).size, kit.dark).toBe(1);
    expect(xs[0].x).toBeLessThan(xs[1].x);
    expect(xs[1].x).toBeLessThan(xs[2].x);
    await expect(page.getByTestId("sound-plate")).toHaveAccessibleName(kit.dark === "blue" ? "Turn sound off" : "Turn sound on");
    found.push(...(await axeViolations(page, `result on ${kit.dark}`)));
    await page.getByTestId("sound-plate").click(); // the next felt is checked with the plate in its other state
  }
  expect(found).toEqual([]);
});

