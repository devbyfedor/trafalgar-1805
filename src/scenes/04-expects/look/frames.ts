import type { PerspectiveCamera } from "three";
import { RAD, type V3 } from "@/scenes/03-fleets/look/math";
import { bearingDir } from "./space";

/**
 * The camera's frames for A2's samples, as the history's chronology
 * computes them (docs/history-notes.md, "Scene 4: England expects", "The
 * camera's frames, computed for A2's samples"): where the eye stands from
 * the Victory, how high, and how the frame is laid.
 *
 * The camera is kept level and the frame is shifted up or down instead of
 * tilting it (a painter's rising front): the masts stay upright and
 * parallel, as they are in scene 1's elevation, and the horizon sits where
 * the composition wants it.
 */

export type FrameId = "side" | "quarter" | "bow" | "sovereign" | "end";
export type EyeId = "low" | "high";

export interface Frame {
  id: FrameId;
  label: string;
  /** The eye from her bow, degrees (+ to starboard), and its distance from her middle, m. */
  bearing: number;
  distance: number;
  /** The eye's height above the sea, m: low by the water, and from a little height. */
  eye: Record<EyeId, number>;
  /** Where the eye looks, degrees to the right of her middle. */
  lookRight: number;
  /** The frame's height as an angle, degrees. */
  vfov: number;
  /** Where the horizon lies in the frame, 0 at the top, by the eye. */
  horizon: Record<EyeId, number>;
}

/**
 * Her side: 140 m off her starboard side, 28° before her beam (62° from
 * her bow), looking at her; her rig 24° high, three fifths of a 40° frame
 * (a 66° frame across at 16:9), the waterline where scene 1 has it.
 *
 * The owner's decision 1 of 4 December 2026: the scene's side view is
 * this one, where her sails are seen whole; from exactly abeam (the
 * chronology's computed frame, A2 part 1) her square sails stand edge-on
 * with the wind on her quarter, and the scene does not use it.
 */
const SIDE: Frame = {
  id: "side",
  label: "her starboard side, 28° before her beam, 140 m off",
  bearing: 62,
  distance: 140,
  eye: { low: 3, high: 20 },
  lookRight: 0,
  vfov: 40,
  horizon: { low: 0.7, high: 0.6 },
};

/**
 * On her starboard quarter: 150° from her bow, 0.12 nm (222 m) off, looking
 * forward along her side; her rig 16° high; an 80° frame across at 16:9.
 * The eye looks a little to the right of her, so she stands left of the
 * middle and the allied line fills the right: this is the frame with the
 * enemy's line on the right.
 */
const QUARTER: Frame = {
  id: "quarter",
  label: "on her starboard quarter, 150° from her bow, 0.12 nm off",
  bearing: 150,
  distance: 222,
  eye: { low: 3, high: 20 },
  lookRight: 13,
  vfov: 50.5,
  horizon: { low: 0.66, high: 0.56 },
};

/**
 * On her starboard bow: 45° from her bow, 0.1 nm (185 m) off, looking at
 * her (the end frame's place; here the Victory alone, for the way's sake).
 */
const BOW: Frame = {
  id: "bow",
  label: "on her starboard bow, 45° from her bow, 0.1 nm off",
  bearing: 45,
  distance: 185,
  eye: { low: 3, high: 20 },
  lookRight: -4,
  vfov: 44,
  horizon: { low: 0.69, high: 0.6 },
};

/**
 * Toward the Royal Sovereign (beat 3, 12.10 to 12.20; history-notes, "The
 * camera's frames"): from just off her starboard side, looking out over
 * the water to the south-south-east, where the Royal Sovereign goes
 * through the line astern of the Santa Ana 1.2 to 1.3 nm off (her bearing
 * 161° to 154°, the Victory's starboard beam 155°). A narrower frame (28°
 * high, 47° across) than the others, as a painter looks at a distant
 * thing: the ships are at their true distances.
 */
const SOVEREIGN: Frame = {
  id: "sovereign",
  label: "toward the Royal Sovereign, from just off her starboard side",
  bearing: 92,
  distance: 30,
  eye: { low: 3, high: 20 },
  lookRight: 180,
  vfov: 28,
  horizon: { low: 0.64, high: 0.58 },
};

/**
 * The end, 12.55 (beat 6; the owner's step 4: "нос «Victory» под кормой
 * «Bucentaure», «Redoutable» у её правой скулы"): her starboard side after
 * the last swing, 65° from her bow, 180 m off, looking 18° ahead of her
 * (the Téméraire, close on her starboard quarter, stays wholly out of the
 * frame at every size, 3440×1440 too). Left to right: her hull and rig, her bow and bowsprit pointing at
 * the gap, the Bucentaure's stern beyond it (190 m from the eye), the
 * Redoutable nearer, at her starboard bow (120 to 170 m), her bowsprit at
 * the Bucentaure's taffrail. The chronology's own suggestion, from 45° on
 * her bow, puts the Redoutable between the eye and the gap and hides it;
 * from here the three stand apart. The places of the three are the end's
 * own (`chrono.ts`, `END_PLACES`).
 */
const END: Frame = {
  id: "end",
  label: "the end, 12.55: her bow under the Bucentaure's stern",
  bearing: 65,
  distance: 180,
  eye: { low: 3, high: 20 },
  lookRight: 18,
  vfov: 42,
  horizon: { low: 0.68, high: 0.58 },
};

export const FRAMES: Record<FrameId, Frame> = {
  side: SIDE,
  quarter: QUARTER,
  bow: BOW,
  sovereign: SOVEREIGN,
  end: END,
};

export interface FrameView {
  /** The eye, world space. */
  eye: V3;
  /** The true bearing it looks along. */
  look: number;
}

/**
 * Where a frame's eye stands for a ship at `at` (her middle on the
 * waterline, world space) heading `heading`, and where it looks.
 */
export function frameView(
  f: Frame,
  eyeId: EyeId,
  at: V3,
  heading: number,
  o: { bearing?: number; distance?: number; eye?: number } = {},
): FrameView {
  const bearing = heading + (o.bearing ?? f.bearing);
  const d = bearingDir(bearing);
  const dist = o.distance ?? f.distance;
  const eye: V3 = [
    at[0] + d[0] * dist,
    o.eye ?? f.eye[eyeId],
    at[2] + d[2] * dist,
  ];
  return { eye, look: (bearing + 180 + f.lookRight + 360) % 360 };
}

/**
 * Lays a camera on a frame: level, looking along `look`, the frame `vfov`
 * high and shifted so that the horizon lies at `horizon` of its height.
 */
export function applyFrame(
  camera: PerspectiveCamera,
  view: FrameView,
  vfov: number,
  horizon: number,
  aspect: number,
): void {
  camera.fov = vfov;
  camera.aspect = aspect;
  camera.position.set(view.eye[0], view.eye[1], view.eye[2]);
  const d = bearingDir(view.look);
  camera.up.set(0, 1, 0);
  camera.lookAt(view.eye[0] + d[0], view.eye[1], view.eye[2] + d[2]);
  camera.updateProjectionMatrix();
  // The rising front: a level camera's horizon is the frame's middle;
  // moving it to `horizon` (0 top, 1 bottom) is a shift of the projection.
  camera.projectionMatrix.elements[9] += (horizon - 0.5) * 2;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld(true);
}

/** Device px a metre at `distance` from the eye, for a frame `vfov` high on a canvas `height` px high. */
export function pxPerMetre(
  vfov: number,
  height: number,
  distance: number,
): number {
  return height / (2 * distance * Math.tan((vfov * RAD) / 2));
}
