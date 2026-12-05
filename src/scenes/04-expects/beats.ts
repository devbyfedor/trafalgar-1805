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
 * - underFire (12.20 to 12.50, beat 4): back round her bow to her
 *   starboard side, close; the fire by A2's schedule, the clock slowed
 *   about each thing the eye can follow (A3 part 3, below); the
 *   quarterdeck's moment told by the caption (the owner's decision 3 of
 *   5 December 2026).
 * - stern (12.50 to 12.55, beat 6): to A2's end frame and held before the
 *   broadside; the closing card after it.
 */
export const EXPECTS_LENGTH = 16.6;

export const EXPECTS_BEATS = {
  join: [0, EXPECTS_JOIN],
  down: [EXPECTS_JOIN, 3.0],
  expects: [3.0, 6.4],
  firstGun: [6.4, 8.2],
  sovereign: [8.2, 9.75],
  underFire: [9.75, 15.5],
  stern: [15.5, EXPECTS_LENGTH],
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
 * fire on her in beat 4 (12.20 to 12.50; `FIRE_MOMENTS`), the
 * quarterdeck's minute (12.47), 12.55 at the end, held.
 */
type Key = readonly [screen: number, minute: number];

/**
 * The fire's moments in beat 4 (A3 part 3; docs/decisions.md, "Scene 4,
 * stage A: A3 part 3", "Beat 4's clock"): what happens to her in a second
 * or three of fleet time (a shot's splash, a studding-sail boom shot away
 * and its sail falling slack, the wreck cut away into the sea, the mizzen
 * topmast coming down) would pass in a pixel or two of scroll at the
 * beat's pace, a step to the eye. About each one the eye can follow from
 * the camera's side, the clock runs slow: from `minute` less `around` at
 * `screen` less `over` to `minute` plus `around` at `screen` plus `over`,
 * so each second of the motion takes some 11 to 34 px of scroll at
 * 1280×720 (the unit test holds it to 10 at least through each event's
 * first three seconds); between them it runs on. The minutes
 * are A2's schedule's own (`look/fire/schedule.ts`, `look/damage.ts`, a
 * second or two after each shot; the unit test holds them to it): no
 * minute of the fire moves. The larboard studding sails, on her far side,
 * are not seen from the camera's and are not slowed for.
 */
export const FIRE_MOMENTS: readonly (readonly [
  screen: number,
  minute: number,
  around: number,
  over: number,
  what: string,
])[] = [
  // Beat 3's narrow frame: the last shot short, 55 m off her starboard bow
  // (12.20.13), seen beside her head sails as the Royal Sovereign goes
  // through.
  [9.52, 40.245, 0.075, 0.085, "short"],
  // Back on her starboard side: alongside (12.21.03), over (12.21.53 and
  // 12.22.33); the hit through her main topgallant sail at 12.23 is a hole
  // that is there or not.
  [10.44, 41.075, 0.075, 0.085, "alongside"],
  [10.8, 41.915, 0.075, 0.085, "over"],
  [11.12, 42.575, 0.075, 0.085, "over"],
  // Her starboard studding sails: each boom shot away (12.30.40, 12.34.23,
  // 12.38.18) and its sail cut away seventy seconds after.
  [12.41, 50.695, 0.075, 0.085, "lower studding sail shot away"],
  [12.658, 51.855, 0.075, 0.085, "lower studding sail cut away"],
  [13.013, 54.405, 0.075, 0.085, "topmast studding sail shot away"],
  [13.261, 55.565, 0.075, 0.085, "topmast studding sail cut away"],
  [13.633, 58.335, 0.075, 0.085, "topgallant studding sail shot away"],
  [13.881, 59.495, 0.075, 0.085, "topgallant studding sail cut away"],
  // The mizzen topmast (12.42), three seconds coming down.
  [14.278, 62.03, 0.1, 0.13, "mizzen topmast"],
];

const moment = (i: number): Key[] => {
  const [s, m, around, over] = FIRE_MOMENTS[i];
  // Through its middle third the clock runs at its slow pace evenly (the
  // keys there have equal secants on both sides).
  return [
    [s - over, m - around],
    [s - over / 3, m - around / 3],
    [s + over / 3, m + around / 3],
    [s + over, m + around],
  ];
};

const CLOCK_KEYS: readonly Key[] = [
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
  // The Royal Sovereign through the line, 12.20.
  [9.3, 40],
  ...moment(0),
  // The narrow frame's end and the way round her bow.
  [9.75, 40.42],
  [10.25, 40.85],
  ...moment(1),
  ...moment(2),
  ...moment(3),
  // The hit (12.23); the broadsides of seven or eight ships from 12.25,
  // holes opening in her sails.
  [11.4, 43.3],
  [11.95, 47],
  [12.3, 50.3],
  ...moment(4),
  ...moment(5),
  ...moment(6),
  ...moment(7),
  ...moment(8),
  ...moment(9),
  ...moment(10),
  // The quarterdeck's minute (12.47), her bow nearing the gap.
  [14.6, 63],
  [15.25, 68],
  [15.55, 70.5],
  [16.1, 75],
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
  // Captions 5 to 7 where the frame shows what they say (A3 part 3, the
  // owner's order): the shots short, alongside, over and through her main
  // topgallant sail, and the broadsides from 12.25; her studding sails and
  // the mizzen topmast; the quarterdeck's minute, 12.47.
  underFire: [10.1, 10.28, 11.95, 12.13],
  rigging: [12.17, 12.3, 14.45, 14.6],
  quarterdeck: [14.64, 14.8, 15.3, 15.48],
  stern: [15.65, 15.82, 16.35, 16.55],
};

/** The card (the date line with the hour, and the captions): in after the way down, out with the last caption. */
export const EXPECTS_CARD = { in: [2.75, 3.0], out: [16.35, 16.55] } as const;
