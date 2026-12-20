import { it, expect } from "vitest";
import { DARK_COLOURS, LIGHT_COLOURS } from "@/domain/flights";
import { colourRow, KIT_PREVIEW, previewCells } from "./preview-cells";

const PLUM_KITE = { colour: "plum", shape: "kite" } as const;

it("offers the eight colours once each, the dark tier first, every one carrying the member's stored shape", () => {
  const row = colourRow("kite");
  expect(row.map((f) => f.colour)).toEqual([...DARK_COLOURS, ...LIGHT_COLOURS]);
  expect(new Set(row.map((f) => f.shape))).toEqual(new Set(["kite"]));
});

it("previews the picked colour in every state a member sees it in, with their own initials on the tag", () => {
  const { big, row } = previewCells(PLUM_KITE, "treble_tess");
  expect(big).toMatchObject({ state: "paid", mine: false, flight: PLUM_KITE, place: null });
  expect(row.map((c) => [c.state, c.mine, c.place])).toEqual([
    ["open", false, null], ["taken", false, null], ["taken", true, null], ["sent", true, null],
    ["paid", false, null], ["paid", true, null], ["paid", false, 1],
  ]);
  expect(row[0].flight).toBeNull();
  expect(row.slice(1).every((c) => c.flight === PLUM_KITE)).toBe(true);
  expect(row.slice(1).every((c) => c.holder === "treble_tess")).toBe(true);
  expect(big.holder).toBe("treble_tess");
  expect(row[0].holder).toBeNull();
});

it("previews a kit in the kit view: no flight on any cell", () => {
  expect(KIT_PREVIEW.map((c) => [c.state, c.place])).toEqual([["open", null], ["taken", null], ["paid", null], ["paid", 1]]);
  expect(KIT_PREVIEW.every((c) => c.flight === null && c.holder === null)).toBe(true);
});
