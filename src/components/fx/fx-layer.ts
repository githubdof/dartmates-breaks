/**
 * The fx layer (Enamel §6.1): one fixed, aria-hidden, pointer-events: none layer on <body>, outside the board frame,
 * holding the only pieces that may travel across the board on the break page and the result (L4): one claim dart, one
 * paid check mark, one impact ring. This module is lazy (use-fx.ts fetches it at idle); until it arrives a moment shows
 * its final state without travel, and nothing waits for it.
 *
 * Plain DOM and WAAPI, no React: each piece is made, moved once along one straight line and removed. Endpoints are read
 * once. Every function is a no-op under reduced motion and without a document, and none throws.
 */
import { MOTION, prefersReducedMotion } from "@/lib/motion";

export type Pt = { x: number; y: number };
export const centreOf = (r: { left: number; top: number; width: number; height: number }): Pt => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
/** The turn, in degrees, that points an upright drawing along from → to: 0 is up, clockwise. */
export const dartTurn = (from: Pt, to: Pt): number => (Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI;

const SVG = "http://www.w3.org/2000/svg";
/**
 * A travelling piece is square, centred on its point, and a little larger at launch. The claim dart is 40 px settling
 * to 32: at 28 it was lost over the board. The check mark is the mockup's 28 px disc, launched at 1.5.
 */
export const DART = { size: 32, launch: 1.25 } as const;
export const CHECK = { size: 28, launch: 1.5 } as const;
type Shape = { readonly size: number; readonly launch: number };

let layer: HTMLElement | undefined;
/** At most one of each on screen (§11): a second removes the first. */
const pieces: Partial<Record<"dart" | "check" | "ring", Element>> = {};
let stopConfetti: (() => void) | undefined;
/** Bumped by clear(): a confetti chunk that arrives after it starts nothing. */
let gen = 0;

const off = () => typeof document === "undefined" || prefersReducedMotion();

function mount(): HTMLElement {
  if (!layer?.isConnected) {
    layer = document.createElement("div");
    layer.className = "fx-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.setAttribute("data-fx-layer", ""); // this chunk's lazy marker (pnpm budget forbids it in first-load JS)
    layer.style.cssText = "position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden";
    document.body.appendChild(layer);
  }
  return layer;
}

function put(kind: "dart" | "check" | "ring", el: Element) {
  pieces[kind]?.remove();
  pieces[kind] = el;
  el.setAttribute("data-fx", kind);
  mount().appendChild(el);
}
const drop = (kind: "dart" | "check" | "ring", el: Element) => { el.remove(); if (pieces[kind] === el) delete pieces[kind]; };

function svg(size: number, inner: (s: SVGSVGElement) => void): SVGSVGElement {
  const s = document.createElementNS(SVG, "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", String(size)); s.setAttribute("height", String(size));
  s.style.overflow = "visible";
  inner(s);
  return s;
}
const child = (s: SVGSVGElement, tag: string, attrs: Record<string, string>) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  s.appendChild(el);
};

/**
 * One straight line, once: from → to over --dur-fly, a little larger at the start (the mockup's fly). The pace is even:
 * easing in, the piece sat by the button for three frames and crossed the board in two, which read as a jump. Moving
 * the same distance every frame, it is seen travelling for the whole 180 ms.
 */
function fly(kind: "dart" | "check", el: Element, from: Pt, to: Pt, turn: number, { size, launch }: Shape) {
  const at = (p: Pt, scale: number) => `translate(${p.x - size / 2}px,${p.y - size / 2}px) rotate(${turn}deg) scale(${scale})`;
  put(kind, el);
  const a = el.animate([{ transform: at(from, launch), opacity: 0.9 }, { transform: at(to, 1), opacity: 1 }], { duration: MOTION.fly, easing: "linear", fill: "forwards" });
  a.onfinish = a.oncancel = () => drop(kind, el);
}

/**
 * The claim's one dart (Enamel §4a): the drawn dart in the viewer's colour, pointing along its path. Its keyline is
 * cream, which reads on felt, inside a thin ink line, which reads on the cream cells it crosses: four hard-edged
 * copies of the drawing, 1 px each way, with no blur radius.
 */
export function flyDart(from: Pt, to: Element, colour: string): void {
  if (off()) return;
  try {
    const end = centreOf(to.getBoundingClientRect());
    const s = svg(DART.size, (el) => child(el, "use", { href: "#dart" }));
    s.style.color = colour;
    s.style.setProperty("--dart-key", "var(--board-cream)");
    s.style.filter = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => `drop-shadow(${x}px ${y}px 0 var(--board-ink))`).join(" ");
    fly("dart", s, from, end, dartTurn(from, end), DART);
  } catch { /* no travel: the cells still set */ }
}

/**
 * The claim's dart, for the break page (the look-ups live here, in the lazy chunk, so the page keeps one call): from
 * where the claim button was to line `line` on `board`, in the colour that cell now shows, which is the viewer's own.
 * Anything missing (the board is showing as a list, the cell carries no colour) means no dart; the cells still set.
 */
export function claim(from: { left: number; top: number; width: number; height: number } | null, board: Element | null, line: number): void {
  if (off()) return;
  try {
    const cell = board?.querySelector<HTMLElement>(`[data-cell="${line}"]`);
    const colour = cell?.style.getPropertyValue("--face");
    if (from && cell && colour) flyDart(centreOf(from), cell, colour);
  } catch { /* no travel */ }
}

/** The paid check mark: a cream disc with an ink check, from the centre of one element to the centre of another. */
export function flyCheck(from: Element, to: Element): void {
  if (off()) return;
  try {
    const s = svg(CHECK.size, (el) => {
      child(el, "circle", { cx: "12", cy: "12", r: "10.3", fill: "var(--board-cream)", stroke: "var(--board-ink)", "stroke-width": "1.3" });
      child(el, "path", { d: "M6.9 12.4 L10.7 16.3 L17.6 8.1", fill: "none", stroke: "var(--board-ink)", "stroke-width": "2.6", "stroke-linecap": "round", "stroke-linejoin": "round" });
    });
    fly("check", s, centreOf(from.getBoundingClientRect()), centreOf(to.getBoundingClientRect()), 0, CHECK);
  } catch { /* no travel */ }
}

/**
 * Lines ticked paid, for the break page (the look-ups live here, as claim's do): one check mark from the host's crest
 * on the "Hosted by" line to line `line` on `board`. Anything missing (the board is showing as a list) means no mark.
 */
export function paid(board: Element | null, line: number): void {
  if (off()) return;
  try {
    const host = document.querySelector("[data-host-line]"), cell = board?.querySelector(`[data-cell="${line}"]`);
    if (host && cell) flyCheck(host.firstElementChild ?? host, cell);
  } catch { /* no travel */ }
}

/** One cream ring growing from the centre of `at` (the `ring` keyframe in globals.css moves it). */
export function ring(at: Element): void {
  if (off()) return;
  try {
    const c = centreOf(at.getBoundingClientRect());
    const el = document.createElement("i");
    el.className = "fx-ring";
    el.style.left = `${c.x}px`; el.style.top = `${c.y}px`;
    el.onanimationend = el.onanimationcancel = () => drop("ring", el);
    put("ring", el);
  } catch { /* no ring */ }
}

/** One shake on x, 2 px, the same as every other shake. The element is not in the layer; it is only moved from here. */
export function shake(el: Element): void {
  if (off()) return;
  try { el.animate([{ translate: "2px 0", offset: 0.25 }, { translate: "-2px 0", offset: 0.75 }, { translate: "0 0" }], MOTION.shake); } catch { /* no shake */ }
}

/** Preloads the confetti chunk, so the celebration's frame carries no chunk load (§11). */
export function warm(): void {
  if (off()) return;
  void import("./confetti").catch(() => {});
}

/** Confetti over the board, once: `pieces` strips for `ms`. A second call stops the first. */
export function celebrate(frame: Element, pieces: number, ms: number): void {
  if (off()) return;
  const mine = gen;
  void import("./confetti").then((m) => {
    if (mine !== gen) return;
    stopConfetti?.();
    stopConfetti = m.startConfetti(frame, pieces, ms);
  }).catch(() => {});
}

/** What a full board gets (Enamel §6.2): 40 strips for 1.2 s. Constants: nothing about the break or the viewer scales them. */
export const FULL = { pieces: 40, ms: 1200 } as const;

/**
 * Board fills, for the break page, once per viewer (the page decides that; the look-ups and timing live here). It is
 * given the board and nothing else, so it is the same for every viewer (L3, K10): the glaze pass, switched on by
 * data-celebrate on the board's wrapper and then removed, so List and back never replays it; and then confetti over
 * the whole board. One after the other, so each is seen: the band holds at rest for one beat and goes once round for
 * --dur-glaze (globals.css), the attribute stays for both, and the confetti starts as the band comes to rest. Falling
 * from the first frame, the strips covered the pass. No cell is touched. A board showing as a list, or one that has
 * left the page while this chunk was on its way or during the pass, gets nothing more: the glaze is already at rest.
 */
export function filled(board: Element | null): void {
  if (off() || !board?.isConnected) return;
  try {
    const frame = board.querySelector(".board-frame");
    if (!frame) return;
    const mine = gen;
    board.setAttribute("data-celebrate", "");
    window.setTimeout(() => board.removeAttribute("data-celebrate"), MOTION.beat + MOTION.glaze);
    window.setTimeout(() => { if (mine === gen && frame.isConnected) celebrate(frame, FULL.pieces, FULL.ms); }, MOTION.beat + MOTION.glaze);
  } catch { /* the glaze stays at rest */ }
}

/** Every piece and the canvas, now (Skip, a page that goes away). */
export function clear(): void {
  gen++;
  try {
    stopConfetti?.(); stopConfetti = undefined;
    for (const k of ["dart", "check", "ring"] as const) { pieces[k]?.remove(); delete pieces[k]; }
  } catch { /* nothing to clear */ }
}

export function unmount(): void {
  clear();
  try { layer?.remove(); } catch { /* already gone */ }
  layer = undefined;
}

// As the layer arrives (at idle after hydration, use-fx.ts): fetch the confetti too, so neither celebration's frame
// carries a chunk load (§11). A no-op under reduced motion and without a document.
warm();
