import "server-only";
import { cache } from "react";
import { getSessionUser, type SessionUser } from "./session";
import type { Role } from "@/domain/types";
import { isFlightColour, type FlightColour } from "@/domain/flights";

export type Viewer = { id: string; handle: string | null; displayName: string | null; role: Role; email: string; flightColour: FlightColour };

/** Never throws: the root layout builds the viewer on every route, so a colour the palette does not know reads as blue. */
export function toViewer(u: SessionUser): Viewer {
  return { id: u.id, handle: u.handle, displayName: u.displayName, role: u.role as Role, email: u.email, flightColour: isFlightColour(u.flightColour) ? u.flightColour : "blue" };
}

/** Per-request viewer for the shell and onboarding: built from the row getCaller already upserted. */
export const getSessionViewer = cache(async (): Promise<Viewer | null> => {
  const u = await getSessionUser();
  return u ? toViewer(u) : null;
});
