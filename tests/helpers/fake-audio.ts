/**
 * A recording AudioContext for `pnpm test` (node, no WebAudio). It implements only what src/lib/feel-audio.ts calls and
 * writes down every source start and stop and every AudioParam call, so a test can count voices and ramps without a
 * speaker. Time does not pass by itself: `log.advance(ms)` moves `currentTime`.
 */
export type FakeNode = {
  kind: "gain" | "osc" | "buffer" | "filter" | "compressor" | "destination";
  /** Gain nodes only: 0, 1, 2 … in the order createGain made them. -1 for every other node. */
  id: number;
  /** A gain node's current gain (the last value scheduled); undefined for other kinds. */
  value?: number;
  /** What is connected into this node. */
  inputs: FakeNode[];
  connected: boolean;
};

export type FakeAudioLog = {
  sources: { kind: "osc" | "buffer"; start: number; stop: number | null; loop: boolean }[];
  /** Every scheduling call on an AudioParam. `node` is the gain node's id, or -1 for a frequency or Q. */
  ramps: { node: number; method: string; value: number; at: number }[];
  /** How many gain nodes exist. */
  gains: number;
  destination: FakeNode;
  advance(ms: number): void;
};

export function fakeAudio(): { ctx: AudioContext; log: FakeAudioLog } {
  let now = 0;
  const destination: FakeNode = { kind: "destination", id: -1, inputs: [], connected: true };
  const log: FakeAudioLog = { sources: [], ramps: [], gains: 0, destination, advance: (ms) => { now += ms / 1000; } };

  const param = (owner: FakeNode, initial: number, isGain = false) => {
    let value = initial;
    const call = (method: string) => (v: number, at: number) => {
      value = v;
      if (isGain) owner.value = v;
      log.ramps.push({ node: owner.id, method, value: v, at });
    };
    return {
      get value() { return value; },
      set value(v: number) { value = v; if (isGain) owner.value = v; },
      setValueAtTime: call("setValueAtTime"),
      exponentialRampToValueAtTime: call("exponentialRampToValueAtTime"),
      linearRampToValueAtTime: call("linearRampToValueAtTime"),
      cancelScheduledValues() {},
    };
  };
  const wire = (node: FakeNode) => ({
    node,
    connect(to: { node?: FakeNode }) { node.connected = true; to?.node?.inputs.push(node); },
    disconnect() { node.connected = false; },
  });
  const source = (kind: "osc" | "buffer") => {
    const node: FakeNode = { kind, id: -1, inputs: [], connected: false };
    let entry: FakeAudioLog["sources"][number] | null = null;
    return {
      ...wire(node),
      loop: false,
      buffer: null as unknown,
      type: "sine",
      frequency: param(node, 440),
      start(when = now) { entry = { kind, start: when, stop: null, loop: this.loop }; log.sources.push(entry); },
      stop(when = now) { if (!entry) throw new Error("stop before start"); entry.stop = when; },
    };
  };

  const ctx = {
    get currentTime() { return now; },
    sampleRate: 8000, // small on purpose: the two 2 s noise buffers are filled sample by sample
    state: "running",
    destination: { node: destination },
    createGain() {
      const node: FakeNode = { kind: "gain", id: log.gains++, value: 1, inputs: [], connected: false };
      return { ...wire(node), gain: param(node, 1, true) };
    },
    createOscillator: () => source("osc"),
    createBufferSource: () => source("buffer"),
    createBiquadFilter() {
      const node: FakeNode = { kind: "filter", id: -1, inputs: [], connected: false };
      return { ...wire(node), type: "lowpass", frequency: param(node, 350), Q: param(node, 1) };
    },
    createDynamicsCompressor: () => wire({ kind: "compressor", id: -1, inputs: [], connected: false }),
    createBuffer(_channels: number, length: number) {
      const data = new Float32Array(length);
      return { getChannelData: () => data };
    },
  };
  return { ctx: ctx as unknown as AudioContext, log };
}
