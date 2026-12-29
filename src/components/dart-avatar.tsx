import { Dart } from "@/components/dart";
import type { FlightColour } from "@/domain/flights";

/** The dart drawn inside each disc size (Enamel §5.4): 36 px in the header, 56 on /me and /account, 72 on the empty /me. */
const DART = { 36: 24, 56: 38, 72: 48 } as const;

/**
 * Your avatar (Enamel §5.4, §4a): the drawn dart in your colour on a --board-ring disc with a steel rim (.avatar in
 * globals.css). Shown only to its owner: the header, /me and /account. Decorative: the words beside it name the account.
 */
export function DartAvatar({ colour, size }: { colour: FlightColour; size: 36 | 56 | 72 }) {
  return (
    <span aria-hidden data-testid="avatar" className="avatar" style={{ width: size, height: size }}>
      <Dart colour={colour} size={DART[size]} keyline="var(--board-cream)" />
    </span>
  );
}
