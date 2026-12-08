import type { LookType } from "@/scenes/03-fleets/look/types";
import type { ShipParts } from "../builders";
import { buildQuarterdeck } from "../deck";
import type { VictoryState } from "../victory";
import { buildBoats } from "./boats";
import { buildDecks } from "./decks";
import { buildHead } from "./head";
import { makeKit } from "./kit";
import { buildSides } from "./sides";
import { buildStern } from "./stern";

/**
 * The Victory's hull as painted geometry (docs/decisions.md, "Scene 4,
 * stage A: A2 part 1"): scene 1's elevation laid on scene 3's form, built
 * once, in ship space, into the ship's few meshes: her sides (`sides.ts`),
 * her stern and quarter galleries (`stern.ts`), her head (`head.ts`), her
 * decks and hammocks (`decks.ts`) and her boats (`boats.ts`).
 */
export function buildHull(
  parts: ShipParts,
  type: LookType,
  state: VictoryState,
): void {
  const k = makeKit(parts, type, state);
  buildSides(k);
  buildStern(k);
  buildHead(k);
  buildDecks(k);
  buildBoats(k);
  // The quarterdeck's furniture and people, for the close-up's frames alone.
  buildQuarterdeck(k);
}
