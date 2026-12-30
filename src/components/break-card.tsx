import Link from "next/link";
import type { FeedBreak, ThumbCell } from "@/domain/breaks/feed";
import { formatMoney } from "@/lib/money";
import { toGoText, trustText } from "@/components/break/frame-copy";
import { KitThumb } from "@/components/kit-thumb";
import { kitThumbCells } from "@/components/kit-thumb-model";
import { Plate } from "@/components/photos/plate";
import { Crest } from "@/components/crest";
import { stripAttrs } from "@/components/strip";
import type { PhotoSrc } from "@/photos/urls";

/**
 * A feed card (Mosaic §8; Enamel §5.6): a strip of its host's felt, the card's one link. The kit-framed thumbnail under
 * the break's lamp, then the title, "12 to go" in Big Shoulders, "$5 a line" and the host behind their 20 px crest. No fill bar: the framed thumbnail is the fill. The feed, the landing page and the host
 * profile all use it, so every card is framed in its own host's kit. With a lead photo the plate takes the thumbnail's
 * 108 px slot and the kit board shrinks to the corner, so the fill still shows and the caption never moves.
 * `hostLine={false}` on the host's own profile, where the page heading already names the host. The line reads as
 * hostedByText does; the record is one inline block, so in a narrow strip "New host." drops to its own line whole.
 */
export function BreakCard({ b, cells, photo, hostLine = true }: { b: FeedBreak; cells: ThumbCell[]; photo?: PhotoSrc | null; hostLine?: boolean }) {
  const hostRef = b.host.handle ? `@${b.host.handle}` : b.host.displayName ?? "the host";
  return (
    <li data-testid="break-card">
      <Link href={`/b/${b.id}`} className="strip flex items-center gap-3" {...stripAttrs(b.kit)}>
        <span data-testid="card-media" className={`relative block w-[108px] shrink-0${photo ? " h-[108px]" : ""}`}>
          {photo ? (
            <>
              <Plate photo={photo} size={96} surface="board" decorative />
              {/* overflow-hidden clips the thumbnail's lamp (it extends 12 px past the board) so no glow tints the photo (spec §8.0). */}
              <span data-testid="card-corner" className="absolute right-0 bottom-0 block overflow-hidden"><KitThumb cells={kitThumbCells(cells)} kit={b.kit} heat={b.heat} size={48} /></span>
            </>
          ) : (
            <KitThumb cells={kitThumbCells(cells)} kit={b.kit} heat={b.heat} size={96} />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span data-clamp className="line-clamp-2 font-semibold">{b.title}</span>
          <span className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-shoulders text-count tabular">{toGoText(b.open)}</span>
            <span className="text-small" style={{ color: "var(--board-text-2)" }}>{formatMoney(b.linePriceCents)} a line</span>
          </span>
          {hostLine && (
            <span className="flex items-start gap-1.5 text-small" style={{ color: "var(--board-text-3)" }}>
              <Crest kit={b.kit} size={20} />
              <span className="min-w-0">{`Hosted by ${hostRef}. `}<span className="inline-block">{`${trustText(b.host)}.`}</span></span>
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
