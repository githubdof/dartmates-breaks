export type IconName = "share" | "shield" | "grid" | "list" | "check" | "sent" | "clock" | "box";

/**
 * One icon from the sprite in the root layout (Enamel §5.5), in the current colour. Decorative: the words beside it
 * carry the meaning. Server markup only: never imported by a module the break page loads first (pieces.test.ts).
 * A detail cut into a silhouette (the shield's check, the clock's hands) takes --icon-key, the wall unless set.
 */
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden width={size} height={size} className="shrink-0"><use href={`#icon-${name}`} /></svg>;
}
