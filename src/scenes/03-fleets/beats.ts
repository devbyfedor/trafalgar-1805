import { monotoneCurve } from "@/lib/curve";
import { FLEETS_JOIN, FLEETS_LENGTH } from "../handoff";
import { MORNING } from "./movements";

/**
 * Scene 3's beats, in screens of its scroll, and the story's clock at each
 * screen (docs/decisions.md, "Scene 3, A4 part 1", "The beats and their
 * lengths"). The scene's scroll is the tail of scene 2's pin
 * (scenes/handoff.ts): `screens` runs from 0, scene 2's last frame, to
 * FLEETS_LENGTH.
 *
 * - join: scene 2's last frame, held by scene 2's own loop (handoff.ts,
 *   FLEETS_JOIN); the chapter marker changes.
 * - dawn (6.00 to 6.40): down from the chart to the low view.
 * - columns (6.40 to about 7.45): the hero view from astern of the British,
 *   who draw out into two bodies and bear up (they read as lines only from
 *   about 9.00 to 9.30: the research, kept by the owner's answer of 20
 *   November 2026; the beat's caption will say the fleet begins to form).
 * - wear (about 7.45 to 10.30): the camera rises; the allied fleet wears
 *   together (8.15 to 8.45) and closes up into its crescent.
 * - plan: the clock stands at 10.30, the view from above, both columns
 *   lines by now and the crescent whole (the ink of the plan is stage B's).
 * - review (to 11.00, then the clock stands): low along the British
 *   columns, then along the allied line, with the close-ups of the Victory
 *   and the Santísima Trinidad (A4 part 3; `closeups.ts`).
 * - approach (11.00 to 11.40): the columns close the allied line; the
 *   scene ends before "England expects".
 */
export const FLEETS_BEATS = {
  join: [0, FLEETS_JOIN],
  dawn: [FLEETS_JOIN, 3.2],
  columns: [3.2, 5.4],
  wear: [5.4, 8],
  plan: [8, 9.4],
  review: [9.4, 16.4],
  approach: [16.4, FLEETS_LENGTH],
} as const;

export type FleetsBeat = keyof typeof FLEETS_BEATS;

/**
 * Within the review: the camera's way down to the British rear (the clock
 * runs on to 11.00), the pass along the British columns, the Victory's
 * close-up, the way across and along the allied line, and the Santísima
 * Trinidad's close-up, with the way round her bow to her lit side and back
 * (`closeups.ts` has the close-ups' own stretches; A4 part 3 gave them a
 * screen more, so the scene is 18 screens: the sub-brief's "about 14 to 18").
 */
export const REVIEW = {
  down: [9.4, 10.3],
  british: [10.3, 11.9],
  victory: [11.9, 13.4],
  allied: [13.4, 15.0],
  trinidad: [15.0, 16.4],
} as const;

/**
 * The colour's coming in on the way down from the chart, by the scroll's
 * screen (the brief's "Colour": as in a print coloured by hand, in groups,
 * the ink on top throughout; docs/decisions.md, "Scene 3, A4 part 2"):
 *
 * - `sea`: the sea's wash comes in under the engraved strokes between these
 *   two screens (the strokes themselves come with the eye's height:
 *   sea/EngravedSea.ts, BAND);
 * - `hulls`: from this screen the ships' drawings take their paint (hulls
 *   and sails); before it they are the engraving alone, on the paper;
 * - `flags`: from this screen their flags take their colours.
 *
 * A ship's drawing shows from about screen 2.75 (her truck 24 CSS px), so
 * the two steps fall where the nearest ships are already drawings, and are
 * done as the camera settles on the Victory's quarter (the dawn beat's end).
 */
export const COLOUR = {
  sea: [1.8, 2.6],
  hulls: 2.9,
  flags: 3.08,
} as const;

/**
 * Where each caption shows, in screens of the scroll: coming in between the
 * first two, whole between the inner two, going out between the last two
 * (as scene 2's, `02-road/beats.ts`, CAPTIONS: in once the beat's camera
 * is on its way to rest, out before the next beat). The review has two,
 * one for each fleet's pass, and one for each close-up, which comes in as
 * the camera settles on her head and goes out as it leaves (the sub-brief's
 * `<concept>`; `closeups.ts` has the camera's stretches). The last stays
 * while the card does, and the card goes out before the scene's end
 * (FLEETS_CARD_OUT).
 */
export const FLEETS_CAPTIONS = {
  dawn: [1.0, 1.3, 2.95, 3.2],
  columns: [3.35, 3.65, 5.1, 5.4],
  // (Out a third of a screen sooner since the plan's view comes from the
  // south-south-west, session 60: turning to it, the British rear passes
  // through the card's corner about screen 7.6.)
  wear: [5.75, 6.05, 7.35, 7.65],
  plan: [8.1, 8.35, 9.2, 9.45],
  // ("Eleven o'clock": whole as the clock comes to 11.00, at REVIEW.down's end.)
  british: [10.05, 10.3, 11.55, 11.85],
  victory: [12.2, 12.4, 12.95, 13.15],
  allied: [13.5, 13.8, 14.5, 14.8],
  trinidad: [15.35, 15.55, 16.0, 16.2],
  approach: [16.6, 16.9, FLEETS_LENGTH, FLEETS_LENGTH],
} as const;

/**
 * The card, the date line with the approach's caption, goes out between
 * these two screens, on every screen size alike (stage A, A6: the owner's
 * answer of 27 November 2026, as the wear's caption since session 60). The
 * camera's last turn brings the nearest ship of a British column into the
 * frame's lower left on a screen wider than 16:9 (at 3440×1440 in from the
 * frame's left edge about screen 17.94, under the date line from 17.98); the
 * card is gone some 0.2 screen before. On 16:9 screens the turn brings the
 * columns into the frame's left from about 17.65, above the card, as it goes.
 */
export const FLEETS_CARD_OUT = [17.45, 17.75] as const;

/**
 * The plan in ink (stage B, B1; `plan/PlanInk.ts`), by the scroll's screen,
 * while the clock stands at 10.30 (the plan's beat) and the camera all but
 * rests: the pen draws the line along the allied crescent from its rear to
 * its van, then Collingwood's arrow and Nelson's, each from its column's
 * head, each arrow's head (two strokes) after its shaft and its admiral's
 * name after that; the whole stands until the review begins, and goes out
 * as it does (the ships get under way again: the ink is gone before a
 * column's head comes up to her arrow's foot).
 *
 * `fleet`: the British fleet's own label ("Nelson, 27 sail") gives way
 * between these two screens, before Nelson's name comes in at his arrow, so
 * no name stands twice in a frame (the owner's rule of 27 November 2026);
 * the combined fleet's label stays.
 */
export const PLAN_INK = {
  line: [8.12, 8.5],
  collingwood: [8.5, 8.8],
  nelson: [8.64, 8.94],
  /** An arrow's head is drawn over this many screens after its shaft. */
  head: 0.05,
  names: {
    collingwood: [8.8, 8.94],
    nelson: [8.94, 9.08],
  },
  out: [FLEETS_BEATS.plan[1], FLEETS_BEATS.plan[1] + 0.2],
  fleet: [8.5, 8.66],
} as const;

/**
 * The ships' names on the chart (stage B, B2; `names/ShipNames.ts`), by the
 * scroll's screen: in the review's beat alone (the owner's decision 1 of 28
 * November 2026). They come in on the camera's way down to the lee
 * column's tail, once the plan's ink and names and the fleets' labels have
 * gone (PLAN_INK.out ends at 9.6: no lettering of the plan's view stands
 * with a ship's name), each as her ship grows large enough to be named;
 * and they go out before the approach begins. Through a close-up's glide
 * they give way of themselves (`ShipNames.shown`).
 */
export const SHIP_NAMES = {
  in: [9.65, 9.9],
  out: [FLEETS_BEATS.review[1] - 0.15, FLEETS_BEATS.review[1]],
} as const;

/**
 * The ships' cards (stage B, B2 part 4): a click on a ship of the line
 * flies to her and opens her card between these two screens, the whole of
 * the review (the owner's decision of 28 November 2026, a departure from
 * the brief, which had a hold over both fleets for it: the scene has none
 * and stays 18 screens): the way down from the plan's view, both passes and
 * both close-ups. The way down is in it because only there is every ship of
 * the line in the frame: the passes never bring the allied van's six (the
 * Neptuno, the Scipion, the Intrépide, the Formidable, the Duguay-Trouin,
 * the Mont-Blanc) nor the weather column's last two (the Spartiate, the
 * Africa) into it, and from the review's first screens, still high over
 * both fleets, each of them can be clicked. From the approach on the ships
 * close and the scene ends.
 */
export const CARD_CLICKS = FLEETS_BEATS.review;

/** The screen at which the clock reads 8.00, the allied signal to wear. */
const WEAR_SIGNAL_AT = 6;

/** The story's clock (fleet time, hours) by the scroll's screen: (screen, hour) keys, eased between. */
const CLOCK_KEYS: readonly (readonly [number, number])[] = [
  [FLEETS_BEATS.join[0], MORNING.from],
  [FLEETS_BEATS.join[1], MORNING.from],
  [FLEETS_BEATS.dawn[1], 6 + 40 / 60],
  [FLEETS_BEATS.columns[1], 7.75],
  // The allied signal to wear (8.00) as the camera comes over the combined
  // fleet (its key at screen 6.3, `camera.ts`), so the hoist on the
  // Bucentaure is seen and the fleet wears (8.15 to 8.45) under a camera
  // that has settled, not on its way up (A4 part 2, the signals).
  [WEAR_SIGNAL_AT, 8],
  [FLEETS_BEATS.wear[1], 10.5],
  [FLEETS_BEATS.plan[1], 10.5],
  [REVIEW.down[1], 11],
  [FLEETS_BEATS.review[1], 11],
  [FLEETS_BEATS.approach[1], MORNING.to],
];

const clock = monotoneCurve(CLOCK_KEYS, ["rest", "secant"]);

/**
 * The clock at a screen of the scene's scroll: a monotone curve through the
 * keys, at rest through each hold (the join, the plan, the review's
 * passes), so no ship's speed steps where a beat begins.
 */
export function fleetsClock(screens: number): number {
  return clock(Math.min(FLEETS_LENGTH, Math.max(0, screens)));
}

/** The beat at a screen of the scroll. */
export function fleetsBeatAt(screens: number): FleetsBeat {
  for (const [id, [, to]] of Object.entries(FLEETS_BEATS) as [
    FleetsBeat,
    readonly [number, number],
  ][])
    if (screens < to) return id;
  return "approach";
}
