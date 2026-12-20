import { topSpotText } from "./reveal-plan";

/** The result's headline in two lines (Enamel §5.6): the kicker and the poster line. One source: topSpotText. */
export function posterParts(line: number): { kicker: string; line: string } {
  const text = topSpotText(line);
  const cut = text.indexOf(": ");
  return { kicker: text.slice(0, cut + 1), line: text.slice(cut + 2) };
}
