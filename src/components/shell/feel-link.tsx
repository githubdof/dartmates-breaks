"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { FEEL_TITLE } from "@/lib/feel-copy";

// The sheet's code is a separate chunk, fetched on the first tap (or earlier on hover, focus or touch).
const loadSheet = () => import("./feel-sheet");
const FeelSheet = dynamic(loadSheet, { ssr: false });

/** The footer's "Sound and vibration" link, on every page, signed in or not. Renders nothing of the sheet until tapped. */
export function FeelLink() {
  const [opened, setOpened] = useState(false);
  const [open, setOpen] = useState(false);
  const warm = () => { void loadSheet().catch(() => {}); };
  return (
    <>
      <button
        type="button" data-testid="feel-link" className="inline-flex min-h-11 items-center underline underline-offset-4"
        onPointerEnter={warm} onFocus={warm} onTouchStart={warm}
        // The sheet is mounted only once its chunk is here: a load that fails leaves the link as it was, to tap again.
        onClick={() => { void loadSheet().then(() => { setOpened(true); setOpen(true); }, () => {}); }}
      >
        {FEEL_TITLE}
      </button>
      {opened && <FeelSheet open={open} onClose={() => setOpen(false)} />}
    </>
  );
}
