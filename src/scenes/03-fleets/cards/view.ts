/**
 * The view in which a ship's card opens (docs/scene-03-brief.md, "The
 * fly-to": "a close three-quarter view of her, on her lit side, the ship
 * about 40 % of the frame's height"): the fly-to's last frame. Stage B, B2
 * part 3 sets the camera in it at once, for the samples; the glide to it and
 * back is part 4's, and ends in this very view.
 *
 * - **Three-quarter, on her lit side:** the eye stands off one of her four
 *   quarters (45° off her bow or off her stern, either side): on the side
 *   the sun is on, the one nearer the sun's bearing (off her bow rather than
 *   off her stern where the two are all but as near, LEAN), if the view
 *   from it is clear of her neighbours; else the other of that side; her
 *   shaded side only where neither is clear (`quartersBySun`, `CLEAR`). The
 *   quarters are multiples of three degrees, as a close-up's bearing is, so
 *   her own-bearing drawing's every step lands on them (`closeups.ts`).
 * - **A little from above:** DEPRESSION degrees, one of the drawings' own
 *   steps (`sprites/keys.ts`, DEPRESSIONS), the close-ups' too.
 * - **About 40 % of the frame's height:** by the flight's own lens (FOV),
 *   the eye as far from her as sets her main truck's height at SHARE of the
 *   frame's (some 200 m from a first rate: over the flight's 100 m from any
 *   hull).
 * - **Off the frame's middle, to leave her card its room:** the eye does not
 *   move for it (her bearing and the eye's depression are what her drawing
 *   is made for); the camera is turned so the frame's middle stands `pan`
 *   metres to one side of her.
 */

/** The lens, degrees: the flight's. */
export const CARD_FOV = 40;
/** Her main truck's share of the frame's height. */
export const CARD_SHARE = 0.4;
/** How far down the eye looks at her, degrees. */
export const CARD_DEPRESSION = 6;
/** The frame's middle stands this share of her truck's height over her waterline. */
const AIM_UP = 0.42;
/** The eye's bearings from her head it may stand on, degrees: off her bows and off her quarters. */
const QUARTERS: readonly number[] = [45, 135, 225, 315];
/** A view off her bow is taken over one off her quarter unless that one is this much nearer the sun (the cosine's difference). */
const LEAN = 0.08;

const RAD = Math.PI / 180;

/**
 * The eye's bearings from her head (degrees, starboard positive, 0 to 360)
 * for a ship on `heading` under a sun at `sunAzimuth` (both degrees from
 * north), the best first: the two quarters of her lit side, the one nearer
 * the sun's bearing first; then the two of her other side, for a ship whose
 * lit side has no clear view (`CLEAR`).
 */
export function quartersBySun(heading: number, sunAzimuth: number): number[] {
  const sun = (((sunAzimuth - heading) % 360) + 360) % 360;
  const starboard = sun < 180;
  const score = (quarter: number) =>
    Math.cos((quarter - sun) * RAD) +
    (quarter < 90 || quarter > 270 ? LEAN : 0);
  const side = (lit: boolean) =>
    QUARTERS.filter((q) => q < 180 === (starboard === lit)).sort(
      (a, b) => score(b) - score(a),
    );
  return [...side(true), ...side(false)];
}

/**
 * A view of her is clear where no other vessel in the frame stands nearer
 * the eye than this many times her own distance (so none is drawn over
 * some two thirds of her size, and none between the eye and her), and none
 * at all within EYE_CLEAR_M of the eye, in the frame or out of it (the
 * flight's own hundred metres from every hull and rig).
 */
export const CLEAR = 1.45;
export const EYE_CLEAR_M = 110;
/** A vessel's reach either side of her middle as the frame's edge is reckoned, m. */
const REACH_M = 50;

/**
 * How clear a view is (`eye`, `target`, world km, through CARD_FOV on a
 * frame `aspect` wide for its height): the least depth of any other vessel
 * in the frame, in the depths of the ship looked at (`x`, `y`); 0 where one
 * stands within EYE_CLEAR_M of the eye; Infinity where the frame holds no
 * other. `xs`, `ys`: every vessel's place, world km; `own` her index.
 */
export function viewClearance(
  eye: Point,
  target: Point,
  aspect: number,
  mPerKm: number,
  own: number,
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
): number {
  let fx = target.x - eye.x;
  let fy = target.y - eye.y;
  const fz = target.z - eye.z;
  const length = Math.hypot(fx, fy, fz);
  const flat = Math.hypot(fx, fy);
  if (!(length > 0) || !(flat > 0)) return 0;
  // The eye's level right, and the view's axis, as shares.
  const rx = fy / flat;
  const ry = -fx / flat;
  fx /= length;
  fy /= length;
  const fzn = fz / length;
  const depthOf = (x: number, y: number) =>
    (x - eye.x) * fx + (y - eye.y) * fy - eye.z * fzn;
  const her = depthOf(xs[own], ys[own]);
  if (!(her > 0)) return 0;
  const half = Math.tan((CARD_FOV * RAD) / 2) * aspect;
  let least = Number.POSITIVE_INFINITY;
  for (let j = 0; j < xs.length; j++) {
    if (j === own) continue;
    const dx = xs[j] - eye.x;
    const dy = ys[j] - eye.y;
    if (Math.hypot(dx, dy) * mPerKm < EYE_CLEAR_M) return 0;
    const depth = depthOf(xs[j], ys[j]);
    if (!(depth > 0)) continue;
    const across = Math.abs(dx * rx + dy * ry);
    if (across > depth * half + REACH_M / mPerKm) continue;
    least = Math.min(least, depth / her);
  }
  return least;
}

interface Point {
  x: number;
  y: number;
  z: number;
}

/**
 * The card's view of a ship at (`x`, `y`) on the sea (world km) on
 * `heading`, her main truck `truckM` metres over her waterline, `mPerKm`
 * real metres a world km there; the eye off her `quarter` (`litQuarter`);
 * the frame's middle `pan` metres to the viewer's right of her (negative:
 * to the left). Writes the eye and the target, world km; the lens is
 * CARD_FOV.
 */
export function cardView(
  x: number,
  y: number,
  heading: number,
  truckM: number,
  mPerKm: number,
  quarter: number,
  pan: number,
  eye: Point,
  target: Point,
): void {
  const dist =
    truckM / (2 * CARD_SHARE * Math.tan((CARD_FOV * RAD) / 2)) / mPerKm;
  const az = (heading + quarter) * RAD;
  const flat = dist * Math.cos(CARD_DEPRESSION * RAD);
  eye.x = x + Math.sin(az) * flat;
  eye.y = y + Math.cos(az) * flat;
  eye.z = dist * Math.sin(CARD_DEPRESSION * RAD);
  // The viewer's right, level: the eye looks back along its bearing from her.
  const rx = -Math.cos(az);
  const ry = Math.sin(az);
  const p = pan / mPerKm;
  target.x = x + rx * p;
  target.y = y + ry * p;
  target.z = (truckM * AIM_UP) / mPerKm;
}

/** Screen px a metre of her at the card's view, by the frame's height in px (before the camera's turn, which changes it by a part in fifty). */
export function cardScale(truckM: number, heightPx: number): number {
  return (CARD_SHARE * heightPx) / truckM;
}
