import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { MOTION } from "@/lib/motion";
import { CHECK, DART, FULL, celebrate, centreOf, claim, clear, dartTurn, filled, flyCheck, flyDart, paid, ring, shake, unmount, warm } from "./fx-layer";

const confetti = vi.hoisted(() => ({ startConfetti: vi.fn(() => () => {}) }));
vi.mock("./confetti", () => confetti);

describe("the fx layer (Enamel §6.1)", () => {
  it("points the dart along its path: up is 0, right is 90, down-left is 225", () => {
    expect(dartTurn({ x: 0, y: 10 }, { x: 0, y: 0 })).toBeCloseTo(0);
    expect(dartTurn({ x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(90);
    expect((dartTurn({ x: 10, y: 0 }, { x: 0, y: 10 }) + 360) % 360).toBeCloseTo(225);
  });
  it("finds a centre", () => expect(centreOf({ left: 10, top: 20, width: 44, height: 44 })).toEqual({ x: 32, y: 42 }));
  it("does nothing and throws nothing without a document (the server, a test)", () => {
    for (const f of [() => flyDart({ x: 0, y: 0 }, {} as Element, "#000"), () => claim(null, null, 3), () => claim({ left: 0, top: 0, width: 44, height: 44 }, {} as Element, 3), () => flyCheck({} as Element, {} as Element), () => paid(null, 3), () => paid({} as Element, 3), () => filled(null), () => filled({} as Element), () => ring({} as Element), () => shake({} as Element), () => celebrate({} as Element, 40, 1200), warm, clear, unmount]) expect(f).not.toThrow();
  });
  it("keeps a travelling piece moving for the whole of --dur-fly: a linear flight, never one that waits and then jumps", () => {
    const src = readFileSync(fileURLToPath(new URL("./fx-layer.ts", import.meta.url)), "utf8");
    expect(src).toMatch(/duration: MOTION\.fly, easing: "linear", fill: "forwards"/);
    expect(src).not.toMatch(/EASE\.in\b/);
    expect(src.match(/\.animate\(/g)).toHaveLength(2); // the one flight, and the refused tap's shake
  });
  it("draws the claim dart 40 px at launch settling to 32 px, and the check mark as the mockup's 28 px disc", () => {
    expect(DART).toEqual({ size: 32, launch: 1.25 });
    expect(DART.size * DART.launch).toBe(40);
    expect(CHECK).toEqual({ size: 28, launch: 1.5 });
  });
  it("keys the dart in cream inside a thin ink line, so it reads over cream cells and over felt", () => {
    const src = readFileSync(fileURLToPath(new URL("./fx-layer.ts", import.meta.url)), "utf8");
    expect(src).toContain('setProperty("--dart-key", "var(--board-cream)")');
    // Four hard-edged copies, 1 px each way, no blur radius: an outline, not a glow.
    expect(src).toMatch(/\[\[1, 0\], \[-1, 0\], \[0, 1\], \[0, -1\]\]\.map\(\(\[x, y\]\) => `drop-shadow\(\$\{x\}px \$\{y\}px 0 var\(--board-ink\)\)`\)/);
  });
  it("flies the paid check mark from the Hosted by line to one cell: the island names the board and a line, nothing else", () => {
    const src = readFileSync(fileURLToPath(new URL("./fx-layer.ts", import.meta.url)), "utf8");
    expect(paid.length).toBe(2);
    expect(src).toContain('document.querySelector("[data-host-line]")');
  });
  it("celebrates a full board with the board alone: one glaze pass and 40 strips for 1.2 s, the same for every viewer (L3, K10)", () => {
    const src = readFileSync(fileURLToPath(new URL("./fx-layer.ts", import.meta.url)), "utf8");
    expect(filled.length).toBe(1); // the board: no cell, no person, no place
    expect(FULL).toEqual({ pieces: 40, ms: 1200 });
    const body = /export function filled\([^)]*\): void \{([\s\S]*?)\n\}/.exec(src)?.[1] ?? "";
    expect(body).toContain('board.setAttribute("data-celebrate", "")');
    expect(body).toContain('window.setTimeout(() => board.removeAttribute("data-celebrate"), MOTION.beat + MOTION.glaze)'); // a beat, one pass, then gone: List and back never replays it
    expect(body).toContain("celebrate(frame, FULL.pieces, FULL.ms)");
    expect(body).not.toMatch(/data-cell|data-mine|data-won|\bline\b/);
  });
  it("preloads the confetti as the layer arrives, so no celebration's frame carries a chunk load (§11)", () => {
    const src = readFileSync(fileURLToPath(new URL("./fx-layer.ts", import.meta.url)), "utf8");
    expect(src).toMatch(/^warm\(\);/m);
  });
  it("carries its lazy marker and reaches the confetti only through import()", () => {
    const src = readFileSync(fileURLToPath(new URL("./fx-layer.ts", import.meta.url)), "utf8");
    expect(src).toContain("data-fx-layer");
    expect(src).toMatch(/import\("\.\/confetti"\)/);
    expect(src).not.toMatch(/^import (?!type)[^;]*confetti/m);
  });
  it("the loader reaches the layer only through import(), and names no marker", () => {
    const src = readFileSync(fileURLToPath(new URL("./use-fx.ts", import.meta.url)), "utf8");
    expect(src).toMatch(/import\("\.\/fx-layer"\)/);
    expect(src).not.toMatch(/^import (?!type)[^;]*fx-layer/m);
    expect(src).not.toMatch(/data-fx-layer|data-confetti-root/);
  });
});

describe("a full board's celebration is in sequence: the glaze pass, then the confetti (Enamel §6.2)", () => {
  const PASS = MOTION.beat + MOTION.glaze;
  /** A board on the page: its wrapper, which takes data-celebrate, and its frame. */
  const boardOf = () => {
    const attrs = new Set<string>(), frame = { isConnected: true };
    const board = { isConnected: true, querySelector: (q: string) => (q === ".board-frame" ? frame : null), setAttribute: (k: string) => { attrs.add(k); }, removeAttribute: (k: string) => { attrs.delete(k); } };
    return { board: board as unknown as Element, frame, attrs };
  };
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("document", {});
    vi.stubGlobal("window", { setTimeout: (f: () => void, ms: number) => setTimeout(f, ms) });
    confetti.startConfetti.mockClear();
  });
  afterEach(() => { clear(); vi.unstubAllGlobals(); vi.useRealTimers(); });

  it("lays the glaze first and starts the confetti as the pass ends, so neither covers the other", async () => {
    const { board, frame, attrs } = boardOf();
    filled(board);
    expect(attrs.has("data-celebrate")).toBe(true); // the pass begins with the celebration
    await vi.advanceTimersByTimeAsync(PASS - 1);
    expect(attrs.has("data-celebrate")).toBe(true);
    expect(confetti.startConfetti).not.toHaveBeenCalled(); // nothing falls over the band while it crosses
    await vi.advanceTimersByTimeAsync(1);
    expect(attrs.has("data-celebrate")).toBe(false); // the band is at rest
    expect(confetti.startConfetti).toHaveBeenCalledTimes(1);
    expect(confetti.startConfetti).toHaveBeenCalledWith(frame, FULL.pieces, FULL.ms); // the frame and two constants: the board alone
    await vi.advanceTimersByTimeAsync(5000);
    expect(confetti.startConfetti).toHaveBeenCalledTimes(1); // once
  });
  it("starts no confetti for a board that was cleared, or that left the page, during the pass", async () => {
    const gone = boardOf();
    filled(gone.board);
    await vi.advanceTimersByTimeAsync(PASS / 2);
    clear(); // the page goes away
    await vi.advanceTimersByTimeAsync(PASS);
    expect(confetti.startConfetti).not.toHaveBeenCalled();

    const listed = boardOf();
    filled(listed.board);
    listed.frame.isConnected = false; // Grid | List: the board is showing as a list
    await vi.advanceTimersByTimeAsync(PASS);
    expect(confetti.startConfetti).not.toHaveBeenCalled();
  });
});
