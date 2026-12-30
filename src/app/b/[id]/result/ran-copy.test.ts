import { describe, it, expect } from "vitest";
import { ranAfterText } from "./ran-copy";

const ran = new Date("2026-12-20T20:00:00Z");
const ago = (ms: number) => new Date(ran.getTime() - ms);
const MIN = 60_000, H = 60 * MIN, D = 24 * H;

describe("ranAfterText (Enamel §5.6, Review Focus 4)", () => {
  it("says how long after closing the draw ran, in the largest whole unit", () => {
    expect(ranAfterText(ago(40 * MIN), ran)).toBe("Ran 40 minutes after the board closed.");
    expect(ranAfterText(ago(MIN), ran)).toBe("Ran 1 minute after the board closed.");
    expect(ranAfterText(ago(59 * MIN + 59_000), ran)).toBe("Ran 59 minutes after the board closed.");
    expect(ranAfterText(ago(H), ran)).toBe("Ran 1 hour after the board closed.");
    expect(ranAfterText(ago(47 * H + 59 * MIN), ran)).toBe("Ran 47 hours after the board closed.");
    expect(ranAfterText(ago(48 * H), ran)).toBe("Ran 2 days after the board closed.");
    expect(ranAfterText(ago(90 * D), ran)).toBe("Ran 90 days after the board closed.");
  });
  it("never prints zero or a negative gap, and says nothing without a closing time", () => {
    expect(ranAfterText(ago(0), ran)).toBe("Ran less than a minute after the board closed.");
    expect(ranAfterText(ago(59_000), ran)).toBe("Ran less than a minute after the board closed.");
    expect(ranAfterText(new Date(ran.getTime() + 5_000), ran)).toBeNull();
    expect(ranAfterText(null, ran)).toBeNull();
  });
});
