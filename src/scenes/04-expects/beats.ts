import { monotoneCurve } from "@/lib/curve";
import { EXPECTS_JOIN } from "../handoff";
import type { ExpectsCaption } from "./content";

/**
 * Scene 4's beats, in screens of its scroll, and the fleet's clock at each
 * screen (docs/decisions.md, "Scene 4, stage A: A3 part 1", "The beats and
 * their lengths"; A3 part 2, "The beats retimed"). `screens` runs from 0,
 * scene 3's last frame, to
 * EXPECTS_LENGTH; its first EXPECTS_JOIN screens lie in the tail of scene
 * 2's pin, over the chart held at scene 3's last frame (handoff.ts).
 *
 * - join (11.40): scene 3's last frame, held; scene 4's chapter marker
 *   takes the place of scene 3's; then the painting comes in over the
 *   chart from the chart's own view, ship by ship where the chart has
 *   them ("the chart comes alive").
 * - down (11.40): the camera comes down from the chart's view to the
 *   water by the Victory's starboard quarter.
 * - expects (11.40 to 12.00, beat 1): close on her quarter, low, where her
 *   hoists stand clear against the sky and read as flags (the owner's note
 *   for A3, and his order of 5 December 2026).
 * - firstGun (12.00 to 12.10, beat 2): forward along her starboard side and
 *   round her bow to her larboard bow, turned to the south-east: a long
 *   lens on the Santa Ana and the Fougueux, her head sails at the frame's
 *   right edge (the owner's answer 2 of 5 December 2026).
 * - sovereign (12.10 to 12.21, beat 3): from the same bow, a little to the
 *   right, the narrow frame toward the Royal Sovereign with her own bow
 *   and head sails at its edge (the owner's note for A3: a long lens, the
 *   Victory's edge in the frame).
 * - underFire (12.21 to 12.50, beat 4): back round her bow to her
 *   starboard side, close; the damage in its order; the quarterdeck's
 *   moment told by the caption (the owner's decision 3 of 5 December 2026).
 * - stern (12.50 to 12.55, beat 6): to the end frame and held.
 */
export const EXPECTS_LENGTH = 15.0;

export const EXPECTS_BEATS = {
  join: [0, EXPECTS_JOIN],
  down: [EXPECTS_JOIN, 3.0],
  expects: [3.0, 6.4],
  firstGun: [6.4, 8.2],
  sovereign: [8.2, 9.9],
  underFire: [9.9, 13.1],
  stern: [13.1, EXPECTS_LENGTH],
} as const;

export type ExpectsBeat = keyof typeof EXPECTS_BEATS;

/**
 * Within the join: scene 3's last frame alone to `held`; the chapter
 * markers change over `chapter`; the painting comes in over `alive`
 * (its opacity 0 to 1), the camera at the chart's own view throughout.
 */
export const JOIN = {
  held: 0.12,
  chapter: [0.12, 0.6],
  alive: [0.45, 1.35],
} as const;

/**
 * The clock: the fleet minute (minutes after 11.40) at each screen. It
 * stands at 11.40 through the join and the way down, then runs: the twelve
 * hoists of "England expects" (11.42 to 11.48) over two screens, No. 63 at 11.56, noon
 * at the end of beat 1, the first gun (12.05) in beat 2, the Royal
 * Sovereign through the line (12.20) while the narrow frame holds, the
 * mizzen topmast (12.42) and the quarterdeck's minute (12.47) in beat 4,
 * 12.55 at the end, held.
 */
const CLOCK_KEYS: readonly (readonly [number, number])[] = [
  [0, 0],
  [2.7, 0],
  [3.25, 2],
  [5.35, 8],
  [5.55, 10],
  [6.1, 16],
  [6.4, 20],
  [7.7, 25],
  [8.2, 30],
  [8.65, 34],
  [9.5, 41],
  [9.95, 43],
  [10.6, 46],
  [12.3, 66],
  [13.1, 70.5],
  [14.2, 75],
  [EXPECTS_LENGTH, 75],
];

const clock = monotoneCurve(CLOCK_KEYS, ["rest", "rest"]);

/** The fleet minute (after 11.40) at a screen of the scroll. */
export function expectsClock(screens: number): number {
  return clock(Math.min(EXPECTS_LENGTH, Math.max(0, screens)));
}

/**
 * Where each caption shows, in screens: in from the first to the second,
 * whole to the third, out by the fourth.
 */
export const EXPECTS_CAPTIONS: Record<
  ExpectsCaption,
  readonly [number, number, number, number]
> = {
  expects: [3.1, 3.3, 5.2, 5.4],
  confides: [5.45, 5.65, 6.25, 6.45],
  firstGun: [7.45, 7.65, 8.4, 8.6],
  sovereign: [8.9, 9.1, 9.65, 9.85],
  underFire: [10.7, 10.9, 11.3, 11.5],
  rigging: [11.55, 11.75, 12.1, 12.3],
  quarterdeck: [12.35, 12.55, 13.0, 13.2],
  stern: [13.6, 13.8, 14.75, 14.95],
};

/** The card (the date line with the hour, and the captions): in after the way down, out with the last caption. */
export const EXPECTS_CARD = { in: [2.75, 3.0], out: [14.75, 14.95] } as const;
