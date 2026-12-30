import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

/**
 * feel.ts runs in a browser; vitest here is node with no DOM. Each test builds the few globals the module reads
 * (`world()`), then imports a fresh copy. feel-audio is mocked: its factory can be held back (`h.gate`) or made to
 * fail (`h.fail`), and its voices only write down what they were asked to play.
 */
const h = { gate: Promise.resolve() as Promise<unknown>, fail: 0, loads: 0, played: [] as string[], stops: 0, built: 0 };
const fakeVoices = async () => {
  h.loads++;
  await h.gate;
  if (h.fail > 0) { h.fail--; throw new Error("the chunk did not arrive"); }
  return { voices: () => { h.built++; return { play: (v: string) => { h.played.push(v); }, stop: () => { h.stops++; } }; } };
};

type Listener = (e: { isTrusted: boolean }) => void;
type Opts = { stored?: string; reduced?: boolean; storage?: "ok" | "throws"; audio?: "std" | "webkit" | "none" | "stuck"; vibrate?: "ok" | "missing" | "throws" };
const T = { isTrusted: true } as const;

function world(o: Opts = {}) {
  const listeners = new Map<string, { fn: Listener; capture: unknown }[]>();
  const doc = {
    visibilityState: "visible",
    addEventListener: (type: string, fn: Listener, capture?: unknown) => { listeners.set(type, [...(listeners.get(type) ?? []), { fn, capture }]); },
    documentElement: { setAttribute() {} },
  };
  const store = new Map<string, string>();
  if (o.stored !== undefined) store.set("breaks.feel", o.stored);
  const boom = () => { throw new Error("SecurityError"); };
  const storage = o.storage === "throws" ? { getItem: boom, setItem: boom } : { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } };
  const audio = { made: 0, resumed: 0, suspended: 0, state: "" };
  class AC {
    state = "suspended";
    constructor() { audio.made++; audio.state = this.state; }
    resume() { audio.resumed++; if (o.audio !== "stuck") this.state = audio.state = "running"; return Promise.resolve(); }
    suspend() { audio.suspended++; this.state = audio.state = "suspended"; return Promise.resolve(); }
  }
  const idle: (() => void)[] = [];
  const win: Record<string, unknown> = { requestIdleCallback: (fn: () => void) => { idle.push(fn); } };
  if ((o.audio ?? "std") === "std" || o.audio === "stuck") win.AudioContext = AC;
  if (o.audio === "webkit") win.webkitAudioContext = AC;
  const vibrate = vi.fn((pattern: number | number[]) => { void pattern; if (o.vibrate === "throws") throw new Error("NotAllowedError"); return true; });
  vi.stubGlobal("document", doc);
  vi.stubGlobal("window", win);
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: !!o.reduced && q.includes("prefers-reduced-motion: reduce") }));
  vi.stubGlobal("navigator", o.vibrate === "missing" ? {} : { vibrate });
  const fire = (type: string, e: { isTrusted: boolean } = T) => { for (const l of listeners.get(type) ?? []) l.fn(e); };
  return {
    doc, store, audio, vibrate, listeners, idle,
    gesture: (type: "pointerup" | "keydown" = "pointerup") => fire(type),
    fire,
    hide: () => { doc.visibilityState = "hidden"; fire("visibilitychange"); },
    show: () => { doc.visibilityState = "visible"; fire("visibilitychange"); },
  };
}
/** A fresh feel.ts over a fresh mock: vitest keeps a mock factory's result across resetModules, so it is registered anew. */
const load = async () => { vi.resetModules(); vi.doMock("./feel-audio", fakeVoices); return import("./feel"); };
/** Lets a pending import("./feel-audio") finish and its .then() run. vitest resolves a mocked import over several tasks. */
const settle = async () => { for (let i = 0; i < 4; i++) { await vi.dynamicImportSettled(); await new Promise((r) => setTimeout(r, 2)); } };
const ON = JSON.stringify({ v: 1, sound: true, haptics: true });

beforeEach(() => { h.gate = Promise.resolve(); h.fail = 0; h.loads = 0; h.played = []; h.stops = 0; h.built = 0; });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("the gate (Enamel §7, §9 row 13)", () => {
  it("makes no context and no sound with the setting off, whatever is tapped", async () => {
    const w = world();
    const { feel, feelSettings } = await load();
    expect(feelSettings().sound).toBe(false);
    w.gesture(); w.gesture("keydown"); feel("tick", T); feel("thud"); feel("murmur");
    w.idle.forEach((f) => f()); await settle();
    feel("tick", T);
    expect(w.audio.made).toBe(0);
    expect(h.loads).toBe(0); // the voices are not even fetched
    expect(h.played).toEqual([]);
  });
  it("makes no context before a gesture, even with sound stored on", async () => {
    const w = world({ stored: ON });
    const { feel } = await load();
    w.idle.forEach((f) => f()); await settle(); // the voices are preloaded at idle
    expect(h.loads).toBe(1);
    feel("tick"); feel("thud");
    expect(w.audio.made).toBe(0);
    expect(h.played).toEqual([]);
  });
  it("preloads the voices at idle only, not at module load, and only when sound is stored on", async () => {
    const w = world({ stored: ON });
    await load(); await settle();
    expect(h.loads).toBe(0);
    expect(w.idle).toHaveLength(1);
    const off = world(); await load();
    expect(off.idle).toHaveLength(0);
  });
  it("makes the context inside the first trusted gesture, synchronously, and resumes it", async () => {
    const w = world({ stored: ON });
    await load();
    w.gesture();
    expect([w.audio.made, w.audio.resumed]).toEqual([1, 1]); // before the listener's task ends: nothing was awaited
    w.gesture(); w.gesture("keydown");
    expect([w.audio.made, w.audio.resumed]).toEqual([1, 1]); // one context for the page's life; running, so no second resume
  });
  it("listens for pointerup and keydown in the capture phase, so a handler that stops the event cannot hide the gesture", async () => {
    const w = world();
    await load();
    for (const type of ["pointerup", "keydown"]) expect(w.listeners.get(type)?.map((l) => l.capture), type).toEqual([true]);
    expect(w.listeners.get("visibilitychange")).toHaveLength(1);
  });
  it("ignores an untrusted pointerup or keydown", async () => {
    const w = world({ stored: ON });
    const { feel } = await load();
    w.idle.forEach((f) => f()); await settle();
    w.fire("pointerup", { isTrusted: false }); w.fire("keydown", { isTrusted: false });
    feel("tick");
    expect(w.audio.made).toBe(0);
    expect(h.played).toEqual([]);
  });
  it("plays a cue once the setting is on, a gesture has happened and the voices are here", async () => {
    const w = world({ stored: ON });
    const { feel } = await load();
    w.idle.forEach((f) => f()); await settle();
    w.gesture();
    feel("tick"); feel("sent"); feel("sniped"); feel("claim"); feel("replay");
    expect(h.played).toEqual(["tick", "chalk", "clack"]); // a cue's voice; the two silent cues play nothing
  });
  it("drops a cue asked for before the voices arrive, and does not play it when they do", async () => {
    let open = () => {};
    h.gate = new Promise<void>((r) => { open = r; });
    const w = world({ stored: ON });
    const { feel } = await load();
    w.gesture(); // the context is made, the voices are asked for and held back
    feel("thud"); feel("tick");
    open(); await settle();
    expect(h.loads).toBe(1);
    expect(h.played).toEqual([]);
    feel("tick");
    expect(h.played).toEqual(["tick"]);
  });
  it("plays nothing while the tab is hidden, suspends the context, and queues nothing for the return", async () => {
    const w = world({ stored: ON });
    const { feel } = await load();
    w.idle.forEach((f) => f()); await settle();
    w.gesture(); feel("murmur");
    w.hide();
    expect(w.audio.suspended).toBe(1);
    expect(h.stops).toBe(1); // the bed does not wait, held, for the return
    feel("thud"); feel("roar"); feel("murmur-out");
    expect(h.played).toEqual(["murmur"]);
    w.show();
    expect(w.audio.resumed).toBe(1); // coming back resumes nothing by itself
    feel("thud"); // the context is still suspended: scheduling now would burst at the next tap
    expect(h.played).toEqual(["murmur"]);
    w.gesture();
    expect(w.audio.resumed).toBe(2);
    feel("thud");
    expect(h.played).toEqual(["murmur", "thud"]);
  });
  it("schedules a cue on a context resumed a moment ago, but not on one the browser has kept suspended", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(70_000);
    const w = world({ stored: ON, audio: "stuck" }); // resume() is asked for and never takes
    const { feel } = await load();
    w.idle.forEach((f) => f()); await settle();
    w.gesture();
    expect(w.audio.state).toBe("suspended");
    now.mockReturnValue(70_100); feel("tick"); // the tap's own cue: scheduled, it lands as the context starts
    expect(h.played).toEqual(["tick"]);
    now.mockReturnValue(70_500); feel("thud"); feel("murmur"); // still not running: nothing is piled up to burst later
    expect(h.played).toEqual(["tick"]);
  });
  it("turning sound on inside a trusted tap makes the context in that call and plays one tick once the voices arrive", async () => {
    const w = world();
    const { setFeel, feelSettings } = await load();
    setFeel({ sound: true }, T);
    expect([w.audio.made, w.audio.resumed]).toEqual([1, 1]); // in the call, before any import resolves
    expect(feelSettings().sound).toBe(true);
    expect(h.played).toEqual([]);
    await settle();
    expect(h.played).toEqual(["tick"]);
  });
  it("turning sound on without a trusted event makes no context and plays no tick", async () => {
    const w = world();
    const { setFeel, feel } = await load();
    setFeel({ sound: true }); setFeel({ sound: true }, { isTrusted: false });
    await settle(); feel("tick");
    expect(w.audio.made).toBe(0);
    expect(h.played).toEqual([]);
  });
  it("drops that tick when the voices take longer than 1,000 ms or sound was turned off meanwhile", async () => {
    for (const late of ["slow", "off"] as const) {
      h.played = [];
      let open = () => {};
      h.gate = new Promise<void>((r) => { open = r; });
      const now = vi.spyOn(Date, "now").mockReturnValue(50_000);
      world();
      const { setFeel } = await load();
      setFeel({ sound: true }, T);
      if (late === "slow") now.mockReturnValue(51_001); else setFeel({ sound: false });
      open(); await settle();
      expect(h.played, late).toEqual([]);
      now.mockRestore();
    }
  });
  it("turning sound off stops the voices and suspends the context", async () => {
    const w = world({ stored: ON });
    const { setFeel, feel } = await load();
    w.idle.forEach((f) => f()); await settle();
    w.gesture(); feel("murmur");
    setFeel({ sound: false });
    expect(h.stops).toBe(1);
    expect(w.audio.suspended).toBe(1);
    w.gesture(); feel("thud", T);
    expect(h.played).toEqual(["murmur"]);
    expect(w.audio.resumed).toBe(1); // a gesture with sound off wakes nothing
  });
  it("uses webkitAudioContext when that is all there is, and stays silent with neither", async () => {
    const webkit = world({ stored: ON, audio: "webkit" });
    let m = await load();
    webkit.idle.forEach((f) => f()); await settle();
    webkit.gesture(); m.feel("tick");
    expect(webkit.audio.made).toBe(1);
    expect(h.played).toEqual(["tick"]);

    h.played = [];
    const none = world({ stored: ON, audio: "none" });
    m = await load();
    none.idle.forEach((f) => f()); await settle();
    expect(() => { none.gesture(); m.feel("tick", T); m.setFeel({ sound: true }, T); m.feelStop(); }).not.toThrow();
    await settle();
    expect(h.played).toEqual([]);
    expect(none.vibrate).toHaveBeenCalledTimes(1); // vibration does not need audio
  });
  it("retries the voices after a failed import, and feel() does not throw meanwhile", async () => {
    h.fail = 1;
    const w = world({ stored: ON });
    const { feel } = await load();
    w.gesture(); await settle();
    expect(h.loads).toBe(1);
    expect(() => feel("tick")).not.toThrow(); // this ask finds no voices and asks again
    await settle();
    expect(h.loads).toBe(2);
    feel("tick");
    expect(h.played).toEqual(["tick"]);
    feel("tick"); await settle();
    expect(h.loads).toBe(2); // loaded once, kept
  });
  it("returns undefined, never a promise", async () => {
    world({ stored: ON });
    const { feel, setFeel, feelStop } = await load();
    expect(feel("tick")).toBeUndefined();
    expect(feel("tick", T)).toBeUndefined();
    expect(setFeel({ sound: true }, T)).toBeUndefined();
    expect(feelStop()).toBeUndefined();
  });
  it("does nothing and throws nothing on the server, where there is no document", async () => {
    vi.stubGlobal("document", undefined); vi.stubGlobal("window", undefined);
    const { feel, feelSettings, feelStop, FEEL_SERVER } = await load();
    expect(() => { feel("tick", T); feelStop(); feelSettings(); }).not.toThrow();
    expect(FEEL_SERVER).toEqual({ sound: false, haptics: false });
  });
});

describe("vibration answers the viewer's own gesture only (L2, §9 row 14)", () => {
  it("never vibrates without an event, or with an untrusted one", async () => {
    const { vibrate, gesture } = world();
    const { feel } = await load();
    gesture();
    feel("tick"); feel("tick", { isTrusted: false }); feel("thud"); feel("clack", { isTrusted: false });
    expect(vibrate).not.toHaveBeenCalled();
  });
  it("vibrates the cue's own pattern, one call, with a trusted event, sound on or off", async () => {
    for (const stored of [undefined, ON]) {
      const { vibrate } = world({ stored });
      const { feel } = await load();
      feel("clack", T);
      expect(vibrate.mock.calls).toEqual([[[12, 50, 12]]]);
      feel("tick", T); feel("claim", T); feel("sniped", T); feel("sent", T); feel("thud", T); feel("replay", T);
      expect(vibrate.mock.calls.slice(1)).toEqual([[10], [16], [[30, 40, 30]], [18], [28], [10]]);
    }
  });
  it("does not vibrate for a cue with no pattern, even with a trusted event", async () => {
    const { vibrate } = world();
    const { feel } = await load();
    for (const c of ["step", "whoosh", "ting", "cheer", "roar", "scrape", "scrape-end", "murmur", "murmur-out"] as const) feel(c, T);
    expect(vibrate).not.toHaveBeenCalled();
  });
  it("does not vibrate with the setting off, in a hidden tab, or where navigator.vibrate is missing or throws", async () => {
    const off = world({ stored: JSON.stringify({ v: 1, sound: true, haptics: false }) });
    let m = await load();
    m.feel("tick", T);
    expect(off.vibrate).not.toHaveBeenCalled();

    const hidden = world();
    m = await load();
    hidden.hide(); m.feel("tick", T);
    expect(hidden.vibrate).not.toHaveBeenCalled();

    world({ vibrate: "missing" });
    m = await load();
    expect(() => m.feel("tick", T)).not.toThrow();

    const throws = world({ vibrate: "throws" });
    m = await load();
    expect(() => m.feel("tick", T)).not.toThrow();
    expect(throws.vibrate).toHaveBeenCalledTimes(1);
  });
  it("defaults vibration off under reduced motion with nothing stored, and on otherwise; a stored choice wins either way", async () => {
    world({ reduced: true });
    expect((await load()).feelSettings()).toEqual({ sound: false, haptics: false });
    world();
    expect((await load()).feelSettings()).toEqual({ sound: false, haptics: true });
    world({ reduced: true, stored: JSON.stringify({ v: 1, sound: false, haptics: true }) });
    expect((await load()).feelSettings()).toEqual({ sound: false, haptics: true });
    world({ stored: JSON.stringify({ v: 1, sound: false, haptics: false }) });
    expect((await load()).feelSettings()).toEqual({ sound: false, haptics: false });
    const reduced = world({ reduced: true });
    (await load()).feel("tick", T);
    expect(reduced.vibrate).not.toHaveBeenCalled();
  });
  it("turning vibration on or off never touches audio", async () => {
    const w = world();
    const { setFeel } = await load();
    setFeel({ haptics: false }, T); setFeel({ haptics: true }, T); await settle();
    expect(w.audio.made).toBe(0);
    expect(h.loads).toBe(0);
  });
});

describe("settings (Enamel §7; Review Focus 1)", () => {
  it("persists { v: 1, sound, haptics } and reads it back in a fresh module", async () => {
    const w = world();
    let m = await load();
    m.setFeel({ sound: true });
    expect(w.store.get("breaks.feel")).toBe('{"v":1,"sound":true,"haptics":true}');
    m.setFeel({ haptics: false });
    expect(w.store.get("breaks.feel")).toBe('{"v":1,"sound":true,"haptics":false}');
    expect(m.FEEL_KEY).toBe("breaks.feel");
    world({ stored: w.store.get("breaks.feel") });
    m = await load();
    expect(m.feelSettings()).toEqual({ sound: true, haptics: false });
  });
  it.each(["{", '{"v":2,"sound":true}', '"on"', "null", '{"v":1,"sound":"yes"}', '{"v":1,"sound":true}', "[]", "1"])("falls back to the defaults for %s", async (stored) => {
    const w = world({ stored });
    const { feelSettings, setFeel, feel } = await load();
    expect(feelSettings()).toEqual({ sound: false, haptics: true });
    expect(() => feel("tick", T)).not.toThrow();
    setFeel({ haptics: false }); // a later toggle still works, and repairs what is stored
    expect(feelSettings()).toEqual({ sound: false, haptics: false });
    expect(w.store.get("breaks.feel")).toBe('{"v":1,"sound":false,"haptics":false}');
  });
  it("works in memory when storage throws on read and on write, and a toggle still notifies subscribers", async () => {
    const w = world({ storage: "throws" });
    const { feelSettings, setFeel, onFeel, feel } = await load();
    expect(feelSettings()).toEqual({ sound: false, haptics: true });
    const seen = vi.fn(); onFeel(seen);
    expect(() => setFeel({ sound: true }, T)).not.toThrow();
    expect(feelSettings()).toEqual({ sound: true, haptics: true });
    expect(seen).toHaveBeenCalledTimes(1);
    await settle();
    expect(h.played).toEqual(["tick"]); // on for the page's life
    feel("clack", T);
    expect(w.vibrate).toHaveBeenCalledTimes(1);
  });
  it("returns the same snapshot object until a change, and tells subscribers once per change", async () => {
    world();
    const { feelSettings, setFeel, onFeel } = await load();
    const a = feelSettings();
    expect(feelSettings()).toBe(a);
    const seen = vi.fn(); const off = onFeel(seen);
    setFeel({ haptics: false });
    expect(seen).toHaveBeenCalledTimes(1);
    const b = feelSettings();
    expect(b).not.toBe(a); expect(feelSettings()).toBe(b);
    off(); setFeel({ haptics: true });
    expect(seen).toHaveBeenCalledTimes(1);
  });
  it("FEEL_SERVER is sound off, vibration off", async () => {
    world();
    expect((await load()).FEEL_SERVER).toEqual({ sound: false, haptics: false });
  });
});
