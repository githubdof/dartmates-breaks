"use client";
import { useId, useState, useSyncExternalStore } from "react";
import { Sheet } from "@/components/sheet";
import { canVibrate, feel, setFeel } from "@/lib/feel";
import { FEEL_TITLE, SOUND_LABEL, SOUND_NOTE, VIBRATION_LABEL, VIBRATION_NOTE, soundSaid, vibrationSaid } from "@/lib/feel-copy";
import { useFeel } from "./sound-button";

const never = () => () => {};

function Row(p: { label: string; note: string; on: boolean; testId: string; onClick: (e: React.MouseEvent<HTMLButtonElement>) => void }) {
  const note = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="font-semibold">{p.label}</p>
        <p id={note} className="text-small text-ink-2">{p.note}</p>
      </div>
      <button type="button" role="switch" aria-checked={p.on} data-testid={p.testId} aria-label={p.label} aria-describedby={note} className="switch" onClick={p.onClick}>
        <span aria-hidden />
      </button>
    </div>
  );
}

/**
 * The "Sound and vibration" sheet (Enamel §7): two switches over the one stored setting. A lazy chunk, fetched by
 * FeelLink on the first tap; `data-feel-sheet` is its marker, which `pnpm budget` forbids in first-load JS.
 * The vibration row shows only where the browser can vibrate (not on iOS).
 */
export default function FeelSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { sound, haptics } = useFeel();
  const buzzes = useSyncExternalStore(never, canVibrate, () => false);
  const [said, setSaid] = useState("");
  return (
    <Sheet open={open} onClose={onClose} title={FEEL_TITLE} testId="feel-sheet">
      <div data-feel-sheet className="space-y-4 pb-4 text-body">
        <Row label={SOUND_LABEL} note={SOUND_NOTE} on={sound} testId="feel-sound" onClick={(e) => { setFeel({ sound: !sound }, e); setSaid(soundSaid(!sound)); }} />
        {buzzes && (
          // Turning it on is felt at once: the tick answers this tap.
          <Row label={VIBRATION_LABEL} note={VIBRATION_NOTE} on={haptics} testId="feel-haptics" onClick={(e) => { setFeel({ haptics: !haptics }); feel("tick", e); setSaid(vibrationSaid(!haptics)); }} />
        )}
        <p role="status" className="sr-only">{said}</p>
      </div>
    </Sheet>
  );
}
