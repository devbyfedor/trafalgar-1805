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
 *   for A3, and his order of 5 December 2026); 3.4 screens longer since
 *   session 96 (his answers 3 and 4 of 6 December 2026: the hoists run
 *   slower and stand longer at the masthead, `signals.ts`; the scene grows
 *   by this beat alone, every screen after it moved by 3.4).
 * - firstGun (12.00 to 12.10, beat 2): forward along her starboard side and
 *   round her bow to her larboard bow, turned to the south-east: a long
 *   lens on the Santa Ana and the Fougueux, her head sails at the frame's
 *   right edge (the owner's answer 2 of 5 December 2026).
 * - sovereign (12.10 to 12.21, beat 3): from the same bow, a little to the
 *   right, the narrow frame toward the Royal Sovereign with her own bow
 *   and head sails at its edge (the owner's note for A3: a long lens, the
 *   Victory's edge in the frame).
 * - underFire (12.20 to 12.50, beat 4): round her bow, the line of sight
 *   turned along the allied line, to her starboard quarter, close, the
 *   allied centre and its smoke at the frame's right (session 96, the
 *   owner's remark 1; `camera.ts`); the fire by A2's schedule, the clock slowed
 *   about each thing the eye can follow (A3 part 3, below); the
 *   quarterdeck's moment told by the caption (the owner's decision 3 of
 *   5 December 2026).
 * - stern (12.50 to 12.55, beat 6): to A2's end frame, held a moment.
 * - broadside (12.55 to 12.57.30, beat 7; session 98, the owner's decision
 *   of 6 December 2026): the eye goes from the end frame to her starboard
 *   bow, at the Bucentaure's stern's face, for the carronade (12.55.32),
 *   then glides across her bows to leeward and looks back into the gap as
 *   her guns fire one after another (`look/fire/broadside.ts`); the smoke
 *   closes the frame as the scene ends, and the closing card comes up over
 *   it. The clock runs through the broadside at some 37 to 48 fleet
 *   seconds a screen (15 to 20 px of scroll a second at 720 px a screen),
 *   so a gun's flash and jet pass in a few pixels and its smoke is seen to
 *   swell.
 */
export const EXPECTS_LENGTH = 24;

export const EXPECTS_BEATS = {
  join: [0, EXPECTS_JOIN],
  down: [EXPECTS_JOIN, 3.0],
  expects: [3.0, 9.8],
  firstGun: [9.8, 11.6],
  sovereign: [11.6, 13.15],
  underFire: [13.15, 18.6],
  stern: [18.6, 19.7],
  broadside: [19.7, EXPECTS_LENGTH],
} as const;

/**
 * Beat 7's screens: the end frame is held to `from`; the eye stands off
 * her starboard bow at `bow` (26 s after 12.55), has glided to leeward by
 * `lee` (92 s), and the scene ends 150 s after 12.55 (`camera.ts` lays
 * the eye of `look/fire/broadside.ts`, `PASS_EYE`, by these).
 */
export const PASS_SCREENS = {
  from: 19.5,
  bow: 20.6,
  carronade: 20.85,
  fired: 21.45,
  lee: 22.8,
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
 * hoists of "England expects" (11.42 to 11.48) over five and a half
 * screens, slowly (`signals.ts`), No. 63 at 11.56, noon
 * at the end of beat 1, the first gun (12.05) in beat 2, the Royal
 * Sovereign through the line (12.20) while the narrow frame holds, the
 * fire on her in beat 4 (12.20 to 12.50; `FIRE_MOMENTS`), the
 * quarterdeck's minute (12.47), 12.55 at the end frame, held a moment, then
 * through the first broadside to 12.57.30 at the scene's end.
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
  // Back on her starboard side: the shot alongside (12.21.03), its column
  // between the eye and her fore part. (The shots short before it fall
  // ahead of her while the camera looks to the south-east, the last of
  // them below beat 3's narrow frame; the two over, 12.21.53 and 12.22.33,
  // fall beyond her, hidden by her hull and sails from this side; the hit
  // through her main topgallant sail at 12.23 is a hole that is there or
  // not: none of them is slowed for.)
  [13.84, 41.075, 0.075, 0.085, "alongside"],
  // Her starboard studding sails: each boom shot away (12.30.40, 12.34.23,
  // 12.38.18) and its sail cut away seventy seconds after.
  [15.51, 50.695, 0.075, 0.085, "lower studding sail shot away"],
  [15.758, 51.855, 0.075, 0.085, "lower studding sail cut away"],
  [16.113, 54.405, 0.075, 0.085, "topmast studding sail shot away"],
  [16.361, 55.565, 0.075, 0.085, "topmast studding sail cut away"],
  [16.733, 58.335, 0.075, 0.085, "topgallant studding sail shot away"],
  [16.981, 59.495, 0.075, 0.085, "topgallant studding sail cut away"],
  // The mizzen topmast (12.42), three seconds coming down.
  [17.378, 62.03, 0.1, 0.13, "mizzen topmast"],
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
  // The twelve hoists of the message, 11.42 to 11.48 (`signals.ts`: the
  // first leaves the rail at 3.31, the last at 8.59), at an even pace (the
  // keys between on one line), so each leaves within a minute of the
  // chronology's half minutes.
  [3.25, 2],
  [4.6, 3.531],
  [5.9, 5.006],
  [7.2, 6.48],
  [8.54, 8],
  [8.74, 10],
  // No. 63 (11.56) and No. 269 through noon (`signals.ts`).
  [9.38, 16],
  [9.8, 20],
  [11.1, 25],
  [11.6, 30],
  [12.05, 34],
  // The Royal Sovereign through the line, 12.20.
  [12.7, 40],
  // The narrow frame's end and the way round her bow.
  [13.15, 40.42],
  [13.65, 40.85],
  ...moment(0),
  // Over twice (hidden beyond her), the hit (12.23), the broadsides of
  // seven or eight ships from 12.25, holes opening in her sails.
  [14.3, 42.6],
  [14.5, 43.3],
  [15.05, 47],
  [15.4, 50.3],
  ...moment(1),
  ...moment(2),
  ...moment(3),
  ...moment(4),
  ...moment(5),
  ...moment(6),
  ...moment(7),
  // The quarterdeck's minute (12.47), her bow nearing the gap.
  [17.7, 63],
  [18.35, 68],
  [18.65, 70.5],
  [19.2, 75],
  [PASS_SCREENS.from, 75],
  // Beat 7: the first broadside (`PASS_SCREENS`).
  [PASS_SCREENS.bow, 75 + 26 / 60],
  // The carronade (32.4 s) and the twelve seconds after it, the upper
  // tier of the cabin windows flying apart, at half the pass's pace: a
  // piece's flight of three seconds is a sixth of a screen.
  [PASS_SCREENS.carronade, 75 + 32 / 60],
  [PASS_SCREENS.fired, 75 + 42.5 / 60],
  [PASS_SCREENS.lee, 75 + 92 / 60],
  // The bank of smoke grows over these eight tenths of a screen and is
  // closed about their end; the closed frame is held for the last four
  // tenths only (the owner: no long stretch in the smoke).
  [23.6, 75 + 130 / 60],
  [EXPECTS_LENGTH, 77.5],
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
  // The message's words whole until its last hoist is at the masthead
  // (8.845), the fleet's answer and No. 63 after (`signals.ts`).
  expects: [3.1, 3.3, 8.85, 9.05],
  confides: [9.05, 9.25, 9.85, 10.05],
  firstGun: [10.85, 11.05, 11.8, 12.0],
  sovereign: [12.3, 12.5, 13.05, 13.25],
  // Captions 5 to 7 where the frame shows what they say (A3 part 3, the
  // owner's order): the shots short, alongside, over and through her main
  // topgallant sail, and the broadsides from 12.25; her studding sails and
  // the mizzen topmast; the quarterdeck's minute, 12.47.
  underFire: [13.5, 13.68, 15.05, 15.23],
  rigging: [15.27, 15.4, 17.55, 17.7],
  quarterdeck: [17.74, 17.9, 18.4, 18.58],
  stern: [18.75, 18.92, 19.45, 19.65],
  // Beat 7: in as the eye comes to the stern's face, before the carronade
  // (20.85), once the card is back (`EXPECTS_CARD_GAP`); out before the
  // smoke closes the frame.
  broadside: [20.6, 20.78, 22.7, 22.9],
};

/** The card (the date line with the hour, and the captions): in after the way down, out with the last caption. */
export const EXPECTS_CARD = { in: [2.75, 3.0], out: [22.7, 22.9] } as const;
/**
 * The card away while the eye goes round the Redoutable's quarter into the
 * pass (session 98's text check: her hull, a few dozen metres from the eye,
 * stands across the card's place there, and beat 6's caption is out by
 * 19.65): out over the first two screens' share, back over the last two,
 * before beat 7's caption.
 */
export const EXPECTS_CARD_GAP = [19.75, 19.92, 20.55, 20.72] as const;

/**
 * The chapter marker away where it would stand on her sails, her rigging
 * or her flags (session 99, the owner's answer 1 of 7 December 2026: away
 * smoothly over beat 4's close view and the whole of beat 7, back smoothly
 * after, no dark scrim left there): each window out from the first screen
 * to the second, back from the third to the fourth (none where the third
 * is the scene's length). On the way out the words go first and their
 * scrim after them, on the way back the scrim first and the words on it,
 * so the words never stand on less of their scrim than they have. The
 * screens by the text check on the build before (`expects-check.mjs
 * text`, by 0.05 at the four sizes): a ship first under the marker at 13.70
 * and last at 17.65 (17.75 at 3440x1440) in beat 4, first at 20.0 in beat 7.
 */
export const EXPECTS_CHAPTER_AWAY: readonly (readonly [
  number,
  number,
  number,
  number,
])[] = [
  [13.36, 13.66, 17.78, 18.06],
  [19.7, 19.94, EXPECTS_LENGTH, EXPECTS_LENGTH],
];
