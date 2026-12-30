import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { CUES, feel } from "./feel";

/**
 * The fence around sound and vibration (Enamel §3, §9 rows 4, 9, 12 and 14). These are source scans: they read every
 * .ts and .tsx under src (tests excluded), as copy-audit.test.ts does, so a rule cannot be broken from a file nobody
 * thought to test. Paths are relative to the repo root, where vitest runs.
 */
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(ts|tsx)$/.test(p) && !/\.test\.tsx?$/.test(p) ? [p] : [];
  });
}
const globals = readFileSync("src/app/globals.css", "utf8");
const sources = files("src").map((path) => ({ path: path.split("\\").join("/"), text: readFileSync(path, "utf8") }));

describe("the rules that fence feel() (Enamel §9)", () => {
  it("keeps the audio and vibration APIs in feel.ts and feel-audio.ts (§9 row 12)", () => {
    const where = (re: RegExp) => sources.filter((s) => re.test(s.text)).map((s) => s.path).sort();
    for (const re of [/\bAudioContext\b/, /\bnew Audio\b/, /navigator\.vibrate/, /\.vibrate\(/])
      expect(where(re).filter((p) => !/^src\/lib\/feel(-audio)?\.ts$/.test(p)), String(re)).toEqual([]);
    expect(where(/speechSynthesis/)).toEqual([]);
    expect(where(/\bAudioContext\b/)).toContain("src/lib/feel.ts"); // the scan sees the files it is meant to
  });
  it("the cue table is data: a voice name and a vibration pattern, nothing to call and nothing to scale (§9 row 9)", () => {
    expect(feel.length).toBeLessThanOrEqual(2);
    for (const [cue, row] of Object.entries(CUES)) {
      expect(row.length, cue).toBeLessThanOrEqual(2);
      expect(typeof row[0], cue).toBe("string");
      for (const ms of [row[1] ?? []].flat()) { expect(typeof ms).toBe("number"); expect(ms).toBeGreaterThanOrEqual(10); }
    }
  });
  it("holds one thud: one cue plays it, at one vibration, and there is no larger one (§9 row 4)", () => {
    expect(Object.entries(CUES).filter(([, r]) => r[0] === "thud").map(([c]) => c)).toEqual(["thud"]);
    expect(CUES.thud[1]).toBe(28);
    expect(Object.keys(CUES).filter((c) => /thud|boom|big|top|win/i.test(c))).toEqual(["thud"]);
  });
  it("is the spec's table, cue for cue", () => expect(CUES).toEqual({ tick: ["tick", 10], step: ["step"], thud: ["thud", 28], whoosh: ["whoosh"], clack: ["clack", [12, 50, 12]], sniped: ["clack", [30, 40, 30]], claim: ["", 16], sent: ["chalk", 18], ting: ["ting"], cheer: ["cheer"], roar: ["roar"], scrape: ["scrape"], "scrape-end": ["scrape-end"], murmur: ["murmur"], "murmur-out": ["murmur-out"], replay: ["", 10] }));
  it("passes feel a second argument only as `e` or `tap.current`, and the stored tap only on the two pages that answer one (§9 row 14)", () => {
    const calls = sources.flatMap((s) => [...s.text.matchAll(/(?<!function )\bfeel\(\s*[^,()]+,\s*([^)]+?)\s*\)/g)].map((m) => ({ path: s.path, arg: m[1] })));
    for (const c of calls) expect(["e", "tap.current"], `${c.path}: ${c.arg}`).toContain(c.arg);
    expect([...new Set(calls.filter((c) => c.arg === "tap.current").map((c) => c.path))].sort()).toEqual(["src/app/b/[id]/result/reveal.tsx", "src/components/break/break-interactive.tsx"]);
  });
  it("the reveal's runner sends no viewer data to a cue and never changes the setting from Replay (K3, §9 row 13)", () => {
    const src = readFileSync("src/app/b/[id]/result/reveal.tsx", "utf8");
    expect(src).toContain("revealCues(plan)");
    expect(src).not.toMatch(/\bfeel\([^)]*(\bp\.|place|handle|view|mine)/);
    expect(src).toContain('data-testid="reveal-replay"');
    expect(src.match(/setFeel\(/g)).toHaveLength(1); // the sound plate only
    expect(src).not.toContain("Replay the draw");
    // Replay hands over its own tap and nothing else; a landing is felt only through that stored tap (L2).
    expect(src).toContain('onClick={(e) => { if (prefersReducedMotion()) return; tap.current = e.nativeEvent; feel("replay", e); play(); }}');
    expect(src).toContain("if (c.buzz && tap.current) feel(c.sound, tap.current); else feel(c.sound);");
    expect(src.match(/\bfeel\(/g)).toHaveLength(3);
    // Every cue the runner carries out comes from the one list: it names no cue of its own but Replay's.
    expect([...src.matchAll(/\bfeel\("([a-z-]+)"/g)].map((m) => m[1])).toEqual(["replay"]);
  });
  it("shakes a sniped cell once, after its strike, and no harder than any other shake", () => {
    expect(globals).toMatch(/\[data-moment="sniped"\] \{ --shake: 2px; animation: shake var\(--dur-shake\) linear var\(--dur-strike\) both; \}/);
  });
  it("buzzes for a sniped line only through the stored tap, and only while a claim of the viewer's is being answered (L2)", () => {
    const src = readFileSync("src/components/break/break-interactive.tsx", "utf8");
    expect(src.match(/feel\("sniped"/g)).toHaveLength(2);
    expect(src).toMatch(/if \(answering\.current\) feel\("sniped", tap\.current\);\s*else feel\("sniped"\);/);
  });
  it("the ledger's Paid tap calls feel('tick', e) first and never waits for it (K8, §9 row 15)", () => {
    const src = readFileSync("src/components/ledger/ledger-row.tsx", "utf8");
    expect(src).toMatch(/<Button onClick=\{\(e\) => \{ feel\("tick", e\); p\.onPaid\(\); \}\} disabled=\{p\.pending\} aria-label=\{markPaidLabel\(r\)\} data-testid="ledger-paid">Paid<\/Button>/);
    expect(src.match(/\bfeel\(/g)).toHaveLength(1); // one tick, one buzz, on the Paid button only
    for (const f of ["ledger-sheet.tsx", "waiting-strip.tsx"]) {
      const s = readFileSync(`src/components/ledger/${f}`, "utf8");
      expect(s).not.toMatch(/\bfeel\(|use-fx|confetti/); // nothing celebratory, no fx, on a host surface
      expect(s).toMatch(/run\(\(\) => paidForBuyer\(/); // the shipped transition, as shipped
    }
  });
  it("adds nothing but a class name to the ledger row in phase 3: one feel call, no icon, no avatar, no strip (K8, §11)", () => {
    const src = readFileSync("src/components/ledger/ledger-row.tsx", "utf8");
    expect(src.match(/\bfeel\(/g)).toHaveLength(1);
    expect(src.match(/paid-mark/g)).toHaveLength(2);
    expect(src.match(/^import /gm)).toHaveLength(7);
    for (const f of ["src/app/host/page.tsx", "src/components/ledger/ledger-sheet.tsx", "src/components/ledger/waiting-strip.tsx"]) expect(readFileSync(f, "utf8"), f).not.toMatch(/\bfeel\(|use-fx|confetti|DartAvatar/);
  });
  it("keeps the reveal a function of its plan: the ran-after line is a slot, and no cue, step or viewer input was added (K2, K3)", () => {
    const src = readFileSync("src/app/b/[id]/result/reveal.tsx", "utf8");
    expect(src).toMatch(/<div data-reveal-text>\{p\.note\}<\/div>/);
    expect(readFileSync("src/app/b/[id]/result/ran-copy.ts", "utf8")).not.toMatch(/feel|viewer|caller|holder|handle|place/i);
    expect(readFileSync("src/components/copy-button.tsx", "utf8")).not.toMatch(/from "@\/components\/icon"|from "\.\/icon"/);
  });
  it("nothing on a host surface loads the fx layer or the confetti (§6.3, §11)", () => {
    const host = sources.filter((s) => /^src\/(components\/(ledger|host)\/|app\/host\/)/.test(s.path));
    expect(host.length).toBeGreaterThan(3);
    expect(host.filter((s) => /use-fx|fx-layer|confetti|data-celebrate/.test(s.text)).map((s) => s.path)).toEqual([]);
  });
  it("Share ticks; a copy button with no cue makes none", () => {
    const src = readFileSync("src/components/copy-button.tsx", "utf8");
    expect(src).toMatch(/async function copy\(e: [^)]+\) \{\s*if \(cue\) feel\(cue, e\);/);
    const withCue = sources.filter((s) => /<CopyButton[^>]*\bcue=/.test(s.text));
    expect(withCue.map((s) => s.path).sort()).toEqual(["src/app/b/[id]/page.tsx", "src/app/b/[id]/result/share-button.tsx"]);
    for (const s of withCue) expect(s.text).toMatch(/<CopyButton[^>]*label="Share"[^>]*cue="tick"/);
  });
  it("never awaits feel and never reads its result", () => expect(sources.filter((s) => /await\s+feel\(|=\s*feel\(|feel\([^)]*\)\s*\.then/.test(s.text)).map((s) => s.path)).toEqual([]));
  it("keeps the lazy markers out of every first-load file", () => {
    const home: Record<string, RegExp> = { "data-feel-audio": /feel-audio\.ts$/, "data-fx-layer": /fx\/fx-layer\.ts$/, "data-confetti-root": /fx\/confetti\.ts$/, "data-feel-sheet": /shell\/feel-sheet\.tsx$/ };
    for (const [marker, file] of Object.entries(home)) expect(sources.filter((s) => s.text.includes(marker) && !file.test(s.path)).map((s) => s.path), marker).toEqual([]);
  });
  it("feel.ts reaches feel-audio only through import()", () => {
    const src = readFileSync("src/lib/feel.ts", "utf8");
    expect(src).toMatch(/import\("\.\/feel-audio"\)/);
    expect(src).not.toMatch(/^import (?!type)[^;]*feel-audio/m);
  });
});
