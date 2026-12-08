import { RAD, type V3 } from "@/scenes/03-fleets/look/math";

/**
 * Scene 4's spaces.
 *
 * Ship space is scene 3's (`03-fleets/look/math.ts`): metres; x from the
 * aft perpendicular toward the bow, y up from the load waterline, z to
 * starboard. It is right-handed, so a ship's parts are built in it and the
 * ship is one object placed in the world.
 *
 * World space: metres; x east, y up, z south (right-handed), the sea's
 * mean level at y = 0. A true bearing b (degrees clockwise from north)
 * points along (sin b, 0, −cos b).
 */

export const NM = 1852;

/** A horizontal unit vector along a true bearing, world space. */
export function bearingDir(deg: number): V3 {
  const a = deg * RAD;
  return [Math.sin(a), 0, -Math.cos(a)];
}

/** The point `metres` away along a true bearing from `from` (y kept). */
export function alongBearing(from: V3, deg: number, metres: number): V3 {
  const d = bearingDir(deg);
  return [from[0] + d[0] * metres, from[1], from[2] + d[2] * metres];
}

/**
 * A ship's rotation about the world's y for a heading (degrees from north):
 * her +x (ahead) then points along the heading and her +z (starboard) 90°
 * clockwise of it.
 */
export function shipYaw(heading: number): number {
  return (90 - heading) * RAD;
}

/** Toward a light at `azimuth` (from north, clockwise) and `elevation`, world space (unit). */
export function skyDir(azimuth: number, elevation: number): V3 {
  const a = azimuth * RAD;
  const e = elevation * RAD;
  return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)];
}

/** The true bearing of world point `to` from `from`, degrees 0..360. */
export function bearingOf(from: V3, to: V3): number {
  const b = Math.atan2(to[0] - from[0], -(to[2] - from[2])) / RAD;
  return (b + 360) % 360;
}
