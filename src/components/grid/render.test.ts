import { describe, it, expect } from "vitest";
import { createElement, type ComponentProps, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { GridCell } from "@/domain/breaks/grid";
import type { LedgerRowView } from "@/components/ledger/ledger-view";
import { LedgerRow } from "@/components/ledger/ledger-row";
import { LedgerSheet } from "@/components/ledger/ledger-sheet";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { DEFAULT_KIT, FLIGHT_COLOURS, FLIGHT_SHAPES, TOKENS, type Flight, type FlightColour, type FlightShape, type Kit } from "@/domain/flights";
import { Cell } from "./cell";
import { cellMetrics } from "./cell-metrics";
import { PaperCell } from "./paper-cell";
import { FlightSprite } from "./flight-sprite";
import { Grid } from "./grid";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { BoardLegend } from "@/components/board-legend";
import { GridPreview } from "./grid-preview";
import { LAMP_POSITION, lampLayer } from "./lamp";
import { Crest } from "@/components/crest";
import { boardGeometry, columnsFor, GRID_COLS } from "./layout";
import { AppHeader } from "@/components/shell/app-header";
import { SoundButton } from "@/components/shell/sound-button";
import { Footer } from "@/components/shell/footer";
import FeelSheet from "@/components/shell/feel-sheet";
import { Sheet } from "@/components/sheet";
import { Toast } from "@/components/toast";
import { Reveal } from "@/app/b/[id]/result/reveal";

const noop = () => {};
const html = (el: ReactElement) => renderToStaticMarkup(el);
type C = GridCell & { place?: 1 | 2 | 3 | null };
const cell = (number: number, o: Partial<C> = {}): C => ({ number, state: "open", mine: false, overdue: false, bonus: false, holder: null, flight: null, ...o });

describe("PaperCell: paper surfaces keep the first design (ledger, pay sheet; Mosaic §1.1)", () => {
  it("open: a card face, a toggle", () => {
    const h = html(createElement(PaperCell, { cell: cell(1), onPress: noop }));
    expect(h).toContain('aria-label="Line 1, open"');
    expect(h).toContain('aria-pressed="false"');
    expect(h).toContain("bg-card");
  });
  it("taken: the hatch; sent keeps its word and its dashed edge on paper", () => {
    expect(html(createElement(PaperCell, { cell: cell(2, { state: "taken" }), disabled: true, onPress: noop }))).toContain("bg-hatch");
    const sent = html(createElement(PaperCell, { cell: cell(3, { state: "sent" }), disabled: true, onPress: noop }));
    expect(sent).toContain('aria-label="Line 3, sent"');
    expect(sent).toContain("border-dashed");
  });
  it("paid: the ink face and a white number; no flight, no glyph", () => {
    const h = html(createElement(PaperCell, { cell: cell(4, { state: "paid", flight: { colour: "plum", shape: "kite" } }), disabled: true, onPress: noop }));
    expect(h).toContain("bg-ink");
    expect(h).toContain("text-card");
    expect(h).not.toContain("flight");
  });
});

const plum: Flight = { colour: "plum", shape: "kite" };
const yellow: Flight = { colour: "yellow", shape: "pear" };
const petrol: Flight = { colour: "petrol", shape: "standard" };
const at = (px: number, c: C, o: Partial<ComponentProps<typeof Cell>> = {}) =>
  html(createElement(Cell, { cell: c, px, onPress: noop, disabled: c.state !== "open", ...o }));
const sizeVars = (px: number, o: { mine?: boolean; place?: 1 | 2 | 3 | null } = {}) => {
  const m = cellMetrics(px, { mine: o.mine ?? false, place: o.place ?? null });
  return `--g:${m.glyph}px;--gi:${m.inset}px;--disc:${m.disc}px;--ns:${m.num}px`;
};

describe("cellMetrics: the §5 glyph and won-cell size rules", () => {
  it("sizes glyphs by cell size; yours is larger only from 48 px", () => {
    expect(cellMetrics(44, { mine: false, place: null })).toEqual({ glyph: 14, inset: 2, disc: 0, num: 18 });
    expect(cellMetrics(44.75, { mine: true, place: null })).toEqual({ glyph: 14, inset: 2, disc: 0, num: 18 });
    expect(cellMetrics(48, { mine: false, place: null })).toEqual({ glyph: 14, inset: 3, disc: 0, num: 18 });
    expect(cellMetrics(52, { mine: true, place: null })).toEqual({ glyph: 16, inset: 3, disc: 0, num: 18 });
    expect(cellMetrics(56, { mine: true, place: null })).toEqual({ glyph: 20, inset: 3, disc: 0, num: 18 });
    expect(cellMetrics(68, { mine: false, place: null })).toEqual({ glyph: 20, inset: 3, disc: 0, num: 18 });
  });
  it("won: a 26 px disc, a 10 px glyph and a 14 px top-spot number under 56 px; 30 px discs above", () => {
    expect(cellMetrics(44.75, { mine: false, place: 1 })).toEqual({ glyph: 10, inset: 2, disc: 26, num: 14 });
    expect(cellMetrics(44.75, { mine: false, place: 2 })).toEqual({ glyph: 10, inset: 2, disc: 26, num: 16 });
    expect(cellMetrics(55, { mine: true, place: 3 })).toEqual({ glyph: 10, inset: 2, disc: 26, num: 16 });
    expect(cellMetrics(56, { mine: false, place: 1 })).toEqual({ glyph: 14, inset: 3, disc: 30, num: 18 });
    expect(cellMetrics(67, { mine: false, place: 2 })).toEqual({ glyph: 14, inset: 3, disc: 30, num: 18 });
    expect(cellMetrics(68, { mine: false, place: 1 })).toEqual({ glyph: 20, inset: 3, disc: 30, num: 18 });
  });
});

describe("FlightSprite: the one drawn dart, and no flight shape (Enamel §4a)", () => {
  it("holds a single #dart symbol whose flight takes the current colour", () => {
    const h = html(createElement(FlightSprite));
    expect(h).toContain('aria-hidden="true"');
    expect(h.match(/<symbol id="dart"/g)).toHaveLength(1); // the sprite also holds the three sound and vibration icons (Enamel phase 2)
    expect(h).toContain('id="dart"');
    expect(h).toContain('fill="currentColor"');
    expect(h).not.toContain('id="flight-');
    for (const s of Object.keys(FLIGHT_SHAPES) as FlightShape[]) expect(h).not.toContain(FLIGHT_SHAPES[s].path);
  });
});

const css = readFileSync(fileURLToPath(new URL("../../app/globals.css", import.meta.url)), "utf8");
const rule = (selector: string) => {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThan(-1);
  return css.slice(start, css.indexOf("}", start) + 1);
};

for (const px of [44, 56, 68] as const) {
  describe(`Cell at ${px} px: every §5 state, shape first`, () => {
    it("open: cream, a toggle, no tag", () => {
      const h = at(px, cell(1));
      expect(h).toContain('aria-label="Line 1, open"');
      expect(h).toContain('aria-pressed="false"');
      expect(h).toContain('data-state="open"');
      expect(h).toContain('data-face="cream"');
      expect(h).toContain('data-ink="ink"');
      expect(h).toContain(sizeVars(px));
      expect(h).not.toContain("bc-hatch");
      expect(h).not.toContain('data-mark="tag"');
      expect(h).not.toContain("data-flight");
    });
    it("selected: pressed, the four corner brackets, no check glyph", () => {
      const h = at(px, cell(1), { selected: true });
      expect(h).toContain('aria-pressed="true"');
      expect(h).toContain('data-selected="true"');
      expect(h).toContain('data-mark="brackets"');
      expect(h).toContain("bc-brackets");
      expect(h.match(/<i><\/i>/g)).toHaveLength(4);
      expect(h).not.toContain("✓");
    });
    it("sniped: as claimed by others, with the ink strike; named just taken", () => {
      const h = at(px, cell(7, { state: "taken", flight: plum, holder: "mike" }), { struck: true });
      expect(h).toContain('aria-label="Line 7, just taken"');
      expect(h).toContain('data-struck="true"');
      expect(h).toContain('data-mark="strike"');
      expect(h).toContain("bc-strike");
      expect(h).toContain("bc-hatch");
      expect(h).toContain('data-tag="chip"');
      expect(h).toContain('data-initials="MI"');
      expect(h).not.toContain("mike");
    });
    it("claimed, others (sent folds into taken): hatch, chip, the holder's tag in their colour with an ink keyline", () => {
      const h = at(px, cell(2, { state: "sent", flight: plum, holder: "mike" }));
      expect(h).toContain('aria-label="Line 2, taken"');
      expect(h).toContain('aria-disabled="true"');
      expect(h).not.toContain("aria-pressed");
      expect(h).toContain("bc-hatch");
      expect(h).toContain('data-face="hatch"');
      expect(h).toContain("bc-chip");
      expect(h).toContain('data-mark="tag" data-tag="chip"');
      expect(h).toContain('data-initials="MI"');
      expect(h).not.toContain("<svg");
      expect(h).toContain('data-flight="plum-kite"');
      expect(h).toContain(`--fc:${FLIGHT_COLOURS.plum.face}`);
      expect(h).not.toContain("bc-ring");
      expect(h).not.toContain("bc-sent");
      expect(h).not.toContain("mike");
    });
    it("yours, not sent: your tag, the yours ring ink outside (there is no outline tag: the ring says yours)", () => {
      const h = at(px, cell(3, { state: "taken", mine: true, flight: yellow }));
      expect(h).toContain('aria-label="Line 3, yours, taken"');
      expect(h).toContain('data-mine="true"');
      expect(h).toContain('data-tag="chip"');
      expect(h).toContain('data-ring="ink-out"');
      expect(h).toContain('data-mark="ring"');
      expect(h).toContain(sizeVars(px, { mine: true }));
      expect(h).not.toContain("bc-sent");
    });
    it("yours, sent: your tag, the ring and the sent mark", () => {
      const h = at(px, cell(3, { state: "sent", mine: true, flight: yellow }));
      expect(h).toContain('aria-label="Line 3, yours, sent"');
      expect(h).toContain('data-tag="chip"');
      expect(h).toContain("bc-ring");
      expect(h).toContain("bc-sent");
      expect(h).toContain('data-mark="sent"');
    });
    it("overdue (host view): the red inset edge and the ! in the tag's place, no tag drawn", () => {
      const h = at(px, cell(5, { state: "taken", overdue: true, flight: plum }));
      expect(h).toContain('aria-label="Line 5, taken, overdue"');
      expect(h).toContain("bc-overdue");
      expect(h).toContain('data-overdue="true"');
      expect(h).toContain('data-mark="overdue-edge"');
      expect(h).toContain('data-mark="overdue-glyph"');
      expect(h).toContain(">!<");
      expect(h).toContain("bc-chip");
      expect(h).not.toContain('data-mark="tag"');
    });
    it("paid: the holder's colour on the overlay, and the number ink switches per tier (Review Focus 3)", () => {
      for (const colour of Object.keys(FLIGHT_COLOURS) as FlightColour[]) {
        const f = FLIGHT_COLOURS[colour];
        const h = at(px, cell(4, { state: "paid", flight: { colour, shape: "slim" } }));
        expect(h).toContain('aria-label="Line 4, paid"');
        expect(h).toContain(`--face:${f.face};--num:${f.ink};--fc:${f.face}`);
        expect(f.ink).toBe(f.tier === "dark" ? TOKENS.boardCream : TOKENS.boardInk);
        expect(h).toContain('data-face="face"');
        expect(h).toContain(`data-ink="${f.tier === "dark" ? "cream" : "ink"}"`);
        expect(h).toContain('data-tag="letters"');
        expect(h).toContain("bc-face");
        expect(h).not.toContain("bc-hatch");
      }
    });
    it("yours, paid: the ring turns cream outside on a dark face, ink outside on a light one, and no tag is drawn (Enamel §4a ruling)", () => {
      const dark = at(px, cell(4, { state: "paid", mine: true, flight: petrol, holder: "bullseyebex" }));
      expect(dark).toContain('aria-label="Line 4, yours, paid"');
      expect(dark).toContain('data-ring="cream-out"');
      const light = at(px, cell(4, { state: "paid", mine: true, flight: yellow, holder: "bullseyebex" }));
      expect(light).toContain('data-ring="ink-out"');
      // The face is your colour and the ring says it is yours: no tag element, no initials, and no rule left to size one.
      for (const h of [dark, light]) { expect(h).not.toContain('data-mark="tag"'); expect(h).not.toContain("data-initials"); expect(h).toContain(`--fc:`); }
      expect(css).not.toMatch(/\[data-mine\][^{]*\.bc-tag\[data-tag="letters"\]/);
      // Yours and taken or sent keep the chip; yours and won keeps the won tag.
      expect(at(px, cell(4, { state: "sent", mine: true, flight: yellow, holder: "bullseyebex" }))).toContain('data-tag="chip" data-initials="BU"');
      expect(at(px, cell(4, { state: "paid", mine: true, place: 1, flight: yellow, holder: "bullseyebex" }))).toContain('data-tag="won" data-initials="BU"');
    });
    it("reserved for a mini: the double steel rule and the m, no hatch, no tag", () => {
      const h = at(px, cell(6, { state: "reserved" }));
      expect(h).toContain('aria-label="Line 6, reserved for a mini"');
      expect(h).toContain("bc-double");
      expect(h).toContain('data-face="reserved"');
      expect(h).toContain('data-ink="ink-2"');
      expect(h).toContain('data-mark="reserved-rule"');
      expect(h).toContain('data-mark="mini-label"');
      expect(h).toContain(">m<");
      expect(h).not.toContain("bc-hatch");
      expect(h).not.toContain('data-mark="tag"');
    });
    it("bonus: drawn as its state; the + is retired; a display-only cell is an image", () => {
      const h = html(createElement(Cell, { cell: cell(51, { state: "paid", bonus: true, flight: yellow }), px }));
      expect(h).toContain('role="img"');
      expect(h).toContain('data-cell="51"');
      expect(h).toContain('data-bonus="true"');
      expect(h).toContain('aria-label="Line 51, bonus, paid"');
      expect(h).not.toContain(">+<");
    });
    for (const [place, name] of [[1, "top spot"], [2, "2nd place"], [3, "3rd place"]] as const) {
      it(`won, ${name}: the black face, the cream bull with its ring, the holder's tag clear of it`, () => {
        const h = at(px, cell(23, { state: "paid", flight: plum, place }));
        expect(h).toContain(`aria-label="Line 23, ${name}"`);
        expect(h).toContain(`data-won="${place}"`);
        expect(h).toContain(`class="bc-bull" data-place="${place}"`);
        expect(h).toContain('data-face="won"');
        expect(h).toContain('data-mark="bull"');
        expect(h).toContain('data-tag="won"');
        expect(h).toContain(`--fc:${FLIGHT_COLOURS.plum.face}`);
        expect(h).toContain(sizeVars(px, { place }));
        expect(h).not.toContain("bc-hatch");
        expect(h).not.toMatch(/top spot<|place</); // no place word in the cell, only in its name
      });
    }
    it("won and yours: named by its place alone, with no yours ring (Mosaic §5, recorded ruling 19)", () => {
      const h = at(px, cell(23, { state: "paid", mine: true, flight: plum, place: 1 }));
      expect(h).toContain('aria-label="Line 23, top spot"');
      expect(h).toContain('data-won="1"');
      expect(h).not.toContain("bc-ring");
      expect(h).not.toContain("yours");
    });
    it("kit view: the hatch, the band and the kit face; no glyph and no tag, no data-flight and no --fc, whatever the data says", () => {
      // The fixtures carry a holder and a flight by mistake: the kit view still draws neither (K7).
      const claimed = at(px, cell(2, { state: "taken", flight: plum, holder: "mike" }), { view: "kit" });
      expect(claimed).toContain('aria-label="Line 2, taken"');
      expect(claimed).toContain("bc-band");
      expect(claimed).toContain('data-mark="band"');
      expect(claimed).toContain("bc-hatch");
      const paid = at(px, cell(4, { state: "paid", flight: plum, holder: "mike" }), { view: "kit" });
      expect(paid).toContain("--face:var(--kit-dark);--num:var(--board-cream)");
      const won = at(px, cell(23, { state: "paid", flight: plum, holder: "mike", place: 1 }), { view: "kit" });
      expect(won).toContain("bc-bull");
      for (const h of [claimed, paid, won]) {
        expect(h).not.toContain('data-mark="tag"');
        expect(h).not.toContain("<svg");
        expect(h).not.toContain("data-flight");
        expect(h).not.toContain("--fc");
      }
    });
    it("tag: two parts give two initials, no handle gives a colour-only tag, and the handle itself is never in the markup", () => {
      expect(at(px, cell(2, { state: "taken", flight: plum, holder: "treble_tess" }))).toContain('data-tag="chip" data-initials="TT"></span>');
      expect(at(px, cell(2, { state: "taken", flight: plum, holder: null }))).toContain('data-tag="chip"></span>');
      expect(at(px, cell(2, { state: "taken", flight: plum, holder: "treble_tess" }))).not.toContain("treble_tess");
    });
    it("tag: the letters are CSS content, never the button's text, so a cell's visible text stays inside its name (WCAG 2.5.3)", () => {
      const h = at(px, cell(20, { state: "taken", flight: plum, holder: "treble_tess" }));
      expect(h.replace(/<[^>]*>/g, "")).toBe("20");
      expect(h).toContain('aria-label="Line 20, taken"');
      expect(rule(".bc-tag::before")).toContain("content: attr(data-initials);");
    });
  });
}

describe("Cell: the tag's limits and the Enamel finishes", () => {
  it("legend minis and thumbnails draw no tag (under 24 px, Enamel §4a)", () => {
    const c = cell(2, { state: "taken", flight: plum, holder: "mike" });
    for (const size of ["xs", "thumb"] as const) expect(html(createElement(Cell, { cell: c, size }))).not.toContain('data-mark="tag"');
  });
  it("recesses open cells and raises paid ones in CSS, on the board only (Enamel §5.5)", () => {
    expect(rule('.bc[data-state="open"]:not([data-size="thumb"]) .bc-in')).toContain("box-shadow: inset 0 1px 0 rgb(0 0 0 / .10);");
    expect(rule('.bc[data-state="paid"]:not([data-won], [data-size="thumb"]) .bc-face')).toContain("box-shadow: inset 0 1px 0 var(--edge-hi), inset 0 -2px 0 var(--edge-lo);");
    expect(css).not.toMatch(/\.bc-(glyph|knock|mark)\b/);
  });
});

describe("Cell sizing without px", () => {
  it("leaves the §5 sizes to the container queries: no inline size vars on a fluid board cell", () => {
    expect(html(createElement(Cell, { cell: cell(1), onPress: noop }))).not.toContain("--g:");
  });
});

describe("Grid: one group, one tab stop, disabled where the viewer cannot pick", () => {
  it("labels the group and keeps one roving tab stop", () => {
    const h = html(createElement(Grid, { cells: [cell(1), cell(2, { state: "taken" }), cell(3)], lineCount: 3, label: "Lines, 2 of 3 open", onPress: noop, focusNumber: 3 }));
    expect(h).toContain('role="group"');
    expect(h).toContain('aria-label="Lines, 2 of 3 open"');
    expect(h.match(/tabindex="0"/g)).toHaveLength(1);
    expect(h).toMatch(/data-cell="3"[^>]*tabindex="0"|tabindex="0"[^>]*data-cell="3"/);
  });
  it("disables unselected open cells at the limit, and every open cell when read-only", () => {
    const atLimit = html(createElement(Grid, { cells: [cell(1), cell(2)], lineCount: 2, label: "L", selected: new Set([1]), disabledOpen: true, onPress: noop }));
    expect(atLimit).toMatch(/aria-label="Line 2, open"[^>]*aria-disabled="true"/);
    expect(atLimit).not.toMatch(/aria-label="Line 1, open"[^>]*aria-disabled="true"/);
    const readOnly = html(createElement(Grid, { cells: [cell(1)], lineCount: 2, label: "L", readOnly: true, onPress: noop }));
    expect(readOnly).toMatch(/aria-label="Line 1, open"[^>]*aria-disabled="true"/);
  });
  it("puts bonus lines on their own labelled row", () => {
    const h = html(createElement(Grid, { cells: [cell(1), cell(2), cell(3, { state: "paid", bonus: true })], lineCount: 2, label: "L" }));
    expect(h).toContain("Bonus");
    expect(h.indexOf("Line 3, bonus, paid")).toBeGreaterThan(h.indexOf("Bonus"));
  });
});

describe("LedgerRow: state as a word, the late time in red, one Paid button with a full name", () => {
  const row = (o: Partial<LedgerRowView> & { ownerId: string }): LedgerRowView => ({
    handle: null, displayName: null, paymentName: null, numbers: [], unpaid: [], sent: [], overdue: [], paid: [], bonus: [], owedCents: 0, status: "paid", lateText: null, ...o,
  });
  const props = (r: LedgerRowView, o: Record<string, unknown> = {}) => ({
    row: r, actionable: true, recentlyPaid: false, pending: false, expanded: false, bonusUsed: 0, bonusMax: 1,
    onToggle: noop, onPaid: noop, onUndo: noop, onMarkLine: noop, onUnmarkLine: noop, onRelease: noop, onBonus: noop, ...o,
  });
  const alice = row({ ownerId: "a", handle: "alice", displayName: "Alice", paymentName: "Alice Smith", numbers: [2], unpaid: [2], overdue: [2], owedCents: 500, status: "overdue", lateText: "4 h late" });

  it("an overdue buyer", () => {
    const h = html(createElement(LedgerRow, props(alice)));
    expect(h).toContain('data-status="overdue"');
    expect(h).toContain(">Overdue<");
    expect(h).toContain("4 h late");
    expect(h).toContain("text-red");
    expect(h).toContain("pays as Alice Smith");
    expect(h).toContain('aria-label="Mark Alice paid, $5"');
  });
  it("just marked paid: Undo instead of Paid", () => {
    const h = html(createElement(LedgerRow, props(alice, { recentlyPaid: true })));
    expect(h).toContain('data-testid="ledger-undo"');
    expect(h).not.toContain('data-testid="ledger-paid"');
  });
  it("marks both Paid words with the raised mini cell, and changes nothing else in the row", () => {
    const paid = row({ ownerId: "b", handle: "bob", numbers: [7], paid: [7], status: "paid" });
    expect(html(createElement(LedgerRow, props(paid)))).toMatch(/<span class="paid-mark [^"]*text-green[^"]*">Paid<\/span>/);
    expect(html(createElement(LedgerRow, props(alice, { recentlyPaid: true })))).toMatch(/<span class="paid-mark [^"]*text-green[^"]*">Paid<\/span>/);
    expect(html(createElement(LedgerRow, props(alice)))).not.toContain("paid-mark");   // the black Paid action is a button, not the word
    expect(css).toMatch(/\.paid-mark::before \{[^}]*width: 16px; height: 16px;[^}]*background: var\(--ink\);[^}]*box-shadow: inset 0 1px 0 var\(--edge-hi\), 0 2px 0 var\(--pewter\);/);
    expect(css).not.toMatch(/\.paid-mark[^{]*\{[^}]*(animation|transition)/);
  });
  it("a paid buyer has no button, and nothing to do once the draw has started", () => {
    const paid = row({ ownerId: "b", handle: "bob", numbers: [7], paid: [7], status: "paid" });
    expect(html(createElement(LedgerRow, props(paid)))).not.toContain('data-testid="ledger-paid"');
    expect(html(createElement(LedgerRow, props(alice, { actionable: false })))).not.toContain('data-testid="ledger-paid"');
  });
  it("without onToggle the name is plain text and the row does not expand; a title names the break", () => {
    const h = html(createElement(LedgerRow, props(alice, { onToggle: undefined, title: "Chronos break" })));
    expect(h).not.toContain("aria-expanded");
    expect(h).toContain("Chronos break");
    expect(h).toContain("Alice");
    // No button wraps the name: every button's content is free of it (the Paid button names Alice only in its label).
    const buttons = [...h.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map((m) => m[1]);
    expect(buttons.some((b) => b.includes(">Alice<"))).toBe(false);
    expect(h).toContain('<span class="truncate font-semibold">Alice</span>');
    const toggled = html(createElement(LedgerRow, props(alice)));
    expect(toggled).toContain("aria-expanded");
    expect([...toggled.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].some((m) => m[1].includes(">Alice<"))).toBe(true);
  });
  it("the ledger's column header sits outside the Buyers list and is hidden from screen readers", () => {
    const router = { refresh: noop, push: noop, replace: noop, back: noop, forward: noop, prefetch: noop, bfcacheId: "" };
    const h = html(createElement(AppRouterContext.Provider, { value: router },
      createElement(LedgerSheet, { open: true, onClose: noop, breakId: "b", status: "open", rows: [alice], counts: { paid: 0, taken: 1, total: 4 }, bonus: { used: 0, max: 1 }, hostName: "@jim" })));
    const header = h.match(/<div([^>]*)><span>Buyer<\/span><span>Lines<\/span>/);
    expect(header).not.toBeNull();
    expect(header![1]).toContain('aria-hidden="true"');
    const listStart = h.indexOf('<ul aria-label="Buyers"');
    expect(listStart).toBeGreaterThan(h.indexOf(header![0]));
    expect(h.slice(listStart, h.indexOf("</ul>", listStart))).not.toContain("<span>Buyer</span>");
  });
});

const fifty = Array.from({ length: 50 }, (_, i) => cell(i + 1, i % 5 === 1 ? { state: "taken", flight: plum } : {}));
const plumLime: Kit = { dark: "plum", light: "lime" };

describe("Board (Mosaic §4, §5): the frame, the wire, the lamp, the kit", () => {
  it("draws the frame as one box-shadow stack into the gutter, never a border or padding", () => {
    expect(rule(".board-frame")).toContain(
      "box-shadow: 0 0 0 1px var(--board-steel), 0 0 0 7px var(--board-ring), 0 0 0 11px var(--kit-dark), 0 0 0 12px var(--kit-light);");
    expect(rule(".board-frame")).not.toMatch(/border|padding/);
    const h = html(createElement(Grid, { cells: fifty, lineCount: 50, label: "Lines, 40 to go", onPress: noop }));
    expect(h).toContain('data-testid="board-frame"');
    // No ancestor within 12 px of the grid may clip overflow, and the frame takes no layout space.
    const tags = [h.match(/<div role="group"[^>]*>/)![0], h.match(/<div data-grid-rows[^>]*>/)![0]];
    for (const t of tags) expect(t).not.toMatch(/overflow|\bp[xytblr]?-|border/);
  });
  it("wires cells in steel, leaves empty last-row slots in --board-wall-2, and pulls the rows 3.5 px into each gutter", () => {
    expect(rule(".board-frame, .board-wire")).toContain("gap: 1px; background: var(--board-wall-2); margin-inline: -3.5px;");
    expect(rule(".board-frame > .bc:not(:focus-visible), .board-wire > .bc:not(:focus-visible)")).toContain("box-shadow: 0 0 0 1px var(--board-steel);");
  });
  it("sets the kit on the board from palette keys", () => {
    const def = html(createElement(Grid, { cells: fifty, lineCount: 50, label: "L" }));
    expect(def).toContain(`--kit-dark:${FLIGHT_COLOURS[DEFAULT_KIT.dark].face};--kit-light:${FLIGHT_COLOURS[DEFAULT_KIT.light].face}`);
    const kit = html(createElement(Grid, { cells: fifty, lineCount: 50, label: "L", kit: plumLime }));
    expect(kit).toContain(`--kit-dark:${FLIGHT_COLOURS.plum.face};--kit-light:${FLIGHT_COLOURS.lime.face}`);
  });
  it("lamp: one gradient for every step, LAMP's alpha as the layer's opacity, an opacity-only transition, none without heat", () => {
    expect(([0, 1, 2, 3, 4] as const).map((s) => lampLayer(s).opacity)).toEqual([0.06, 0.095, 0.13, 0.165, 0.2]);
    const images = new Set(([0, 1, 2, 3, 4] as const).map((s) => lampLayer(s).backgroundImage));
    expect([...images]).toEqual(["radial-gradient(ellipse at center, rgba(255,232,200,1), transparent 70%)"]);
    expect(rule(".board-lamp")).toContain("transition: opacity var(--dur-lamp)");
    expect(rule(".board-lamp")).toContain(`inset: ${LAMP_POSITION};`); // 32 px above and below, 16 px each side
    const lit = html(createElement(Grid, { cells: fifty, lineCount: 50, label: "L", heat: 3 }));
    expect(lit).toMatch(/<span aria-hidden="true" data-testid="lamp" class="board-lamp" style="[^"]*opacity:0.165/);
    expect(html(createElement(Grid, { cells: fifty, lineCount: 50, label: "L" }))).not.toContain('data-testid="lamp"');
  });
  it("at 390 and 360: the 50-line board's classes give eight and seven columns (Review Focus 5)", () => {
    const h = html(createElement(Grid, { cells: fifty, lineCount: 50, label: "L", onPress: noop }));
    expect(h).toContain(GRID_COLS.l);
    expect(h.match(/<button/g)).toHaveLength(50);
    expect(columnsFor(50, boardGeometry(390, 50).column)).toBe(8);
    expect(columnsFor(50, boardGeometry(360, 50).column)).toBe(7);
  });
  it("kit view: no cell carries data-flight or --fc, even if a flight reached the data", () => {
    const h = html(createElement(Grid, { cells: fifty, lineCount: 50, label: "L", view: "kit", onPress: noop }));
    expect(h).toContain('data-view="kit"');
    expect(h).not.toContain("data-flight");
    expect(h).not.toContain("--fc");
    const member = html(createElement(Grid, { cells: fifty, lineCount: 50, label: "L", view: "member", onPress: noop }));
    expect(member.match(/data-flight="plum-kite"/g)).toHaveLength(10);
  });
  it("defaults to the kit view: a caller that forgets `view` draws no flight (defence in depth)", () => {
    const h = html(createElement(Grid, { cells: fifty, lineCount: 50, label: "L", onPress: noop }));
    expect(h).toContain('data-view="kit"');
    expect(h).not.toContain("data-flight");
    expect(h).not.toContain("--fc");
  });
  it("kit view (the anonymous and non-holder board): a paid cell draws in the kit's dark face with no glyph and no tag, never as an open cell", () => {
    const paid = [cell(1), cell(2, { state: "paid", flight: plum })];
    const kit = html(createElement(Grid, { cells: paid, lineCount: 2, label: "L", view: "kit" }));
    expect(kit).toContain("--face:var(--kit-dark)");
    expect(kit).not.toContain('data-mark="tag"');
    expect(kit).not.toContain("<svg");
    expect(kit).not.toContain("data-flight");
    expect(kit).not.toContain(FLIGHT_COLOURS.plum.face);
  });
  it("keeps the bonus row clear of the frame, wired but unframed", () => {
    const h = html(createElement(Grid, { cells: [cell(1), cell(2), cell(3, { state: "paid", bonus: true, flight: yellow })], lineCount: 2, label: "L" }));
    expect(h).toContain('class="mt-6 text-micro font-medium text-[var(--board-text-2)]">Bonus<');
    expect(h).toMatch(/class="board-wire relative mt-1 grid/);
  });
  it("glazes a closed board: data-glazed and one aria-hidden band, the frame's last child, and nothing on an open board", () => {
    const closed = html(createElement(Grid, { cells: fifty, lineCount: 50, label: "L", heat: 4 }));
    expect(closed).toMatch(/data-testid="board-frame"[^>]*data-glazed="true"|data-glazed="true"[^>]*data-testid="board-frame"/);
    expect(closed.match(/class="board-glaze"/g)).toHaveLength(1);
    expect(closed).toContain('<span aria-hidden="true" class="board-glaze"><i></i></span></div>');
    const frame = closed.slice(closed.indexOf("data-grid-rows"));
    expect(frame.indexOf('data-cell="50"')).toBeLessThan(frame.indexOf("board-glaze")); // every cell comes first
    for (const heat of [0, 3, null] as const) {
      const open = html(createElement(Grid, { cells: fifty, lineCount: 50, label: "L", heat }));
      expect(open).not.toContain("data-glazed");
      expect(open).not.toContain("board-glaze");
    }
  });
  it("keeps the glaze off the bonus row and off thumbnails", () => {
    const h = html(createElement(Grid, { cells: [cell(1), cell(2), cell(3, { state: "paid", bonus: true })], lineCount: 2, label: "L", heat: 4 }));
    expect(h.match(/board-glaze/g)).toHaveLength(1);
    expect(h.indexOf("board-glaze")).toBeLessThan(h.indexOf("board-wire"));
    expect(html(createElement(GridPreview, { count: 12, heat: 4 }))).not.toContain("board-glaze");
  });
  it("draws the glaze as one clipped band of --gloss-full, 18 % wide, hidden while the lights are down", () => {
    expect(rule(".board-glaze")).toMatch(/position: absolute; inset: 0; z-index: 1; overflow: hidden; pointer-events: none;/);
    expect(rule(".board-glaze i")).toMatch(/width: 18%;[^}]*background: var\(--gloss-full\);[^}]*transform: rotate\(22deg\);/);
    expect(css).toContain('[data-lights="down"] .board-glaze { opacity: 0; }');
  });
});

describe("BoardLegend: mini cells beside words, spaces between", () => {
  it("member: open, taken, sent, paid, yours; sent drawn as yours, sent; paid in the viewer's colour", () => {
    const h = html(createElement(BoardLegend, { view: "member", flight: yellow, kit: DEFAULT_KIT }));
    expect(h).toContain('aria-label="What the cells mean"');
    expect(h).toContain('data-testid="legend"');
    expect([...h.matchAll(/<\/span>([a-z]+)<\/li>/g)].map((m) => m[1])).toEqual(["open", "taken", "sent", "paid", "yours"]);
    expect(h).toContain(`--face:${FLIGHT_COLOURS.yellow.face}`);
    expect(h).toMatch(/data-state="sent" data-size="xs" data-mine="true"/);
    expect(h).toContain("bc-sent");
    // 16 px at 360, 20 px from 390 (Enamel §4): the wrapper sizes the mini, the cell fills it.
    expect(h.match(/class="block size-4 min-\[390px\]:size-5"/g)).toHaveLength(5);
    expect(h).not.toMatch(/width:16px|width:20px/);
    expect(h).not.toContain('data-mark="tag"');
    expect(h).not.toContain("·");
  });
  it("member with no flight given (no viewer flight at all): a standard flight in the kit's dark colour", () => {
    const h = html(createElement(BoardLegend, { view: "member", flight: null, kit: plumLime }));
    expect(h).toContain('data-flight="plum-standard"');
  });
  it("kit: the legend sits in the host's kit, not the default", () => {
    const h = html(createElement(BoardLegend, { view: "kit", flight: null, kit: plumLime }));
    expect(h).toContain(`--kit-dark:${FLIGHT_COLOURS.plum.face};--kit-light:${FLIGHT_COLOURS.lime.face}`);
  });
  it("kit: open, taken, paid; no flight anywhere", () => {
    const h = html(createElement(BoardLegend, { view: "kit", flight: yellow, kit: DEFAULT_KIT }));
    expect([...h.matchAll(/<\/span>([a-z]+)<\/li>/g)].map((m) => m[1])).toEqual(["open", "taken", "paid"]);
    expect(h).not.toContain("data-flight");
    expect(h).not.toContain("--fc");
  });
});

describe("GridPreview: the kit-view thumbnail", () => {
  it("frames the board in the kit, draws line state only, and never a flight", () => {
    const h = html(createElement(GridPreview, { count: 50, cells: fifty, kit: plumLime, heat: 2 }));
    expect(h).toContain('aria-hidden="true"');
    expect(h).toContain("thumb-frame");
    expect(h).toContain(`--kit-dark:${FLIGHT_COLOURS.plum.face}`);
    expect(h).toContain("opacity:0.13");
    expect(h).toContain('data-size="thumb"');
    expect(h).not.toContain("data-flight");
    expect(h).not.toContain("--fc");
    expect(h.match(/class="bc /g)).toHaveLength(50);
    expect(rule(".thumb-frame")).toContain("box-shadow: 0 0 0 1px var(--board-steel), 0 0 0 5px var(--kit-dark), 0 0 0 6px var(--kit-light);");
  });
  it("leaves bonus lines out and needs no cells for an empty board", () => {
    expect(html(createElement(GridPreview, { count: 3, cells: [cell(1), cell(2), cell(3, { bonus: true, state: "paid" })] })).match(/class="bc /g)).toHaveLength(2);
    expect(html(createElement(GridPreview, { count: 12 })).match(/class="bc /g)).toHaveLength(12);
  });
});

describe("Crest: the host's two enamels as a round pin, halves, decorative (Enamel §5.4)", () => {
  const crest = (size: 20 | 32 | 64) => html(createElement(Crest, { kit: { dark: "plum", light: "lime" }, size }));
  it("splits dark | light inside a steel rim and says nothing to a screen reader", () => {
    const h = crest(20);
    expect(h).toContain('aria-hidden="true"');
    expect(h).toContain('data-testid="crest"');
    expect(h).toContain('width="20"'); expect(h).toContain('height="20"');
    expect(h.indexOf(FLIGHT_COLOURS.plum.face)).toBeLessThan(h.indexOf(FLIGHT_COLOURS.lime.face));
    expect(h).toContain("var(--steel-hi)");
    expect(h).not.toMatch(/aria-label|<title|plum|lime/i);
  });
  it("carries gloss at 32 and 64 only (the 24 px rule)", () => {
    expect(crest(20)).not.toContain("var(--gloss)");
    expect(crest(32)).toContain("var(--gloss)");
    expect(crest(64)).toContain("var(--gloss)");
  });
});

describe("the speaker button and its icons (Enamel §5.5, §7)", () => {
  it("draws three icon symbols in a 24 px box, in the current colour", () => {
    const h = html(createElement(FlightSprite));
    for (const id of ["icon-sound", "icon-sound-off", "icon-vibration"]) expect(h).toMatch(new RegExp(`<symbol id="${id}" viewBox="0 0 24 24">`));
    expect(h).toContain('id="dart"');
    expect(h.match(/<symbol /g)).toHaveLength(12); // the dart, these three, and phase 3's eight (pieces.test.ts names them)
    expect(h).not.toMatch(/(?:fill|stroke)="#/); // every icon is drawn in the current colour
  });
  it("renders off on the server: a 44 px toggle named Sound, the slashed shape, no word of state in its name", () => {
    const h = html(createElement(SoundButton));
    expect(h).toContain('data-testid="sound-toggle"');
    expect(h).toContain('aria-pressed="false"');
    expect(h).toContain('aria-label="Sound"');
    expect(h).toContain('href="#icon-sound-off"');
    expect(h).toMatch(/class="[^"]*\bsize-11\b/);
    expect(h).toMatch(/<span role="status" class="sr-only"><\/span>/); // nothing is announced until the viewer changes it
  });
  it("sits in the header on every route, before the account link or Sign in", () => {
    for (const viewer of [null, { handle: "liz", displayName: null, role: "member" as const, flightColour: "plum" as const }]) {
      const h = html(createElement(AppHeader, { viewer }));
      expect(h.indexOf('data-testid="sound-toggle"')).toBeGreaterThan(h.indexOf(">Breaks<"));
      expect(h.indexOf('data-testid="sound-toggle"')).toBeLessThan(h.search(/data-testid="account-link"|Sign in/));
    }
  });
  it("shows the signed-in viewer's own dart in the header, and Sign in to a visitor", () => {
    const h = html(createElement(AppHeader, { viewer: { handle: "liz", displayName: null, role: "member", flightColour: "plum" } }));
    expect(h).toMatch(/data-testid="account-link"[^>]*>\s*<span aria-hidden="true" data-testid="avatar"/);
    expect(h).toContain(`color:${FLIGHT_COLOURS.plum.face}`);
    expect(h).toContain("Your account, signed in as @liz");
    expect(html(createElement(AppHeader, { viewer: null }))).not.toContain('data-testid="avatar"');
  });
});

describe("the Sound and vibration sheet (Enamel §7)", () => {
  it("is linked from the footer of every page, as a 44 px button, and renders no sheet until asked", () => {
    const h = html(createElement(Footer));
    expect(h).toMatch(/<button[^>]*data-testid="feel-link"[^>]*>Sound and vibration<\/button>/);
    expect(h).toMatch(/data-testid="feel-link"[^>]*class="[^"]*\bmin-h-11\b/);
    expect(h).not.toContain("<dialog");
    expect(h.indexOf("feel-link")).toBeGreaterThan(h.indexOf("How draws work"));
  });
  it("holds two 44 px switches with their notes; the sound switch follows the setting", () => {
    const h = html(createElement(FeelSheet, { open: true, onClose: () => {} }));
    expect(h).toMatch(/<button[^>]*role="switch"[^>]*aria-checked="false"[^>]*data-testid="feel-sound"/);
    expect(h).toMatch(/data-testid="feel-sound"[^>]*aria-label="Sound"/);
    expect(h).toContain("Thuds, chalk and the crowd. Off until you turn it on.");
    expect(h).toContain("data-feel-sheet");
    expect(h).toContain(">Sound and vibration</h2>");
    expect(rule(".switch")).toMatch(/height: 44px/);
    expect(rule(".switch > span")).toMatch(/width: 44px; height: 28px/);
    // On is the knob moved across and the track filled: a shape, not a colour alone.
    expect(css).toMatch(/\.switch\[aria-checked="true"\] > span::after \{[^}]*translate: 16px 0/);
  });
  it("shows no vibration switch where the browser cannot vibrate (the server, iOS)", () => {
    expect(html(createElement(FeelSheet, { open: true, onClose: () => {} }))).not.toContain('data-testid="feel-haptics"');
  });
});

const buttonOf = (h: string, n: number) => h.split("<button").find((b) => b.includes(`data-cell="${n}"`)) ?? "";

describe("select (Enamel §6.2)", () => {
  it("marks only the popped cell's brackets, and only when it is selected", () => {
    const cells = [cell(1), cell(2), cell(3)];
    const h = html(createElement(Grid, { cells, lineCount: 3, label: "L", kit: DEFAULT_KIT, onPress: noop, selected: new Set([1, 2]), popped: 2 }));
    expect(buttonOf(h, 2)).toMatch(/class="bc-brackets"[^>]*data-pop="true"/);
    expect(buttonOf(h, 1)).toContain('data-mark="brackets"'); expect(buttonOf(h, 1)).not.toContain("data-pop");
    expect(buttonOf(h, 3)).not.toContain("data-pop");
    // Popped but not selected (the tap that deselects): no brackets, so nothing to pop.
    const off = html(createElement(Grid, { cells, lineCount: 3, label: "L", kit: DEFAULT_KIT, onPress: noop, selected: new Set([1]), popped: 2 }));
    expect(off).not.toContain("data-pop");
  });
  it("a selection that was not tapped (restored from ?pick=) never pops", () => {
    const h = html(createElement(Grid, { cells: [cell(1)], lineCount: 1, label: "L", kit: DEFAULT_KIT, onPress: noop, selected: new Set([1]) }));
    expect(h).not.toContain("data-pop");
  });
  it("pops in CSS only where data-pop is set", () => {
    expect(css).toMatch(/\.bc-brackets\[data-pop\] \{ animation: pop var\(--dur-pop\) var\(--ease-over\); \}/);
    expect(css).not.toMatch(/\.bc-brackets \{[^}]*animation/);
  });
  it("hands the tap's own event to the handler, once per press", () => {
    const src = readFileSync(fileURLToPath(new URL("./cell.tsx", import.meta.url)), "utf8");
    expect(src).toContain("onClick={(e) => onPress(cell.number, e)}");
  });
});

describe("lines ticked paid (Enamel §6.2)", () => {
  it("pops one cell, 1.08, as the check mark arrives: the viewer's first paid cell in line order, whatever the count (P5)", () => {
    expect(css).toMatch(/\.board-frame > :nth-child\(1 of \[data-moment="paid"\]\[data-mine\]\) \{ --pop: 1\.08; animation: pop var\(--dur-pop\) var\(--ease-over\) var\(--dur-fly\); \}/);
  });
  it("marks the Hosted by line as where the check mark leaves from, with or without a host handle", () => {
    const src = readFileSync(fileURLToPath(new URL("../../app/b/[id]/page.tsx", import.meta.url)), "utf8");
    expect(src.match(/data-host-line/g)).toHaveLength(2);
    expect(src).toMatch(/<Link href=\{`\/h\/\$\{page\.host\.handle\}`\} data-testid="host-line" data-host-line /);
    expect(src).toMatch(/<span data-host-line className="inline-flex items-center gap-1\.5 text-\[var\(--board-text-3\)\]">/);
  });
  it("answers I've sent it with one cue at the tap, on the bar and in the pay sheet, before the server is asked", () => {
    const island = readFileSync(fileURLToPath(new URL("../break/break-interactive.tsx", import.meta.url)), "utf8");
    expect(island).toContain('onSent={(e) => { feel("sent", e); pay.markSent(); }}');
    expect(island).toContain('onSentTap={(e) => feel("sent", e)}');
    expect(island.match(/feel\("sent"/g)).toHaveLength(2);
    const sheet = readFileSync(fileURLToPath(new URL("../break/pay-sheet.tsx", import.meta.url)), "utf8");
    expect(sheet).toContain('onClick={(e) => { p.onSentTap?.(e); markSent(); }}');
    // /me is not a phase 2 screen: it passes no tap handler, so its sheet makes no cue.
    expect(readFileSync(fileURLToPath(new URL("../me/my-break-card.tsx", import.meta.url)), "utf8")).not.toMatch(/onSentTap|\bfeel\(/);
  });
});

describe("sheets and toasts rise (Enamel §6.2)", () => {
  it("gives sheets and toasts their rise through one class each, and leaves the photo viewer alone", () => {
    expect(html(createElement(Sheet, { open: false, onClose: noop, title: "T" } as ComponentProps<typeof Sheet>, null))).toMatch(/<dialog[^>]*class="sheet /);
    expect(html(createElement(Toast, { message: "Copied" }))).toMatch(/class="toast /);
    expect(css).toMatch(/dialog\.sheet\[open\], \.toast \{ animation: rise var\(--dur-sheet\) var\(--ease-out\); \}/);
    expect(css).not.toMatch(/(^|[\s,])dialog(\[open\])? \{[^}]*animation/m);
  });
  it("fades a sheet in behind a veil, never by its own opacity: its words are at full contrast from the first frame (axe)", () => {
    // Opacity on the dialog dims every word in it for 200 ms, and an axe run that lands there reports contrast. The
    // sheet itself only moves; a veil in the sheet's own colour, which takes no pointer, fades off its contents.
    expect(css).toMatch(/dialog\.sheet\[open\] \{ opacity: 1 !important; \}/);
    expect(css).toMatch(/\.sheet-veil \{ position: absolute; inset: 0; z-index: 1; border-radius: inherit; background: inherit; pointer-events: none; opacity: 0; \}/);
    expect(css).toMatch(/dialog\.sheet\[open\] > \.sheet-veil \{ animation: fadeout var\(--dur-sheet\) var\(--ease-out\); \}/);
    expect(html(createElement(Sheet, { open: false, onClose: noop, title: "T" } as ComponentProps<typeof Sheet>, null))).toMatch(/<dialog[^>]*><i aria-hidden="true" class="sheet-veil"><\/i>/);
  });
  it("closes a sheet at once, as shipped: no transition holds a closed dialog on screen", () => {
    expect(css).not.toMatch(/dialog\.sheet[^{]*\{[^}]*transition/);
    expect(css).not.toMatch(/allow-discrete/);
  });
});

describe("the board fills and the draw starts (Enamel §6.2)", () => {
  it("lays the glaze in one pass, only where the page asks for a celebration", () => {
    // An even crossing, a beat after the celebration begins: eased out and started at once, most of the travel was over
    // in the page's first frames and the pass was missed.
    expect(css).toContain("[data-celebrate] .board-glaze i { animation: glaze var(--dur-glaze) linear var(--dur-beat) both; }");
    expect(css).not.toMatch(/^\s*\.board-glaze i \{[^}]*animation/m);
    // The band never blinks: it starts where it rests (so it holds there for the beat, and a band already on screen does
    // not jump), runs off the board's right edge, comes back from off its left edge and ends at rest: once round.
    const frames = [...(/@keyframes glaze \{([^@]*)\}/.exec(css)?.[1] ?? "").matchAll(/([\w.%]+)\s*\{\s*([^}]*)\}/g)].map((m) => [m[1], m[2].trim()]);
    expect(frames.every(([, body]) => /^translate: -?[\d.]+%? 0;$/.test(body))).toBe(true); // moves the band; no opacity, no cell
    expect(frames[0]).toEqual(["from", "translate: 0 0;"]);
    expect(frames).toHaveLength(3); // rest, off the right edge, off the left edge; `to` is the band at rest
    const [out, back] = frames.slice(1).map(([at, body]) => ({ at: parseFloat(at), x: parseFloat(body.slice("translate: ".length)) }));
    // In band widths (18 % of the board): at rest its centre is 67 % across. Clear of a board as tall as 7 rows of 8
    // (the 22 degree slant reaches a fifth of the height either way) takes 3.4 widths to the right and 5.3 to the left.
    expect(out.x).toBeGreaterThanOrEqual(340);
    expect(back.x).toBeLessThanOrEqual(-530);
    expect(back.at - out.at).toBeLessThan(0.1); // the jump from one side to the other is made off the board, in no time
    expect(out.x / out.at).toBeCloseTo(-back.x / (100 - back.at), 0); // the same pace out and back
  });
  it("answers a full board with one cheer and one call into the fx layer, and a started draw with one step: no event, so no vibration (L2)", () => {
    const island = readFileSync(fileURLToPath(new URL("../break/break-interactive.tsx", import.meta.url)), "utf8");
    expect(island.match(/feel\("cheer"\)/g)).toHaveLength(1);
    expect(island.match(/feel\("step"\)/g)).toHaveLength(1);
    expect(island.match(/\.filled\(/g)).toHaveLength(1);
    expect(island).toContain("if (play) void fx.ready().then((f) => f?.filled(gridWrap.current));");
    // Everything another person, the server or a timer did is a cue with no event (the scan in feel-rules.test.ts
    // already allows a second argument only as `e` or `tap.current`; these never have one at all).
    for (const cue of ["cheer", "step", "ting", "thud", "whoosh"]) expect(island, cue).not.toMatch(new RegExp(`feel\\("${cue}",`));
    // The celebration knows the board and nothing else: no cell, no person, no place reaches it (K10).
    expect(island).not.toMatch(/data-celebrate|startConfetti|celebrate\(/);
  });
  it("feeds the bar what the pay step shows as owed, so a chosen claim goes from the selection straight to You owe", () => {
    const island = readFileSync(fileURLToPath(new URL("../break/break-interactive.tsx", import.meta.url)), "utf8");
    // The provisional amount is set in the same update that clears the selection; the server's owe replaces it when
    // the refreshed props land. With `p.owe` alone the idle bar showed for a frame or two in between.
    expect(/const bar = claimBar\(\{[\s\S]*?\}\);/.exec(island)?.[0]).toContain("owe: pay.owe,");
  });
});

describe("the reveal's landing is one size (K3)", () => {
  it("squashes and shakes every place alike", () => {
    expect(css).toContain("[data-impact] { --squash-to: 0.92; --shake: 2px; }");
    expect(css).not.toMatch(/\[data-impact="[123]"\]/);
    const src = readFileSync(fileURLToPath(new URL("../../app/b/[id]/result/reveal.tsx", import.meta.url)), "utf8");
    expect(src).toContain('target.dataset.impact = "";'); // the attribute says a cell was hit, never for which place
    expect(src).not.toMatch(/dataset\.impact = (?!"";)/);
  });
  it("renders Replay's row with the sound plate, and the stage around the board", () => {
    const resultCells = [1, 2, 3, 4].map((n) => ({ ...cell(n, { state: "paid" }), place: n === 3 ? (1 as const) : n === 1 ? (2 as const) : null }));
    const h = html(createElement(Reveal, { breakId: "b", lineCount: 4, cells: resultCells, kit: DEFAULT_KIT, heat: 4, order: [3, 1, 4, 2], places: [1, 2], handleOf: { 1: "a", 2: "b", 3: "c", 4: "d" }, hostName: "Jim", view: "kit", headline: null, after: null, share: createElement("span", { "data-testid": "share" }) }));
    expect(h).toMatch(/data-stage[^>]*>[\s\S]*data-testid="board-frame"/);
    expect(h.indexOf('data-testid="sound-plate"')).toBeLessThan(h.indexOf('data-testid="share"'));
    expect(h).toContain(">Turn sound on<");
    // The stage is the board's own box, so the lamp pulse sits where the lamp does; and it holds the board alone.
    expect(h).toMatch(/<div data-stage="" class="relative w-full max-w-\[256px\]">/);
    // Two ghosts and the dart, all out of sight and out of the accessibility tree until a throw.
    expect(h.match(/<svg aria-hidden="true" viewBox="0 0 56 14"[^>]*style="opacity:0;/g)).toHaveLength(3);
  });
});
