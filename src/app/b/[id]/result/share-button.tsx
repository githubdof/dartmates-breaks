"use client";
import { useState, type ReactNode } from "react";
import { CopyButton } from "@/components/copy-button";
import { CopyField } from "@/components/copy-field";

/**
 * Copies the share text; when the clipboard is blocked, shows the text in a selectable field instead. A fragment: the
 * button sits in Replay's row (Enamel §5.6) and the fallback field takes a full row of its own under it. The icon is
 * built by the server page, so no icon code reaches a client module.
 */
export function ShareButton({ value, icon }: { value: string; icon?: ReactNode }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <CopyButton value={value} label="Share" copiedLabel="Copied" testId="share" cue="tick" onFail={() => setFailed(true)} icon={icon} />
      {failed && <div className="w-full rounded-card border border-wire bg-card p-3 text-ink"><CopyField label="Share text" value={value} /></div>}
    </>
  );
}
