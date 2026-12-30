import type { CSSProperties, MouseEvent } from "react";
import { FLIGHT_COLOURS } from "@/domain/flights";
import { initialsOf } from "@/domain/initials";
import { cellLabel, type CellData } from "./cell-label";
import { cellMetrics } from "./cell-metrics";
import type { CellMoment } from "./cell-moments";
import { momentAttrs } from "./moment-attrs";

/** md: the board. xs: legend mini cells. thumb: feed and hero thumbnails (no number). Only md draws the initials tag. */
export type CellSize = "md" | "xs" | "thumb";
/** member: holders' colours and initials, which shapeGrid set; kit: the host's kit only, for anyone who holds no line here (Mosaic §6). */
export type BoardView = "member" | "kit";

type Props = {
  cell: CellData;
  view?: BoardView;
  size?: CellSize;
  /** A fixed pixel size (legend, previews, render tests). Without it the cell fills its track and container queries size it. */
  px?: number;
  selected?: boolean;
  /** Sniped: a selected line someone else just took (client-only, until the next tap). Drawn only on a claimed cell. */
  struck?: boolean;
  disabled?: boolean;
  label?: string;
  testId?: string;
  tabIndex?: number;
  /** The tap, with its own event: the caller answers it through feel(cue, e) (Enamel §6.2). */
  onPress?: (n: number, e: MouseEvent<HTMLButtonElement>) => void;
  /** The viewer just selected this cell by a tap: its brackets pop once. Never set for a restored selection. */
  pop?: boolean;
  /** The moment this render plays (Task 11a): only cellMoments sets it, so nothing animates on mount. */
  moment?: CellMoment;
  /** This cell's place in its moment's stagger (`--i`). */
  order?: number;
  /** The cell as it was: drawn under (paid undone, release) or over (sent, paid) the new state while the moment plays. */
  from?: CellData;
  /** Drawn as a moment's ghost (inside another cell): no role, no name, no data-cell and no data-flight. */
  ghost?: boolean;
};

type CSSVars = CSSProperties & Record<`--${string}`, string>;

/**
 * --face, --num and --fc (Mosaic §7): the pre-rendered overlay's colour, the number's ink on it, the tag's ground.
 * Set on every claimed cell so the paid overlay can fade in. The kit view never sets --fc (no flight leaves shapeGrid for it).
 */
function faceVars(c: CellData, view: BoardView): CSSVars {
  if (c.state === "open" || c.state === "reserved") return {};
  if (view === "kit") return { "--face": "var(--kit-dark)", "--num": "var(--board-cream)" };
  if (!c.flight) return {};
  const f = FLIGHT_COLOURS[c.flight.colour];
  return { "--face": f.face, "--num": f.ink, "--fc": f.face };
}

function sizeVars(size: CellSize, px: number | undefined, c: CellData): CSSVars | undefined {
  if (size === "xs") return { "--g": "8px", "--gi": "1px" }; // legend minis, recorded ruling 20
  if (size === "thumb") return { "--disc": "48%" }; // thumbnails, recorded ruling 20
  if (px === undefined) return undefined;
  const m = cellMetrics(px, { mine: c.mine, place: c.place ?? null });
  return { "--g": `${m.glyph}px`, "--gi": `${m.inset}px`, "--disc": `${m.disc}px`, "--ns": `${m.num}px` };
}

/** One board cell (Mosaic §5). Shape carries state; the face only adds hue. Styles: the board cell block in globals.css. */
export function Cell({ cell, view = "member", size = "md", px, selected = false, struck: struckAsked = false, disabled = false, label, testId, tabIndex, onPress, pop, moment, order, from, ghost = false }: Props) {
  const won = !!cell.place;
  // The strike marks a line someone else holds (§7 Line sniped): never an open cell, even while the claim's answer
  // has named it taken before the refreshed board shows it so. Otherwise it would draw, vanish and draw again.
  const struck = struckAsked && (cell.state === "taken" || cell.state === "sent" || cell.state === "paid");
  const claimed = !won && (cell.state === "taken" || cell.state === "sent");
  const marks = size !== "thumb";
  const flight = view === "member" ? cell.flight ?? null : null;
  // The initials tag (Enamel §4a), top-right: member view only, board cells only, and never on an overdue cell (the "!"
  // takes the slot). A won cell is paid, so it is covered. The kit view draws no tag whatever the data holds (K7).
  // Your own paid line draws none either (§4a ruling): the face is your colour and the ring says it is yours.
  const tag = size === "md" && flight && !cell.overdue && cell.state !== "open" && cell.state !== "reserved"
    ? (won ? "won" : cell.state !== "paid" ? "chip" : cell.mine ? null : "letters")
    : null;
  const darkFace = won || (cell.state === "paid" && !!flight && FLIGHT_COLOURS[flight.colour].tier === "dark");
  const numClass = ["bc-num font-condensed font-semibold tabular", claimed && "bc-chip"].filter(Boolean).join(" ");
  // Task 3's named face and ink, with Mosaic values, so tests never key on a class name (recorded ruling 19).
  const face = won ? "won" : cell.state === "reserved" ? "reserved" : claimed ? "hatch" : cell.state === "paid" ? "face" : "cream";
  const numInk = won ? "ink" : cell.state === "reserved" ? "ink-2" : cell.state === "paid" ? (view === "kit" || darkFace ? "cream" : "ink") : "ink";

  const body = (
    <span aria-hidden className="bc-in" style={sizeVars(size, px, cell)}>
      <span className="bc-face" />
      {claimed && marks && <span className="bc-hatch" />}
      {claimed && view === "kit" && <span className="bc-band" data-mark="band" />}
      {cell.state === "reserved" && marks && <span className="bc-double" data-mark="reserved-rule" />}
      {cell.state === "reserved" && size === "md" && <span className="bc-m text-micro" data-mark="mini-label">m</span>}
      {won && <span className="bc-bull" data-place={cell.place} data-mark="bull"><span className="bc-bull-ring" /></span>}
      {/* No yours ring on a won cell: the bull and its place ring are the only extra mark (Mosaic §5, recorded ruling 19). */}
      {/* An optimistic mark has no ring yet: the ring appears at landing (the drop), so it never shows, hides and shows again. */}
      {cell.mine && !won && marks && !cell.optimistic && <span className="bc-ring" data-ring={darkFace ? "cream-out" : "ink-out"} data-mark="ring" />}
      {cell.overdue && marks && <span className="bc-overdue" data-mark="overdue-edge" />}
      {selected && <span className="bc-brackets" data-mark="brackets" data-pop={pop || undefined}><i /><i /><i /><i /></span>}
      {/* Weight 600 in every state, selected included: 700 is not loaded. */}
      {size === "md" && (
        <span className={numClass} data-ink={numInk}>
          {cell.number}
          {struck && <span className="bc-strike" data-mark="strike" />}
        </span>
      )}
      {cell.mine && cell.state === "sent" && marks && <span className="bc-sent" data-mark="sent" />}
      {/* The letters are CSS content from data-initials (globals.css .bc-tag), never a text node: a button's visible
          text must be in its accessible name (WCAG 2.5.3, axe label-content-name-mismatch), and no name may carry initials (K7). */}
      {tag && <span className="bc-tag font-condensed font-semibold" data-mark="tag" data-tag={tag} data-initials={initialsOf(cell.holder) || undefined} />}
      {cell.overdue && size === "md" && <span className="bc-bang text-micro font-semibold" data-mark="overdue-glyph">!</span>}
    </span>
  );

  const motion = momentAttrs(moment, order);
  // The drop's one glint on the wire, and the ghost: the old cell, aria-hidden, under or over the new one.
  const momentLayers = (
    <>
      {motion.glint && <span aria-hidden className="bc-glint" />}
      {motion.ghost && from && <span aria-hidden className="bc-ghost"><Cell cell={from} view={view} size={size} px={px} ghost /></span>}
    </>
  );
  const style: CSSVars = { ...faceVars(cell, view), ...(px !== undefined ? { width: px, height: px } : {}), ...motion.style };
  const data = {
    "data-state": cell.state,
    "data-size": size,
    "data-mine": cell.mine ? "true" : undefined,
    "data-won": cell.place ?? undefined,
    "data-flight": flight ? `${flight.colour}-${flight.shape}` : undefined,
    "data-face": face,
    "data-bonus": cell.bonus ? "true" : undefined,
    "data-overdue": cell.overdue ? "true" : undefined,
    "data-selected": selected ? "true" : undefined,
    "data-struck": struck ? "true" : undefined,
  };
  const name = label ?? cellLabel(cell, { struck, foldSent: true });
  const base = "bc relative block aspect-square w-full select-none";
  if (ghost) {
    // Only what the CSS reads: the state, the size, mine and won. The ghost never names a flight or a line.
    return <div data-state={data["data-state"]} data-size={data["data-size"]} data-mine={data["data-mine"]} data-won={data["data-won"]} style={style} className={base}>{body}</div>;
  }
  if (!onPress) {
    // data-cell on display roots too, so the reveal can find its target cells (Task 12b).
    // The house-lights dim (Task 12a): the board's data-lights class fades it in on every cell at once, and a cell's
    // data-won lifts it at impact. Only display boards (the result page) have it; the live break page and a ghost never dim.
    return <div role="img" data-cell={cell.number} {...data} data-moment={motion.moment} aria-label={name} style={style} className={base}>{body}{momentLayers}<span aria-hidden className="bc-dim" /></div>;
  }
  return (
    <button
      type="button"
      data-cell={cell.number}
      data-testid={testId}
      {...data}
      data-moment={motion.moment}
      aria-label={name}
      aria-pressed={cell.state === "open" ? selected : undefined}
      aria-disabled={disabled || undefined}
      tabIndex={tabIndex}
      onClick={(e) => onPress(cell.number, e)}
      style={style}
      className={`${base} touch-manipulation ${disabled ? "cursor-default" : "cursor-pointer"}`}
    >
      {body}
      {momentLayers}
    </button>
  );
}
