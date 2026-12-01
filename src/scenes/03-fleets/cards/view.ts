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
 * to the left); the eye looking `depression` degrees down at her (the
 * card's six, or ten for a ship whose view wants it: `cardStand`). Writes
 * the eye and the target, world km; the lens is CARD_FOV.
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
  depression: number = CARD_DEPRESSION,
): void {
  const dist =
    truckM / (2 * CARD_SHARE * Math.tan((CARD_FOV * RAD) / 2)) / mPerKm;
  const az = (heading + quarter) * RAD;
  const flat = dist * Math.cos(depression * RAD);
  eye.x = x + Math.sin(az) * flat;
  eye.y = y + Math.cos(az) * flat;
  eye.z = dist * Math.sin(depression * RAD);
  // The viewer's right, level: the eye looks back along its bearing from her.
  const rx = -Math.cos(az);
  const ry = Math.sin(az);
  const p = pan / mPerKm;
  target.x = x + rx * p;
  target.y = y + ry * p;
  target.z = (truckM * AIM_UP) / mPerKm;
}

/**
 * The fly-to's time, seconds (stage B, B2 part 5; the owner's answer 3 of 29
 * November 2026: 0.9 s to a ship near, up to 1.4 to the farthest, smoothly
 * between; at 0.9 s a ship three kilometres off was rushed at): by how many
 * times nearer the eye comes to her, or farther, from the distance it leaves
 * (`from`) to the one it comes to (`to`; any one unit). The glide's distance
 * goes by its logarithm, so a way of the same ratio is the same way to the
 * eye. FLY_S up to FLY_NEAR times: a ship some 600 m off, three times her
 * card's distance, the nearest a pass lets one click (the Tonnant from the
 * British pass at screen 11.2), and every way within a close-up; FLY_S_FAR
 * from FLY_FAR times: the lee column's pass to the Victory (3.1 to 3.8 km to
 * her card's 0.21), and every way longer still (from the review's first
 * screens, high over both fleets); between, by the ratio's logarithm, with
 * no speed of change at either end.
 */
export const FLY_S = 0.9;
export const FLY_S_FAR = 1.4;
export const FLY_NEAR = 3;
export const FLY_FAR = 16;
export function flySeconds(from: number, to: number): number {
  const r = Math.abs(Math.log(Math.max(1e-9, from) / Math.max(1e-9, to)));
  const x = Math.min(
    1,
    Math.max(0, (r - Math.log(FLY_NEAR)) / Math.log(FLY_FAR / FLY_NEAR)),
  );
  return FLY_S + (FLY_S_FAR - FLY_S) * x * x * (3 - 2 * x);
}

/** Screen px a metre of her at the card's view, by the frame's height in px (before the camera's turn, which changes it by a part in fifty). */
export function cardScale(truckM: number, heightPx: number): number {
  return (CARD_SHARE * heightPx) / truckM;
}

/**
 * Where the card's eye stands (B2 part 4; the owner's answer 3 of 28
 * November 2026): its bearing from her head and how far down it looks, and
 * by which rule it was taken:
 *
 * 0. a quarter of her lit side whose view is clear (CLEAR), the one nearer
 *    the sun first: the three-quarter view of the brief (50 of the 60 at
 *    11.00);
 * 1. else a view from her lit side nearer her broadside (the quarters again,
 *    then 15°, 30° and 45° nearer it: multiples of three degrees, her
 *    drawings' own), six degrees up and then ten, in which **her hull is
 *    not covered** (`hullCovered`), no vessel stands within EYE_CLEAR_M of
 *    the eye and none in the frame nearer than NEAR of her own distance (a
 *    neighbour in the frame is as it should be: the fleets sailed together);
 * 2. else a quarter of her shaded side by the same two rules;
 * 3. else the clearest quarter there is.
 */
export interface CardStand {
  bearing: number;
  depression: number;
  rule: 0 | 1 | 2 | 3;
}

/** By rule 1 no vessel in the frame stands nearer the eye than this share of her own distance (none drawn over some one and a half of her size). */
export const NEAR = 0.66;
/** The eye's depressions tried, degrees: the card's own, then the drawings' next step up. */
const DEPRESSIONS: readonly number[] = [CARD_DEPRESSION, 10];
/** Toward her broadside from a quarter, degrees. */
const TOWARD: readonly number[] = [0, 15, 30, 45];
/** A vessel's half width as the eye sees her, m: end on (her yards) and what her length adds broadside on; her hull alone likewise. */
const SPREAD_M: readonly [number, number] = [17, 22];
const HULL_M: readonly [number, number] = [8, 24];

/**
 * Is her hull covered in a view (`eye`, `target`, world km)? By another
 * vessel that stands nearer the eye than she does and, as the eye sees them,
 * across her hull: their middles nearer each other across the view than her
 * hull's half width and the other's (hull and sails), each by the side it
 * shows. `headings`: every vessel's, degrees.
 */
export function hullCovered(
  eye: Point,
  target: Point,
  mPerKm: number,
  own: number,
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  headings: ArrayLike<number>,
): boolean {
  const fx = target.x - eye.x;
  const fy = target.y - eye.y;
  const flat = Math.hypot(fx, fy);
  if (!(flat > 0)) return true;
  // Over the ground: the view's axis and the eye's right.
  const ax = fx / flat;
  const ay = fy / flat;
  const rx = ay;
  const ry = -ax;
  const half = (j: number, [end, side]: readonly [number, number]) => {
    // (The side she shows: by the eye's bearing from her head.)
    const bearing =
      Math.atan2(eye.x - xs[j], eye.y - ys[j]) - headings[j] * RAD;
    return (end + side * Math.abs(Math.sin(bearing))) / mPerKm;
  };
  const depthOf = (j: number) => (xs[j] - eye.x) * ax + (ys[j] - eye.y) * ay;
  const acrossOf = (j: number) => (xs[j] - eye.x) * rx + (ys[j] - eye.y) * ry;
  const her = depthOf(own);
  if (!(her > 0)) return true;
  const at = acrossOf(own) / her;
  const wide = half(own, HULL_M) / her;
  for (let j = 0; j < xs.length; j++) {
    if (j === own) continue;
    const depth = depthOf(j);
    if (!(depth > 0) || depth >= her) continue;
    if (Math.abs(acrossOf(j) / depth - at) < wide + half(j, SPREAD_M) / depth)
      return true;
  }
  return false;
}

/**
 * Where the card's eye stands for a ship (`own`) among the vessels (`xs`,
 * `ys` world km, `headings` degrees) under a sun at `sunAzimuth`, her card's
 * room `pan` metres to the right of her, on a frame `aspect` wide for its
 * height: see `CardStand`. Written into `out`.
 */
export function cardStand(
  truckM: number,
  mPerKm: number,
  pan: number,
  aspect: number,
  own: number,
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  headings: ArrayLike<number>,
  sunAzimuth: number,
  out: CardStand,
): CardStand {
  const heading = headings[own];
  const quarters = quartersBySun(heading, sunAzimuth);
  const eye = { x: 0, y: 0, z: 0 };
  const target = { x: 0, y: 0, z: 0 };
  const clearAt = (bearing: number, depression: number) => {
    cardView(
      xs[own],
      ys[own],
      heading,
      truckM,
      mPerKm,
      bearing,
      pan,
      eye,
      target,
      depression,
    );
    return viewClearance(eye, target, aspect, mPerKm, own, xs, ys);
  };
  const take = (
    bearing: number,
    depression: number,
    rule: CardStand["rule"],
  ) => {
    out.bearing = bearing;
    out.depression = depression;
    out.rule = rule;
    return out;
  };
  // 0: a lit quarter, clear.
  for (const quarter of quarters.slice(0, 2))
    if (clearAt(quarter, CARD_DEPRESSION) >= CLEAR)
      return take(quarter, CARD_DEPRESSION, 0);
  // 1: from her lit side nearer her broadside, or higher, her hull not covered.
  const open = (bearing: number, depression: number) =>
    clearAt(bearing, depression) >= NEAR &&
    !hullCovered(eye, target, mPerKm, own, xs, ys, headings);
  // (Toward her broadside: 90° to starboard, 270° to port.)
  const toward = (quarter: number, by: number) => {
    const broadside = quarter < 180 ? 90 : 270;
    return quarter + Math.sign(broadside - quarter) * by;
  };
  for (const depression of DEPRESSIONS)
    for (const by of TOWARD)
      for (const quarter of quarters.slice(0, 2))
        if (open(toward(quarter, by), depression))
          return take(toward(quarter, by), depression, 1);
  // 2: a quarter of her shaded side.
  for (const quarter of quarters.slice(2))
    if (clearAt(quarter, CARD_DEPRESSION) >= CLEAR)
      return take(quarter, CARD_DEPRESSION, 2);
  for (const quarter of quarters.slice(2))
    if (open(quarter, CARD_DEPRESSION))
      return take(quarter, CARD_DEPRESSION, 2);
  // 3: the clearest quarter.
  let best = quarters[0];
  let most = -1;
  for (const quarter of quarters) {
    const clear = clearAt(quarter, CARD_DEPRESSION);
    if (clear > most) {
      most = clear;
      best = quarter;
    }
  }
  return take(best, CARD_DEPRESSION, 3);
}
