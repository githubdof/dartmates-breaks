import Link from "next/link";
import type { Viewer } from "@/auth/viewer";
import { DartAvatar } from "@/components/dart-avatar";
import { NavLinks } from "./nav-links";
import { showHeaderNav } from "./nav";
import { SignInLink } from "./sign-in-link";
import { SoundButton } from "./sound-button";

export function AppHeader({ viewer }: { viewer: Pick<Viewer, "handle" | "displayName" | "role" | "flightColour"> | null }) {
  const role = viewer?.role ?? null;
  return (
    <header className="app-header sticky top-0 z-10">
      <div className="mx-auto flex h-14 max-w-[960px] items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="inline-flex min-h-11 items-center font-condensed text-[22px] leading-none font-semibold">Breaks</Link>
        {showHeaderNav(role) && <nav aria-label="Main" className="hidden sm:block"><NavLinks role={role} variant="header" /></nav>}
        <div className="ml-auto flex items-center gap-1">
          <SoundButton />
          {viewer ? (
            <Link href="/account" data-testid="account-link" className="inline-flex min-h-11 min-w-11 items-center justify-center">
              <DartAvatar colour={viewer.flightColour} size={36} />
              <span className="sr-only">Your account, signed in as {viewer.handle ? `@${viewer.handle}` : "a new account"}</span>
            </Link>
          ) : (
            <SignInLink />
          )}
        </div>
      </div>
    </header>
  );
}
