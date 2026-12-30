import { test, expect, type Browser, type Page } from "@playwright/test";
import { axeViolations, composeBreak, gotoReady, loginAs } from "./helpers";
import { seedOpenBreaks, setFlight } from "./db";

// One test per page Plan B adds. Each test makes its own users and breaks; `run` keeps them unique per run.
const run = Date.now();

async function as(browser: Browser, email: string, role: "member" | "host" = "member"): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await loginAs(page, email, role);
  return page;
}

test("a member edits their display name and payment name in /account", async ({ browser }) => {
  const page = await as(browser, `acct${run}@e2e.test`);
  await page.getByTestId("account-link").click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText(`@acct${run}`, { exact: true })).toBeVisible();
  await page.getByLabel("Display name").fill("Acct Person");
  await page.getByLabel("Name on your payments").fill("Jon  Payer");
  await page.getByTestId("account-save").click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Display name")).toHaveValue("Acct Person");
  await expect(page.getByLabel("Name on your payments")).toHaveValue("Jon Payer");
  // The avatar, and Sound and vibration reached from the account page itself (Enamel §5.4, §7).
  await expect(page.locator("main").getByTestId("avatar")).toBeVisible();
  const entry = page.getByTestId("account-feel");
  await expect(entry.getByRole("heading", { level: 2 })).toHaveText("Sound and vibration");
  await entry.getByTestId("feel-link").click();
  await expect(page.getByTestId("feel-sheet")).toBeVisible();
  await page.getByTestId("feel-sound").click();
  await page.getByTestId("feel-sheet").getByRole("button", { name: "Close" }).click();
  await expect(page.getByTestId("sound-toggle")).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("breaks.feel")!).sound)).toBe(true);
});

test("a host saves a draft and edits it; nobody else can see either page", async ({ browser }) => {
  const host = await as(browser, `dh${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Draft ${run}`, intent: "draft" });
  const id = url.split("/b/")[1];
  await host.getByTestId("edit-draft").click();
  await host.waitForURL(new RegExp(`/host/${id}/edit$`));
  await expect(host.locator("input[name=title]")).toHaveValue(`Draft ${run}`);
  await host.fill("input[name=title]", `Edited ${run}`);
  await host.getByTestId("composer-draft").click();
  await host.waitForURL(url);
  await expect(host.getByRole("heading", { level: 1 })).toHaveText(`Edited ${run}`);
  const stranger = await as(browser, `ds${run}@e2e.test`);
  expect((await stranger.goto(url))?.status()).toBe(404);
  expect((await stranger.goto(`/host/${id}/edit`))?.status()).toBe(404);
});

test("a failed save keeps the chosen conditions, and the next save stores them", async ({ browser }) => {
  const host = await as(browser, `fc${run}@e2e.test`, "host");
  await gotoReady(host, "/host/new");
  await host.fill("input[name=title]", `Keep condition ${run}`);
  await host.fill("input[name=prize1]", "Chronos 22g");
  await host.selectOption("select[name=prize1Condition]", "used");
  await host.fill("input[name=venmo]", "@e2e-host");
  await host.fill("input[name=linePrice]", "0");
  await host.getByTestId("composer-draft").click();
  await expect(host.getByText("Price per line: more than $0")).toBeVisible();
  await expect(host.locator("select[name=prize1Condition]")).toHaveValue("used");
  await host.fill("input[name=linePrice]", "5");
  await host.getByTestId("composer-draft").click();
  await host.waitForURL(/\/b\/[0-9a-f-]{36}$/);
  const id = host.url().split("/b/")[1];
  await gotoReady(host, `/host/${id}/edit`);
  await expect(host.locator("select[name=prize1Condition]")).toHaveValue("used");
});

test("a host deletes a draft from its editor and another from /host", async ({ browser }) => {
  const host = await as(browser, `dd${run}@e2e.test`, "host");
  const title1 = `Delete me 1 ${run}`;
  const title2 = `Delete me 2 ${run}`;
  const id1 = (await composeBreak(host, { title: title1, intent: "draft" })).split("/b/")[1];
  const id2 = (await composeBreak(host, { title: title2, intent: "draft" })).split("/b/")[1];

  await gotoReady(host, `/host/${id1}/edit`);
  await host.getByTestId("delete-draft").click();
  await host.getByTestId("delete-draft-confirm").click();
  await host.waitForURL(/\/host$/);
  await expect(host.getByText(title1)).toHaveCount(0);
  expect((await host.goto(`/host/${id1}/edit`))?.status()).toBe(404);

  await gotoReady(host, "/host");
  const row = host.getByTestId("group-draft").getByRole("listitem").filter({ hasText: title2 });
  await row.getByTestId("delete-draft").click();
  await row.getByText("Keep").click(); // nothing happens
  await expect(host.getByText(title2)).toBeVisible();
  await row.getByTestId("delete-draft").click();
  await row.getByTestId("delete-draft-confirm").click();
  await expect(host.getByText(title2)).toHaveCount(0);
  expect((await host.goto(`/b/${id2}`))?.status()).toBe(404);
});

test("the handle check answers signed-in callers with taken or free, and nobody else", async ({ browser }) => {
  const taken = await as(browser, `hk${run}@e2e.test`);
  const me = await as(browser, `hm${run}@e2e.test`);
  const ask = async (h: string) => (await me.request.get(`/api/handle?h=${encodeURIComponent(h)}`)).json();
  expect(await ask(`hk${run}`)).toEqual({ state: "taken" });
  expect(await ask(`HK${run}`)).toEqual({ state: "taken" });
  expect(await ask(`hm${run}`)).toEqual({ state: "free" });
  expect(await ask("admin")).toEqual({ state: "invalid", message: "That handle is reserved" });
  const anon = await (await browser.newContext()).request.get(`/api/handle?h=hk${run}`);
  expect(anon.status()).toBe(401);
  await taken.close();
});

test("the feed lists an open break and never a draft; the host filter and sorts live in the URL", async ({ browser }) => {
  const handle = `fh${run}`;
  const host = await as(browser, `${handle}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Feed open ${run}` });
  await composeBreak(host, { title: `Feed draft ${run}`, intent: "draft" });
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`/breaks?host=${handle}`);
  const card = visitor.getByTestId("break-card").filter({ hasText: `Feed open ${run}` });
  await expect(card).toContainText("4 to go");
  // The kit view only: a framed thumbnail with no flight on any cell.
  await expect(card.getByTestId("thumb")).toBeVisible();
  await expect(card.locator("[data-flight]")).toHaveCount(0);
  await expect(card).toContainText("$5 a line");
  await expect(card).toContainText(`Hosted by @${handle}. New host.`);
  await expect(visitor.getByText(`Feed draft ${run}`)).toHaveCount(0);
  await expect(visitor.getByTestId("host-filter")).toHaveValue(handle);
  await expect(visitor.getByRole("radio", { name: "Filling fast" })).toHaveCount(0);
  await visitor.getByRole("radio", { name: "Closest to full" }).click();
  await expect(visitor).toHaveURL(new RegExp(`/breaks\\?sort=almost&host=${handle}$`));
  await expect(visitor.getByRole("radio", { name: "Closest to full" })).toHaveAttribute("aria-checked", "true");
  // A link from before Mosaic still opens: the retired sort falls back to Newest.
  await visitor.goto(`/breaks?sort=filling&host=${handle}`);
  await expect(visitor.getByRole("radio", { name: "Newest" })).toHaveAttribute("aria-checked", "true");
  await card.click();
  await expect(visitor).toHaveURL(url);
  await visitor.getByTestId("host-line").click();
  await expect(visitor).toHaveURL(new RegExp(`/h/${handle}$`));
  // A host with nothing open: the empty state points at every open break.
  await visitor.goto(`/breaks?host=nobody_here_x`);
  await expect(visitor.getByTestId("feed-empty")).toContainText("@nobody_here_x has no open breaks right now.");
  await visitor.getByRole("link", { name: "See all open breaks" }).click();
  await expect(visitor).toHaveURL(/\/breaks$/);
});

test("a host profile shows public figures, the open breaks and a past count, and nothing private", async ({ browser }) => {
  const handle = `ph${run}`;
  const host = await as(browser, `${handle}@e2e.test`, "host");
  await composeBreak(host, { title: `Profile open ${run}` });
  await composeBreak(host, { title: `Profile draft ${run}`, intent: "draft" });
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`/h/${handle}`);
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(`@${handle}`);
  await expect(visitor.getByTestId("host-record")).toHaveText("No breaks run yet.");
  await expect(visitor.getByTestId("host-stall")).toHaveCount(0);
  await expect(visitor.getByTestId("profile-since")).toContainText("On Breaks since");
  await expect(visitor.getByTestId("host-crest").getByTestId("crest")).toHaveAttribute("width", "64");
  await expect(visitor.locator("main")).toHaveAttribute("data-felt", "blue");
  await expect(visitor.getByTestId("stat-run")).toHaveCount(0); // nothing has run: the sentence stands in
  await expect(visitor.getByTestId("break-card")).toHaveCount(1);
  await expect(visitor.getByText(`Profile draft ${run}`)).toHaveCount(0);
  await expect(visitor.getByTestId("profile-past")).toHaveText("No past breaks yet.");
  await expect(visitor.getByText("@e2e.test")).toHaveCount(0);
  await expect(visitor.getByText("e2e-host")).toHaveCount(0);
  // The profile is public: kit faces only, never a flight.
  await expect(visitor.locator("[data-flight]")).toHaveCount(0);
  expect((await visitor.goto("/h/nobody_here_x"))?.status()).toBe(404);
});

test("the profile and the feed hold the longest handle and title at 360 and 320 with nothing scrolling sideways", async ({ browser }) => {
  // The longest the app allows, as layout.spec.ts builds them: a 20-character handle and a 120-character title.
  const longHandle = `${"p".repeat(7)}${run}`;
  expect(longHandle).toHaveLength(20);
  const host = await as(browser, `${longHandle}@e2e.test`, "host");
  await composeBreak(host, { title: "Taylor Chronos 24g ".repeat(7).slice(0, 120) });
  for (const width of [360, 320]) {
    const page = await (await browser.newContext({ viewport: { width, height: 640 } })).newPage();
    for (const path of [`/h/${longHandle}`, `/breaks?host=${longHandle}`]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} at ${width}`).toBe(0);
      const title = page.getByTestId("break-card").first().locator("[data-clamp]");
      expect((await title.boundingBox())!.height, `${path} at ${width}`).toBeLessThanOrEqual(2 * 24 + 1);
    }
  }
});

test("the landing page leads with the newest ran break and links to the feed", async ({ browser }) => {
  // nh/nb, not lh/lb: those are the layout spec's host and buyer prefixes, and both files key handles on Date.now().
  const host = await as(browser, `nh${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Hero ${run}`, lineCount: 2 });
  const buyer = await as(browser, `nb${run}@e2e.test`);
  await buyer.goto(url);
  await buyer.getByTestId("claim-rest").click();
  await expect(buyer.getByTestId("pay-amount")).toContainText("$10");
  await host.reload();
  await host.getByTestId("host-tools").click();
  // The ledger header carries the host record under the paid count (Mosaic §9): nothing has run yet.
  await expect(host.getByTestId("ledger-record")).toHaveText("No breaks run yet.");
  await expect(host.getByTestId("ledger-stall")).toHaveCount(0);
  await host.getByTestId("ledger-paid").click();
  await host.getByTestId("run-draw").click();
  await host.getByTestId("finish-draw").click();
  await expect(host.getByTestId("ledger-result")).toBeVisible();

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto("/");
  const hero = visitor.getByTestId("hero");
  await expect(hero).toContainText(`Hero ${run}`);
  await expect(hero).toContainText("Anyone can check the draw.");
  await expect(hero).toHaveAttribute("href", `${new URL(url).pathname}/result`);
  await expect(visitor.getByText("Hosting on Facebook now? Breaks is invite-only for hosts.", { exact: true })).toBeVisible();
  // The kit board with its bull: one won cell, ringed as the top spot, and no flight anywhere.
  await expect(hero.locator('[data-tone="won"][data-place="1"]')).toHaveCount(1);
  await expect(hero.locator("[data-flight]")).toHaveCount(0);
  // The poster headline (Enamel §5.3), and the hero on its host's felt.
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText("Group buys for darts gear.");
  expect(await visitor.getByRole("heading", { level: 1 }).evaluate((el) => [getComputedStyle(el).fontSize, getComputedStyle(el).fontWeight])).toEqual(["56px", "900"]);
  await expect(hero).toHaveAttribute("data-strip", "blue");
  // The 200 px board's top-spot disc keeps a cream centre inside its double ring, as the 96 and 112 px ones do.
  const disc = await hero.locator('[data-place="1"] > span').evaluate((e) => e.getBoundingClientRect().width - 2 * parseFloat(getComputedStyle(e).borderTopWidth));
  expect(disc).toBeGreaterThanOrEqual(1);
  expect(await visitor.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  // The result (Enamel §5.6): how long after closing it ran, and the share and shield icons beside their words.
  await visitor.emulateMedia({ reducedMotion: "reduce" });
  await visitor.goto(`${new URL(url).pathname}/result`);
  await expect(visitor.getByTestId("ran-after")).toHaveText(/^Ran (less than a minute|\d+ minutes?) after the board closed\.$/);
  await expect(visitor.getByTestId("share")).toHaveText("Share");
  await expect(visitor.getByTestId("share").locator('use[href="#icon-share"]')).toHaveCount(1);
  await expect(visitor.getByTestId("verify-fold").locator('use[href="#icon-shield"]')).toHaveCount(1);
  // A 2-line board is narrower than its column: it sits in the middle of it, and the caller's banner under it follows.
  const mid = async (id: string) => { const b = (await visitor.getByTestId(id).boundingBox())!; return b.x + b.width / 2; };
  const column = (await visitor.locator("main").boundingBox())!;
  expect(Math.abs((await mid("board-frame")) - (column.x + column.width / 2))).toBeLessThanOrEqual(1);
  expect(Math.abs((await mid("caller")) - (column.x + column.width / 2))).toBeLessThanOrEqual(1);
  await visitor.goto("/");
  await visitor.getByTestId("browse-breaks").click();
  await expect(visitor).toHaveURL(/\/breaks$/);
  // The host record counts the run and its verified draw.
  await visitor.goto(`/h/nh${run}`);
  // Two stat plates that read as sentences (Enamel §5.6); the date moved to the line under them.
  await expect(visitor.getByTestId("stat-run")).toHaveText(/^1\s*break run$/);
  await expect(visitor.getByTestId("stat-verified")).toHaveText(/^1\s*draw verified$/);
  await expect(visitor.getByTestId("profile-since")).toHaveText(/^On Breaks since [A-Z][a-z]{2} \d{4}\.$/);
  await expect(visitor.getByTestId("host-record")).toHaveCount(0);
  // The host has one ran break and none open: the empty state sits beside a board, and "Just ran" lists that break.
  await visitor.goto(`/breaks?host=nh${run}`);
  await expect(visitor.getByTestId("feed-empty")).toContainText(`@nh${run} has no open breaks right now.`);
  await expect(visitor.getByTestId("empty-board")).toBeVisible();
  const item = visitor.getByTestId("just-ran").getByTestId("just-ran-item");
  await expect(item).toHaveCount(1);
  await expect(item).toContainText(`Hero ${run}`);
  await expect(item.locator("a")).toHaveAttribute("href", `${new URL(url).pathname}/result`);
  await expect(visitor.getByTestId("just-ran").locator("[data-flight]")).toHaveCount(0);
});

test("My lines shows what a buyer holds, reopens the pay block, and gives lines back", async ({ browser }) => {
  const host = await as(browser, `mh${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Mine ${run}`, lineCount: 6 });
  const buyer = await as(browser, `mb${run}@e2e.test`);
  await setFlight(`mb${run}`, { colour: "yellow", shape: "kite" });
  await expect(buyer.getByRole("link", { name: "My lines" })).toBeVisible(); // members get the tab bar now
  await buyer.goto(url);
  await buyer.getByTestId("cell-2").click();
  await buyer.getByTestId("cell-3").click();
  await buyer.getByTestId("claim-submit").click();
  await expect(buyer.getByTestId("pay-sheet")).toBeVisible();
  await buyer.getByRole("button", { name: "I'll pay later" }).click();

  await buyer.goto("/me"); // the break page hides the tab bar (one bar at the bottom)
  const card = buyer.getByTestId("my-break").filter({ hasText: `Mine ${run}` });
  await expect(card.getByTestId("my-state")).toHaveText("Unpaid.");
  await expect(card.getByTestId("my-owed")).toContainText("You owe $10.");
  // Your own lines, in your flight, and nothing of the board's kit or heat (Mosaic §8).
  const mine = card.getByRole("list", { name: "Your lines" }).locator("[data-flight]");
  await expect(mine).toHaveCount(2);
  expect(await mine.evaluateAll((els) => els.map((e) => e.getAttribute("data-flight")))).toEqual(["yellow-kite", "yellow-kite"]);
  // On the wall (Enamel §5.6): a strip of the host's felt (the default kit: blue), the viewer's dart and handle at the
  // head, and the viewer's own initials on their own cells.
  await expect(card).toHaveAttribute("data-strip", "blue");
  await expect(buyer.getByTestId("me-head").getByTestId("avatar")).toBeVisible();
  await expect(buyer.getByRole("heading", { level: 1 })).toHaveText(`@mb${run}`);
  expect(await mine.first().locator('[data-mark="tag"]').evaluate((el) => getComputedStyle(el, "::before").content)).toBe(`"${`MB${run}`.slice(0, 2)}"`);
  expect(await buyer.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(23, 22, 26)");
  expect(await card.innerHTML()).not.toContain("--kit-dark");
  await expect(card.getByTestId("lamp")).toHaveCount(0);
  await card.getByTestId("how-to-pay").click();
  await expect(buyer.getByTestId("pay-amount")).toHaveText("Send $10 to @e2e-host");
  await buyer.getByTestId("pay-sent").click();
  await expect(buyer.getByTestId("pay-sheet")).toBeHidden();
  await expect(card.getByTestId("my-state")).toHaveText(`Sent. mh${run} will tick you off when it arrives.`);

  await buyer.goto(url);
  await buyer.getByTestId("cell-5").click();
  await buyer.getByTestId("claim-submit").click();
  await buyer.getByRole("button", { name: "I'll pay later" }).click();
  await buyer.goto("/me");
  await card.getByTestId("give-back").click();
  await expect(card).toContainText("Give back line 5? It goes back on the board.");
  await card.getByTestId("give-back-yes").click();
  await expect(card.getByTestId("my-note")).toHaveText("Gave back line 5.");
  await expect(card.getByTestId("my-owed")).toHaveCount(0);
});

test("My lines holds twenty strips of one host's felt at 360 wide, and an empty one shows the viewer's dart (Review Focus 3 and 5)", async ({ browser }) => {
  await as(browser, `th${run}@e2e.test`, "host");
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });
  const buyer = await ctx.newPage();
  await loginAs(buyer, `tb${run}@e2e.test`);
  const long = `Twenty ${run} ${"Target Phil Taylor Chronos 22g ".repeat(4)}`.slice(0, 120);
  await seedOpenBreaks(`th${run}`, `tb${run}`, 20, `Twenty ${run}`, long);
  await gotoReady(buyer, "/me");
  const strips = buyer.getByTestId("my-break");
  await expect(strips).toHaveCount(20);
  expect(new Set(await strips.evaluateAll((els) => els.map((e) => e.getAttribute("data-strip"))))).toEqual(new Set(["blue"]));
  expect(await buyer.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  // The 120-character title clamps to two lines (20 px line height on the strip's 16 / 24 body: 48 px).
  const first = strips.filter({ hasText: long.slice(0, 30) }).getByRole("link");
  expect((await first.boundingBox())!.height).toBeLessThanOrEqual(48);
  expect(await axeViolations(buyer, "/me")).toEqual([]);

  const empty = await ctx.newPage();
  await loginAs(empty, `te${run}@e2e.test`);
  await gotoReady(empty, "/me");
  await expect(empty.getByTestId("me-empty")).toContainText("No lines yet.");
  expect((await empty.locator("main").getByTestId("avatar").last().boundingBox())!.width).toBe(72);
  expect(await axeViolations(empty, "/me empty")).toEqual([]);
});

test("/host groups breaks by state; the waiting strip marks sent lines paid in place, with Undo, without moving rows", async ({ browser }) => {
  const host = await as(browser, `wh${run}@e2e.test`, "host");
  const first = await composeBreak(host, { title: `Wait A ${run}` });
  const second = await composeBreak(host, { title: `Wait B ${run}` });
  await composeBreak(host, { title: `Wait draft ${run}`, intent: "draft" });
  const buyer = await as(browser, `wb${run}@e2e.test`);
  for (const url of [first, second]) {
    await buyer.goto(url);
    await buyer.getByTestId("cell-1").click();
    await buyer.getByTestId("claim-submit").click();
    await buyer.getByTestId("pay-sent").click();
    await expect(buyer.getByTestId("pay-sheet")).toBeHidden();
  }
  await host.goto("/host");
  await expect(host.getByTestId("group-open")).toContainText(`Wait A ${run}`);
  await expect(host.getByTestId("group-draft")).toContainText(`Wait draft ${run}`);
  await expect(host.getByTestId("waiting-strip")).toContainText("2 sent, waiting for you, across 2 breaks");
  await expect(host.getByTestId("waiting-strip")).toContainText("Review");
  await host.getByTestId("waiting-strip").click();
  const sheet = host.getByTestId("waiting-sheet");
  const rows = sheet.getByTestId("ledger-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText(`Wait A ${run}`); // oldest sent first
  // Paid, then Undo: the row comes back to Paid, in the same place.
  await sheet.getByTestId("ledger-paid").first().click();
  await expect(sheet.getByTestId("ledger-undo")).toBeVisible();
  await expect(sheet.getByRole("status").filter({ hasText: `Marked @wb${run} paid (1 line, $5).` })).toBeVisible();
  await sheet.getByTestId("ledger-undo").click();
  await expect(sheet.getByTestId("ledger-paid")).toHaveCount(2);
  // Paid for real: the row stays put, showing Paid.
  await sheet.getByTestId("ledger-paid").first().click();
  await expect(sheet.getByTestId("ledger-paid")).toHaveCount(1);
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText(`Wait A ${run}`);
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(host.getByTestId("waiting-strip")).toContainText("1 sent, waiting for you");
});

test("every visible break has a link-preview image; a draft's 404s even for its host", async ({ browser }) => {
  const host = await as(browser, `oh${run}@e2e.test`, "host");
  const url = await composeBreak(host, { title: `Preview ${run}` });
  const draft = await composeBreak(host, { title: `Preview draft ${run}`, intent: "draft" });
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(url);
  await expect(visitor.locator('meta[property="og:image"]')).toHaveAttribute("content", `${url}/og`);
  await expect(visitor.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  const img = await visitor.request.get(`${url}/og`);
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toBe("image/png");
  expect(img.headers()["cache-control"]).toBe("public, max-age=300, s-maxage=300");
  // The PNG's IHDR chunk: width, then height, as big-endian 32-bit integers at bytes 16 and 20.
  const png = await img.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  expect((await host.request.get(`${draft}/og`)).status()).toBe(404);
  await visitor.context().close();
  await host.context().close();
});

test("a member picks a colour in /account; until then the first claim in a break says 'This is your colour', once per break", async ({ browser }) => {
  const host = await as(browser, `fph${run}@e2e.test`, "host");
  const first = await composeBreak(host, { title: `Flight A ${run}`, lineCount: 6 });
  const second = await composeBreak(host, { title: `Flight B ${run}`, lineCount: 6 });
  const buyer = await as(browser, `fpb${run}@e2e.test`);
  await gotoReady(buyer, first);
  await buyer.getByTestId("cell-1").click();
  await buyer.getByTestId("claim-submit").click();
  await expect(buyer.getByTestId("flight-line")).toHaveText("This is your colour. Change it in your account.");
  await buyer.getByRole("button", { name: "I'll pay later" }).click();
  await buyer.getByTestId("cell-2").click();
  await buyer.getByTestId("claim-submit").click();
  await expect(buyer.getByTestId("pay-outcome")).toHaveText("You have line 2.");
  await expect(buyer.getByTestId("flight-line")).toHaveCount(0); // a second claim in the same break
  await buyer.getByRole("button", { name: "I'll pay later" }).click();

  await buyer.goto("/account");
  const picker = buyer.getByTestId("flight-picker");
  await expect(picker.locator("input[type=radio]")).toHaveCount(8);
  await expect(picker.locator("input[type=radio]:checked")).toHaveCount(1); // the stored random flight, ringed
  await expect(buyer.getByTestId("kit-picker")).toHaveCount(0); // members have no kit
  await buyer.getByTestId("flight-plum").check();
  await buyer.getByTestId("flight-save").click();
  await expect(buyer.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  await buyer.reload();
  await expect(buyer.getByTestId("flight-plum")).toBeChecked();

  await gotoReady(buyer, second);
  await buyer.getByTestId("cell-3").click();
  await buyer.getByTestId("claim-submit").click();
  await expect(buyer.getByTestId("pay-outcome")).toHaveText("You have line 3.");
  await expect(buyer.getByTestId("flight-line")).toHaveCount(0); // picked now
  await buyer.getByRole("button", { name: "I'll pay later" }).click();
  await expect(buyer.getByTestId("cell-3")).toHaveAttribute("data-flight", /^plum-/); // applies everywhere at once
  await buyer.context().close();
  await host.context().close();
});

test("a host on the default kit is nudged from /host/new and picks a kit in /account", async ({ browser }) => {
  const host = await as(browser, `kh${run}@e2e.test`, "host");
  await host.goto("/host/new");
  await expect(host.getByTestId("kit-nudge")).toContainText("Your boards wear the default kit, Blue with Yellow.");
  await host.getByTestId("kit-nudge").getByRole("link").click();
  await expect(host).toHaveURL(/\/account#kit$/);
  const picker = host.getByTestId("kit-picker");
  await expect(picker.getByTestId("kit-blue-yellow")).toBeVisible();
  await picker.getByRole("radio", { name: "Plum", exact: true }).check();
  await picker.getByRole("radio", { name: "Lime", exact: true }).check();
  await expect(picker.getByTestId("kit-plum-lime")).toBeVisible();
  await host.getByTestId("kit-save").click();
  await expect(host.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  await host.reload();
  await expect(host.getByTestId("kit-picker").getByRole("radio", { name: "Plum", exact: true })).toBeChecked();
  await expect(host.getByTestId("kit-picker").getByRole("radio", { name: "Lime", exact: true })).toBeChecked();
  await host.goto("/host/new");
  await expect(host.getByTestId("kit-nudge")).toHaveCount(0);
  await host.context().close();
});

test("Use a different email starts the sign-in over without a reload, and the expired-link banner goes with it", async ({ page }) => {
  await gotoReady(page, "/login?next=%2Fme&error=link");
  await expect(page.getByRole("alert").filter({ hasText: "That link expired" })).toBeVisible();
  // A marker on window survives only a client-side change: a full reload would drop it.
  await page.evaluate(() => { (window as unknown as { kept: boolean }).kept = true; });
  await page.getByLabel("Email").fill(`restart${run}@e2e.test`);
  await page.getByTestId("login-send").click();
  await expect(page.getByLabel("Code")).toBeVisible();

  await page.getByTestId("login-restart").click();
  await expect(page.getByLabel("Code")).toHaveCount(0);
  await expect(page.getByLabel("Email")).toHaveValue("");
  await expect(page.getByLabel("Email")).toBeFocused();
  await expect(page.getByText("That link expired")).toHaveCount(0);
  await expect(page).toHaveURL(/\/login\?next=%2Fme$/);
  expect(await page.evaluate(() => (window as unknown as { kept?: boolean }).kept)).toBe(true);
});
