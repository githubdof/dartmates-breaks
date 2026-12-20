import type { CSSProperties } from "react";
import { FLIGHT_COLOURS, type FlightColour } from "@/domain/flights";

/**
 * The drawn dart (Enamel §4a): the sprite's #dart with its flight in a member's colour, tilted 45 degrees. Shown
 * wherever one member was shown by a flight glyph. Decorative: the words beside it carry the meaning.
 */
export function Dart({ colour, size = 24, keyline = "var(--board-ink)" }: { colour: FlightColour; size?: number; keyline?: string }) {
  return (
    <svg aria-hidden data-testid="dart" width={size} height={size} viewBox="0 0 24 24" className="shrink-0 overflow-visible"
      style={{ color: FLIGHT_COLOURS[colour].face, "--dart-key": keyline, transform: "rotate(45deg)" } as CSSProperties}>
      <use href="#dart" />
    </svg>
  );
}
