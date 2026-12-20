/**
 * The tag's letters (Enamel spec §4a): the first character of a handle's first two parts, or the first two characters
 * of a one-part handle, upper-cased. Parts are runs of letters and digits. No handle gives "", a colour-only tag.
 */
export function initialsOf(handle: string | null | undefined): string {
  const parts = (handle ?? "").split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((p) => Array.from(p));
  const chars = parts.length > 1 ? [parts[0][0], parts[1][0]] : (parts[0] ?? []).slice(0, 2);
  return chars.join("").toUpperCase();
}
