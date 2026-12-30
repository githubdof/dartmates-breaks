import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { FLIGHT_COLOURS, type Flight, type Kit } from "@/domain/flights";
import { Grid, type BoardCell } from "@/components/grid/grid";
import { Cell } from "@/components/grid/cell";
import type { CellData } from "@/components/grid/cell-label";
import { KitThumb } from "@/components/kit-thumb";
import type { ThumbTone } from "@/components/kit-thumb-model";
import { MiniCells } from "@/components/mini-cells";
import { BoardLegend } from "@/components/board-legend";
import { FillBar } from "@/components/fill-bar";
import { StatusPill } from "@/components/status-pill";
import { Banner } from "@/components/banner";
import { Button } from "@/components/button";
import { stripAttrs } from "@/components/strip";
import { EmptyBoard } from "@/components/empty-board";
import { Icon, type IconName } from "@/components/icon";
import { DartAvatar } from "@/components/dart-avatar";
import { StatPlates } from "@/components/host/stat-plates";
import { Demo } from "./demo";

export const metadata = { title: "Components" };
// Read per request: the e2e build (E2E_SECRET set, never on Vercel) opens this page for the density check.
export const dynamic = "force-dynamic";

const KIT: Kit = { dark: "plum", light: "lime" };
const KIT_VARS = { "--kit-dark": FLIGHT_COLOURS[KIT.dark].face, "--kit-light": FLIGHT_COLOURS[KIT.light].face } as CSSProperties;
const WALL: CSSProperties = { ...KIT_VARS, background: "var(--board-wall)", color: "var(--board-text)" };
const YOU: Flight = { colour: "yellow", shape: "kite" };
const THEM: Flight[] = [
  { colour: "blue", shape: "standard" }, { colour: "petrol", shape: "pear" }, { colour: "orange", shape: "slim" },
  { colour: "pink", shape: "kite" }, { colour: "lime", shape: "pear" }, { colour: "plum", shape: "slim" },
];
const BASE = { state: "open", mine: false, overdue: false, bonus: false, holder: null, flight: null, place: null } as const;
/** Member-view fixtures carry a holder, so the initials tag shows: yours and theirs. */
const cell = (number: number, o: Record<string, unknown> = {}) => ({ ...BASE, number, holder: o.flight ? (o.mine ? "bullseyebex" : "treble_tess") : null, ...o }) as CellData;

/** Every §5 state in the member view (holders, the host and admins see these). */
const MEMBER: { name: string; cell: CellData; selected?: boolean; struck?: boolean }[] = [
  { name: "Open", cell: cell(1) },
  { name: "Selected", cell: cell(2), selected: true },
  { name: "Sniped", cell: cell(3, { state: "taken", flight: THEM[0] }), struck: true },
  { name: "Claimed, others", cell: cell(4, { state: "taken", flight: THEM[1] }) },
  { name: "Yours, not sent", cell: cell(5, { state: "taken", mine: true, flight: YOU }) },
  { name: "Yours, sent", cell: cell(6, { state: "sent", mine: true, flight: YOU }) },
  { name: "Overdue, host view", cell: cell(7, { state: "taken", overdue: true, flight: THEM[2] }) },
  { name: "Paid, others", cell: cell(8, { state: "paid", flight: THEM[3] }) },
  { name: "Yours, paid", cell: cell(9, { state: "paid", mine: true, flight: YOU }) },
  { name: "Reserved for a mini", cell: cell(10, { state: "reserved" }) },
  { name: "Bonus", cell: cell(51, { state: "paid", bonus: true, flight: THEM[4] }) },
  { name: "Won, top spot", cell: cell(23, { state: "paid", flight: THEM[0], place: 1 }) },
  { name: "Won, 2nd", cell: cell(14, { state: "paid", flight: THEM[1], place: 2 }) },
  // Yours and won: named by its place alone, with no yours ring (Mosaic §5, recorded ruling 19).
  { name: "Won, 3rd, yours", cell: cell(31, { state: "paid", mine: true, flight: YOU, place: 3 }) },
];
/** The kit view (anyone not holding a line, and every public surface): no flight on any cell. */
const KIT_VIEW: { name: string; cell: CellData }[] = [
  { name: "Open", cell: cell(1) },
  { name: "Taken", cell: cell(2, { state: "taken" }) },
  { name: "Sent, shown as taken", cell: cell(3, { state: "sent" }) },
  { name: "Paid", cell: cell(4, { state: "paid" }) },
  { name: "Reserved for a mini", cell: cell(5, { state: "reserved" }) },
  { name: "Won, top spot", cell: cell(23, { state: "paid", place: 1 }) },
];

/** The 50-line board at 390 (Review Focus 5): a two-digit top spot, 2nd and 3rd, and a mix of every claimed state. */
const STATES = ["open", "taken", "sent", "paid", "open", "taken", "paid", "reserved"] as const;
const PLACES: Record<number, 1 | 2 | 3> = { 23: 1, 9: 2, 31: 3 };
const board: BoardCell[] = Array.from({ length: 50 }, (_, i) => {
  const n = i + 1;
  const place = PLACES[n] ?? null;
  const state = place ? "paid" : STATES[i % STATES.length];
  const held = state !== "open" && state !== "reserved";
  const mine = held && n % 11 === 4;
  return { ...BASE, number: n, state, mine, place, holder: held ? "dev" : null, flight: held ? (mine ? YOU : THEM[n % THEM.length]) : null } as BoardCell;
});
/** The feed card's thumbnail of a ran 50-line break (96 px, about 12 px cells): the top spot's disc on the smallest cells. */
const thumb: ThumbTone[] = board.map((c) => ({ number: c.number, tone: c.place ? "won" : c.state === "sent" ? "taken" : c.state, place: c.place ?? null }));

/** Enamel phase 3 pieces: one strip per felt, and the eight icons added to the sprite. */
const STRIPS: { kit: Kit; title: string }[] = [
  { kit: { dark: "petrol", light: "orange" }, title: "Red Dragon Razor Edge 24g" },
  { kit: { dark: "blue", light: "yellow" }, title: "Winmau Blade 6 Dual Core board" },
  { kit: { dark: "plum", light: "lime" }, title: "Target Phil Taylor Chronos 22g" },
];
const ICONS: IconName[] = ["share", "shield", "grid", "list", "check", "sent", "clock", "box"];

function Swatch({ name, children }: { name: string; children: ReactNode }) {
  return (
    <figure className="flex w-[88px] flex-col items-start gap-1">
      <span className="block w-[44.75px]">{children}</span>
      <figcaption className="text-micro" style={{ color: "var(--board-text-2)" }}>{name}</figcaption>
    </figure>
  );
}

export default function ComponentsPage() {
  if (process.env.NODE_ENV === "production" && !process.env.E2E_SECRET) notFound();
  return (
    <main className="mx-auto max-w-[600px] space-y-8 px-4 py-6 sm:px-6">
      <h1 className="font-condensed text-title font-semibold">Components</h1>
      <section className="-mx-4 space-y-3 px-4 py-4 sm:-mx-6 sm:px-6" style={WALL} data-testid="density">
        <h2 className="text-headline font-semibold">Board at 50, member view</h2>
        <Grid cells={board} lineCount={50} label="Lines, 12 to go" view="member" kit={KIT} heat={2} />
        <BoardLegend view="member" flight={YOU} kit={KIT} />
      </section>
      <section className="-mx-4 space-y-3 px-4 py-4 sm:-mx-6 sm:px-6" style={WALL}>
        <h2 className="text-headline font-semibold">Board at 12, kit view</h2>
        <Grid cells={board.slice(0, 12).map((c) => ({ ...c, holder: null, flight: null, mine: false }) as BoardCell)} lineCount={12} label="Lines, 4 to go" view="kit" kit={KIT} heat={1} />
        <BoardLegend view="kit" flight={null} kit={KIT} />
      </section>
      <section className="-mx-4 space-y-3 px-4 py-4 sm:-mx-6 sm:px-6" style={WALL} data-testid="glazed">
        <h2 className="text-headline font-semibold">Closed board, glazed</h2>
        <Grid cells={board.slice(0, 12).map((c) => ({ ...c, state: "paid", overdue: false, holder: null, flight: null, mine: false }) as BoardCell)} lineCount={12} label="Lines, 0 to go" view="kit" kit={KIT} heat={4} />
      </section>
      <section className="-mx-4 space-y-3 px-4 py-4 sm:-mx-6 sm:px-6" style={WALL} data-testid="states-member">
        <h2 className="text-headline font-semibold">Every state, member view</h2>
        <div className="flex flex-wrap gap-3">
          {MEMBER.map((s) => <Swatch key={s.name} name={s.name}><Cell cell={s.cell} view="member" px={44.75} selected={s.selected} struck={s.struck} /></Swatch>)}
        </div>
      </section>
      {/* Yours, paid: no tag at all (Enamel §4a ruling). The face is your colour and the ring says it is yours. Light and dark, one and two digits. */}
      <section className="-mx-4 space-y-3 px-4 py-4 sm:-mx-6 sm:px-6" style={WALL} data-testid="yours-paid">
        <h2 className="text-headline font-semibold">Yours, paid: no tag, the ring says it</h2>
        <div className="flex flex-wrap gap-3">
          {([[YOU, 9], [YOU, 28], [THEM[0], 3], [THEM[5], 40]] as const).map(([flight, n]) => (
            <Swatch key={n} name={`${flight.colour} ${n}`}><Cell cell={cell(n, { state: "paid", mine: true, flight })} view="member" px={44.75} /></Swatch>
          ))}
          <span className="block w-14"><Cell cell={cell(28, { state: "paid", mine: true, flight: THEM[0] })} view="member" /></span>
        </div>
      </section>
      <section className="-mx-4 space-y-3 px-4 py-4 sm:-mx-6 sm:px-6" style={WALL} data-testid="states-kit">
        <h2 className="text-headline font-semibold">Every state, kit view</h2>
        <div className="flex flex-wrap gap-3">
          {KIT_VIEW.map((s) => <Swatch key={s.name} name={s.name}><Cell cell={s.cell} view="kit" px={44.75} /></Swatch>)}
        </div>
      </section>
      <section className="-mx-4 space-y-3 px-4 py-4 sm:-mx-6 sm:px-6" style={WALL} data-testid="won-sizes">
        <h2 className="text-headline font-semibold">The top spot at 44, 56 and 68</h2>
        <div className="flex flex-wrap items-end gap-3">
          {[44, 56, 68].map((px) => <Cell key={px} cell={cell(23, { state: "paid", flight: THEM[0], place: 1 })} px={px} />)}
        </div>
      </section>
      <section className="-mx-4 space-y-3 px-4 py-4 sm:-mx-6 sm:px-6" style={WALL} data-testid="thumb-sizes">
        <h2 className="text-headline font-semibold">Thumbnails at 96 and 112</h2>
        <div className="flex flex-wrap items-end gap-3">
          {[96, 112].map((size) => <KitThumb key={size} cells={thumb} kit={KIT} heat={4} size={size} />)}
        </div>
      </section>
      <section className="-mx-4 space-y-3 px-4 py-4 sm:-mx-6 sm:px-6" style={WALL} data-testid="thumb-enamel">
        <h2 className="text-headline font-semibold">Glazed thumbnails at 64 (Just ran) and 200 (the landing hero)</h2>
        <div className="flex flex-wrap items-end gap-3">
          {[64, 200].map((size) => <KitThumb key={size} cells={thumb} kit={KIT} heat={4} size={size} glazed />)}
        </div>
      </section>
      <section className="-mx-4 space-y-3 px-4 py-4 sm:-mx-6 sm:px-6" style={WALL} data-testid="pieces-strips">
        <h2 className="text-headline font-semibold">Strips of a host&apos;s felt, and stat plates</h2>
        {STRIPS.map(({ kit, title }) => (
          <div key={kit.dark} className="strip" {...stripAttrs(kit)}>
            <p className="font-semibold">{title}</p>
            <p className="text-small" style={{ color: "var(--board-text-2)" }}>A strip of the {kit.dark} felt, with the halves cut on its edge.</p>
            <p className="text-small" style={{ color: "var(--board-text-3)" }}>The quietest text a strip carries.</p>
          </div>
        ))}
        <StatPlates breaksRun={7} drawsVerified={1} />
        <StatPlates breaksRun={41} drawsVerified={40} />
      </section>
      <section className="space-y-3" data-testid="pieces-empty-board">
        <h2 className="text-headline font-semibold">The empty board, on the wall and on paper</h2>
        <div className="-mx-4 flex items-center gap-4 px-4 py-4 sm:-mx-6 sm:px-6" style={WALL}>
          <EmptyBoard />
          <p>No open breaks right now.</p>
        </div>
        <div className="flex items-center gap-4">
          <EmptyBoard surface="paper" />
          <p>No breaks yet. Start one with New break.</p>
        </div>
      </section>
      <section className="space-y-2" data-testid="pieces-icons">
        <h2 className="text-headline font-semibold">Icons at 24 px (share and shield are the mockup&apos;s; the other six await approval)</h2>
        <div className="-mx-4 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-small text-board-text sm:-mx-6 sm:px-6" style={WALL}>
          {ICONS.map((name) => <span key={name} className="inline-flex items-center gap-2"><Icon name={name} size={24} />{name}</span>)}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-small" style={{ "--icon-key": "var(--paper)" } as CSSProperties}>
          {ICONS.map((name) => <span key={name} className="inline-flex items-center gap-2"><Icon name={name} size={24} />{name}</span>)}
        </div>
      </section>
      <section className="space-y-2" data-testid="pieces-avatars">
        <h2 className="text-headline font-semibold">Your avatar at 36, 56 and 72</h2>
        <div className="-mx-4 flex items-center gap-4 px-4 py-4 sm:-mx-6 sm:px-6" style={WALL}>
          {([36, 56, 72] as const).map((size) => <DartAvatar key={size} colour="yellow" size={size} />)}
          <DartAvatar colour="plum" size={56} />
        </div>
        <div className="flex items-center gap-4">
          {([36, 56, 72] as const).map((size) => <DartAvatar key={size} colour="petrol" size={size} />)}
        </div>
      </section>
      <section className="flex items-center gap-3">
        <MiniCells cells={MEMBER.slice(3, 9).map((s) => s.cell)} />
      </section>
      <section className="space-y-2" data-testid="feel-icons">
        <h2 className="text-headline font-semibold">Sound on, sound off, vibration (the last awaits approval)</h2>
        <div className="flex items-center gap-4">
          {["icon-sound", "icon-sound-off", "icon-vibration"].map((id) => (
            <span key={id} className="inline-flex items-center gap-2 text-small">
              <svg aria-hidden width="24" height="24"><use href={`#${id}`} /></svg>{id}
            </span>
          ))}
        </div>
        <div className="-mx-4 flex items-center gap-4 px-4 py-2 text-board-text sm:-mx-6 sm:px-6" style={WALL}>
          {["icon-sound", "icon-sound-off", "icon-vibration"].map((id) => <svg key={id} aria-hidden width="24" height="24"><use href={`#${id}`} /></svg>)}
        </div>
      </section>
      <section className="space-y-2">
        <FillBar total={50} paid={19} taken={12} />
        <div className="flex flex-wrap gap-2">{["draft", "open", "filled", "drawing", "drawn", "cancelled"].map((s) => <StatusPill key={s} status={s} />)}</div>
      </section>
      <section className="space-y-2">
        <Banner>Neutral banner.</Banner>
        <Banner tone="success">You have lines 4 and 11.</Banner>
        <Banner tone="error">Line 7 was just taken. Pick another.</Banner>
        <div className="flex flex-wrap gap-2"><Button>Claim 2 lines</Button><Button variant="secondary">Pay with Venmo</Button><Button variant="text">I&apos;ll pay later</Button></div>
      </section>
      <Demo />
    </main>
  );
}
