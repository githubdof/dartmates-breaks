import { describe, it, expect } from "vitest";
import type { GridCell } from "@/domain/breaks/grid";
import { MOTION } from "@/lib/motion";
import {
  boardMoments, countMoment, drainCells, ghostsFrom, heldLegendFlight, landedClaim, landingTimes, longestMoment, MOMENT_CLEAR_MS, momentAnnouncements, momentOrder,
  claimShow, paidShow, paySheetDelay, SNIPED_CAP, stepMoments, type BoardSnap, type MomentState,
} from "./board-moments";
import type { CellMoment } from "./cell-moments";
import { momentAttrs } from "./moment-attrs";

const BLUE_KITE = { colour: "blue", shape: "kite" } as const;
const LIME = { colour: "lime", shape: "standard" } as const;
const cell = (number: number, o: Partial<GridCell> = {}): GridCell => ({ number, state: "open", mine: false, overdue: false, bonus: false, holder: null, flight: null, ...o });
const board = (n: number, f: (c: GridCell) => Partial<GridCell> = () => ({})) => Array.from({ length: n }, (_, i) => { const c = cell(i + 1); return { ...c, ...f(c) }; });
const snap = (cells: readonly GridCell[], o: Partial<BoardSnap> = {}): BoardSnap => ({ cells, view: "member", struck: [], selected: [], ...o });
const fresh = (s: BoardSnap): MomentState => { const none = new Map<number, CellMoment>(); return { snap: s, moments: none, from: new Map(), landed: [], played: none, held: null, staged: false }; };
const moving = (m: ReadonlyMap<number, CellMoment>) => [...m].filter(([, x]) => x !== "still").sort(([a], [b]) => a - b);

describe("boardMoments: cellMoments over the server's cells", () => {
  it("wraps GridCell[] with cellViews, so the first claim as a stranger drops exactly the claimed cells (Review Focus 2)", () => {
    const others = new Set([2, 5, 8]);
    const prev = board(10, (c) => (others.has(c.number) ? { state: "taken" } : {}));
    const next = board(10, (c) => (c.number === 3 || c.number === 7 ? { state: "taken", mine: true, holder: "me", flight: BLUE_KITE } : others.has(c.number) ? { state: "taken", holder: "liz", flight: LIME } : {}));
    expect(moving(boardMoments(snap(prev, { view: "kit" }), snap(next), [3, 7]))).toEqual([[3, "drop"], [7, "drop"]]);
  });
  it("keeps the old cell only for the moments that draw it", () => {
    const prev = board(4, () => ({ state: "taken", holder: "liz" }));
    const moments = new Map<number, CellMoment>([[1, "paid"], [2, "others-in"], [3, "release"], [4, "still"]]);
    expect([...ghostsFrom(prev, moments).keys()]).toEqual([1, 3]);
    expect(momentAttrs("drop", 2)).toEqual({ moment: "drop", style: { "--i": 2 }, glint: true, ghost: false });
    expect(momentAttrs("still")).toEqual({ moment: undefined, style: {}, glint: false, ghost: false });
    expect(momentAttrs(undefined).moment).toBeUndefined();
  });
  it("staggers each kind in line order, from 0", () => {
    const order = momentOrder(new Map<number, CellMoment>([[9, "others-in"], [2, "others-in"], [4, "drop"], [7, "still"], [5, "others-in"]]));
    expect(Object.fromEntries(order)).toEqual({ 2: 0, 4: 0, 5: 1, 9: 2 });
    expect(momentOrder(undefined).size).toBe(0);
    // The island counts the drops to time the per-landing count.
    expect(countMoment(new Map<number, CellMoment>([[1, "drop"], [2, "drop"], [3, "still"], [4, "others-in"]]), "drop")).toBe(2);
  });
});

describe("the pending claim: the drop never depends on render order (recorded ruling 34)", () => {
  const before = snap(board(6), { view: "kit" });
  const after = snap(board(6, (c) => (c.number === 2 || c.number === 4 ? { state: "taken", mine: true, holder: "me", flight: BLUE_KITE } : {})));
  it("lands the cells that turn the viewer's, limited to the claim's numbers when they are known", () => {
    expect(landedClaim(before.cells, after.cells, { numbers: [2, 4] })).toEqual([2, 4]);
    expect(landedClaim(before.cells, after.cells, { numbers: [2] })).toEqual([2]);
    expect(landedClaim(before.cells, after.cells, { numbers: null })).toEqual([2, 4]); // a random claim: numbers unknown in advance
    expect(landedClaim(before.cells, after.cells, null)).toEqual([]);
  });
  it("props first: the refreshed board lands while the claim is pending; the answer that follows re-renders nothing new", () => {
    const s1 = stepMoments(fresh(before), after, { numbers: null });
    expect(moving(s1.moments)).toEqual([[2, "drop"], [4, "drop"]]);
    expect(s1.landed).toEqual([2, 4]);
    // The island clears the claim once its lines landed; the same props rendered again change nothing.
    expect(stepMoments(s1, after, null)).toBe(s1);
  });
  it("answer first: the claim is still pending when the refreshed board lands", () => {
    const s0 = stepMoments(fresh(before), before, { numbers: [2, 4] }); // the answer re-renders the old props
    expect(s0.moments.size).toBe(0);
    const s1 = stepMoments(s0, after, { numbers: [2, 4] });
    expect(moving(s1.moments)).toEqual([[2, "drop"], [4, "drop"]]);
  });
  it("a re-render that moves nothing (the answer's new strike array, an unchanged refresh) never cuts the drop in play", () => {
    const s1 = stepMoments(fresh(before), after, { numbers: [2, 4] });
    const struckOnly = stepMoments(s1, { ...after, struck: [] }, null); // finish() sets a fresh struck array
    expect(struckOnly.moments).toBe(s1.moments);
    const sameCells = stepMoments(s1, { ...after, cells: after.cells.map((c) => ({ ...c })) }, null); // router.refresh, no change
    expect(sameCells.moments).toBe(s1.moments);
    // A cell that did change, in a way that plays nothing, snaps to its final state; the rest play on.
    const overdue = stepMoments(s1, { ...after, cells: after.cells.map((c) => (c.number === 4 ? { ...c, overdue: true } : c)) }, null);
    expect(moving(overdue.moments)).toEqual([[2, "drop"]]);
    // A change that does move replaces the map, as before.
    const released = stepMoments(s1, { ...after, cells: after.cells.map((c) => (c.number === 4 ? cell(4) : c)) }, null);
    expect(moving(released.moments)).toEqual([[4, "release"]]);
  });
  it("an unchanged refresh with nothing in play builds no map (so the hook arms no timer)", () => {
    const s0 = fresh(before);
    const s1 = stepMoments(s0, { ...before, cells: before.cells.map((c) => ({ ...c })) }, null);
    expect(s1.moments).toBe(s0.moments);
    expect(s1.played).toBe(s0.played);
    expect(s1.snap.cells).not.toBe(before.cells); // the new snap is kept for the next diff
  });
  it("`played` is the map the moving diff produced: the guard keeps it, so the landing count never restarts", () => {
    const s1 = stepMoments(fresh(before), after, { numbers: [2, 4] });
    expect(s1.played).toBe(s1.moments);
    const overdue = stepMoments(s1, { ...after, cells: after.cells.map((c) => (c.number === 6 ? { ...c, overdue: true } : c)) }, null);
    expect(overdue.moments).not.toBe(s1.moments); // cell 6 snapped to still in a new map
    expect(overdue.played).toBe(s1.played);
    const released = stepMoments(s1, { ...after, cells: after.cells.map((c) => (c.number === 4 ? cell(4) : c)) }, null);
    expect(released.played).toBe(released.moments); // a moving diff starts a new run
  });
  it("with no claim pending, cells that turn the viewer's play nothing", () => {
    expect(moving(stepMoments(fresh(before), after, null).moments)).toEqual([]);
  });
});

describe("the claim's timing (Enamel §4, §6.2)", () => {
  it("sets chosen cells at 180 + 50 × i ms, at most 5: the flight replaces the 160 ms drop", () => {
    expect(landingTimes(3)).toEqual([180, 230, 280]);
    expect(landingTimes(9)).toEqual([180, 230, 280, 330, 380]);
    expect(landingTimes(0)).toEqual([]);
  });
  it("sets a random claim's cells at equal times: no stagger (K4)", () => {
    expect(landingTimes(3, false)).toEqual([0, 0, 0]);
    expect(landingTimes(9, false)).toEqual([0, 0, 0, 0, 0]);
  });
  it("opens the pay sheet at the last landing or at 400 ms; after the set for a random claim; at once under reduced motion", () => {
    expect(paySheetDelay(1, false)).toBe(180);
    expect(paySheetDelay(5, false)).toBe(380);
    expect(paySheetDelay(12, false)).toBe(380);
    expect(paySheetDelay(3, false, false)).toBe(MOTION.squash + MOTION.settle);
    expect(paySheetDelay(0, false)).toBe(0); expect(paySheetDelay(0, false, false)).toBe(0);
    expect(paySheetDelay(4, true)).toBe(0); expect(paySheetDelay(4, true, false)).toBe(0);
    for (let n = 0; n < 60; n++) for (const s of [true, false]) expect(paySheetDelay(n, false, s)).toBeLessThanOrEqual(400);
  });
  it("clears data-moment only after the longest moment has finished", () => {
    expect(longestMoment()).toBe(4 * MOTION.staggerOwn + MOTION.fly + MOTION.glint); // 600: the fifth glint
    expect(MOMENT_CLEAR_MS).toBeGreaterThanOrEqual(longestMoment());
  });
});

describe("the claim's show (Enamel §9 rows 7 and 11)", () => {
  it("one flight for one line or five: the same dart, whoosh and thud, to the lowest-numbered cell (P5)", () => {
    const one = claimShow([7], true, false), five = claimShow([20, 3, 9, 7, 12], true, false);
    expect(one).toEqual({ flights: 1, dartTo: 7, whoosh: true, thuds: 1, landings: [180] });
    expect(five).toEqual({ flights: 1, dartTo: 3, whoosh: true, thuds: 1, landings: [180, 230, 280, 330, 380] });
    expect([one?.flights, one?.whoosh, one?.thuds]).toEqual([five?.flights, five?.whoosh, five?.thuds]);
  });
  it("a random claim starts no flight and no whoosh, sets its cells together and plays one thud (K4)", () => {
    expect(claimShow([3, 7, 9], false, false)).toEqual({ flights: 0, dartTo: null, whoosh: false, thuds: 1, landings: [0, 0, 0] });
    expect(claimShow([4], false, false)).toEqual({ flights: 0, dartTo: null, whoosh: false, thuds: 1, landings: [0] });
  });
  it("under reduced motion nothing travels and one thud still plays", () => {
    expect(claimShow([3, 7], true, true)).toEqual({ flights: 0, dartTo: null, whoosh: false, thuds: 1, landings: [0, 0] });
  });
  it("is nothing when nothing landed", () => expect(claimShow([], true, false)).toBeNull());
  it("a run is staged only when the pending claim named its numbers", () => {
    const before = snap(board(6), { view: "kit" });
    const after = snap(board(6, (c) => (c.number === 2 || c.number === 4 ? { state: "taken", mine: true, holder: "me", flight: BLUE_KITE } : {})));
    expect(stepMoments(fresh(before), after, { numbers: [2, 4] }).staged).toBe(true);
    expect(stepMoments(fresh(before), after, { numbers: null }).staged).toBe(false);
    expect(stepMoments(fresh(before), after, null).staged).toBe(false);
    const run = stepMoments(fresh(before), after, { numbers: [2, 4] });
    expect(stepMoments(run, snap(after.cells, { struck: [9] }), null).staged).toBe(true); // a diff that moves nothing keeps the run
  });
  it("a later run by someone else is not staged, and neither is the still board after a view switch", () => {
    const before = snap(board(6), { view: "kit" });
    const after = snap(board(6, (c) => (c.number === 2 ? { state: "taken", mine: true, holder: "me", flight: BLUE_KITE } : {})));
    const run = stepMoments(fresh(before), after, { numbers: [2] });
    const others = snap(after.cells.map((c) => (c.number === 5 ? { ...c, state: "taken" as const, holder: "liz", flight: LIME } : c)));
    expect(stepMoments(run, others, null).staged).toBe(false);
    expect(stepMoments(run, snap(after.cells, { view: "kit" }), null).staged).toBe(false);
  });
});

describe("momentAnnouncements (§7, Announced)", () => {
  it("tells the buyer about their own lines only, and everyone about lines open again", () => {
    const prev = [
      cell(4, { state: "sent", mine: true }), cell(11, { state: "sent", mine: true }), cell(12, { state: "paid", mine: true }),
      cell(20, { state: "taken", mine: true }), cell(30, { state: "taken" }), cell(31, { state: "paid" }), cell(40, { state: "taken" }),
    ];
    const next = [
      cell(4, { state: "paid", mine: true }), cell(11, { state: "paid", mine: true }), cell(12, { state: "sent", mine: true }),
      cell(20), cell(30), cell(31), cell(40, { state: "paid" }),
    ];
    expect(momentAnnouncements(prev, next, "Jim", [])).toBe(
      "Jim ticked you paid: lines 4 and 11. Jim marked line 12 not paid yet. Jim released line 20. Lines 30 and 31 are open again.",
    );
  });
  it("says a give-back as the buyer's own act, and says nothing when nothing moved", () => {
    const prev = [cell(4, { state: "taken", mine: true }), cell(11, { state: "taken", mine: true })];
    expect(momentAnnouncements(prev, [cell(4), cell(11)], "Jim", [4, 11])).toBe("You gave back lines 4 and 11.");
    expect(momentAnnouncements(prev, [cell(4), cell(11, { state: "taken", mine: true })], "Jim", [4])).toBe("You gave back line 4.");
    expect(momentAnnouncements(prev, prev, "Jim", [])).toBe("");
    expect(momentAnnouncements([cell(7, { state: "taken" })], [cell(7)], "Jim", [])).toBe("Line 7 is open again.");
  });
});

describe("boardMoments: what cellMoments cannot see", () => {
  const LIZ = { holder: "liz", flight: LIME } as const;
  it("strikes a selected line someone else took, at most 8 at once, and never a line struck before", () => {
    const m = boardMoments(snap(board(20), { selected: [3, 5] }), snap(board(20, (c) => (c.number === 5 ? { state: "taken", ...LIZ } : {}))), []);
    expect(m.get(5)).toBe("sniped");
    expect(m.get(3)).toBe("still");
    // A line struck before (already taken last render) never strikes again when it moves on.
    const was = board(20, (c) => (c.number === 5 ? { state: "taken", ...LIZ } : {}));
    const sent = board(20, (c) => (c.number === 5 ? { state: "sent", ...LIZ } : {}));
    expect(boardMoments(snap(was, { struck: [5] }), snap(sent, { struck: [5] }), []).get(5)).toBe("still");
    const ten = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const many = boardMoments(snap(board(20), { selected: [...ten] }), snap(board(20, (c) => (ten.has(c.number) ? { state: "taken", ...LIZ } : {}))), []);
    expect(SNIPED_CAP).toBe(8);
    expect(countMoment(many, "sniped")).toBe(8);
    expect(many.get(9)).toBe("still"); // past the cap the strike shows at once (Cell draws `struck` itself)
  });
  it("a line nobody selected is the crowd arriving, not a strike", () => {
    const m = boardMoments(snap(board(8)), snap(board(8, (c) => (c.number === 5 ? { state: "taken", ...LIZ } : {}))), []);
    expect(m.get(5)).toBe("others-in");
  });
  it("strikes a line the claim's answer named taken (the selection already cleared)", () => {
    const m = boardMoments(snap(board(8), { struck: [5] }), snap(board(8, (c) => (c.number === 5 ? { state: "taken", ...LIZ } : {})), { struck: [5] }), []);
    expect(m.get(5)).toBe("sniped");
  });
  it("drains the viewer's own lines when their last line goes and the board turns to the kit view (§6)", () => {
    const before = board(8, (c) => (c.number <= 2 ? { state: "taken", mine: true, holder: "me", flight: BLUE_KITE } : c.number === 5 ? { state: "paid", holder: "liz", flight: { colour: "yellow", shape: "pear" } } : {}));
    const after = board(8, (c) => (c.number === 5 ? { state: "paid" } : {}));
    const m = boardMoments(snap(before), snap(after, { view: "kit" }), []);
    expect(m.get(1)).toBe("release");
    expect(m.get(2)).toBe("release");
    expect(m.get(5) ?? "still").toBe("still"); // a flight face turning into a kit face is a view change: still
  });
  it("holds the member view while those lines drain: the released cells open, every other cell as it was (§7 Release)", () => {
    const before = board(4, (c) => (c.number <= 2 ? { state: "taken", mine: true, holder: "me", flight: BLUE_KITE } : c.number === 3 ? { state: "paid", holder: "liz", flight: { colour: "yellow", shape: "pear" } } : {}));
    const after = board(4, (c) => (c.number === 3 ? { state: "paid" } : {}));
    expect(drainCells(before, after).map((c) => [c.number, c.state, c.mine, c.flight])).toEqual([
      [1, "open", false, null], [2, "open", false, null], [3, "paid", false, { colour: "yellow", shape: "pear" }], [4, "open", false, null],
    ]);
  });
  it("plays no release across a line-count change (a bonus line added)", () => {
    const before = board(8, (c) => (c.number === 1 ? { state: "taken", mine: true, flight: BLUE_KITE } : {}));
    const after = [...board(8), cell(9, { bonus: true })];
    expect(countMoment(boardMoments(snap(before), snap(after, { view: "kit" }), []), "release")).toBe(0);
  });
});

describe("the strike plays in the same diff as the drop, whichever renders first (recorded ruling 34)", () => {
  const before = board(8);
  const after = board(8, (c) => (c.number === 2 || c.number === 4 ? { state: "taken", mine: true, holder: "me", flight: BLUE_KITE } : c.number === 7 ? { state: "taken", holder: "liz", flight: LIME } : {}));
  const claim = { numbers: [2, 4, 7] };
  it("props first: the selection is still on screen; the answer's strike array that follows never cuts the drop", () => {
    const s1 = stepMoments(fresh(snap(before, { selected: [2, 4, 7] })), snap(after, { selected: [2, 4, 7] }), claim);
    expect(moving(s1.moments)).toEqual([[2, "drop"], [4, "drop"], [7, "sniped"]]);
    const s2 = stepMoments(s1, snap(after, { struck: [7] }), null); // finish(): selection cleared, 7 struck
    expect(s2.moments).toBe(s1.moments);
  });
  it("answer first: the answer strikes 7 and clears the selection; the refreshed board drops 2 and 4 and strikes 7", () => {
    const s0 = stepMoments(fresh(snap(before, { selected: [2, 4, 7] })), snap(before, { struck: [7] }), claim);
    expect(moving(s0.moments)).toEqual([]);
    const s1 = stepMoments(s0, snap(after, { struck: [7] }), claim);
    expect(moving(s1.moments)).toEqual([[2, "drop"], [4, "drop"], [7, "sniped"]]);
  });
  it("the first claim as a stranger (kit to member) strikes the sniped line too: it is the viewer's own selection", () => {
    const s1 = stepMoments(fresh(snap(before, { view: "kit", selected: [2, 4, 7] })), snap(after, { selected: [2, 4, 7] }), claim);
    expect(moving(s1.moments)).toEqual([[2, "drop"], [4, "drop"], [7, "sniped"]]);
  });
});

describe("stepMoments holds the member view while the viewer's own last lines drain (§7 Release)", () => {
  it("returns the held board for a member to kit switch with own releases, and none otherwise", () => {
    const before = snap(board(4, (c) => (c.number === 1 ? { state: "taken", mine: true, holder: "me", flight: BLUE_KITE } : {})));
    const after = snap(board(4), { view: "kit" });
    const s = stepMoments(fresh(before), after, null);
    expect(s.moments.get(1)).toBe("release");
    expect(s.held?.view).toBe("member");
    expect(s.held?.cells.map((c) => c.state)).toEqual(["open", "open", "open", "open"]);
    expect(stepMoments(fresh(before), snap(board(4)), null).held).toBeNull();
  });
  it("a refresh that moves nothing keeps the held board; a later moving change ends it", () => {
    const before = snap(board(4, (c) => (c.number === 1 ? { state: "taken", mine: true, holder: "me", flight: BLUE_KITE } : {})));
    const after = snap(board(4), { view: "kit" });
    const s1 = stepMoments(fresh(before), after, null);
    expect(stepMoments(s1, { ...after, cells: after.cells.map((c) => ({ ...c })) }, null).held).toBe(s1.held);
    const crowd = snap(board(4, (c) => (c.number === 3 ? { state: "taken" } : {})), { view: "kit" });
    expect(stepMoments(s1, crowd, null).held).toBeNull();
  });
});

describe("fix round 1: own lines first, and releases past the cap", () => {
  it("under MAX_MOVING the viewer's own strike takes its slot before a stranger's fade (cellMoments' own-first order)", () => {
    const next = board(12, (c) => (c.number <= 9 ? { state: "taken", holder: "liz", flight: LIME } : {}));
    const m = boardMoments(snap(board(12), { selected: [9] }), snap(next, { struck: [9] }), []);
    expect(m.get(9)).toBe("sniped");
    expect(countMoment(m, "others-in")).toBe(7);
    expect(m.get(8)).toBe("still"); // the last stranger's fade in line order gives up its slot
  });
  it("the held board opens every line the viewer lost, even past the release cap: past a cap is the final state at once", () => {
    const before = board(12, (c) => (c.number <= 10 ? { state: "taken", mine: true, holder: "me", flight: BLUE_KITE } : {}));
    const after = board(12);
    const s = stepMoments(fresh(snap(before)), snap(after, { view: "kit" }), null);
    expect(countMoment(s.moments, "release")).toBe(8);
    expect(s.held?.cells.filter((c) => c.state !== "open")).toEqual([]);
    expect(Object.keys(s.held ?? {}).sort()).toEqual(["cells", "view"]); // nothing else rides on the held board
  });
  it("the legend keeps the viewer's flight while the held board drains (the ghosts carry it)", () => {
    const before = board(4, (c) => (c.number === 2 ? { state: "taken", mine: true, holder: "me", flight: BLUE_KITE } : {}));
    const s = stepMoments(fresh(snap(before)), snap(board(4), { view: "kit" }), null);
    expect(heldLegendFlight(s.from)).toEqual(BLUE_KITE);
    expect(heldLegendFlight(new Map())).toBeNull();
  });
});

describe("lines ticked paid (Enamel §6.2, §9 row 11)", () => {
  const mine = (ns: number[]) => board(12, (c) => (ns.includes(c.number) ? { state: "paid", mine: true, holder: "me", flight: BLUE_KITE } : c.number === 11 ? { state: "paid", holder: "liz", flight: LIME } : {}));
  const paid = (ns: number[]) => new Map<number, CellMoment>(ns.map((n) => [n, "paid"]));
  it("one mark for one line or five: one mark, one pop, one ting, to the lowest-numbered line (P5)", () => {
    expect(paidShow(paid([7]), mine([7]))).toEqual({ marks: 1, pops: 1, tings: 1, markTo: 7 });
    expect(paidShow(paid([9, 3, 7, 12, 5]), mine([3, 5, 7, 9, 12]))).toEqual({ marks: 1, pops: 1, tings: 1, markTo: 3 });
  });
  it("is nothing for other people's lines, for a paid line that did not move, and for any other moment", () => {
    expect(paidShow(paid([11]), mine([7]))).toBeNull();
    expect(paidShow(new Map([[7, "still"]]), mine([7]))).toBeNull();
    expect(paidShow(new Map<number, CellMoment>([[7, "paid-undo"], [3, "sent"]]), mine([3, 7]))).toBeNull();
  });
  it("goes to the viewer's own lowest line even when a stranger's lower line is ticked in the same refresh", () => {
    const cells = board(12, (c) => (c.number === 2 ? { state: "paid", holder: "liz", flight: LIME } : c.number === 6 || c.number === 9 ? { state: "paid", mine: true, holder: "me", flight: BLUE_KITE } : {}));
    expect(paidShow(paid([2, 6, 9]), cells)).toEqual({ marks: 1, pops: 1, tings: 1, markTo: 6 });
  });
});
