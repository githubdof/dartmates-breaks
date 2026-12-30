"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, type ButtonVariant } from "./button";
import { feel, type Cue } from "@/lib/feel";

/**
 * `cue` is what the tap itself is answered with (Share ticks, Enamel §6.2); without one the button makes no cue. `icon` is
 * a node the server page builds (Share's icon, Enamel §5.5) and sits before the resting label: this file imports no icon.
 */
export function CopyButton({ value, label = "Copy", copiedLabel = "Copied", variant = "secondary", full = false, testId, onFail, cue, icon }: { value: string; label?: string; copiedLabel?: string; variant?: ButtonVariant; full?: boolean; testId?: string; onFail?: () => void; cue?: Cue; icon?: ReactNode }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  // One reset timer at a time: a second tap restarts the 2 s instead of being cut short by the first tap's timer.
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);
  async function copy(e: React.MouseEvent<HTMLButtonElement>) {
    if (cue) feel(cue, e);
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed"); // clipboard blocked (some in-app browsers): the caller can show the value selected
      onFail?.();
    }
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { timer.current = null; setState("idle"); }, 2000);
  }
  return (
    <>
      <Button variant={variant} full={full} onClick={copy} data-testid={testId}>
        {state === "copied" ? copiedLabel : state === "failed" ? "Copy failed. Select it instead." : <>{icon}{label}</>}
      </Button>
      <span role="status" aria-live="polite" className="sr-only">{state === "copied" ? `${copiedLabel}.` : state === "failed" ? "Copy failed. Select it instead." : ""}</span>
    </>
  );
}
