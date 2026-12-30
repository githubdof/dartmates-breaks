/**
 * The only door to sound and vibration (Enamel §6.1, §7). This file and feel-audio.ts are the only two that may touch
 * the audio and vibration APIs; feel-rules.test.ts scans for anything else.
 *
 * The line (Enamel §3; a break is a paid draw, so these are not style):
 *  - L1: no sound unless the viewer turned sound on AND a trusted gesture has happened in this document. With sound
 *    off no audio context is ever made.
 *  - L2: vibration only when the caller hands over the trusted event of the viewer's own gesture.
 *  - K1: a cue is a name. The table below is data; nothing takes a length, a pitch, a count or a place.
 * A cue that cannot play now is dropped, never queued. Nothing here throws, and nothing is awaited.
 */
import type { Voice } from "./feel-audio";

export type Cue = "tick" | "step" | "thud" | "whoosh" | "clack" | "sniped" | "claim" | "sent" | "ting" | "cheer" | "roar" | "scrape" | "scrape-end" | "murmur" | "murmur-out" | "replay";

/** Cue → its voice ("" for none) and its vibration pattern in ms (none where another person or the page did it). */
export const CUES: Readonly<Record<Cue, readonly [voice: Voice | "", buzz?: number | readonly number[]]>> = {
  tick: ["tick", 10], step: ["step"], thud: ["thud", 28], whoosh: ["whoosh"], clack: ["clack", [12, 50, 12]], sniped: ["clack", [30, 40, 30]],
  claim: ["", 16], sent: ["chalk", 18], ting: ["ting"], cheer: ["cheer"], roar: ["roar"], scrape: ["scrape"], "scrape-end": ["scrape-end"],
  murmur: ["murmur"], "murmur-out": ["murmur-out"], replay: ["", 10],
};

export type FeelEvent = { readonly isTrusted: boolean };
export type FeelSettings = { readonly sound: boolean; readonly haptics: boolean };
export const FEEL_KEY = "breaks.feel";
/** What the server renders, and the first client render with it: everything off. */
export const FEEL_SERVER: FeelSettings = { sound: false, haptics: false };

type Audio = typeof import("./feel-audio");
let settings: FeelSettings | undefined;
/** The gesture flag: a trusted pointerup or keydown has happened in this document. */
let touched = false;
let ctx: AudioContext | undefined;
/** The context was resumed inside a gesture and has not been suspended since; `wokeAt` is when that was asked. */
let awake = false, wokeAt = 0;
let audio: Audio | undefined;
let loading: Promise<void> | undefined;
let engine: ReturnType<Audio["voices"]> | undefined;
const subs = new Set<() => void>();

/** The stored choice, or the defaults: sound off; vibration on unless the viewer asked for reduced motion. */
export function feelSettings(): FeelSettings {
  if (settings) return settings;
  let s: Partial<Record<"v" | "sound" | "haptics", unknown>> | null = null, reduced = false;
  try { s = JSON.parse(localStorage.getItem(FEEL_KEY) as string); } catch { /* blocked or not JSON: the defaults */ }
  if (s && s.v === 1 && typeof s.sound === "boolean" && typeof s.haptics === "boolean") return (settings = { sound: s.sound, haptics: s.haptics });
  try { reduced = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { /* no matchMedia */ }
  return (settings = { sound: false, haptics: !reduced });
}

export function onFeel(fn: () => void): () => void {
  subs.add(fn);
  return () => { subs.delete(fn); };
}

const arm = () => { if (ctx && audio) engine = audio.voices(ctx); };
/** Fetch the voices once. A failed fetch is forgotten, so the next ask tries again. */
const load = () => { loading ??= import("./feel-audio").then((m) => { audio = m; arm(); }).catch(() => { loading = undefined; }); return loading; };

/** Only ever called inside a trusted gesture with sound on: iOS keeps a context suspended if it is made any later. */
function wake() {
  try {
    const fresh = !ctx;
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC(); arm();
    }
    if (fresh || ctx.state !== "running") { wokeAt = Date.now(); void ctx.resume().catch(() => {}); }
    awake = true;
  } catch { /* no audio here: stay silent */ }
  void load();
}
/** Stop every voice now and suspend the context, so nothing is left to burst out later. */
function quiet() {
  feelStop(); awake = false;
  try { void ctx?.suspend().catch(() => {}); } catch { /* nothing to suspend */ }
}

/** Whether this browser can vibrate at all (iOS cannot): the settings sheet shows its vibration switch only then. */
export const canVibrate = (): boolean => typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

/** Stops all sound within 60 ms (Skip, sound off, a hidden tab). */
export function feelStop(): void { try { engine?.stop(); } catch { /* never throws */ } }

/**
 * Answer a moment. `cue` alone can only make sound. Hand over `e`, the trusted event of the viewer's own gesture that
 * this answers, and it may also vibrate; pass nothing for anything another person, the server or a timer did (L2).
 */
export function feel(cue: Cue, e?: FeelEvent): void {
  try {
    if (document.visibilityState !== "visible") return;
    const [voice, buzz] = CUES[cue], s = feelSettings();
    // A context resumed a moment ago may not say "running" yet: the cue is scheduled and lands a few ms late. One the
    // browser has kept suspended for longer (or interrupted) gets nothing, or its cues would pile up and burst later.
    if (voice && s.sound && touched && awake && (ctx?.state === "running" || Date.now() - wokeAt < 500)) { if (engine) engine.play(voice); else void load(); }
    if (buzz && s.haptics && e?.isTrusted === true && canVibrate()) navigator.vibrate(buzz as number | number[]);
  } catch { /* a cue is never worth an error */ }
}

/** Change a setting for good. Given the trusted tap that turned sound on, it wakes audio inside that tap. */
export function setFeel(patch: Partial<FeelSettings>, e?: FeelEvent): void {
  settings = { ...feelSettings(), ...patch };
  try { localStorage.setItem(FEEL_KEY, JSON.stringify({ v: 1, ...settings })); } catch { /* blocked: in memory, for this page */ }
  if (patch.sound === false) quiet();
  if (patch.sound) {
    const at = Date.now();
    // That tap is a trusted gesture in this document, even where it arrives as a bare click (a screen reader's).
    if (e?.isTrusted === true) { touched = true; wake(); }
    // The one late cue: the confirming tick waits for the voices, for a second at most. Every other early cue is dropped.
    void load().then(() => { if (e?.isTrusted === true && Date.now() - at <= 1000 && feelSettings().sound) feel("tick"); });
  }
  subs.forEach((fn) => fn());
}

if (typeof document !== "undefined") {
  const gesture = (e: Event) => { if (e.isTrusted) { touched = true; if (feelSettings().sound) wake(); } };
  document.addEventListener("pointerup", gesture, true);
  document.addEventListener("keydown", gesture, true);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible") quiet(); });
  // Stored on: fetch the voices at idle, so the first tap after a reload is heard. Still no context until that tap.
  if (feelSettings().sound) (window.requestIdleCallback || setTimeout)(() => void load());
}
