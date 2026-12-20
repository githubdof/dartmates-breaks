"use client";
import { useState, useSyncExternalStore } from "react";
import { FEEL_SERVER, feelSettings, onFeel, setFeel, type FeelSettings } from "@/lib/feel";
import { SOUND_LABEL, soundSaid } from "@/lib/feel-copy";

/** The viewer's sound and vibration settings. Off and off on the server and in the first client render. */
export function useFeel(): FeelSettings {
  return useSyncExternalStore(onFeel, feelSettings, () => FEEL_SERVER);
}

/**
 * The header's speaker button (Enamel §7), on every route: one tap turns sound on or off for good. It only calls
 * setFeel with its own click; the context, the confirming tick and the storage are setFeel's. Off is the slashed
 * shape, so the state never rests on colour; the name stays "Sound" and aria-pressed carries the state.
 */
export function SoundButton() {
  const { sound } = useFeel();
  const [said, setSaid] = useState("");
  return (
    <>
      <button
        type="button" data-testid="sound-toggle" aria-pressed={sound} aria-label={SOUND_LABEL}
        className="inline-flex size-11 items-center justify-center"
        onClick={(e) => { setFeel({ sound: !sound }, e); setSaid(soundSaid(!sound)); }}
      >
        <svg aria-hidden width="24" height="24"><use href={sound ? "#icon-sound" : "#icon-sound-off"} /></svg>
      </button>
      <span role="status" className="sr-only">{said}</span>
    </>
  );
}
