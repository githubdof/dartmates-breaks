/**
 * The one drawn dart (Enamel §4a) as a sprite symbol: `<use href="#dart">` draws it (src/components/dart.tsx). The
 * flight takes the current colour, the keyline --dart-key (ink unless the caller sets it). The four flight shapes are
 * no longer drawn anywhere. The component keeps its name and its place in the root layout. It also holds the three
 * sound and vibration icons (Enamel phase 2), drawn the same way: `<use href="#icon-sound">`, and the rest of the icon
 * family (phase 3; src/components/icon.tsx).
 */
export function FlightSprite() {
  const key = "var(--dart-key, var(--board-ink))";
  // A detail cut into a filled icon: the surface behind it. The wall unless the icon's parent sets --icon-key.
  const cut = "var(--icon-key, var(--board-wall))";
  const fill = { fill: "currentColor", stroke: "currentColor", strokeWidth: 1.25, strokeLinejoin: "round" } as const;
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
      {/* The sound and vibration icons (Enamel §7), 24 px, in the current colour. Sound and its slashed off state are
          the approved mockup's, path for path; off is an outline with a cross, so the state is a shape, not a colour.
          The vibration icon has no approved drawing yet: it is shown on /dev/components for the owner. */}
      <symbol id="icon-sound" viewBox="0 0 24 24">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
        <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </symbol>
      <symbol id="icon-sound-off" viewBox="0 0 24 24">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
        <path d="M15.5 9.5l5 5M20.5 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </symbol>
      <symbol id="icon-vibration" viewBox="0 0 24 24">
        <rect x="8" y="5" width="8" height="14" rx="1.75" fill="currentColor" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
        <path d="M4.5 9a4.2 4.2 0 0 0 0 6M19.5 9a4.2 4.2 0 0 1 0 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </symbol>
      {/* The rest of the family (Enamel §5.5, phase 3). Share and shield are the approved mockup's, path for path (the
          shield's check takes the cut colour where the mockup hard-codes the wall). Grid, list, check, sent, clock and
          box have no approved drawing yet: filled silhouettes with a 1.25 keyline, shown on /dev/components for the owner. */}
      <symbol id="icon-share" viewBox="0 0 24 24">
        <path d="M12 15V4M8 7.5L12 3.5l4 4M6 11.5v8h12v-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </symbol>
      <symbol id="icon-shield" viewBox="0 0 24 24">
        <path d="M12 2.5l8 2.5v6.5c0 5-3.6 8.3-8 10-4.4-1.7-8-5-8-10V5z" fill="currentColor" />
        <path d="M8 12l3 3 5-6" fill="none" stroke={cut} strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
      </symbol>
      <symbol id="icon-grid" viewBox="0 0 24 24">
        <path d="M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z" {...fill} />
      </symbol>
      <symbol id="icon-list" viewBox="0 0 24 24">
        <path d="M4.5 5h15v2.5h-15zM4.5 10.75h15v2.5h-15zM4.5 16.5h15V19h-15z" {...fill} />
      </symbol>
      <symbol id="icon-check" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8.5" {...fill} />
        <path d="M7.75 12.25l3 3 5.5-6.5" fill="none" stroke={cut} strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
      </symbol>
      <symbol id="icon-sent" viewBox="0 0 24 24">
        <path d="M3.5 10.5L20.5 3.5l-5 17-4-6.5z" {...fill} />
        <path d="M11.5 14L20 4" fill="none" stroke={cut} strokeWidth="1.25" strokeLinecap="round" />
      </symbol>
      <symbol id="icon-clock" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8.5" {...fill} />
        <path d="M12 7.25V12l3.25 2" fill="none" stroke={cut} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </symbol>
      <symbol id="icon-box" viewBox="0 0 24 24">
        <path d="M3.5 5h17v4h-17zM5 9h14v10.5H5z" {...fill} />
        <path d="M9.5 13h5" fill="none" stroke={cut} strokeWidth="2" strokeLinecap="round" />
      </symbol>
    </svg>
  );
}
