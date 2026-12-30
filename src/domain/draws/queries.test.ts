import { describe, it, expect } from "vitest";
import { withTx } from "../../../tests/helpers/db";
import { makeUser, openBreakWithLines } from "../../../tests/helpers/fixtures";
import { events } from "@/db/schema";
import { lastFilledBefore } from "./queries";

describe("lastFilledBefore (Enamel §5.6, Review Focus 4)", () => {
  it("lastFilledBefore is the last fill at or before the draw: a refill counts, a later fill and another break's do not", async () => withTx(async (tx) => {
    const host = await makeUser(tx, { role: "host" });
    const b = await openBreakWithLines(tx, { hostId: host.id, lineCount: 4 });
    const other = await openBreakWithLines(tx, { hostId: host.id, lineCount: 4 });
    const neverFilled = await openBreakWithLines(tx, { hostId: host.id, lineCount: 4 });
    // Explicit times, one second apart: appendEvent would stamp them all with the transaction's time.
    const t1 = new Date("2026-12-20T20:00:00Z");
    const at = (s: number) => new Date(t1.getTime() + s * 1000);
    const t2 = at(1), t3 = at(2), t4 = at(4);
    await tx.insert(events).values([
      { breakId: b.id, type: "break.filled", createdAt: t1 },
      { breakId: b.id, type: "break.unfilled", createdAt: t2 },
      { breakId: b.id, type: "break.filled", createdAt: t3 },
      { breakId: other.id, type: "break.filled", createdAt: at(3) },
      { breakId: b.id, type: "break.filled", createdAt: at(5) }, // after the draw: never read
    ]);
    expect(await lastFilledBefore(tx, b.id, t4)).toEqual(t3);
    expect(await lastFilledBefore(tx, b.id, t3)).toEqual(t3); // "at or before"
    expect(await lastFilledBefore(tx, b.id, t2)).toEqual(t1);
    expect(await lastFilledBefore(tx, b.id, new Date(t1.getTime() - 1))).toBeNull();
    expect(await lastFilledBefore(tx, neverFilled.id, t4)).toBeNull();
  }));
});
