/**
 * The one drawn dart (Enamel §4a) as a sprite symbol: `<use href="#dart">` draws it (src/components/dart.tsx). The
 * flight takes the current colour, the keyline --dart-key (ink unless the caller sets it). The four flight shapes are
 * no longer drawn anywhere. The component keeps its name and its place in the root layout.
 */
export function FlightSprite() {
  const key = "var(--dart-key, var(--board-ink))";
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <symbol id="dart" viewBox="0 0 24 24">
        <path d="M12 .5 L10.9 7.5 H13.1 Z" fill="var(--board-cream-2)" stroke={key} strokeWidth=".7" strokeLinejoin="round" />
        <rect x="10" y="7" width="4" height="7.5" rx="1.1" fill="var(--steel-hi)" stroke={key} strokeWidth=".9" />
        <rect x="11.3" y="14.5" width="1.4" height="4" fill="var(--board-cream)" />
        {/* The flight's keyline is drawn behind its fill (paint-order), 1.1 units clear all round: the colour keeps its
            full shape and never sits tone on tone against a felt of the same colour. */}
        <path d="M12 16 L17.5 19.5 V23.5 L12 21.5 L6.5 23.5 V19.5 Z" fill="currentColor" stroke={key} strokeWidth="2.2" strokeLinejoin="round" paintOrder="stroke" />
      </symbol>
    </svg>
  );
}
