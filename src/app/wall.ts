import type { Viewport } from "next";
import { DARK_COLOURS, TOKENS, type Kit } from "@/domain/flights";

/** theme-color per route (Mosaic spec §8), so an in-app browser's chrome matches the page and never flashes white. */
export const WALL_THEME_COLOR = "#17161A"; // --board-wall, pinned by tokens.test.ts
export const PAPER_THEME_COLOR = "#F6F5F1"; // --paper, pinned by tokens.test.ts

/** The wall routes (/b/{id}, /b/{id}/result, /breaks, /, /h/{handle}) export this as `viewport`; Next merges it over the root layout's. */
export const wallViewport: Viewport = { themeColor: WALL_THEME_COLOR };

/** The host's felt (Enamel spec §5.5): the room takes the kit's dark colour. `data-felt` on <main> carries the name. */
export type Felt = "petrol" | "blue" | "plum";
export const FELT_THEME_COLOR: Record<Felt, string> = { petrol: TOKENS.feltPetrol, blue: TOKENS.feltBlue, plum: TOKENS.feltPlum };

/** A kit's dark colour names its felt; anything else (kitFor never lets it through) reads as blue, the default kit's. */
export function feltOf(kit: Kit): Felt {
  return DARK_COLOURS.includes(kit.dark) ? (kit.dark as Felt) : "blue";
}

/** theme-color for a felt route: the host's felt, or the wall when there is no break to show (a 404, a draft the viewer may not see). */
export function feltViewport(kit: Kit | null): Viewport {
  return kit ? { themeColor: FELT_THEME_COLOR[feltOf(kit)] } : wallViewport;
}
