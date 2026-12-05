import { monotoneCurve } from "@/lib/curve";
import { EXPECTS_JOIN } from "../handoff";
import type { ExpectsCaption } from "./content";

/**
 * Scene 4's beats, in screens of its scroll, and the fleet's clock at each
 * screen (docs/decisions.md, "Scene 4, stage A: A3 part 1", "The beats and
 * their lengths"). `screens` runs from 0, scene 3's last frame, to
 * EXPECTS_LENGTH; its first EXPECTS_JOIN screens lie in the tail of scene
 * 2's pin, over the chart held at scene 3's last frame (handoff.ts).
 *
 * - join (11.40): scene 3's last frame, held; scene 4's chapter marker
 *   takes the place of scene 3's; then the painting comes in over the
 *   chart from the chart's own view, ship by ship where the chart has
 *   them ("the chart comes alive").
 * - down (11.40): the camera comes down from the chart's view to the
 *   water by the Victory's starboard quarter.
 * - expects (11.40 to 12.00, beat 1): on her quarter, where her hoists
 *   stand clear against the sky (the owner's note for A3).
 * - firstGun (12.00 to 12.10, beat 2): up and round to the right, the line
 *   ahead and the south-east in the frame.
 * - sovereign (12.10 to 12.21, beat 3): round her bow to her larboard bow,
 *   a narrow frame toward the Royal Sovereign with her own bow and head
 *   sails at its edge (the owner's note for A3: a long lens, the Victory's
 *   edge in the frame).
 * - underFire (12.21 to 12.50, beat 4): back round her bow to her
 *   starboard side, close; the damage in its order; the quarterdeck's
 *   moment told by the caption (the owner's decision 3 of 5 December 2026).
 * - stern (12.50 to 12.55, beat 6): to the end frame and held.
 */
export const EXPECTS_LENGTH = 14.6;

export const EXPECTS_BEATS = {
  join: [0, EXPECTS_JOIN],
  down: [EXPECTS_JOIN, 3.0],
  expects: [3.0, 5.8],
  firstGun: [5.8, 7.4],
  sovereign: [7.4, 9.6],
  underFire: [9.6, 12.8],
  stern: [12.8, EXPECTS_LENGTH],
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
 * hoists of "England expects" (11.42 to 11.48) over about a screen, noon
 * at the end of beat 1, the first gun (12.05) in beat 2, the Royal
 * Sovereign through the line (12.20) while the narrow frame holds, the
 * mizzen topmast (12.42) and the quarterdeck's minute (12.47) in beat 4,
 * 12.55 at the end, held.
 */
const CLOCK_KEYS: readonly (readonly [number, number])[] = [
  [0, 0],
  [2.7, 0],
  [3.25, 2],
  [4.45, 10],
  [5.8, 20],
  [7.4, 30],
  [8.3, 34],
  [9.3, 41],
  [9.7, 43],
  [10.3, 46],
  [12.1, 66],
  [12.8, 70],
  [14.0, 75],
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
  expects: [3.1, 3.3, 4.35, 4.55],
  confides: [4.6, 4.8, 5.6, 5.8],
  firstGun: [6.05, 6.25, 7.15, 7.35],
  sovereign: [8.35, 8.55, 9.35, 9.55],
  underFire: [10.15, 10.35, 10.95, 11.15],
  rigging: [11.2, 11.4, 11.85, 12.05],
  quarterdeck: [12.1, 12.3, 12.75, 12.95],
  stern: [13.4, 13.6, 14.35, 14.55],
};

/** The card (the date line with the hour, and the captions): in after the way down, out with the last caption. */
export const EXPECTS_CARD = { in: [2.75, 3.0], out: [14.35, 14.55] } as const;
