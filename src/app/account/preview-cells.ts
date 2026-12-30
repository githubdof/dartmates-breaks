import { DARK_COLOURS, LIGHT_COLOURS, type Flight, type FlightShape } from "@/domain/flights";
import type { ResultCell } from "@/app/b/[id]/result/board-cells";

/** The picker's row (Enamel §4a): the eight colours, the dark tier's three then the light tier's five, each carrying the member's stored shape. */
export function colourRow(shape: FlightShape): Flight[] {
  return [...DARK_COLOURS, ...LIGHT_COLOURS].map((colour) => ({ colour, shape }));
}

const cell = (number: number, o: Partial<ResultCell>): ResultCell => ({ number, state: "open", mine: false, overdue: false, bonus: false, holder: null, flight: null, place: null, ...o });

/** One 88 px cell (paid: the colour) and the seven states a member sees their colour in, each tagged with their own initials where a board would tag it (yours, paid draws none). Decorative. */
export function previewCells(f: Flight, handle: string | null): { big: ResultCell; row: ResultCell[] } {
  const own = { flight: f, holder: handle };
  return {
    big: cell(7, { state: "paid", ...own }),
    row: [
      cell(1, {}),                                     // open
      cell(2, { state: "taken", ...own }),             // taken
      cell(3, { state: "taken", mine: true, ...own }), // yours
      cell(4, { state: "sent", mine: true, ...own }),  // yours, sent
      cell(5, { state: "paid", ...own }),              // paid
      cell(6, { state: "paid", mine: true, ...own }),  // yours, paid
      cell(7, { state: "paid", place: 1, ...own }),    // won
    ],
  };
}

/** The kit preview's four-cell board, in the kit view (no flight): open, taken, paid, the top spot. */
export const KIT_PREVIEW: ResultCell[] = [cell(1, {}), cell(2, { state: "taken" }), cell(3, { state: "paid" }), cell(4, { state: "paid", place: 1 })];
