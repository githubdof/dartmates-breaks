import type { MyBreak } from "@/domain/lines/queries";
import type { CellData } from "@/components/grid/cell-label";
import type { Owe } from "@/components/break/use-pay-sheet";
import { joinAnd, ordinal } from "@/lib/list";
import type { PhotoSrc } from "@/photos/urls";
import type { Kit } from "@/domain/flights";

/**
 * Where the viewer's lines in one break stand: cancelled first, then wins (an unanswered choice, shipped, else the best
 * award; awards arrive by ascending rank), then what is still owed.
 */
export function stateLine(g: Pick<MyBreak, "status" | "unsent" | "sent" | "awards">, hostName: string): string {
  if (g.status === "cancelled") return "Cancelled.";
  if (g.awards.some((a) => a.choice && a.pickedAt === null)) return `Won. Tell ${hostName} your choice.`;
  if (g.awards.length > 0 && g.awards.every((a) => a.shippedAt)) return "Shipped.";
  const best = g.awards[0];
  if (best) {
    if (best.rank === 1) return best.itemName ? `Won ${best.itemName}.` : "Won the top spot.";
    return best.itemName ? `Won ${ordinal(best.rank)} place: ${best.itemName}.` : `Won ${ordinal(best.rank)} place.`;
  }
  if (g.unsent.length > 0) return "Unpaid.";
  if (g.sent.length > 0) return `Sent. ${hostName} will tick you off when it arrives.`;
  return "Paid.";
}

export type StateIcon = "clock" | "sent" | "check" | "box";

/**
 * The icon before the state line on a /me strip (Enamel §5.5), in stateLine's order. Nothing decorates a win, a choice
 * to name or a cancelled break: those lines stand as words alone.
 */
export function stateIcon(g: Pick<MyBreak, "status" | "unsent" | "sent" | "awards">): StateIcon | null {
  if (g.status === "cancelled") return null;
  if (g.awards.some((a) => a.choice && a.pickedAt === null)) return null;
  if (g.awards.length > 0) return g.awards.every((a) => a.shippedAt) ? "box" : null;
  if (g.unsent.length > 0) return "clock";
  if (g.sent.length > 0) return "sent";
  return "check";
}

export const howToPayLabel = (hostName: string) => `How to pay ${hostName}`;

/**
 * A card whose break no longer asks for money (running draw, ran) but still lists unsent lines (Plan B deferred
 * finding): "Unpaid." alone leaves the buyer with no amount and nothing to do, so the card says who to ask.
 */
export function unpaidNote(numbers: readonly number[], hostName: string): string {
  return numbers.length === 1
    ? `Line ${numbers[0]} is not marked paid. Ask ${hostName} about it.`
    : `Lines ${joinAnd(numbers)} are not marked paid. Ask ${hostName} about them.`;
}

/** Everything one /me card needs, already decided and serialisable. */
export type MyBreakCardProps = {
  breakId: string; title: string; status: string; hostName: string; payee: string;
  handles: { venmo?: string; paypal?: string }; instructions: string; commitment: string | null;
  cells: CellData[]; stateLine: string; owe: Owe | null;
  /** The host's kit: the strip's felt and its cut edge. */
  kit: Kit;
  /** The icon before the state line; null where the words stand alone (a win, a cancelled break). */
  stateIcon: StateIcon | null;
  /** Set on a break that no longer asks for money but still lists unsent lines; null otherwise. */
  unpaidNote: string | null;
  /** The break's public lead photo, a decorative plate beside the title; null when it has none. */
  photo: PhotoSrc | null;
  /** The unseen photo-change sentence with its time; null once the holder has opened the break page. */
  photoNotice: { text: string; iso: string; fallback: string } | null;
};
