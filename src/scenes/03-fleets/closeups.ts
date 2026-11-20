import type { Vector3 } from "three";

/**
 * The review's two close-ups (docs/scene-03-sea-and-close-ups-brief.md,
 * `<concept>`; docs/decisions.md, "Scene 3, A4 part 3", "The close-ups"):
 * the Victory in the British pass and the Santísima Trinidad in the allied.
 *
 * The flight (`camera.ts`) comes to rest off the ship's bow on her lit
 * side, `bearing` degrees from her head and `depression` degrees above her
 * waterline, `far` km from her, looking at her; it stays there through the
 * close-up's stretch of the scroll. The close-up is laid over that pose by
 * the scroll alone: the eye's offset from her anchor (her waterline
 * amidships) is shortened to `near` metres, so the eye keeps its bearing
 * and its depression and comes down the one line of sight, in open water
 * off her bow, never nearer her hull, sails or rigging than that; the lens
 * narrows from the flight's 40° to `fov`; and the aim goes from her anchor
 * to her head. The three go by one share, eased at both ends (zero speed
 * and zero change of speed), and the eye's distance and the lens go by
 * their logarithms, so her size on screen grows at one rate through the
 * glide. A ship's drawing is a flat engraving that faces the eye, so
 * coming nearer and narrowing the lens do the same to her; the two are
 * shared so that the eye need not come within her yards to fill the frame
 * with her forepart. (Not a dolly zoom, where the two work against each
 * other and she keeps her size; not a punch: the glide takes 0.4 of a
 * screen of scroll.)
 *
 * Her bearing and depression do not change on the way in, so one large
 * drawing (`sprites/large.ts`), made for the closest frame, is the right
 * drawing for the whole glide.
 */
export interface CloseUp {
  /** The caption's id (`content.ts`). */
  id: "victory" | "trinidad";
  ship: string;
  /** The scroll's screens: the glide in from [0] to [1], the hold to [2], the glide out to [3]. */
  span: readonly [number, number, number, number];
  /** The flight's rest about it, screens: the same pose at both. */
  rest: readonly [number, number];
  /**
   * The eye's bearing from her head, degrees (starboard positive): a
   * multiple of three degrees, so that every step of her own-bearing
   * drawings on the way in (a degree, three quarters, a half, as she grows:
   * `ShipSprites.fineKey`) lands on it, and she does not cross to a
   * neighbouring bearing and back while the large drawing waits.
   */
  bearing: number;
  /** How far down the eye looks at her, degrees: one of the drawings' steps (`sprites/keys.ts`, DEPRESSIONS). */
  depression: number;
  /** The flight's rest: the eye's distance from her over the ground, km. */
  far: number;
  /** The closest frame: the eye's distance from her anchor, m. */
  near: number;
  /** The lens in the closest frame, degrees (vertical). */
  fov: number;
  /** The closest frame's middle on her: metres ahead of her anchor along her keel, and above her waterline. */
  aim: readonly [number, number];
}

export const CLOSE_UPS: readonly CloseUp[] = [
  {
    id: "victory",
    ship: "victory",
    span: [11.95, 12.4, 12.95, 13.35],
    rest: [12.05, 13.25],
    bearing: 39,
    depression: 6,
    far: 0.42,
    near: 105,
    fov: 12,
    aim: [36, 4.5],
  },
  {
    id: "trinidad",
    ship: "santisima-trinidad",
    span: [15.15, 15.55, 16.0, 16.35],
    rest: [15.2, 16.27],
    bearing: 39,
    depression: 6,
    far: 0.42,
    near: 110,
    fov: 12,
    aim: [37, 5],
  },
];

/** Zero speed and zero change of speed at both ends. */
const ease = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** How far a close-up is in at a screen of the scroll, 0 to 1. */
export function closeShare(c: CloseUp, screens: number): number {
  if (screens <= c.span[0] || screens >= c.span[3]) return 0;
  return (
    ease(c.span[0], c.span[1], screens) *
    (1 - ease(c.span[2], c.span[3], screens))
  );
}

/**
 * Lays a close-up, in by the share `e`, over the flight's pose (`eye`,
 * `target`, world km; `fov` degrees): her anchor at (`x`, `y`) on the sea,
 * her head on `heading` (degrees), `mPerKm` real metres a world km there.
 * Writes the eye and the target; returns the lens.
 */
export function closeView(
  c: CloseUp,
  e: number,
  x: number,
  y: number,
  heading: number,
  mPerKm: number,
  fov: number,
  eye: Vector3,
  target: Vector3,
): number {
  if (e <= 0) return fov;
  // The eye down its own line of sight from her anchor.
  const dx = eye.x - x;
  const dy = eye.y - y;
  const dz = eye.z;
  const d = Math.hypot(dx, dy, dz);
  const near = c.near / mPerKm;
  const k = d > near ? Math.exp(e * Math.log(near / d)) : 1;
  eye.set(x + dx * k, y + dy * k, dz * k);
  // The aim, from the flight's to her head: the point of her drawing's
  // plane (through her anchor, square to the line of sight) where her head
  // is drawn.
  const nx = dx / d;
  const ny = dy / d;
  const nz = dz / d;
  const h = (heading * Math.PI) / 180;
  const px = (Math.sin(h) * c.aim[0]) / mPerKm;
  const py = (Math.cos(h) * c.aim[0]) / mPerKm;
  const pz = c.aim[1] / mPerKm;
  const along = px * nx + py * ny + pz * nz;
  target.set(
    target.x + (x + px - nx * along - target.x) * e,
    target.y + (y + py - ny * along - target.y) * e,
    target.z + (pz - nz * along - target.z) * e,
  );
  return fov * Math.exp(e * Math.log(c.fov / fov));
}
