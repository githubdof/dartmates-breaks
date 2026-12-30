const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

/**
 * "Ran 40 minutes after the board closed." (Enamel §5.6): the draw's time minus the board's closing time, in the largest
 * whole unit, rounded down. Minutes under an hour, hours under 48, then days. Null when no closing time is known or the
 * gap is negative (clock order), so the line is left out: it never prints zero or a negative number. Static, and the
 * same sentence for everyone who opens the page: two dates in, one sentence out.
 */
export function ranAfterText(closedAt: Date | null, ranAt: Date): string | null {
  if (!closedAt) return null;
  const gap = ranAt.getTime() - closedAt.getTime();
  if (gap < 0) return null;
  const said = gap < MIN ? "less than a minute"
    : gap < HOUR ? count(Math.floor(gap / MIN), "minute")
    : gap < 48 * HOUR ? count(Math.floor(gap / HOUR), "hour")
    : count(Math.floor(gap / DAY), "day");
  return `Ran ${said} after the board closed.`;
}
