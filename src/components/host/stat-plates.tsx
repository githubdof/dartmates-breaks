import { plural } from "@/lib/list";

/**
 * The host's record as two stat plates (Enamel §5.6): each reads as a sentence, "7 breaks run", "7 draws verified".
 * Counts only: no money, no rate, no ranking. Nothing before the first run ("never 0 breaks run", Plan B); the page
 * keeps its "No breaks run yet." sentence then.
 */
export function StatPlates({ breaksRun, drawsVerified }: { breaksRun: number; drawsVerified: number }) {
  if (breaksRun === 0) return null;
  const numeral = "font-shoulders font-shoulders-black text-stat tabular";
  return (
    <div className="grid grid-cols-2 gap-[10px]">
      <p className="stat-plate" data-testid="stat-run"><b className={numeral}>{breaksRun}</b> <span>{plural(breaksRun, "break", "breaks")} run</span></p>
      <p className="stat-plate" data-testid="stat-verified"><b className={numeral}>{drawsVerified}</b> <span>{plural(drawsVerified, "draw", "draws")} verified</span></p>
    </div>
  );
}
