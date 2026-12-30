import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { confettiPieces, drawPiece, pieceCount, startConfetti, type Piece } from "./confetti";

const rect = { left: 12, top: 180, width: 365 };
const seq = () => { let i = 0; return () => ((i++ * 0.6180339887) % 1); };

describe("the confetti (Enamel §9 row 5, K10)", () => {
  it("takes the board, a piece count and a duration: three arguments, none of them a cell, a place or a person (§9 row 5)", () => {
    expect(startConfetti.length).toBe(3); expect(confettiPieces.length).toBe(3);
  });
  it("names the kit and cream, and no cell, place, holder, flight or win", () => {
    const src = readFileSync(fileURLToPath(new URL("./confetti.ts", import.meta.url)), "utf8");
    for (const v of ["--kit-dark", "--kit-light", "--board-cream"]) expect(src).toContain(v);
    expect(src).not.toMatch(/data-cell|data-won|\bplace\b|\bholder\b|\bflight\b|\bmine\b|\bwinner\b|#[0-9A-Fa-f]{6}/);
    expect(src).toContain("data-confetti-root");
  });
  it("starts every piece on the board's top edge, across its whole width, never centred on a spot (K10)", () => {
    const ps = confettiPieces(rect, 90, seq());
    expect(ps).toHaveLength(90);
    for (const p of ps) { expect(p.x).toBeGreaterThanOrEqual(12); expect(p.x).toBeLessThanOrEqual(377); expect(p.y).toBeLessThanOrEqual(180); }
    const thirds = [0, 1, 2].map((k) => ps.filter((p) => Math.floor(((p.x - 12) / 365) * 3) === k).length);
    for (const n of thirds) expect(n).toBeGreaterThanOrEqual(20);
  });
  it("uses three colours only, in turn", () => expect(new Set(confettiPieces(rect, 40, seq()).map((p) => p.c))).toEqual(new Set([0, 1, 2])));
  it("edges a strip in the kit's dark with 1 px of cream, so it reads on a felt of that colour; the other two are drawn bare", () => {
    const colours = ["dark", "light", "cream"];
    const drawn = (c: 0 | 1 | 2) => {
      const rects: [string, number, number, number, number][] = [];
      const g = { fillStyle: "", fillRect(x: number, y: number, w: number, h: number) { rects.push([this.fillStyle, x, y, w, h]); } };
      drawPiece(g, { w: 6, h: 12, c } as Piece, colours);
      return rects;
    };
    expect(drawn(0)).toEqual([["cream", -4, -7, 8, 14], ["dark", -3, -6, 6, 12]]); // cream first, 1 px proud all round
    expect(drawn(1)).toEqual([["light", -3, -6, 6, 12]]);
    expect(drawn(2)).toEqual([["cream", -3, -6, 6, 12]]);
    expect(drawPiece.length).toBe(3); // the canvas, the strip and the three colours: no fourth colour can reach it
  });
  it("halves the count on four cores or fewer, and only there", () => {
    expect(pieceCount(90, 8)).toBe(90); expect(pieceCount(90, 4)).toBe(45); expect(pieceCount(40, 2)).toBe(20); expect(pieceCount(90, undefined)).toBe(90);
  });
  it("is the same for the same rectangle and the same random source", () => expect(confettiPieces(rect, 40, seq())).toEqual(confettiPieces(rect, 40, seq())));
  it("does nothing and throws nothing without a document", () => {
    let stop: () => void = () => { throw new Error("not started"); };
    expect(() => { stop = startConfetti({} as Element, 40, 1200); }).not.toThrow();
    expect(() => stop()).not.toThrow();
  });
});
