import type { Page } from "@playwright/test";

/** What the page did with sound, vibration and the fx layer since it loaded (or since `resetFeelLog`). */
export type FeelLog = {
  /** AudioContext constructions. */
  contexts: number;
  /** For each construction: did it run inside the task of a trusted tap or key press? */
  inTap: boolean[];
  /** Audio source nodes started (oscillators and buffer sources). */
  starts: number;
  /** Every navigator.vibrate argument, in order. */
  vibrate: (number | number[])[];
  /** Elements added to the document carrying data-fx, by kind ("dart", "check", "ring"). */
  fx: Record<string, number>;
};

/**
 * Before any page script: counts AudioContext constructions (and whether each ran inside a tap's task), source starts,
 * vibrate calls and fx pieces. Call it before the first navigation; the log starts again with every document.
 */
export async function stubFeel(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const log = { contexts: 0, inTap: [] as boolean[], starts: 0, vibrate: [] as (number | number[])[], fx: {} as Record<string, number> };
    (window as unknown as { __feel: typeof log }).__feel = log;

    // The tap flag: true from a trusted pointerup, keydown or click until that task ends. Registered on window in the
    // capture phase, before any page script, so it is set before the app's own listeners run.
    let tap = false;
    for (const type of ["pointerup", "keydown", "click"]) {
      window.addEventListener(type, (e) => { if (e.isTrusted) { tap = true; setTimeout(() => { tap = false; }, 0); } }, true);
    }

    const Real = window.AudioContext;
    if (Real) {
      window.AudioContext = class extends Real {
        constructor(options?: AudioContextOptions) { super(options); log.contexts++; log.inTap.push(tap); }
      };
    }
    for (const proto of [AudioScheduledSourceNode.prototype, AudioBufferSourceNode.prototype] as { start: (...a: unknown[]) => void }[]) {
      if (!Object.prototype.hasOwnProperty.call(proto, "start")) continue;
      const start = proto.start;
      proto.start = function (this: unknown, ...a: unknown[]) { log.starts++; return start.apply(this, a); };
    }
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: (pattern: number | number[]) => { log.vibrate.push(pattern); return true; } });

    // Each piece once: a piece appended to a layer that was itself just appended shows up under both records.
    const counted = new WeakSet<Element>();
    new MutationObserver((records) => {
      for (const r of records) for (const n of r.addedNodes) {
        if (!(n instanceof Element)) continue;
        for (const el of [n, ...n.querySelectorAll("[data-fx]")]) {
          const kind = el.getAttribute("data-fx");
          if (!kind || counted.has(el)) continue;
          counted.add(el);
          log.fx[kind] = (log.fx[kind] ?? 0) + 1;
        }
      }
    }).observe(document, { childList: true, subtree: true });
  });
}

export const feelLog = (page: Page): Promise<FeelLog> =>
  page.evaluate(() => JSON.parse(JSON.stringify((window as unknown as { __feel: unknown }).__feel)) as FeelLog);

export const resetFeelLog = (page: Page): Promise<void> =>
  page.evaluate(() => {
    const log = (window as unknown as { __feel: FeelLog }).__feel;
    log.contexts = 0; log.inTap.length = 0; log.starts = 0; log.vibrate.length = 0;
    for (const k of Object.keys(log.fx)) delete log.fx[k];
  });
