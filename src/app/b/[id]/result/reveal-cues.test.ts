import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CUES } from "@/lib/feel";
import { revealPlan, type RevealPlan, type RevealStep } from "./reveal-plan";
import { CELEBRATION, GHOSTS, LANDING, ghostAt, revealCues, type RevealCue } from "./reveal-cues";

// Enamel §3 K3 and K4, §9 rows 3 to 6 and 8: the reveal's cues are a pure function of its plan, one set for every
// place, one celebration, a bed that holds, one scrape for the read-out.
const order = (n: number) => Array.from({ length: n }, (_, i) => ((i * 7) % n) + 1);
const PLANS = [revealPlan(order(4), [1]), revealPlan(order(4), [1, 2]), revealPlan(order(24), [1, 2, 3]), revealPlan(order(50), [1, 3]), revealPlan(order(2), [1, 2, 3]), revealPlan([], [1])];
const at = (plan: RevealPlan, kind: RevealStep["kind"]) => plan.steps.flatMap((s, i) => (s.kind === kind ? [i] : []));
const bare = (c: RevealCue) => { const rest: Partial<RevealCue> = { ...c }; delete rest.step; delete rest.cell; return rest; };

describe("revealCues(plan)", () => {
  it("takes the plan and nothing else; equal plans give equal cues (K3, §9 row 3)", () => {
    expect(revealCues.length).toBe(1);
    for (const p of PLANS) expect(revealCues(structuredClone(p))).toEqual(revealCues(p));
    const src = readFileSync(fileURLToPath(new URL("./reveal-cues.ts", import.meta.url)), "utf8");
    expect(src).not.toMatch(/\b(viewer|mine|holder|handle|flight|prize|price|cents|award|rank|winner)\b/i);
    expect([...src.matchAll(/^import [^;]*from "([^"]+)"/gm)].map((m) => m[1]).sort()).toEqual(["./reveal-plan", "@/lib/feel"]);
    expect(src.match(/^import (?!type)/gm)).toBeNull();
  });
  it("never reads a step's place, so no cue can differ by it (K3)", () => {
    const src = readFileSync(fileURLToPath(new URL("./reveal-cues.ts", import.meta.url)), "utf8");
    expect(src).not.toMatch(/\.place\b/);
    // The same line thrown for a different place gives the same cues, step for step.
    const strip = (p: RevealPlan): RevealPlan => ({ total: p.total, steps: p.steps.map((s) => { const bare: RevealStep = { ...s }; delete bare.place; return bare; }) });
    for (const p of PLANS) expect(revealCues(strip(p))).toEqual(revealCues(p));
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
      // The first beat is also the step after the last chip, where the read-out's one scrape ends: that is not the beat's cue.
      for (const i of at(p, "beat")) expect(cues.filter((c) => c.step === i && c.sound !== "scrape-end").map(bare)).toEqual([{ sound: "step" }]);
      expect(cues.filter((c) => c.buzz).every((c) => c.sound === "thud")).toBe(true);
    }
  });
  it("two ghosts, on the dart's line, at .3 and .15, for every throw", () => expect(GHOSTS).toEqual([{ behindPx: 32, opacity: 0.3 }, { behindPx: 64, opacity: 0.15 }]));
  it("a ghost trails the dart by a fixed length on the same straight line, and is never drawn behind the oche or at the landing", () => {
    const from = { x: 100, y: 300 }, to = { x: 220, y: 140 }; // a 3-4-5 line, 200 px long
    for (const g of GHOSTS) {
      for (const e of [0.4, 0.5, 0.75, 0.99]) {
        const tip = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }, at = ghostAt(from, to, e, g.behindPx);
        if (!at) throw new Error(`no ghost at ${e}`);
        expect(Math.hypot(tip.x - at.x, tip.y - at.y)).toBeCloseTo(g.behindPx); // the same gap for the whole throw: a trail, not a smear
        expect((at.x - from.x) * (to.y - from.y) - (at.y - from.y) * (to.x - from.x)).toBeCloseTo(0); // on the line
        expect(at.y).toBeLessThanOrEqual(from.y); // between the oche and the cell
      }
      expect(ghostAt(from, to, (g.behindPx - 1) / 200, g.behindPx)).toBeNull(); // the dart has not gone that far yet
      expect(ghostAt(from, to, 1, g.behindPx)).toBeNull(); // gone at the landing
    }
    expect(ghostAt(from, from, 0.5, 32)).toBeNull(); // no line, no ghost
    expect(ghostAt.length).toBe(4); // two points, the dart's progress and a length: nothing about the line thrown for
  });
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
    for (const p of PLANS) expect(revealCues(p).filter((c) => c.fx === "preload")).toEqual([{ step: 0, fx: "preload" }]);
  });
  it("returns the cues in step order, the end last", () => {
    for (const p of PLANS) {
      const steps = revealCues(p).map((c) => (c.step === "end" ? Infinity : c.step));
      expect(steps).toEqual([...steps].sort((a, b) => a - b));
    }
  });
});
