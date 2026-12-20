import { it, expect } from "vitest";
import { buttonClass } from "./button";

it("names each variant for the plate rules, beside its utilities", () => {
  expect(buttonClass("primary").split(" ")).toEqual(expect.arrayContaining(["btn", "btn-primary", "bg-ink"]));
  expect(buttonClass("secondary").split(" ")).toEqual(expect.arrayContaining(["btn", "btn-secondary", "bg-card"]));
  expect(buttonClass("text").split(" ")).toEqual(expect.arrayContaining(["btn", "btn-text"]));
});
