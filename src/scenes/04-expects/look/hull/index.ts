import type { LookType } from "@/scenes/03-fleets/look/types";
import type { ShipParts } from "../builders";
import type { VictoryState } from "../victory";
import { makeKit } from "./kit";
import { buildSides } from "./sides";

/**
 * The Victory's hull as painted geometry (docs/decisions.md, "Scene 4,
 * stage A: A2 part 1"): scene 1's elevation laid on scene 3's form, built
 * once, in ship space, into the ship's few meshes.
 */
export function buildHull(
  parts: ShipParts,
  type: LookType,
  state: VictoryState,
): void {
  const k = makeKit(parts, type, state);
  buildSides(k);
}
