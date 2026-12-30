import type { CSSProperties } from "react";
import type { Kit } from "@/domain/flights";
import { feltOf, type Felt } from "@/domain/felt";
import { kitVars } from "@/components/grid/grid";

/**
 * A strip of a host's felt (Enamel §5.6): spread onto any block with `class="strip"`. `data-strip` names the felt and
 * the kit's two colours draw the cut on its left edge. Never `data-felt`: that belongs to <main> and repaints the room.
 */
export function stripAttrs(kit: Kit): { "data-strip": Felt; style: CSSProperties } {
  return { "data-strip": feltOf(kit), style: kitVars(kit) };
}
