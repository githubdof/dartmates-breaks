import { requireCaller } from "@/auth/session";
import { db } from "@/db/client";
import { accountOf } from "@/domain/users/queries";
import { nameLocked } from "@/domain/users/commands";
import { Button } from "@/components/button";
import { DartAvatar } from "@/components/dart-avatar";
import { FeelLink } from "@/components/shell/feel-link";
import { FEEL_TITLE, SOUND_NOTE } from "@/lib/feel-copy";
import { AccountForm } from "./form";
import { FlightPicker } from "./flight-picker";
import { KitPicker } from "./kit-picker";
import { signOutAction } from "./actions";

export const metadata = { title: "Your account" };

export default async function AccountPage() {
  // A half-set-up account goes to onboarding first (requireCaller), which can now finish it.
  const caller = await requireCaller("/account");
  const account = await db.transaction((tx) => accountOf(tx, caller.id));
  return (
    <main className="mx-auto max-w-[400px] space-y-8 px-4 py-6">
      <h1 className="font-condensed text-title font-semibold">Your account</h1>
      {/* Your avatar (Enamel §5.4): the dart in your saved colour, shown only to you. It follows a save on the page's own refresh. */}
      {account && <div className="flex"><DartAvatar colour={account.flight.colour} size={56} /></div>}
      <AccountForm
        handle={account?.handle ?? ""}
        displayName={account?.displayName ?? ""}
        paymentName={account?.paymentName ?? ""}
        locked={account ? nameLocked(account.createdAt, new Date()) : false}
      />
      {account && <FlightPicker current={account.flight} handle={account.handle} />}
      {account && (caller.role === "host" || caller.role === "admin") && <KitPicker current={account.kit} />}
      {/* Sound and vibration (Enamel §7): the footer's link again, under its own heading. Each FeelLink mounts its own sheet on the first tap. */}
      <section data-testid="account-feel" className="space-y-1">
        <h2 className="text-headline font-semibold">{FEEL_TITLE}</h2>
        <p className="text-small text-ink-2">{SOUND_NOTE}</p>
        <FeelLink />
      </section>
      <form action={signOutAction}>
        <Button type="submit" variant="secondary" data-testid="sign-out">Sign out</Button>
      </form>
    </main>
  );
}
