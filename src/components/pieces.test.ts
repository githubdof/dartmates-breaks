import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DEFAULT_KIT, FLIGHT_COLOURS, type Kit } from "@/domain/flights";
import { FlightSprite } from "@/components/grid/flight-sprite";
import { stripAttrs } from "./strip";
import { EmptyBoard } from "./empty-board";
import { Icon } from "./icon";

/** Every .ts and .tsx under a folder, tests excluded (the walker of src/lib/feel-rules.test.ts). Paths are relative to the repo root. */
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(ts|tsx)$/.test(p) && !/\.test\.tsx?$/.test(p) ? [p] : [];
  });
}

describe("the Enamel phase 3 pieces: strips, the empty board, the icons", () => {
  it("names a strip by its host's felt and carries the kit for the cut edge, never data-felt", () => {
    expect(stripAttrs({ dark: "plum", light: "lime" })).toEqual({ "data-strip": "plum", style: { "--kit-dark": FLIGHT_COLOURS.plum.face, "--kit-light": FLIGHT_COLOURS.lime.face } });
    // Review Focus 2: a kit the palette's tiers do not know still names a felt.
    expect(stripAttrs({ dark: "yellow", light: "blue" } as Kit)["data-strip"]).toBe("blue");
    expect(Object.keys(stripAttrs(DEFAULT_KIT))).not.toContain("data-felt");
  });
  it("draws the empty board as twelve numberless slots, decorative, on either surface", () => {
    for (const surface of ["wall", "paper"] as const) {
      const h = renderToStaticMarkup(createElement(EmptyBoard, { surface }));
      expect(h).toMatch(/^<span aria-hidden="true" data-testid="empty-board" data-surface="(wall|paper)" class="empty-board"/);
      expect(h).toContain(`data-surface="${surface}"`);
      expect(h.match(/<i/g)).toHaveLength(12);
      expect(h).not.toMatch(/\d<\/|--kit-|board-lamp|board-glaze/);
    }
    expect(renderToStaticMarkup(createElement(EmptyBoard))).toContain('data-surface="wall"');
  });
  it("draws an icon from the sprite, decorative, and the sprite holds all eight beside the dart and the three sound icons", () => {
    expect(renderToStaticMarkup(createElement(Icon, { name: "share" }))).toBe('<svg aria-hidden="true" width="20" height="20" class="shrink-0"><use href="#icon-share"></use></svg>');
    expect(renderToStaticMarkup(createElement(Icon, { name: "shield", size: 22 }))).toContain('width="22" height="22"');
    const sprite = renderToStaticMarkup(createElement(FlightSprite));
    for (const n of ["share", "shield", "grid", "list", "check", "sent", "clock", "box", "sound", "sound-off", "vibration"]) expect(sprite, n).toContain(`id="icon-${n}"`);
    expect(sprite).toContain('d="M12 15V4M8 7.5L12 3.5l4 4M6 11.5v8h12v-8"'); // the mockup's share, path for path
    expect(sprite).not.toContain("#17161A");
  });
  it("keeps the new pieces out of the modules the break page loads first", () => {
    const firstLoad = [...files("src/components/shell"), ...files("src/components/grid"), ...files("src/components/break"), ...files("src/components/ledger"),
      "src/components/button.tsx", "src/components/sheet.tsx", "src/components/toast.tsx", "src/components/copy-button.tsx", "src/components/sticky-bar.tsx",
      "src/components/filter-chips.tsx", "src/components/segmented-control.tsx", "src/components/stepper.tsx"].filter((p) => !p.endsWith(".test.ts") && p !== "src/components/shell/app-header.tsx");
    for (const p of firstLoad) expect(readFileSync(p, "utf8"), p).not.toMatch(/from "@\/components\/(icon|strip|empty-board|dart-avatar|just-ran|landing-hero|host\/stat-plates)"/);
  });
});
