import { useId } from "react";
import Link from "next/link";
import type { LatestRan } from "@/domain/breaks/feed";
import { KitThumb } from "@/components/kit-thumb";
import { kitThumbCells } from "@/components/kit-thumb-model";

/**
 * "Just ran" (Enamel §5.6): under a short feed, the newest ran breaks as 64 px glazed kit boards, so the wall is never
 * empty. Each links to its result and says the top line and the title: no handle, no prize, no time, never a flight.
 */
export function JustRan({ items }: { items: readonly LatestRan[] }) {
  const id = useId();
  if (items.length === 0) return null;
  return (
    <section data-testid="just-ran" aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-headline font-semibold">Just ran</h2>
      <ul className="flex flex-wrap gap-2">
        {items.map((r) => (
          <li key={r.breakId} data-testid="just-ran-item">
            <Link href={`/b/${r.breakId}/result`} className="flex min-h-11 flex-col gap-1 text-center" style={{ width: 76 }}>
              <KitThumb cells={kitThumbCells(r.cells, r.places)} kit={r.kit} heat={4} size={64} glazed />
              <span className="font-condensed font-semibold">Line {r.topLine}</span>
              <span className="line-clamp-2 text-micro" style={{ color: "var(--board-text-2)" }}>{r.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
