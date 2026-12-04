import type { LookType } from "@/scenes/03-fleets/look/types";
import type { ShipParts } from "../builders";
import type { VictoryState } from "../victory";
import { buildFlags } from "./flags";
import { makeRig } from "./layout";
import { buildRigging } from "./rigging";
import { buildSails } from "./sails";
import { buildSpars } from "./spars";

/**
 * The Victory's rig at noon as painted geometry (A2 part 1): scene 3's
 * armature in three dimensions, at scene 1's level of detail. Spars into
 * `parts.solid`, sails into `parts.cloth`, the flags' designs onto the
 * atlas and their cloths into `parts.mapped`, every rope and drawn detail
 * into `parts.lines`. Built once, in ship space; the idle life is in the
 * vertices' attributes.
 */
export function buildRig(
  parts: ShipParts,
  type: LookType,
  state: VictoryState,
): void {
  const rig = makeRig(parts, type, state);
  buildSpars(rig);
  buildSails(rig);
  buildRigging(rig);
  buildFlags(rig);
}
