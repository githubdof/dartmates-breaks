import { useCallback, useEffect, useRef, useState } from "react";
import { ENDED, startReveal, type RevealHandlers } from "./reveal-clock";
import type { RevealPlan } from "./reveal-plan";

/**
 * The reveal's clock (Mosaic §7): `t` is ms since house lights down, Infinity the final state. The run's effect owns
 * the timers and returns their cancel as its cleanup, so a re-run of the effect (Strict Mode, Fast Refresh) restarts
 * the run and a real unmount stops it. `play` starts a run from house lights down; `skip` ends it at the final state.
 */
export function useRevealClock(plan: RevealPlan, handlers: Omit<RevealHandlers, "onTime"> & { /** A run starts, or starts again, from house lights down. */ onStart?: () => void }) {
  const [t, setT] = useState<number>(ENDED.t);
  // 0: no run. Each play takes the next number, so Replay restarts the effect even from a finished run.
  const [run, setRun] = useState(0);
  // The latest handlers, for the run's timers: written after each commit, never while rendering.
  const h = useRef(handlers);
  useEffect(() => { h.current = handlers; });
  const cancel = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (run === 0) return;
    const stop = startReveal(plan, {
      // startReveal reports time 0 once, as each run (or re-run of this effect) begins.
      onTime: (at) => { setT(at); if (at === 0) h.current.onStart?.(); },
      onStep: (s) => h.current.onStep(s),
      onEnd: () => { setT(ENDED.t); setRun(ENDED.run); h.current.onEnd(); },
      onStop: () => h.current.onStop(),
    }, { setTimeout: (fn, ms) => window.setTimeout(fn, ms), clearTimeout: (id) => window.clearTimeout(id) });
    cancel.current = stop;
    return stop;
  }, [run, plan]);

  const play = useCallback(() => { cancel.current?.(); setT(0); setRun((r) => r + 1); }, []);
  /** Cancel at once (no timer may land after the click), then the final state; the effect's cleanup is then a no-op. */
  const skip = useCallback(() => { cancel.current?.(); cancel.current = null; setT(ENDED.t); setRun(ENDED.run); }, []);
  return { t, play, skip };
}
