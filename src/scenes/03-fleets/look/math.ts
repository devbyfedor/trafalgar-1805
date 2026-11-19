/**
 * Small 3D maths for the ships' drawings (scene 3's look, A2).
 *
 * Ship space extends scene 1's elevation (`components/ship/types.ts`):
 * metres; x = 0 at the aft perpendicular and growing toward the bow; y = 0
 * at the load waterline and growing up; and a third axis, z, to starboard.
 * So scene 1's side view is this space seen from +z, the bow on the right.
 *
 * The drawings are orthographic: a ship 40–290 px tall seen from 0.25–2 km
 * shows no perspective worth drawing, and an orthographic view is the same
 * at any size, so one view serves every level of detail.
 */

export type V3 = readonly [number, number, number];
export type P2 = readonly [number, number];

export const RAD = Math.PI / 180;

export const add = (a: V3, b: V3): V3 => [
  a[0] + b[0],
  a[1] + b[1],
  a[2] + b[2],
];
export const sub = (a: V3, b: V3): V3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const lerp3 = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (v: number, lo = 0, hi = 1): number =>
  v < lo ? lo : v > hi ? hi : v;
export const smooth = (e0: number, e1: number, v: number): number => {
  const t = clamp((v - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/**
 * A world direction (azimuth clockwise from north, elevation up) in ship
 * space, for a ship whose head points to `heading`.
 */
export function shipDirection(
  heading: number,
  azimuth: number,
  elevation: number,
): V3 {
  const rel = (azimuth - heading) * RAD;
  const e = elevation * RAD;
  // Ahead is +x, starboard (90° clockwise of ahead) is +z.
  return [
    Math.cos(rel) * Math.cos(e),
    Math.sin(e),
    Math.sin(rel) * Math.cos(e),
  ];
}

/**
 * The view: where the camera looks from, as seen from the ship. `toCamera`
 * points from the ship toward the eye (unit); `right` and `up` span the
 * picture plane (screen x to the right, screen y up), all in ship space.
 */
export interface View {
  toCamera: V3;
  right: V3;
  up: V3;
}

/**
 * A view of a ship heading `heading` from a camera that looks along
 * `lookAzimuth` (degrees from north, clockwise) and down at `depression`
 * degrees below the horizon. The picture is upright: its up is the world's
 * up as far as the tilt allows.
 */
export function viewOf(
  heading: number,
  lookAzimuth: number,
  depression: number,
): View {
  // The eye stands opposite to where it looks, raised by the depression.
  const toCamera = shipDirection(heading, lookAzimuth + 180, depression);
  const look: V3 = mul(toCamera, -1);
  const right = norm(cross(look, [0, 1, 0]));
  const up = cross(right, look);
  return { toCamera, right, up };
}

/**
 * Projects ship space to canvas pixels: the waterline amidships of the
 * drawing (`anchor`, ship space) lands on `origin` (canvas px, y down), at
 * `pxPerM` canvas px a metre.
 */
export interface Projector {
  readonly view: View;
  readonly pxPerM: number;
  /** Canvas px (y down). */
  p(v: V3): P2;
  /** Nearness to the eye (m): larger is nearer. */
  near(v: V3): number;
}

export function projector(
  view: View,
  anchor: V3,
  origin: P2,
  pxPerM: number,
): Projector {
  const { right, up, toCamera } = view;
  return {
    view,
    pxPerM,
    p(v) {
      const d = sub(v, anchor);
      return [
        origin[0] + dot(d, right) * pxPerM,
        origin[1] - dot(d, up) * pxPerM,
      ];
    },
    near(v) {
      return dot(sub(v, anchor), toCamera);
    },
  };
}

/** The relative bearing of the eye from a ship (0 ahead, 90 starboard beam). */
export function eyeBearing(heading: number, lookAzimuth: number): number {
  return (((lookAzimuth + 180 - heading) % 360) + 360) % 360;
}

/** A look azimuth that puts the eye at `bearing` from a ship's head. */
export function lookFor(heading: number, bearing: number): number {
  return (((heading + bearing + 180) % 360) + 360) % 360;
}
