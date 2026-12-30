import Link from "next/link";
import type { LatestRan } from "@/domain/breaks/feed";
import { KitThumb } from "@/components/kit-thumb";
import { kitThumbCells } from "@/components/kit-thumb-model";
import { stripAttrs } from "@/components/strip";

/**
 * The landing hero (Mosaic §8; Enamel §5.6): the newest ran break as a panel of its host's felt, one link to its
 * result. The glazed kit board at 200 px with its bulls, over the title, the top line and when it ran, on one left edge. Stacked: a
 * 212 px board beside text does not fit a 390 px phone. A ran break is closed, so the lamp is up. Never a holder.
 */
export function LandingHero({ hero, ran }: { hero: LatestRan; ran: string }) {
  return (
    <Link href={`/b/${hero.breakId}/result`} data-testid="hero" className="strip flex flex-col items-start gap-3" {...stripAttrs(hero.kit)}>
      <KitThumb cells={kitThumbCells(hero.cells, hero.places)} kit={hero.kit} heat={hero.heat} size={200} glazed />
      <span className="block w-full min-w-0 space-y-1">
        <span className="block font-semibold">{hero.title}</span>
        <span className="block text-small">Top spot: line {hero.topLine}.</span>
        <span className="block text-small" style={{ color: "var(--board-text-2)" }}>{ran} Anyone can check the draw.</span>
      </span>
    </Link>
  );
}
