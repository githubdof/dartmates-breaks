/**
 * The synthesised voices (Enamel §7): WebAudio only, zero asset bytes. This module is lazy: src/lib/feel.ts reaches it
 * through import() once sound is on, and owns the AudioContext it is handed. The recipes are the approved mockup's
 * (docs/superpowers/specs/mockups/2026-12-09-enamel.html, its Feel module), with §7's numbers where the two differ.
 *
 * The rules this file keeps (Enamel §3): a voice is a name and nothing else, so no caller can ask for a length, a
 * pitch or a count (K1); there is one thud (K3); the bed's gain has one ramp in and one ramp out and nothing between
 * them touches it (K3); the read-out is one held scrape, never a click per number (K4).
 */
export type Voice = "tick" | "step" | "thud" | "clack" | "ting" | "whoosh" | "chalk" | "cheer" | "roar" | "scrape" | "scrape-end" | "murmur" | "murmur-out";

/** master 0.5 is −6 dB; bed 0.126 is −18 dB. Times in ms. */
export const AUDIO = { master: 0.5, maxVoices: 4, maxMs: 2600, bed: 0.126, bedInMs: 500, bedOutMs: 1200, stopMs: 60, scrapeMaxMs: 1500 } as const;

/** How many source nodes each voice starts. The two that only end something start none. */
export const SOURCES: Readonly<Record<Voice, number>> = {
  tick: 1, step: 1, thud: 2, clack: 3, ting: 2, whoosh: 1, chalk: 2, cheer: 2, roar: 2, scrape: 2, "scrape-end": 0, murmur: 2, "murmur-out": 0,
};

type Engine = { play(v: Voice): void; stop(): void };
/** A voice that is held until something ends it: its gain, its sources and its slot among the four. */
type Held = { g: GainNode; srcs: AudioScheduledSourceNode[]; slot: { end: number } };

const SILENT = 0.0001; // an exponential ramp cannot reach 0
const engines = new WeakMap<AudioContext, Engine>();

/** The voices of one context. The chain and the two noise buffers are built on the first call and reused. */
export function voices(ctx: AudioContext): Engine {
  let engine = engines.get(ctx);
  if (!engine) { engine = build(ctx); engines.set(ctx, engine); }
  // This chunk's lazy marker (pnpm budget forbids it in first-load JS) and the e2e's "voices are ready" signal.
  if (typeof document !== "undefined") document.documentElement.setAttribute("data-feel-audio", "");
  return engine;
}

function build(ctx: AudioContext): Engine {
  // bus → compressor → master → destination. Every voice plays into the bus.
  const comp = ctx.createDynamicsCompressor();
  const master = ctx.createGain(); master.gain.value = AUDIO.master;
  comp.connect(master); master.connect(ctx.destination);
  let bus = ctx.createGain(); bus.connect(comp);

  const n = ctx.sampleRate * 2;
  const white = ctx.createBuffer(1, n, ctx.sampleRate), brown = ctx.createBuffer(1, n, ctx.sampleRate);
  const w = white.getChannelData(0), b = brown.getChannelData(0);
  for (let i = 0, last = 0; i < n; i++) { const x = Math.random() * 2 - 1; w[i] = x; last = (last + 0.02 * x) / 1.02; b[i] = last * 3.5; }

  /** The voices sounding now, the bed included; each holds the context time it ends at. */
  let live: { end: number }[] = [];
  let bed: Held | null = null, scrape: Held | null = null;

  const env = (peak: number, t: number, a: number, d: number) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(SILENT, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(SILENT, t + a + d);
    g.connect(bus); return g;
  };
  const noise = (t: number, dur: number) => {
    const s = ctx.createBufferSource(); s.buffer = white; s.loop = true; s.start(t, Math.random()); s.stop(t + dur + 0.05); return s;
  };
  const filt = (type: BiquadFilterType, f: number, q?: number) => {
    const node = ctx.createBiquadFilter(); node.type = type; node.frequency.value = f; if (q) node.Q.value = q; return node;
  };
  const osc = (type: OscillatorType, f: number, t: number, dur: number) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + dur + 0.05); return o;
  };

  /** Sine 110 → 55 Hz over 90 ms, plus a 12 ms click through a low-pass. The only thud; clack borrows it at a quarter. */
  const thud = (t: number, peak: number) => {
    const o = osc("sine", 110, t, 0.14); o.frequency.exponentialRampToValueAtTime(55, t + 0.09); o.connect(env(peak, t, 0.004, 0.12));
    const f = filt("lowpass", 900); noise(t, 0.02).connect(f); f.connect(env(peak * 0.5, t, 0.001, 0.012));
  };
  /** Noise in two bands between 1 and 3 kHz, a fast swell and a slow fall. */
  const crowd = (t: number, dur: number, peak: number) => {
    for (const [f, q, k] of [[1800, 0.6, 1], [950, 0.8, 0.6]]) {
      const band = filt("bandpass", f, q); noise(t, dur + 0.2).connect(band);
      const g = ctx.createGain();
      g.gain.setValueAtTime(SILENT, t); g.gain.exponentialRampToValueAtTime(peak * k, t + 0.09);
      g.gain.setValueAtTime(peak * k, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(SILENT, t + dur);
      band.connect(g); g.connect(bus);
    }
  };
  /** Noise band-passed 2.5 to 5 kHz with a 35 Hz tremolo. The one-shot is 180 ms; the scrape is this, held. */
  const chalk = (t: number, dur: number) => {
    const f = filt("bandpass", 3600, 0.8); const s = noise(t, dur); s.connect(f);
    const tremolo = ctx.createGain(); tremolo.gain.value = 0.6;
    const lfo = osc("sine", 35, t, dur); const depth = ctx.createGain(); depth.gain.value = 0.35; lfo.connect(depth); depth.connect(tremolo.gain);
    f.connect(tremolo);
    const g = ctx.createGain();
    g.gain.setValueAtTime(SILENT, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.04);
    g.gain.setValueAtTime(0.16, t + Math.max(0.05, dur - 0.06)); g.gain.exponentialRampToValueAtTime(SILENT, t + dur);
    tremolo.connect(g); g.connect(bus);
    return { g, srcs: [s, lfo] };
  };

  /** Each one-shot schedules itself at t and returns how long it sounds, in seconds. */
  const shots: Record<Exclude<Voice, "scrape" | "scrape-end" | "murmur" | "murmur-out">, (t: number) => number> = {
    tick: (t) => { const f = filt("bandpass", 4000, 2); noise(t, 0.03).connect(f); f.connect(env(0.5, t, 0.002, 0.025)); return 0.08; },
    step: (t) => { osc("sine", 70, t, 0.07).connect(env(0.8, t, 0.005, 0.06)); return 0.12; },
    thud: (t) => { thud(t, 0.9); return 0.19; },
    clack: (t) => { osc("triangle", 1900, t, 0.04).connect(env(0.3, t, 0.001, 0.035)); thud(t, 0.225); return 0.19; },
    ting: (t) => { osc("sine", 1320, t, 0.08).connect(env(0.28, t, 0.003, 0.07)); osc("sine", 1760, t + 0.07, 0.08).connect(env(0.28, t + 0.07, 0.003, 0.07)); return 0.2; },
    whoosh: (t) => { const f = filt("highpass", 600); f.frequency.exponentialRampToValueAtTime(3200, t + 0.2); noise(t, 0.22).connect(f); f.connect(env(0.22, t, 0.06, 0.15)); return 0.27; },
    chalk: (t) => { chalk(t, 0.18); return 0.23; },
    cheer: (t) => { crowd(t, 0.9, 0.32); return 1.15; },
    roar: (t) => { crowd(t, 2.4, 0.42); return 2.65; },
  };

  /** Fade a held voice to silence over `ms` from t, stop its sources just after, and free its slot then. */
  const release = (h: Held, t: number, ms: number) => {
    const end = t + ms / 1000;
    h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(h.g.gain.value, t); h.g.gain.exponentialRampToValueAtTime(SILENT, end);
    for (const s of h.srcs) s.stop(end + 0.02);
    h.slot.end = end + 0.02;
  };

  return {
    play(v) {
      try {
        const now = ctx.currentTime, t = now + 0.005;
        if (v === "murmur-out") { if (bed) { const h = bed; bed = null; release(h, t, AUDIO.bedOutMs); } return; }
        if (v === "scrape-end") { if (scrape) { const h = scrape; scrape = null; release(h, t, AUDIO.stopMs); } return; }
        live = live.filter((x) => x.end > now);
        if (live.length >= AUDIO.maxVoices) return; // dropped, never queued
        if (v === "murmur") {
          if (bed) return;
          // Looped brown noise through a 500 Hz low-pass. The 0.3 Hz swell moves the filter (±60 Hz), never the gain:
          // the gain gets this ramp in, release()'s ramp out, and nothing else.
          const s = ctx.createBufferSource(); s.buffer = brown; s.loop = true;
          const f = filt("lowpass", 500);
          const lfo = ctx.createOscillator(); lfo.type = "sine"; lfo.frequency.value = 0.3;
          const depth = ctx.createGain(); depth.gain.value = 60; lfo.connect(depth); depth.connect(f.frequency);
          const g = ctx.createGain(); g.gain.setValueAtTime(SILENT, t); g.gain.exponentialRampToValueAtTime(AUDIO.bed, t + AUDIO.bedInMs / 1000);
          s.connect(f); f.connect(g); g.connect(bus); s.start(t); lfo.start(t);
          bed = { g, srcs: [s, lfo], slot: { end: Infinity } };
          live.push(bed.slot);
        } else if (v === "scrape") {
          if (scrape && scrape.slot.end > now) return;
          // Held until scrape-end; it ends itself at scrapeMaxMs if nobody does.
          const dur = AUDIO.scrapeMaxMs / 1000;
          scrape = { ...chalk(t, dur), slot: { end: t + dur + 0.05 } };
          live.push(scrape.slot);
        } else {
          live.push({ end: t + shots[v](t) });
        }
      } catch { /* a cue is never worth an error */ }
    },
    stop() {
      try {
        const t = ctx.currentTime, end = t + AUDIO.stopMs / 1000, old = bus;
        old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, end);
        for (const h of [bed, scrape]) for (const s of h?.srcs ?? []) s.stop(end + 0.02);
        setTimeout(() => { try { old.disconnect(); } catch { /* already gone */ } }, AUDIO.stopMs * 2);
        // A fresh bus, so a cue asked for after the stop is heard.
        bus = ctx.createGain(); bus.connect(comp);
        bed = scrape = null; live = [];
      } catch { /* as above */ }
    },
  };
}
