import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { createServerSupabase } from "./supabase";
import { db, type Tx } from "@/db/client";
import { users } from "@/db/schema";
import { env } from "@/lib/env";
import { appendEvent } from "@/domain/events";
import type { Caller } from "@/domain/types";

/** The caller fields, plus the flight colour for the shell's avatar (Enamel §5.4): one select, no second query. */
type UserRow = Pick<typeof users.$inferSelect, "id" | "role" | "handle" | "displayName" | "ageConfirmedAt" | "bannedAt" | "flightColour">;
/** What syncUser returns: the row plus the email, so the shell needs no second query. */
export type SessionUser = UserRow & { email: string };

export function toCaller(u: Omit<UserRow, "flightColour">): Caller {
  return { id: u.id, role: u.role as Caller["role"], onboarded: !!(u.handle && u.displayName && u.ageConfirmedAt), banned: u.bannedAt !== null };
}

/** Admin only when the email is listed AND confirmed (an unconfirmed address proves nothing). */
export function shouldPromote(email: string, emailConfirmedAt: string | null | undefined, adminEmails: string): boolean {
  if (!emailConfirmedAt || !email) return false;
  const admins = adminEmails.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return admins.includes(email.trim().toLowerCase());
}

/** How stale last_seen_at may get before a request writes it again. */
export const LAST_SEEN_EVERY = "5 minutes";

/**
 * Upsert the signed-in user; a promotion to admin also appends `user.role_changed`. The root layout calls this on
 * every request, so without a promotion the row is read first and returned as is (no write, no row lock) unless
 * last_seen_at is older than LAST_SEEN_EVERY or the email changed; only then, or for a new user or a promotion, does
 * the upsert run, and its `setWhere` still skips the write if a concurrent request just made it.
 */
export async function syncUser(tx: Tx, id: string, email: string, promote: boolean): Promise<SessionUser> {
  const cols = { id: users.id, email: users.email, role: users.role, handle: users.handle, displayName: users.displayName, ageConfirmedAt: users.ageConfirmedAt, bannedAt: users.bannedAt, flightColour: users.flightColour };
  if (!promote) {
    const [cur] = await tx.select({ ...cols, due: sql<boolean>`${users.lastSeenAt} is null or ${users.lastSeenAt} < now() - ${LAST_SEEN_EVERY}::interval or ${users.email} <> ${email}` })
      .from(users).where(sql`${users.id} = ${id}`);
    if (cur) {
      const { due, ...row } = cur;
      if (!due) return row;
    }
  }
  // A promotion needs the previous role: ensure the row exists, then lock it so concurrent
  // sign-ins record exactly one role change.
  let prev: { role: string } | undefined;
  if (promote) {
    await tx.insert(users).values({ id, email, lastSeenAt: sql`now()` }).onConflictDoNothing({ target: users.id });
    [prev] = await tx.select({ role: users.role }).from(users).where(sql`${users.id} = ${id}`).for("update");
  }
  const set = promote ? { role: "admin" } : {};
  const due = promote
    ? sql`${users.lastSeenAt} is null or ${users.lastSeenAt} < now() - ${LAST_SEEN_EVERY}::interval or ${users.email} <> excluded.email or ${users.role} <> 'admin'`
    : sql`${users.lastSeenAt} is null or ${users.lastSeenAt} < now() - ${LAST_SEEN_EVERY}::interval or ${users.email} <> excluded.email`;
  const [written] = await tx.insert(users).values({ id, email, lastSeenAt: sql`now()`, ...set })
    .onConflictDoUpdate({ target: users.id, set: { email, lastSeenAt: sql`now()`, ...set }, setWhere: due })
    .returning(cols);
  const row = written ?? (await tx.select(cols).from(users).where(sql`${users.id} = ${id}`))[0];
  if (prev && prev.role !== "admin") {
    await appendEvent(tx, { actorId: id, type: "user.role_changed", payload: { from: prev.role, to: "admin", reason: "admin_emails" } });
  }
  return row;
}

/** The signed-in user's row, upserted once per request (React cache). Null when signed out. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { id } = data.user;
  const email = data.user.email ?? "";
  const promote = shouldPromote(email, data.user.email_confirmed_at, env().ADMIN_EMAILS);
  return db.transaction((tx) => syncUser(tx, id, email, promote));
});

export const getCaller = cache(async (): Promise<Caller | null> => {
  const u = await getSessionUser();
  return u ? toCaller(u) : null;
});

export async function requireCaller(next = "/"): Promise<Caller> {
  const c = await getCaller();
  if (!c) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!c.onboarded) redirect(`/onboarding?next=${encodeURIComponent(next)}`);
  return c;
}
