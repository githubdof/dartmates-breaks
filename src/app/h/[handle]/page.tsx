import type { Metadata, Viewport } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { db } from "@/db/client";
import { hostProfile } from "@/domain/breaks/queries";
import { feedThumbs, listFeed } from "@/domain/breaks/feed";
import { formatMonthYear } from "@/lib/time";
import { leadPhotos } from "@/domain/photos/queries";
import { leadSrcs } from "@/photos/lead-srcs";
import { photoStorage } from "@/storage/photo-storage";
import { BreakCard } from "@/components/break-card";
import { hostRecordLines, hostRecordText, pastText } from "@/components/break/frame-copy";
import { Crest } from "@/components/crest";
import { EmptyBoard } from "@/components/empty-board";
import { kitVars } from "@/components/grid/grid";
import { StatPlates } from "@/components/host/stat-plates";
import { feltOf, feltViewport } from "@/app/wall";

type Props = { params: Promise<{ handle: string }> };

function cleanHandle(raw: string): string {
  let s = raw;
  try { s = decodeURIComponent(raw); } catch { /* keep the raw segment */ }
  return s.replace(/^@/, "").slice(0, 40);
}

/** One transaction per request, shared by the metadata and the page. Public data only (hostProfile). */
const loadProfile = cache(async (raw: string) => {
  const d = await db.transaction(async (tx) => {
    const profile = await hostProfile(tx, cleanHandle(raw));
    if (!profile) return null;
    const now = new Date();
    const open = await listFeed(tx, { sort: "newest", hostHandle: profile.handle, now });
    const thumbs = await feedThumbs(tx, open.map((b) => b.id));
    return { profile, open, now, thumbs, leads: await leadPhotos(tx, open.map((b) => b.id)) };
  });
  if (!d) return null;
  const { leads, ...rest } = d;
  return { ...rest, srcs: await leadSrcs(photoStorage(), leads, 160) };
});

/** The browser chrome follows the room (Enamel §5.5): the host's felt, or the neutral wall for a 404. Shares the page's one transaction. */
export async function generateViewport({ params }: Props): Promise<Viewport> {
  const { handle } = await params;
  const d = await loadProfile(handle);
  return feltViewport(d ? d.profile.kit : null);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const d = await loadProfile(handle);
  return d ? { title: `@${d.profile.handle}`, description: hostRecordText(d.profile) } : {};
}

export default async function HostProfilePage({ params }: Props) {
  const { handle } = await params;
  const d = await loadProfile(handle);
  if (!d) notFound();
  const { profile, open, thumbs, srcs, now } = d;
  const [record, stall] = hostRecordLines(profile, now);
  return (
    // A felt room (Enamel §5.5): data-wall with the host's felt, so the header, the piping in the kit's light colour and
    // the cream focus ring all follow from the shipped [data-felt] rules. The banner is the room's top block, not a card.
    <main data-wall data-felt={feltOf(profile.kit)} className="mx-auto max-w-[600px] space-y-6 px-4 py-6 sm:px-6" style={{ ...kitVars(profile.kit), color: "var(--board-text)" }}>
      <section className="flex items-center gap-4">
        <span data-testid="host-crest" className="shrink-0"><Crest kit={profile.kit} size={64} /></span>
        <div className="min-w-0">
          {/* Big Shoulders 800 at 40 / 40; the longest handle wraps inside its column. */}
          <h1 className="font-shoulders text-wall-display break-words">@{profile.handle}</h1>
          {profile.displayName && profile.displayName !== profile.handle && <p style={{ color: "var(--board-text-2)" }}>{profile.displayName}</p>}
        </div>
      </section>
      <section aria-label="Record" className="space-y-3">
        {/* Counts only (Mosaic §9): no other state words, no money, no ranking against other hosts. Two plates once a
            break has run; before that the sentence stands in (never "0 breaks run"). */}
        <StatPlates breaksRun={profile.breaksRun} drawsVerified={profile.drawsVerified} />
        <div className="space-y-1">
          {profile.breaksRun === 0 && <p data-testid="host-record">{record}</p>}
          <p data-testid="profile-since">On Breaks since {formatMonthYear(profile.since)}.</p>
          {stall && <p data-testid="host-stall">{stall}</p>}
        </div>
      </section>
      <section aria-labelledby="open-breaks" className="space-y-3">
        <h2 id="open-breaks" className="text-headline font-semibold">Open breaks</h2>
        {open.length > 0 ? (
          <ul className="space-y-3">{open.map((b) => <BreakCard key={b.id} b={b} cells={thumbs.get(b.id) ?? []} photo={srcs.get(b.id) ?? null} hostLine={false} />)}</ul>
        ) : (
          // Never a sentence alone on the wall (Enamel §5.6).
          <div className="flex items-center gap-4">
            <EmptyBoard />
            <p className="min-w-0" style={{ color: "var(--board-text-2)" }}>No open breaks right now.</p>
          </div>
        )}
      </section>
      <p className="text-small" style={{ color: "var(--board-text-3)" }} data-testid="profile-past">{pastText(profile.pastCount)}</p>
    </main>
  );
}
