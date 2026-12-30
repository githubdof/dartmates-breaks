import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db/client";
import { feedHosts, feedThumbs, JUST_RAN_MAX, listFeed, ranBreaks, SHORT_FEED } from "@/domain/breaks/feed";
import { leadPhotos } from "@/domain/photos/queries";
import { leadSrcs } from "@/photos/lead-srcs";
import { photoStorage } from "@/storage/photo-storage";
import { BreakCard } from "@/components/break-card";
import { FeedFilters } from "@/components/feed-filters";
import { EmptyBoard } from "@/components/empty-board";
import { JustRan } from "@/components/just-ran";
import { FEED_CHIPS, feedHref, parseFeedParams, SORT_LABELS } from "./params";
import { wallViewport } from "@/app/wall";

export const metadata: Metadata = { title: "Browse breaks" };
/** A wall route from this task on: its browser chrome follows the page (Mosaic §8, recorded ruling 12). */
export const viewport = wallViewport;

type Props = { searchParams: Promise<{ sort?: string | string[]; host?: string | string[] }> };

export default async function FeedPage({ searchParams }: Props) {
  const params = parseFeedParams(await searchParams);
  const now = new Date();
  const { rows, thumbs, hosts, leads, ran } = await db.transaction(async (tx) => {
    const rows = await listFeed(tx, { sort: params.sort, hostHandle: params.host, now });
    // Under a short feed the wall is never left empty (Enamel §5.6): the newest ran breaks, this host's when one is picked.
    const ran = rows.length < SHORT_FEED ? await ranBreaks(tx, { limit: JUST_RAN_MAX, hostHandle: params.host }) : [];
    return { rows, ran, thumbs: await feedThumbs(tx, rows.map((r) => r.id)), hosts: await feedHosts(tx), leads: await leadPhotos(tx, rows.map((r) => r.id)) };
  });
  const srcs = await leadSrcs(photoStorage(), leads, 160);
  const sorts = FEED_CHIPS.map((s) => ({ value: s, label: SORT_LABELS[s], href: feedHref({ ...params, sort: s }) }));
  const hostOptions = [
    { value: "", label: "All hosts", href: feedHref({ ...params, host: null }) },
    ...hosts.map((h) => ({ value: h.handle, label: `@${h.handle}`, href: feedHref({ ...params, host: h.handle }) })),
  ];
  // A filtered host with no open break right now still shows as the selected option.
  if (params.host && !hosts.some((h) => h.handle === params.host)) {
    hostOptions.push({ value: params.host, label: `@${params.host}`, href: feedHref(params) });
  }
  const showHosts = hostOptions.length > 2 || params.host !== null;
  return (
    // A wall route (Mosaic §8): data-wall switches on Task 1's wall background (recorded ruling 12), so its text takes the wall inks.
    <main data-wall className="mx-auto max-w-[600px] space-y-4 px-4 py-6 sm:px-6" style={{ color: "var(--board-text)" }}>
      {/* Wall titles are Big Shoulders 800 (Mosaic §1.1): the page's one display title. */}
      <h1 className="font-shoulders text-wall-title font-extrabold">Browse breaks</h1>
      <FeedFilters sorts={sorts} sort={params.sort} hosts={showHosts ? hostOptions : null} host={params.host ?? ""} />
      {rows.length > 0 ? (
        <ul aria-label="Open breaks" className="space-y-3">
          {rows.map((b) => <BreakCard key={b.id} b={b} cells={thumbs.get(b.id) ?? []} photo={srcs.get(b.id) ?? null} />)}
        </ul>
      ) : (
        // Never a sentence alone on the wall (Enamel §5.6): the empty board sits beside it.
        <div className="flex items-center gap-4">
          <EmptyBoard />
          <p className="min-w-0" style={{ color: "var(--board-text-2)" }} data-testid="feed-empty">
            {params.host ? (
              <>@{params.host} has no open breaks right now. <Link href={feedHref({ ...params, host: null })} className="inline-flex min-h-11 items-center underline underline-offset-4">See all open breaks</Link></>
            ) : "No open breaks right now. Hosts post most evenings."}
          </p>
        </div>
      )}
      <JustRan items={ran} />
    </main>
  );
}
