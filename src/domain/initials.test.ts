import { describe, it, expect } from "vitest";
import { initialsOf } from "./initials";

describe("initialsOf (Enamel §4a)", () => {
  it("takes the first character of the first two parts when the handle has two or more", () => {
    expect(initialsOf("treble_tess")).toBe("TT");
    expect(initialsOf("oche-dan")).toBe("OD");
    expect(initialsOf("a_b_c")).toBe("AB");
    expect(initialsOf("a__b")).toBe("AB");
  });
  it("takes the first two characters of a one-part handle", () => {
    expect(initialsOf("bullseyebex")).toBe("BU");
    expect(initialsOf("mike22")).toBe("MI");
    expect(initialsOf("7even")).toBe("7E");
  });
  it("ignores separators at either end and gives one character for a one-character handle", () => {
    expect(initialsOf("_x")).toBe("X");
    expect(initialsOf("a_")).toBe("A");
    expect(initialsOf("a")).toBe("A");
  });
  it("gives an empty tag for no handle, and never a separator", () => {
    for (const h of [null, undefined, "", "___", " "]) expect(initialsOf(h)).toBe("");
  });
  it("counts characters, not UTF-16 units, and upper-cases letters beyond ASCII", () => {
    expect(initialsOf("étoile")).toBe("ÉT");
    expect([...initialsOf("𝒶𝒷𝒸")]).toHaveLength(2);
  });
});
