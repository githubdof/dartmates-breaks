import "server-only";
import { cache } from "react";
import { db } from "@/db/client";
import { getCaller } from "@/auth/session";
import { getBreakPage, type BreakPage } from "@/domain/breaks/queries";
import { getDrawResult, lastFilledBefore, type DrawResult } from "@/domain/draws/queries";
import { breakPhotos, type BreakPhotos } from "@/domain/photos/queries";
import type { Caller } from "@/domain/types";
import { holderSet, photoViewer, type PhotoViewer } from "@/photos/viewer";

/**
 * One transaction per request for the result page; React cache shares it between generateMetadata, generateViewport
 * and the page. `data` is null when the break has no result to show. `closedAt` is when the board last closed before the
 * draw: its last `break.filled` event at or before the draw, else `breaks.filled_at`, else null (Enamel §5.6).
 */
export const loadResult = cache(async (id: string): Promise<{ caller: Caller | null; now: Date; data: { res: DrawResult; page: BreakPage; viewer: PhotoViewer | null; photos: BreakPhotos; closedAt: Date | null } | null }> => {
  const caller = await getCaller();
  const now = new Date();
  const data = await db.transaction(async (tx) => {
    const res = await getDrawResult(tx, id);
    if (!res) return null;
    const page = await getBreakPage(tx, id);
    if (!page) return null;
    // The holders of a drawn break are the owners of its entries. No Storage call inside the transaction.
    const viewer = photoViewer(caller, { hostId: page.break.hostId, holderIds: holderSet(res.entries.map((e) => e.ownerId)) });
    const closedAt = (await lastFilledBefore(tx, id, res.draw.createdAt)) ?? page.break.filledAt ?? null;
    return { res, page, viewer, photos: await breakPhotos(tx, id, viewer), closedAt };
  });
  return { caller, now, data };
});
