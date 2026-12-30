/**
 * The empty board (Enamel §5.6): twelve numberless, unglazed slots, 160 px wide, beside every empty-state sentence so
 * none stands alone. No frame, kit, lamp or gloss. Decorative. Steel wire on the wall, --wire-strong on paper.
 */
export function EmptyBoard({ surface = "wall" }: { surface?: "wall" | "paper" }) {
  return (
    <span aria-hidden data-testid="empty-board" data-surface={surface} className="empty-board">
      {Array.from({ length: 12 }, (_, i) => <i key={i} />)}
    </span>
  );
}
