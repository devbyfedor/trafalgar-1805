import { EXPECTS_CAPTIONS, type ExpectsBeat, JOIN } from "../beats";
import type { ExpectsCaption } from "../content";

/**
 * Scene 4's stills (ExpectsStills.tsx): which there are, the screen of the
 * scene's scroll each is rendered at, and how they crossfade by the scroll.
 * No React and no page here, so the unit tests read it as it is
 * (tests/unit/expects-stills.test.ts).
 *
 * One still a beat with a caption (the owner's order of 5 December 2026,
 * A3 part 3: "по одному на такт, с подписью"): beat 1 under its two
 * captions, beats 2 and 3 under one each, beat 4 under its three, beats 6
 * and 7 under one each (beat 7's since session 98). Beat 0 (the join and the way down) has none: the join is
 * scene 3's last frame, whose still is scene 3's `approach` (as scene 3's
 * join is held by scene 2's night); beat 5, the quarterdeck, is gone (the
 * owner's decision of 5 December 2026).
 */

export type StillBeat = Exclude<ExpectsBeat, "join" | "down">;

/** A still: its file's name, its beat, the captions it stands under, the screen it is rendered at. */
export interface ExpectsStill {
  /** The file (public/stills/scene-04/<id>.webp), and `data-still`. */
  id: string;
  beat: StillBeat;
  captions: readonly ExpectsCaption[];
  /** The screen of scene 4's scroll the still is rendered at (tests/e2e/stills.spec.ts). */
  at: number;
}

/**
 * Beat 4's still: in the close view, where she is large (the owner's
 * answer 3 of 7 December 2026: "about screen 17.4"), within the rigging
 * caption's whole stretch, as her mizzen topmast comes down
 * (`FIRE_MOMENTS`, 17.378).
 */
const UNDER_FIRE_AT = 17.4;

/** The middle of the stretch where a caption stands whole. */
const whole = (id: ExpectsCaption): number =>
  (EXPECTS_CAPTIONS[id][1] + EXPECTS_CAPTIONS[id][2]) / 2;

/**
 * The stills in the story's order, each at a moment of its beat's
 * substance (the owner's rule for stills: a still is for a reader who sees
 * nothing else), read off the captions' windows so a retiming of the beats
 * carries them:
 * - `expects`: her quarter, close, a hoist of "England expects" at her main
 *   topgallant masthead against the sky (the middle of the first caption);
 * - `firstGun`: the long lens to the south-east, the first broadside's
 *   smoke at the Fougueux's side and the colours going up along the line
 *   (the middle of its caption);
 * - `sovereign`: the narrow frame toward the Royal Sovereign going through
 *   under the Santa Ana's stern, her smoke over the gap (the middle of its
 *   caption, about 12.20);
 * - `underFire`: her starboard quarter close, under the allied centre's
 *   fire, her sails holed and her studding sails gone, the mizzen topmast
 *   coming down (`UNDER_FIRE_AT`; it stood at the middle of the
 *   quarterdeck's caption, in the camera's way out, where she is small,
 *   until the owner's answer 3 of 7 December 2026);
 * - `stern`: the end frame, her bow under the Bucentaure's stern, held
 *   before the broadside (the middle of its caption);
 * - `broadside`: the middle of the first broadside, about 12.56, her guns'
 *   smoke heaped in the gap under the Bucentaure's broken stern (the
 *   middle of its caption).
 */
export const EXPECTS_STILLS: readonly ExpectsStill[] = [
  {
    id: "expects",
    beat: "expects",
    captions: ["expects", "confides"],
    at: whole("expects"),
  },
  {
    id: "firstGun",
    beat: "firstGun",
    captions: ["firstGun"],
    at: whole("firstGun"),
  },
  {
    id: "sovereign",
    beat: "sovereign",
    captions: ["sovereign"],
    at: whole("sovereign"),
  },
  {
    id: "underFire",
    beat: "underFire",
    captions: ["underFire", "rigging", "quarterdeck"],
    at: UNDER_FIRE_AT,
  },
  { id: "stern", beat: "stern", captions: ["stern"], at: whole("stern") },
  {
    id: "broadside",
    beat: "broadside",
    captions: ["broadside"],
    at: whole("broadside"),
  },
];

export const expectsStillUrl = (id: string) => `/stills/scene-04/${id}.webp`;

/** Half the crossfade's width about where a still comes in, screens, at most. */
export const STILLS_FADE = 0.15;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Where each still comes in, screens, from and to (whole). The first over
 * the join's `alive` screens, where the painting comes in over the chart
 * when WebGL runs: so without it the reader meets scene 4's first painted
 * frame at the same place, over scene 3's last still (the chart's last
 * frame) in scene 2's stage, and it stands through the way down. Each later
 * one in the middle of the gap between the last caption of the still before
 * going out and its own first caption coming in (at most STILLS_FADE each
 * way, never wider than the gap), so a caption never changes its still while
 * it shows.
 */
export function stillWindow(i: number): readonly [number, number] {
  if (i === 0) return JOIN.alive;
  const before = EXPECTS_STILLS[i - 1];
  const still = EXPECTS_STILLS[i];
  const out = EXPECTS_CAPTIONS[before.captions[before.captions.length - 1]][3];
  const into = EXPECTS_CAPTIONS[still.captions[0]][0];
  // A gap no wider than the crossfade is the crossfade itself, its ends
  // the captions' own screens (not their middle plus and minus half the
  // gap, which may land a rounding past the caption's first screen).
  if (into - out <= 2 * STILLS_FADE) return [out, Math.max(out, into)];
  const centre = (out + into) / 2;
  return [centre - STILLS_FADE, centre + STILLS_FADE];
}

/**
 * Each still's opacity at a screen of scene 4's scroll: it comes in over the
 * one before, and that one stands whole under it until it is whole, so no
 * crossfade shows the stage's ground through both. Before the first comes
 * in, none (scene 3's last still stands in scene 2's stage under them).
 */
export function stillShares(screens: number, out: number[]): number[] {
  for (let i = 0; i < EXPECTS_STILLS.length; i++) {
    const [from, to] = stillWindow(i);
    const coming =
      screens >= to
        ? 1
        : to > from
          ? clamp01((screens - from) / (to - from))
          : 0;
    const nextWhole =
      i + 1 < EXPECTS_STILLS.length
        ? stillWindow(i + 1)[1]
        : Number.POSITIVE_INFINITY;
    out[i] = screens >= nextWhole ? 0 : coming;
  }
  return out;
}
