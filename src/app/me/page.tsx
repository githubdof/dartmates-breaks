import Link from "next/link";
import { requireCaller } from "@/auth/session";
import { getSessionViewer } from "@/auth/viewer";
import { db } from "@/db/client";
import { myLines } from "@/domain/lines/queries";
import { myFlight } from "@/domain/users/queries";
import { breakPhotos, type BreakPhotos, type PhotoView } from "@/domain/photos/queries";
import { leadSrcs } from "@/photos/lead-srcs";
import { photoStorage } from "@/storage/photo-storage";
import { viewerZone } from "@/lib/zone";
import { MyBreakCard } from "@/components/me/my-break-card";
import { MeNotes } from "@/components/me/me-notes";
import { MyHistoryRow } from "@/components/me/my-history-row";
import { DartAvatar } from "@/components/dart-avatar";
import { toCardProps } from "./card-props";
import { wallViewport } from "../wall";

export const metadata = { title: "My lines" };
/** A wall route from Enamel phase 3 (neutral): the browser chrome follows the page. */
export const viewport = wallViewport;

export default async function MyLinesPage() {
  const caller = await requireCaller("/me");
  const now = new Date();
  const zone = await viewerZone();
  const { groups, flight, photos } = await db.transaction(async (tx) => {
    const groups = await myLines(tx, caller.id, now);
    // This caller holds a line in each break here, so they see what a holder sees. /me never marks a notice seen:
    // the break page does, when the holder opens it.
    const holder = { id: caller.id, isHost: false, isHolder: true, isAdmin: false };
    const photos = new Map<string, BreakPhotos>();
    for (const g of groups) if (!g.earlier) photos.set(g.breakId, await breakPhotos(tx, g.breakId, holder));
    return { groups, flight: await myFlight(tx, caller.id), photos };
  });
  // A holder's live photos are public-bucket only, so the lead is a public URL (leadSrcs refuses anything else).
  const leads = new Map<string, PhotoView>();
  for (const [id, p] of photos) if (p.live[0]) leads.set(id, p.live[0]);
  const srcs = await leadSrcs(photoStorage(), leads, 160);
  // The viewer's own handle, for the initials on their own cells (K7) and the heading. Cached for the request: no query.
  const handle = (await getSessionViewer())?.handle ?? null;
  const me = { flight, handle };
  const current = groups.filter((g) => !g.earlier).map((g) => {
    const p = photos.get(g.breakId);
    return toCardProps(g, now, zone, me, { photo: srcs.get(g.breakId) ?? null, notice: p?.unseen ? p.notice : null });
  });
  const earlier = groups.filter((g) => g.earlier).map((g) => toCardProps(g, now, zone, me));
  return (
    // The neutral wall (Enamel §5.6): each current break is a strip of its host's felt. No totals anywhere (Mosaic §9).
    <main data-wall className="mx-auto max-w-[600px] space-y-4 px-4 py-6 sm:px-6" style={{ color: "var(--board-text)" }}>
      <div data-testid="me-head" className="flex items-center gap-3">
        <DartAvatar colour={flight.colour} size={56} />
        <h1 className="font-shoulders text-wall-title min-w-0 break-words">{handle ? `@${handle}` : "My lines"}</h1>
      </div>
      <MeNotes>
      {groups.length === 0 && (
        // Never a sentence alone on the wall: your dart stands beside it.
        <div className="flex items-center gap-4">
          <DartAvatar colour={flight.colour} size={72} />
          <p className="min-w-0" style={{ color: "var(--board-text-2)" }} data-testid="me-empty">
            No lines yet. <Link href="/breaks" className="inline-flex min-h-11 items-center underline underline-offset-4">Browse breaks</Link> to find one.
          </p>
        </div>
      )}
      {current.length > 0 && <ul className="space-y-3">{current.map((c) => <MyBreakCard key={c.breakId} {...c} />)}</ul>}
      {earlier.length > 0 && (
        <details className="rounded-card border border-wire bg-card text-ink" data-testid="me-earlier">
          <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">Earlier</summary>
          <ul className="divide-y divide-wire px-4 pb-2">
            {earlier.map((c) => <MyHistoryRow key={c.breakId} breakId={c.breakId} title={c.title} status={c.status} stateLine={c.stateLine} />)}
          </ul>
        </details>
      )}
      </MeNotes>
    </main>
  );
}
