/**
 * The one canvas (Enamel §6.3, §11): plain strips falling from the board's top edge, across its whole width, once. This
 * module is lazy: only fx-layer.ts reaches it, through import().
 *
 * The rule it keeps (Enamel §3, K10; §9 row 5): it is given the board, a piece count and a duration, and reads the
 * kit's two colours and cream from the board. Nothing here knows a line, a person or a result, so it cannot gather on
 * one spot or take anybody's colour, and every viewer gets the same fall.
 */
export type Piece = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: 0 | 1 | 2; ph: number };

/** Half the pieces on four cores or fewer (§11). */
export const pieceCount = (asked: number, cores: number | undefined): number => (cores !== undefined && cores <= 4 ? Math.round(asked / 2) : asked);

/** Every piece starts on the rectangle's top edge (up to 30 px above it), anywhere along its width, moving up and out. */
export function confettiPieces(rect: { left: number; top: number; width: number }, count: number, rand: () => number): Piece[] {
  return Array.from({ length: count }, (_, i): Piece => ({
    x: rect.left + rand() * rect.width, y: rect.top - rand() * 30, vx: (rand() - 0.5) * 150, vy: -80 - rand() * 190,
    r: rand() * 6.3, vr: (rand() - 0.5) * 12, w: 4 + rand() * 3, h: 9 + rand() * 7, c: (i % 3) as 0 | 1 | 2, ph: rand() * 6.3,
  }));
}

/**
 * One strip, drawn about the origin. The kit's dark is the felt's own hue, so on the felt a dark strip was lost: it
 * carries a 1 px cream edge, cream first and the strip over it. The same three colours, in the same turn; no fourth.
 */
export function drawPiece(g: Pick<CanvasRenderingContext2D, "fillStyle" | "fillRect">, p: Pick<Piece, "w" | "h" | "c">, colours: readonly string[]): void {
  if (p.c === 0) { g.fillStyle = colours[2]; g.fillRect(-p.w / 2 - 1, -p.h / 2 - 1, p.w + 2, p.h + 2); }
  g.fillStyle = colours[p.c]; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
}

const FADE_MS = 350;

/** Starts the fall over the viewport and returns its stop. The canvas removes itself at `ms`; nothing loops. */
export function startConfetti(frame: Element, pieces: number, ms: number): () => void {
  let cv: HTMLCanvasElement | undefined;
  const stop = () => { cv?.remove(); cv = undefined; };
  try {
    cv = document.createElement("canvas");
    cv.setAttribute("data-confetti-root", ""); // this chunk's lazy marker (pnpm budget forbids it in first-load JS)
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:41";
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = w * dpr; cv.height = h * dpr;
    const g = cv.getContext("2d");
    if (!g) return stop;
    g.scale(dpr, dpr);
    const css = getComputedStyle(frame);
    const colours = ["--kit-dark", "--kit-light", "--board-cream"].map((v) => css.getPropertyValue(v).trim());
    const ps = confettiPieces(frame.getBoundingClientRect(), pieceCount(pieces, navigator.hardwareConcurrency), Math.random);
    document.body.appendChild(cv);
    let t0 = 0, last = 0;
    const tick = (t: number) => {
      if (!cv?.isConnected) return;
      if (!t0) t0 = last = t;
      const dt = Math.min(0.034, (t - last) / 1000), el = t - t0;
      last = t;
      if (el >= ms) { stop(); return; }
      g.clearRect(0, 0, w, h);
      g.globalAlpha = el > ms - FADE_MS ? Math.max(0, (ms - el) / FADE_MS) : 1;
      for (const p of ps) {
        p.vy += 620 * dt; p.vx *= 0.992; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.cos(p.ph + el / 110));
        drawPiece(g, p, colours); g.restore();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    // A tab that is hidden stops its frames: the timer still takes the canvas away on time.
    window.setTimeout(stop, ms + 50);
  } catch { stop(); /* no canvas here: no confetti */ }
  return stop;
}
