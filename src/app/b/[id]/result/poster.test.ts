import { it, expect } from "vitest";
import { posterParts } from "./poster";
import { topSpotText } from "./reveal-plan";

it("splits the top-spot headline in two without changing its words", () => {
  expect(posterParts(3)).toEqual({ kicker: "Top spot:", line: "line 3" });
  for (const n of [1, 23, 50]) expect(`${posterParts(n).kicker} ${posterParts(n).line}`).toBe(topSpotText(n));
});
