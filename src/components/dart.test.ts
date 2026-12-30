import { it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DEFAULT_KIT, FLIGHT_COLOURS, FLIGHT_SHAPES } from "@/domain/flights";
import { CallerBanner } from "@/components/break/caller-banner";
import { Dart } from "./dart";

it("draws the sprite's dart in the member's colour, hidden from assistive tech, tilted 45 degrees", () => {
  const h = renderToStaticMarkup(createElement(Dart, { colour: "plum", keyline: "var(--board-cream)" }));
  expect(h).toContain('data-testid="dart"');
  expect(h).toContain('aria-hidden="true"');
  expect(h).toContain('width="24"');
  expect(h).toContain('href="#dart"');
  expect(h).toContain(`color:${FLIGHT_COLOURS.plum.face}`);
  expect(h).toContain("--dart-key:var(--board-cream)");
  expect(h).toContain("rotate(45deg)");
  expect(h).not.toMatch(/aria-label|<title|plum/i);
});
it("the caller banner shows the dart for a call with a flight and nothing for a banner without one", () => {
  const call = renderToStaticMarkup(createElement(CallerBanner, { text: "Line 23. @mike takes the top spot.", kit: DEFAULT_KIT, rule: "#2340C4", flight: { colour: "blue", shape: "kite" } }));
  expect(call).toContain('href="#dart"');
  expect(call).toContain('width="40"'); // larger than the default 24: it has to read beside two lines of 26 px type
  expect(call).not.toContain(FLIGHT_SHAPES.kite.path);
  expect(renderToStaticMarkup(createElement(CallerBanner, { text: "Board's full. Game on.", kit: DEFAULT_KIT }))).not.toContain("<svg");
});
