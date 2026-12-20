import { useId } from "react";
import { FLIGHT_COLOURS, type Kit } from "@/domain/flights";

/**
 * The host's crest (Enamel §5.4): a round two-enamel pin from the kit, cut in halves (dark | light), inside a steel
 * rim. Gloss and the inner keyline only at 32 and 64 px (the 24 px gloss rule). Decorative: copy never names a kit.
 */
export function Crest({ kit, size }: { kit: Kit; size: 20 | 32 | 64 }) {
  const clip = useId();
  const big = size >= 32;
  return (
    <svg aria-hidden data-testid="crest" width={size} height={size} viewBox="0 0 64 64" className="shrink-0">
      <clipPath id={clip}><circle cx="32" cy="32" r="28" /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect width="64" height="64" fill={FLIGHT_COLOURS[kit.dark].face} />
        <rect x="32" width="32" height="64" fill={FLIGHT_COLOURS[kit.light].face} />
        {big && <path d="M0 0 H46 L20 42 H0 Z" fill="var(--gloss)" />}
      </g>
      <circle cx="32" cy="32" r="28" fill="none" stroke="var(--steel-hi)" strokeWidth={big ? 3 : 5} />
      {big && <circle cx="32" cy="32" r="26" fill="none" stroke="var(--board-ring)" strokeWidth="1" />}
    </svg>
  );
}
