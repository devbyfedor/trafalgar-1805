import { shipLook } from "@/scenes/03-fleets/look/catalog";
import { RAD, type V3 } from "@/scenes/03-fleets/look/math";
import type { ShipAt } from "./chrono";
import { requestFor } from "./drawn/Boards";
import type { DrawnRequest } from "./drawn/protocol";
import { farStateKey } from "./farMoments";
import type { NoonLight } from "./paint";
import { bearingOf } from "./space";

/**
 * The far ships (A2 part 2a): every ship of the chronology that is not
 * built as geometry is a drawing of scene 3's painter, made in the worker
 * for the eye (`drawn/`), in her own sails and colours at the minute
 * (`farMoments.ts`) and the minute's light.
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

/**
 * When a far ship's drawing must be made again (a proposal for the
 * scene's camera, A3): a key that changes only when her own drawing would
 * change by about a pixel. Her drawing is an orthographic view for one
 * bearing of the eye from her head, one look down and one scale; it holds
 * while the eye's bearing from her turns her ends by less than a pixel
 * (`ANGLE_PX`: her half-length times the angle times her px a metre), its
 * look down moves her trucks by less than one, and her scale stays within a
 * factor of √2 (the drawings are made at twice their size and the texture
 * keeps its smaller copies, so the GPU's filtering covers the rest); and
 * while her sails and colours stay as they are (`farStateKey`). A ship a
 * mile off is drawn again every 2° to 3° of the eye's turn about her, one
 * a few cables off every half degree: the far line hardly ever, the near
 * end of it often, which a fixed step of the eye's travel (25 m) and turn
 * (10°) does not tell apart.
 *
 * `pxPerM`: device px a metre at her place as shown (not as drawn).
 */
export function farViewKey(
  ship: ShipAt,
  minute: number,
  eye: V3,
  pxPerM: number,
): string {
  const look = shipLook(ship.id);
  const half = (look?.type.spec.hull.waterlineLength ?? 55) / 2 + 8;
  const truck = look
    ? Math.max(...look.type.spec.rig.masts.map((m) => m.truckY))
    : 60;
  const at: V3 = [ship.x, 0, ship.z];
  const rel = (bearingOf(at, eye) - ship.heading + 360) % 360;
  const flat = Math.hypot(eye[0] - at[0], eye[2] - at[2]) || 1;
  const down = Math.atan2(eye[1], flat) / RAD;
  const k = Math.max(1e-3, Math.abs(pxPerM));
  // Her scale in steps of √2; within a step, the angle that moves her ends
  // by ANGLE_PX at the step's largest scale, taken down to a power of two
  // of a degree, never finer than a quarter: a step that varied with the
  // scale itself would move every bucket's edge as the eye turns.
  const scale = Math.floor(Math.log2(k) * 2);
  const kTop = 2 ** ((scale + 1) / 2);
  const step = (reach: number) =>
    2 ** Math.max(-2, Math.floor(Math.log2(ANGLE_PX / (reach * kTop) / RAD)));
  const turnStep = step(half);
  const downStep = step(truck);
  return `${Math.round(rel / turnStep)}:${Math.round(down / downStep)}:${scale}:${farStateKey(ship.id, minute)}`;
}

/** How far a ship's drawing may be out before it is made again, device px. */
export const ANGLE_PX = 1;

export interface FarShip {
  id: string;
  /** From the Victory: sea miles and degrees true. */
  range: number;
  bearing: number;
  /** Her head, degrees true. */
  heading: number;
}

/**
 * The ships far off at 12.00, as the history's chronology places them from
 * the Victory (docs/history-notes.md, "Scene 4: England expects", "12.00,
 * Tizard's frame"): the range in sea miles and the true bearing; part 1's
 * samples' quarter frame, kept for the frames' unit test. The scene's far
 * ships come from the chronology's table at every minute (`chrono.ts`).
 */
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
