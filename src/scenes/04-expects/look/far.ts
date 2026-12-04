import type { V3 } from "@/scenes/03-fleets/look/math";
import type { ShipAt } from "./chrono";
import { requestFor } from "./drawn/Boards";
import type { DrawnRequest } from "./drawn/protocol";
import type { NoonLight } from "./paint";

/**
 * The ships far off at 12.00, as the history's chronology places them from
 * the Victory (docs/history-notes.md, "Scene 4: England expects", "12.00,
 * Tizard's frame"): the range in sea miles and the true bearing. For the
 * samples' quarter frame, which has the enemy's line on the right; part 2
 * draws them in full, the Téméraire and the British Neptune close astern
 * among them (they are not far ships and are left out here).
 *
 * Ids are scene 3's roster's. The allied line's heads are scene 3's hour
 * table's (about north, the line hove to in a crescent); the Royal
 * Sovereign's is her column's, a little off the wind's line, a licence of
 * the sample.
 */

/**
 * The worker's request for a far ship of the chronology at a minute, seen
 * from `eye` at `pxPerM` canvas px a metre (A2 part 2a): her own sails and
 * colours at the minute (`farMoments.ts`), drawn in the minute's light.
 */
export function farRequest(
  ship: ShipAt,
  minute: number,
  eye: V3,
  pxPerM: number,
  light: NoonLight,
): Omit<DrawnRequest, "job"> {
  return {
    ...requestFor(
      ship.id,
      "approach",
      [ship.x, 0, ship.z],
      ship.heading,
      eye,
      pxPerM,
      light,
    ),
    minute,
  };
}

export interface FarShip {
  id: string;
  /** From the Victory: sea miles and degrees true. */
  range: number;
  bearing: number;
  /** Her head, degrees true. */
  heading: number;
}

export const FAR_AT_NOON: readonly FarShip[] = [
  { id: "neptuno", range: 1.4, bearing: 38, heading: 0 },
  { id: "formidable", range: 1.29, bearing: 48, heading: 0 },
  { id: "heros", range: 1.14, bearing: 71, heading: 0 },
  { id: "santisima-trinidad", range: 1.17, bearing: 74, heading: 0 },
  { id: "bucentaure", range: 1.17, bearing: 78, heading: 0 },
  { id: "redoutable", range: 1.11, bearing: 85, heading: 0 },
  { id: "neptune-fr", range: 1.27, bearing: 86, heading: 0 },
  { id: "santa-ana", range: 1.36, bearing: 135, heading: 0 },
  { id: "fougueux", range: 1.46, bearing: 140, heading: 0 },
  { id: "royal-sovereign", range: 0.81, bearing: 173, heading: 78 },
];
