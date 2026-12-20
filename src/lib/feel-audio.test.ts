import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { fakeAudio } from "../../tests/helpers/fake-audio";
import { AUDIO, SOURCES, voices, type Voice } from "./feel-audio";

const ALL: Voice[] = ["tick", "step", "thud", "clack", "ting", "whoosh", "chalk", "cheer", "roar", "scrape", "scrape-end", "murmur", "murmur-out"];

describe("the synthesised voices (Enamel §7)", () => {
  it("starts exactly the sources SOURCES says, voice by voice", () => {
    for (const v of ALL) { const { ctx, log } = fakeAudio(); voices(ctx).play(v); expect(log.sources.length, v).toBe(SOURCES[v]); }
    expect(Object.keys(SOURCES).sort()).toEqual([...ALL].sort());
    expect(SOURCES).toMatchObject({ "scrape-end": 0, "murmur-out": 0 });
  });
  it("takes a voice name and nothing else: no length, count or pitch argument (K1, §9 row 9)", () => {
    const { ctx } = fakeAudio(); expect(voices(ctx).play.length).toBe(1); expect(voices.length).toBe(1);
  });
  it("is the numbers of §7: master −6 dB, four voices, 2.6 s, a bed at −18 dB", () => {
    expect(AUDIO).toEqual({ master: 0.5, maxVoices: 4, maxMs: 2600, bed: 0.126, bedInMs: 500, bedOutMs: 1200, stopMs: 60, scrapeMaxMs: 1500 });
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
  it("scrape-end fades the scrape over 60 ms and stops its sources then, not 1.5 s later", () => {
    const { ctx, log } = fakeAudio(); const v = voices(ctx);
    v.play("scrape"); log.advance(600); const before = log.ramps.length; v.play("scrape-end");
    const fade = log.ramps.slice(before).filter((r) => /Ramp/.test(r.method));
    expect(fade).toHaveLength(1);
    expect(fade[0].at - 0.6).toBeLessThanOrEqual(0.07);
    for (const s of log.sources) expect(s.stop as number).toBeLessThan(0.75);
    v.play("scrape-end"); expect(log.ramps.slice(before).filter((r) => /Ramp/.test(r.method))).toHaveLength(1); // a second end is nothing
  });
  it("a second scrape while one is held starts nothing; one after it ended starts again", () => {
    const { ctx, log } = fakeAudio(); const v = voices(ctx);
    v.play("scrape"); v.play("scrape"); expect(log.sources.length).toBe(SOURCES.scrape);
    v.play("scrape-end"); log.advance(200); v.play("scrape"); expect(log.sources.length).toBe(2 * SOURCES.scrape);
  });
  it("puts two ramps on the bed across a whole reveal, in and out, whatever plays between (K3, §9 row 6)", () => {
    const { ctx, log } = fakeAudio(); const v = voices(ctx);
    v.play("murmur"); const bed = log.gains - 1;
    for (const x of ["scrape", "scrape-end", "step", "whoosh", "thud", "step", "whoosh", "thud", "roar"] as const) { log.advance(400); v.play(x); }
    v.play("murmur-out");
    const onBed = log.ramps.filter((r) => r.node === bed && /Ramp/.test(r.method));
    expect(onBed.map((r) => r.value)).toEqual([AUDIO.bed, expect.closeTo(0, 3)]);
    expect(onBed[0].at).toBeCloseTo(0.005 + AUDIO.bedInMs / 1000, 3);
    expect(onBed[1].at - 3.6).toBeCloseTo(0.005 + AUDIO.bedOutMs / 1000, 3);
    // Nothing else ever schedules the bed's gain to another level: it holds AUDIO.bed between the two ramps.
    expect(new Set(log.ramps.filter((r) => r.node === bed).map((r) => Number(r.value.toFixed(3))))).toEqual(new Set([0, AUDIO.bed]));
  });
  it("never sounds more than four voices at once, the bed included (Review Focus 4)", () => {
    const { ctx, log } = fakeAudio(); const v = voices(ctx);
    v.play("murmur"); for (let i = 0; i < 20; i++) v.play("tick");
    expect(log.sources.length).toBe(SOURCES.murmur + 3 * SOURCES.tick);
    log.advance(200); v.play("tick"); expect(log.sources.length).toBe(SOURCES.murmur + 4 * SOURCES.tick);
  });
  it("a second murmur while the bed is up starts nothing", () => {
    const { ctx, log } = fakeAudio(); const v = voices(ctx);
    v.play("murmur"); v.play("murmur"); expect(log.sources.length).toBe(SOURCES.murmur);
    for (const s of log.sources) expect(s.stop).toBeNull(); // the bed is held, not timed
  });
  it("murmur-out stops the bed's sources once the fade is over, and frees its voice", () => {
    const { ctx, log } = fakeAudio(); const v = voices(ctx);
    v.play("murmur"); log.advance(1000); v.play("murmur-out");
    for (const s of log.sources) { expect(s.stop as number).toBeGreaterThanOrEqual(1 + AUDIO.bedOutMs / 1000); expect(s.stop as number).toBeLessThan(1 + AUDIO.bedOutMs / 1000 + 0.2); }
    log.advance(1500); for (let i = 0; i < 20; i++) v.play("tick");
    expect(log.sources.length).toBe(SOURCES.murmur + 4 * SOURCES.tick);
  });
  it("stop() silences the bus within 60 ms and ends the bed and the scrape", () => {
    const { ctx, log } = fakeAudio(); const v = voices(ctx);
    v.play("murmur"); v.play("scrape"); log.advance(300);
    const bus = log.destination.inputs[0].inputs[0].inputs[0]; // destination ← master ← compressor ← bus
    v.stop();
    const linear = log.ramps.filter((r) => r.method === "linearRampToValueAtTime");
    expect(linear).toEqual([{ node: bus.id, method: "linearRampToValueAtTime", value: 0, at: expect.closeTo(0.3 + AUDIO.stopMs / 1000, 5) }]);
    for (const s of log.sources) { expect(s.stop).not.toBeNull(); expect(s.stop as number).toBeLessThanOrEqual(0.3 + 0.1); }
    const ramps = log.ramps.length, started = log.sources.length;
    v.play("murmur-out"); v.play("scrape-end"); expect(log.ramps.length).toBe(ramps);
    v.play("tick"); expect(log.sources.length).toBe(started + SOURCES.tick); // a later cue still plays, on a fresh bus
    v.play("murmur"); expect(log.sources.length).toBe(started + SOURCES.tick + SOURCES.murmur); // and the bed can come up again
  });
  it("goes through one master at 0.5 (−6 dB) behind a compressor", () => {
    const { ctx, log } = fakeAudio(); voices(ctx).play("tick");
    expect(log.destination.inputs).toHaveLength(1);
    const master = log.destination.inputs[0];
    expect([master.kind, master.value]).toEqual(["gain", AUDIO.master]);
    expect(master.inputs.map((n) => n.kind)).toEqual(["compressor"]);
    expect(master.inputs[0].inputs.map((n) => n.kind)).toEqual(["gain"]); // the bus, and nothing beside it
  });
  it("builds the chain once per context and reuses it", () => {
    const { ctx, log } = fakeAudio(); voices(ctx); const gains = log.gains; voices(ctx);
    expect(log.gains).toBe(gains);
    expect(voices(ctx)).toBe(voices(ctx));
  });
  it("carries its lazy marker and exports nothing that takes a duration, a frequency or a count", () => {
    const src = readFileSync(fileURLToPath(new URL("./feel-audio.ts", import.meta.url)), "utf8");
    expect(src).toContain('"data-feel-audio"');
    expect([...src.matchAll(/^export (?:function|const|type) (\w+)/gm)].map((m) => m[1]).sort()).toEqual(["AUDIO", "SOURCES", "Voice", "voices"]);
  });
});
