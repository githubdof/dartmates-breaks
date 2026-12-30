import { DARK_COLOURS, type Kit } from "@/domain/flights";

/** The host's felt (Enamel spec §5.5): the room, or a strip, takes the kit's dark colour. */
export type Felt = "petrol" | "blue" | "plum";

/**
 * A kit's dark colour names its felt; anything else (kitFor never lets it through) reads as blue, the default kit's.
 * Its own module, apart from src/app/wall.ts: a client module that names a strip's felt (the /me card) must not pull
 * TOKENS into the break page's first-load chunk through the theme colours there.
 */
export function feltOf(kit: Kit): Felt {
  return DARK_COLOURS.includes(kit.dark) ? (kit.dark as Felt) : "blue";
}
