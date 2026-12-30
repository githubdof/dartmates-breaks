"use client";
import { useEffect } from "react";

export type Fx = typeof import("./fx-layer");

let fx: Fx | null = null, loading: Promise<Fx | null> | undefined;
/** Fetch the layer once. A failed fetch is forgotten, so the next ask tries again; it resolves null, never rejects. */
const ready = () => (loading ??= import("./fx-layer").then((m) => (fx = m), () => { loading = undefined; return null; }));
const api = { now: () => fx, ready };

/**
 * The fx layer's loader (Enamel §6.1): the layer is a lazy chunk, fetched at idle after hydration. `now()` is the
 * module if it has arrived, else null: a moment that finds null shows its final state without travel and never waits.
 * `ready()` is for the two once-per-viewer moments that may wait a beat. Leaving the page clears and removes the layer.
 */
export function useFx(): { now(): Fx | null; ready(): Promise<Fx | null> } {
  useEffect(() => {
    (window.requestIdleCallback || setTimeout)(() => void ready());
    return () => { fx?.unmount(); };
  }, []);
  return api;
}
