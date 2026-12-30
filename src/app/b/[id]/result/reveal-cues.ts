/**
 * The reveal's cues (Enamel §6.1, §6.2): what is heard and what moves, beyond the shipped reveal, at each step of
 * its plan. A pure function, plan in and cues out, and the only source of reveal cues.
 *
 * The line it keeps (Enamel §3, K3 and K4; a break is a paid draw, so these are not style):
 *  - One room, one show. The plan is the only input: nothing about the person watching or about who is on a line can
 *    reach a cue, so everybody gets the identical show.
 *  - One cue set. Every landing is the same cue apart from its cell. A step's kind and its line are read here, its
 *    place never, so nothing can be larger for one place than for another.
 *  - One celebration, in one cue, at lights-up: after the final call.
 *  - The bed has one way in and one way out; no cue between them touches it, so it never dips before a throw.
 *  - The read-out is one scrape for all of it, never a sound per chip.
 */
import type { Cue } from "@/lib/feel";
import type { RevealPlan } from "./reveal-plan";

/** What every landing is, whatever was thrown for: one ring, a 2 px kick, one lamp pulse, and 28 ms in a Replay. */
export const LANDING = { ring: 1, kickPx: 2, lampPulses: 1, buzz: 28 } as const;
/**
 * Two ghosts behind every dart, on its line: how far behind its tip, and how faint. A fixed length, not a delay: the
 * throw eases in, so a ghost a few milliseconds behind lay on top of the dart for most of the throw and read as a smear.
 */
export const GHOSTS = [{ behindPx: 32, opacity: 0.3 }, { behindPx: 64, opacity: 0.15 }] as const;

type Pt = { x: number; y: number };
/**
 * Where a ghost's tip is when the dart is at eased progress `e` of its one straight line: `behindPx` back along that
 * line. Null until the dart has travelled that far (a ghost is never drawn behind the oche) and at the landing.
 */
export function ghostAt(from: Pt, to: Pt, e: number, behindPx: number): Pt | null {
  const length = Math.hypot(to.x - from.x, to.y - from.y), k = e - behindPx / length;
  return e < 1 && k >= 0 ? { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k } : null;
}
/** The one celebration of a completed draw: 90 strips for 1.8 s. Constants: nothing scales them. */
export const CELEBRATION = { pieces: 90, ms: 1800 } as const;

/** `step` is an index into `plan.steps`, or "end" for `plan.total`. `buzz` marks the one cue a Replay tap may be felt in. */
export type RevealCue = { step: number | "end"; sound?: Cue; buzz?: true; fx?: "preload" | "ghosts" | "landing" | "celebrate"; cell?: number };

export function revealCues(plan: RevealPlan): RevealCue[] {
  const cues: RevealCue[] = [];
  const chips = plan.steps.flatMap((s, i) => (s.kind === "chip" ? [i] : []));
  const first = chips[0], after = chips.length ? chips[chips.length - 1] + 1 : -1;
  plan.steps.forEach((s, step) => {
    // The read-out is over at the step after its last chip, whatever that step is.
    if (step === after) cues.push({ step, sound: "scrape-end" });
    if (s.kind === "lights-down") cues.push({ step, sound: "murmur" }, { step, fx: "preload" });
    else if (step === first) cues.push({ step, sound: "scrape" });
    else if (s.kind === "beat") cues.push({ step, sound: "step" });
    else if (s.kind === "throw") cues.push({ step, sound: "whoosh", fx: "ghosts", cell: s.number });
    else if (s.kind === "land") cues.push({ step, sound: "thud", buzz: true, fx: "landing", cell: s.number });
    else if (s.kind === "lights-up") cues.push({ step, sound: "roar", fx: "celebrate" });
  });
  cues.push({ step: "end", sound: "murmur-out" });
  return cues;
}
