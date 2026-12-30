import { describe, it, expect } from "vitest";
import type { MyBreak } from "@/domain/lines/queries";
import type { Flight } from "@/domain/flights";
import type { PhotoSrc } from "@/photos/urls";
import { formatDateTime } from "@/lib/time";
import { toCardProps } from "./card-props";

const now = new Date("2026-10-14T16:00:00Z");
const g: MyBreak = {
  breakId: "b1", title: "Chronos", status: "open", openedAt: now, lineCount: 10, linePriceCents: 500, seedCommitment: "ab".repeat(32),
  paymentWindowHours: 24, paymentInstructions: "Leave the note blank.",
  host: { id: "h1", handle: "jim", displayName: "Jim", paymentHandles: { venmo: "@Jim-R" }, kit: { dark: "plum", light: "lime" } },
  lines: [{ number: 3, state: "sent", bonus: false }, { number: 5, state: "taken", bonus: false }, { number: 11, state: "paid", bonus: true }],
  unsent: [5], sent: [3], paid: [11], owedCents: 500, payBy: new Date("2026-10-15T01:40:00Z"), late: false,
  awards: [], ranAt: null, earlier: false,
};
const zone = { tz: "America/New_York", labelled: false };
const flight: Flight = { colour: "yellow", shape: "kite" };
const me = { flight, handle: "bex_k" };
const photo: PhotoSrc = { src: "https://x.test/p-160.webp", srcSet: "https://x.test/p-160.webp 160w", width: 1600, height: 1200, alt: "Chronos" };

describe("toCardProps", () => {
  it("turns a group into what the card shows: your lines in your flight, the deadline in your zone", () => {
    expect(toCardProps(g, now, zone, me)).toEqual({
      breakId: "b1", title: "Chronos", status: "open", hostName: "Jim", payee: "@Jim-R", handles: { venmo: "@Jim-R" },
      instructions: "Leave the note blank.", commitment: "abababababab",
      cells: [
        { number: 3, state: "sent", mine: true, overdue: false, bonus: false, flight, place: null, holder: "bex_k" },
        { number: 5, state: "taken", mine: true, overdue: false, bonus: false, flight, place: null, holder: "bex_k" },
        { number: 11, state: "paid", mine: true, overdue: false, bonus: true, flight, place: null, holder: "bex_k" },
      ],
      stateLine: "Unpaid.", stateIcon: "clock", kit: { dark: "plum", light: "lime" },
      unpaidNote: null,
      photo: null, photoNotice: null,
      owe: { numbers: [5], cents: 500, payByIso: "2026-10-15T01:40:00.000Z", payByFallback: "9:40 pm today", late: false, bonusLost: [] },
    });
  });
  it("carries the lead photo and no notice when none is pending", () => {
    const p = toCardProps(g, now, zone, me, { photo, notice: null });
    expect(p.photo).toBe(photo);
    expect(p.photoNotice).toBeNull();
  });
  it("turns a pending notice into a sentence with the viewer's local time", () => {
    const at = new Date("2026-10-21T18:40:00Z");
    const p = toCardProps(g, now, zone, me, { photo, notice: { text: "Lead photo replaced", at } });
    expect(p.photoNotice).toEqual({ text: "Lead photo replaced", iso: at.toISOString(), fallback: formatDateTime(at, zone.tz, zone.labelled) });
  });
  it("sets both photo fields to null for a break with no photos", () => {
    const p = toCardProps(g, now, zone, me);
    expect([p.photo, p.photoNotice]).toEqual([null, null]);
  });
  it("draws only your own lines, in your flight, and carries nobody else's data (Mosaic §8)", () => {
    const { cells } = toCardProps(g, now, zone, me);
    expect(cells.every((c) => c.mine && c.flight === flight && c.place === null)).toBe(true);
    expect(Object.keys(cells[0]).sort()).toEqual(["bonus", "flight", "holder", "mine", "number", "overdue", "place", "state"]);
    expect(cells.every((c) => c.holder === "bex_k")).toBe(true);
  });
  it("carries the host's kit for the strip and the viewer's own handle for the tags, and no other member's (K7)", () => {
    const p = toCardProps(g, now, zone, me);
    expect(p.kit).toEqual({ dark: "plum", light: "lime" });
    expect(new Set(p.cells.map((c) => c.holder))).toEqual(new Set(["bex_k"]));
    expect(JSON.stringify(p)).not.toMatch(/"(ownerId|winnerId|holderId)"/);
  });
  it("draws a colour chip with no letters for a viewer with no handle (Review Focus 1)", () => {
    expect(toCardProps(g, now, zone, { flight, handle: null }).cells.every((c) => c.holder === null)).toBe(true);
  });
  it("owes nothing once every unsent line is gone", () => {
    expect(toCardProps({ ...g, unsent: [], owedCents: 0, payBy: null }, now, zone, me).owe).toBeNull();
  });
  it("still owes on a closed break, and passes lateness through", () => {
    expect(toCardProps({ ...g, status: "filled", late: true }, now, zone, me).owe?.late).toBe(true);
  });
  it("owes nothing on a cancelled or drawn break; a drawn break with unsent lines says who to ask", () => {
    const cancelled = toCardProps({ ...g, status: "cancelled" }, now, zone, me);
    expect(cancelled.owe).toBeNull();
    expect(cancelled.stateLine).toBe("Cancelled.");
    expect(cancelled.unpaidNote).toBeNull();
    const ran = toCardProps({ ...g, status: "drawn" }, now, zone, me);
    expect(ran.owe).toBeNull();
    expect(ran.stateLine).toBe("Unpaid.");
    expect(ran.unpaidNote).toBe("Line 5 is not marked paid. Ask Jim about it.");
    expect(toCardProps({ ...g, status: "drawing" }, now, zone, me).unpaidNote).toBe("Line 5 is not marked paid. Ask Jim about it.");
    expect(toCardProps({ ...g, status: "drawn", unsent: [] }, now, zone, me).unpaidNote).toBeNull();
  });
  it("says which bonus lines a give-back would take", () => {
    const onlyUnsent = { ...g, lines: [{ number: 5, state: "taken" as const, bonus: false }, { number: 11, state: "paid" as const, bonus: true }], sent: [], paid: [11] };
    expect(toCardProps(onlyUnsent, now, zone, me).owe?.bonusLost).toEqual([11]);
  });
});
