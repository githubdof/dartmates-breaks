import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FLIGHT_COLOURS } from "@/domain/flights";
import { DartAvatar } from "./dart-avatar";

describe("DartAvatar (Enamel §5.4, §4a: your avatar is the drawn dart in your colour)", () => {
  it("draws the dart in the member's colour on a ring disc, hidden from assistive tech, at the three sizes", () => {
    for (const [size, dart] of [[36, 24], [56, 38], [72, 48]] as const) {
      const h = renderToStaticMarkup(createElement(DartAvatar, { colour: "plum", size }));
      expect(h).toMatch(/^<span aria-hidden="true" data-testid="avatar" class="avatar"/);
      expect(h).toContain(`width:${size}px;height:${size}px`);
      expect(h).toContain(`width="${dart}"`);
      expect(h).toContain('href="#dart"');
      expect(h).toContain(`color:${FLIGHT_COLOURS.plum.face}`);
      expect(h).toContain("--dart-key:var(--board-cream)");
      expect(h).not.toMatch(/aria-label|<title|plum/i);
    }
  });
  // Switched on in Task 12 of Plan G, when the last importer (src/app/account/page.tsx) exists. `files` is the walker
  // at the top of src/lib/feel-rules.test.ts.
  //   const users = files("src").filter((p) => /dart-avatar"/.test(readFileSync(p, "utf8")) && !p.endsWith(".test.ts"));
  //   expect(users.sort()).toEqual(["src/app/account/page.tsx", "src/app/dev/components/page.tsx", "src/app/me/page.tsx", "src/components/shell/app-header.tsx"]);
  it.todo("is imported only where its owner is the viewer (§5.4: shown only to you)");
});
