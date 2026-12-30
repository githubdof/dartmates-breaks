"use client";
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FLIGHT_COLOURS, type HeatStep, type Kit } from "@/domain/flights";
import type { Place } from "@/domain/draws/places";
import { Grid } from "@/components/grid/grid";
import { GRID_MAX_W, gridTier } from "@/components/grid/layout";
import { CallerBanner } from "@/components/break/caller-banner";
import { Button } from "@/components/button";
import { useFx } from "@/components/fx/use-fx";
import { useFeel } from "@/components/shell/sound-button";
import { feel, feelStop, setFeel, type FeelEvent } from "@/lib/feel";
import { soundSaid } from "@/lib/feel-copy";
import { MOTION, prefersReducedMotion } from "@/lib/motion";
import type { ResultCell } from "./board-cells";
import { DART_TIP, dartAngle, dartAt, easeIn } from "./dart";
import { bannerText, placeCall, revealPlan, revealStateAt } from "./reveal-plan";
import { readGate } from "./reveal-clock";
import { REPLAY, soundPlate } from "./reveal-copy";
import { CELEBRATION, GHOSTS, ghostAt, revealCues } from "./reveal-cues";
import { useRevealClock } from "./use-reveal-clock";

type Props = {
  breakId: string;
  lineCount: number;
  /** The viewer's view of the board (member or kit, §6), won places set: the final state, server-rendered. */
  cells: ResultCell[];
  kit: Kit;
  heat: HeatStep;
  /** The audited order, top spot first. */
  order: number[];
  /** The prize places (placesOf, Task 6): one dart each, 3rd first. */
  places: readonly Place[];
  handleOf: Record<number, string>;
  hostName: string;
  view: "member" | "kit";
  /** "Top spot: line 7" and the winner's handle: in the DOM from the start, out of sight while the reveal plays. */
  headline: ReactNode;
  /** The full order and anything else that would spoil the throws. */
  after: ReactNode;
  /** The page's Share button: it sits in Replay's row, after the sound plate (Enamel §5.6). */
  share?: ReactNode;
  /** A static line under the caller's banner ("Ran … after the board closed."): a slot, not a step of the plan. */
  note?: ReactNode;
};

/** The reveal's dart, as shipped. The same drawing is the two ghosts that trail it. */
const DART = (
  <>
    <path d="M0 7 L14 3 L14 11 Z" fill="var(--board-cream)" />
    <path d="M14 5 h20 v4 h-20 z" fill="var(--board-steel)" />
    <path d="M34 5.5 h16 v3 h-16 z" fill="var(--board-steel)" />
    <path d="M50 7 L56 7" stroke="var(--board-steel)" strokeWidth={1.2} />
  </>
);
const DART_STYLE = { opacity: 0, transformOrigin: `${DART_TIP.x}px ${DART_TIP.y}px` };
const DART_CLASS = "pointer-events-none absolute top-0 left-0 z-30";

/**
 * The result page's reveal (Mosaic §7). The final state is server-rendered and readable without JavaScript. The
 * reveal plays once per viewer (Replay afterwards); reduced motion never plays it. Per-cell motion is CSS; the dart's
 * path is the one JS tween. The deal layer (chips, dart, banner) is aria-hidden; each call is announced politely.
 *
 * Enamel §6.2 adds what is heard and what moves around the board. The line (Enamel §3, K3; a break is a paid draw):
 * every such cue comes from revealCues(plan), which is given the plan and nothing else, and is carried out here with
 * nothing but that cue and the page's own elements. No cue reads the cells, a handle, the view or a place, so the
 * holder of the top spot and a stranger get the identical show, and every landing is the same landing. The automatic
 * first play never vibrates; a Replay is the viewer's own tap, kept in `tap`, and only through it is a landing felt (L2).
 */
export function Reveal(p: Props) {
  const plan = useMemo(() => revealPlan(p.order, p.places), [p.order, p.places]);
  const cues = useMemo(() => revealCues(plan), [plan]);
  const fx = useFx();
  const { sound } = useFeel();
  const [plateSaid, setPlateSaid] = useState("");
  const [canReplay, setCanReplay] = useState(false);
  const [ready, setReady] = useState(false);
  const [said, setSaid] = useState({ text: "", n: 0 });
  // Skip lifts the lights in one short fade (data-skip); the chips stay as the scorer's column once read out.
  const [skipped, setSkipped] = useState(false);
  const [played, setPlayed] = useState(false);
  // The impacts' own timers (each clears its cell's data-impact); the run's timers live in useRevealClock.
  const timers = useRef<number[]>([]);
  const raf = useRef<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const dart = useRef<SVGSVGElement>(null);
  const ghosts = useRef<(SVGSVGElement | null)[]>([]);
  /** The stage: the box around the board that takes the kick and the lamp pulse. Outside the board frame (journey-2). */
  const boards = useRef<HTMLDivElement>(null);
  /** The trusted event of the Replay tap that started this run; null in the automatic first play. */
  const tap = useRef<FeelEvent | null>(null);
  /** This throw has ghosts (the throw's cue asked for them). */
  const trailing = useRef(false);
  /** The last run reached its end by itself: its roar, its confetti and the bed's fade are left to finish. */
  const ended = useRef(false);
  /** Bumped when a run is cut short or a new one starts: a celebration still on its way for the old run is dropped. */
  const runs = useRef(0);
  const replayRef = useRef<HTMLDivElement>(null);
  const focusReplay = useRef(false);
  const gate = useRef<string | null>(null);

  const cellEl = (n: number) => stage.current?.querySelector<HTMLElement>(`[data-cell="${n}"]`) ?? null;

  const hideDarts = () => {
    trailing.current = false;
    for (const el of [dart.current, ...ghosts.current]) if (el) el.style.opacity = "0";
  };
  /** All sound within 60 ms, and every fx piece and the canvas now. */
  const hush = () => { feelStop(); fx.now()?.clear(); };

  /**
   * A run ended early or restarted: the dart, its ghosts, the impacts, the kick and their timers go with it, and so
   * do its sound and its fx pieces (a skipped reveal has no roar and no confetti). The clock also calls this when a
   * run has reached its end by itself; that run's celebration is left to finish.
   */
  const stop = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current.length = 0;
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    hideDarts();
    stage.current?.querySelectorAll<HTMLElement>("[data-impact]").forEach((el) => { delete el.dataset.impact; });
    boards.current?.removeAttribute("data-kick");
    if (!ended.current) { runs.current++; hush(); }
  };

  /** One neutral dart from the oche (bottom centre of the frame) to the cell: a straight line, one fixed angle, ease-in. */
  const throwDart = (n: number) => {
    const st = stage.current, el = dart.current, target = cellEl(n);
    if (!st || !el || !target) return;
    const frame = st.querySelector<HTMLElement>('[data-testid="board-frame"]') ?? st;
    const s0 = st.getBoundingClientRect(), f = frame.getBoundingClientRect(), c = target.getBoundingClientRect();
    const from = { x: f.left + f.width / 2 - s0.left, y: f.bottom - s0.top };
    const to = { x: c.left + c.width / 2 - s0.left, y: c.top + c.height / 2 - s0.top };
    const angle = dartAngle(from, to); // fixed once, here
    const start = performance.now();
    /** `at`: where the tip is; null puts the drawing out of sight where it was. */
    const put = (d: SVGSVGElement, at: { x: number; y: number } | null, opacity: number) => {
      if (at) d.style.transform = `translate(${at.x - DART_TIP.x}px, ${at.y - DART_TIP.y}px) rotate(${angle}deg)`;
      d.style.opacity = String(at ? opacity : 0);
    };
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / MOTION.throw), e = easeIn(k);
      put(el, dartAt(from, to, e), k < 1 ? 1 : 0);
      // The ghosts: the same drawing on the same line at the same angle, a fixed length behind (ghostAt), seen only
      // between the oche and the cell and gone at the landing. Moved here, by this tween, so they add no animation
      // of their own.
      GHOSTS.forEach((g, i) => {
        const d = ghosts.current[i];
        if (d) put(d, trailing.current ? ghostAt(from, to, e, g.behindPx) : null, g.opacity);
      });
      raf.current = k < 1 ? requestAnimationFrame(step) : null;
    };
    raf.current = requestAnimationFrame(step);
  };

  /**
   * Impact: the cell takes its won state (React, from `landed`); here it squashes, settles and shakes once. One size
   * for every place (K3): the attribute says a cell was hit and never which place it was hit for.
   */
  const impact = (n: number) => {
    const target = cellEl(n);
    hideDarts();
    if (!target) return;
    target.dataset.impact = "";
    timers.current.push(window.setTimeout(() => { delete target.dataset.impact; }, MOTION.squash + MOTION.throwSettle + MOTION.shake));
  };

  /** The landing's fx, the same for every landing: one ring from the cell, and the stage's 2 px kick with its lamp pulse. */
  const landing = (n: number) => {
    const target = cellEl(n), el = boards.current;
    if (target) fx.now()?.ring(target);
    if (!el) return;
    el.setAttribute("data-kick", "");
    timers.current.push(window.setTimeout(() => el.removeAttribute("data-kick"), MOTION.kick));
  };

  /** Carries out the cues of one step of the plan ("end": the plan's total). The cue is all it is given. */
  const carry = (step: number | "end") => {
    for (const c of cues) {
      if (c.step !== step) continue;
      if (c.sound) { if (c.buzz && tap.current) feel(c.sound, tap.current); else feel(c.sound); }
      if (c.fx === "preload") fx.now()?.warm();
      else if (c.fx === "ghosts") trailing.current = true;
      else if (c.fx === "landing") landing(c.cell as number);
      else if (c.fx === "celebrate") {
        const mine = runs.current;
        void fx.ready().then((f) => {
          const frame = stage.current?.querySelector('[data-testid="board-frame"]');
          if (f && frame && mine === runs.current) f.celebrate(frame, CELEBRATION.pieces, CELEBRATION.ms);
        });
      }
    }
  };

  const clock = useRevealClock(plan, {
    // The shipped clock sets no timer for a step at time 0 (lights down), so its cues are carried out as the run starts.
    onStart: () => plan.steps.forEach((x, i) => { if (x.at <= 0) carry(i); }),
    onStep: (x) => {
      if (x.kind === "throw") throwDart(x.number as number);
      if (x.kind === "land") impact(x.number as number);
      if (x.kind === "call") setSaid((v) => ({ text: placeCall(x.place as Place, x.number as number, p.handleOf[x.number as number]), n: v.n + 1 }));
      carry(plan.steps.indexOf(x));
    },
    onEnd: () => { focusReplay.current = true; ended.current = true; tap.current = null; carry("end"); },
    onStop: stop,
  });
  const { t } = clock;
  const playing = Number.isFinite(t);
  const s = revealStateAt(plan, t);

  const play = () => {
    setSkipped(false);
    setPlayed(true);
    clock.play();
    // A run that ended by itself may still be roaring, with its confetti in the air: a new run starts from quiet.
    runs.current++;
    hush();
    ended.current = false;
  };
  /**
   * Skip: the final state in the same frame, every bull in the DOM, the lights up in one short fade; focus goes to
   * Replay. All sound stops and the fx layer clears (the clock's stop): a skipped reveal has no roar and no confetti.
   */
  const skip = () => { focusReplay.current = true; setSkipped(true); clock.skip(); tap.current = null; };

  // The gate's play, as an effect event: the latest `play` without the gate effect re-running. Nobody tapped: no tap
  // is stored, so the automatic first play cannot vibrate.
  const playFromGate = useEffectEvent(() => { tap.current = null; play(); });
  // Leaving the page: whatever is still sounding stops (the fx layer and its canvas leave with useFx).
  useEffect(() => () => feelStop(), []);

  // Before paint, so neither a hard load (the gate script) nor a client navigation shows the result before the lights go
  // down. Read once per break (readGate): Strict Mode's re-run of this effect keeps the first run's decision, and the
  // run's own effect (useRevealClock) restarts the clock it cancelled.
  useLayoutEffect(() => {
    let store: Pick<Storage, "getItem" | "setItem">;
    try { store = window.localStorage; } catch { store = { getItem: () => "1", setItem: () => {} }; }
    const gateSays = readGate(gate, p.breakId, store, prefersReducedMotion());
    if (gateSays === null) return;
    setCanReplay(true);
    if (gateSays === "play") playFromGate();
    setReady(true);
  }, [p.breakId]);
  useLayoutEffect(() => { if (ready) delete document.documentElement.dataset.deal; }, [ready]);
  useEffect(() => {
    if (playing || !focusReplay.current) return;
    focusReplay.current = false;
    // Replay sits under the full order (§8): focus moves there without scrolling the finished board out of sight.
    replayRef.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [playing]);

  // The board as the throws have left it: a won cell keeps its pre-draw look until its dart lands. Computed each render
  // (at most 50 cells; Grid reads the array, never its identity).
  const landed = new Set(s.landed);
  const shown = p.cells.map((c) => (c.place !== null && !landed.has(c.number) ? { ...c, place: null } : c));

  const b = s.banner;
  const called = b?.kind === "call" ? shown.find((c) => c.number === b.number) ?? null : null;
  // Member view: the winner's flight beside the handle (§6, the one exception). Kit view: text, the place's colour.
  const flight = p.view === "member" && called ? called.flight : null;
  // Not a call: no rule, so the banner draws the host kit's dark (it sits outside the Grid's kitVars scope).
  const rule = b?.kind !== "call" ? undefined : flight ? FLIGHT_COLOURS[flight.colour].face : b.place === 1 ? "var(--red)" : "var(--green)";
  const text = b ? bannerText(b, { hostName: p.hostName, lines: p.lineCount, handleOf: p.handleOf }) : null;

  return (
    <section aria-labelledby="top-spot" data-reveal-final data-playing={playing || undefined} className="relative mt-2">
      <div data-reveal-text>{p.headline}</div>
      <div ref={stage} data-skip={skipped || undefined} className="relative mt-6">
        {/* The stage (Enamel §6.2): the board's own box, so the lamp pulse sits where the lamp does. The kick and the
            pulse animate this wrapper, an ancestor of the board frame: nothing new animates inside the frame. */}
        <div ref={boards} data-stage="" data-lights={s.lights ? "down" : undefined} className={`relative w-full ${GRID_MAX_W[gridTier(p.lineCount)]}`}>
          {/* The viewer's view (§6), the host's kit, and the lamp at the break's step (Grid draws it, Task 8). */}
          <Grid cells={shown} lineCount={p.lineCount} label="Lines" view={p.view} kit={p.kit} heat={p.heat} />
        </div>
        {GHOSTS.map((g, i) => (
          <svg key={g.behindPx} ref={(el) => { ghosts.current[i] = el; }} aria-hidden viewBox="0 0 56 14" width={56} height={14} className={DART_CLASS} style={DART_STYLE}>{DART}</svg>
        ))}
        <svg ref={dart} aria-hidden viewBox="0 0 56 14" width={56} height={14} className={DART_CLASS} style={DART_STYLE}>{DART}</svg>
      </div>
      <div className="mt-4 min-h-10">
        {text && <CallerBanner key={text} text={text} kit={p.kit} rule={rule} flight={flight} play={playing} />}
      </div>
      <div data-reveal-text>{p.note}</div>
      {(playing || played) && (
        <ol aria-hidden data-testid="deal" className="mt-3 flex min-h-7 flex-wrap gap-1">
          {p.order.slice(0, s.chips).map((n) => (
            <li key={n} className="rounded-input bg-[var(--board-wall-2)] px-1.5 py-0.5 font-condensed text-small font-semibold text-[color:var(--board-text-2)] tabular">{n}</li>
          ))}
        </ol>
      )}
      <p role="status" aria-live="polite" className="sr-only"><span key={said.n}>{said.text}</span></p>
      <div data-reveal-text>{p.after}</div>
      {/* §8 order: the full order, then Replay, then the page's Share. One row (Enamel §5.6): Replay, the sound plate,
          Share. Replay always reads "Replay" and never changes a setting; with sound off it replays in silence. The
          plate is the header button's setting and stays on screen through the reveal, so it can stop the sound.
          While the reveal plays Replay is out of sight and out of reach but keeps its place: if it left the row, the
          plate would slide under the finger that just tapped Replay, and a second tap would change the setting. */}
      <div ref={replayRef} className="mt-4 flex min-h-11 flex-wrap gap-3">
        {canReplay && <Button variant="secondary" className={playing ? "invisible" : ""} onClick={(e) => { if (prefersReducedMotion()) return; tap.current = e.nativeEvent; feel("replay", e); play(); }} data-testid="reveal-replay">{REPLAY}</Button>}
        <Button variant="secondary" onClick={(e) => { setFeel({ sound: !sound }, e); setPlateSaid(soundSaid(!sound)); }} data-testid="sound-plate">{soundPlate(sound)}</Button>
        <span role="status" className="sr-only">{plateSaid}</span>
        {p.share}
      </div>
      {/* Skip shows throughout the reveal (§7): over the headline's corner, which is hidden while it plays, so it stays
          in sight above the board (the full order below can run thousands of pixels) and takes no row of its own. */}
      {playing && (
        <div className="absolute top-0 right-0 z-20">
          <Button variant="secondary" onClick={skip} data-testid="reveal-skip">Skip</Button>
        </div>
      )}
    </section>
  );
}
