import { FLEETS_BEATS, FLEETS_CAPTIONS, type FleetsBeat } from "../beats";
import { type FleetsCaption, fleetsContent } from "../content";
import { CARD_HINT } from "../shiplist/words";

/**
 * Scene 3's stills (FleetsStills.tsx): which there are, their captions as
 * the stills show them, and how they crossfade by the scroll. No React and
 * no page here, so the unit tests read it as it is
 * (tests/unit/fleets-stills.test.ts).
 */

export type StillBeat = Exclude<FleetsBeat, "join">;

/** A still: its file's name, its beat and the captions it stands under. */
export interface FleetsStill {
  /** The file (public/stills/scene-03/<id>.webp), and `data-still`. */
  id: string;
  beat: StillBeat;
  captions: readonly FleetsCaption[];
}

/**
 * The stills in the story's order: one a beat, and the review one for each
 * of its four captions (the owner's point 5 of B3 part 2: the British pass,
 * the Victory's close-up, the allied pass, the Santísima Trinidad's
 * close-up, so allied ships stand under the caption about the allied fleet).
 */
export const FLEETS_STILLS: readonly FleetsStill[] = [
  { id: "dawn", beat: "dawn", captions: ["dawn"] },
  { id: "columns", beat: "columns", captions: ["columns"] },
  { id: "wear", beat: "wear", captions: ["wear"] },
  { id: "plan", beat: "plan", captions: ["plan"] },
  { id: "british", beat: "review", captions: ["british"] },
  { id: "victory", beat: "review", captions: ["victory"] },
  { id: "allied", beat: "review", captions: ["allied"] },
  { id: "trinidad", beat: "review", captions: ["trinidad"] },
  { id: "approach", beat: "approach", captions: ["approach"] },
];

export const fleetsStillUrl = (id: string) => `/stills/scene-03/${id}.webp`;

/**
 * The cards' hint, the last sentence of the review's two passes' captions
 * (content.ts): false where nothing can be clicked, so in the stills' modes
 * it is not shown. Stacked, it is cut from the text set there; in the
 * pinned stage the scene's own captions hide it by CSS (globals.css,
 * `#fleets[data-mode="stills"] [data-el="card-hint"]`). A unit test holds
 * both captions to ending with this very sentence, so an edit of either
 * cannot slip past the cut. The sentence itself is written once, with the
 * index's words (`shiplist/words.ts`), which set it in the span the CSS hides.
 */
export { CARD_HINT };

/** The captions that end with the cards' hint. */
export const HINTED: readonly FleetsCaption[] = ["british", "allied"];

/** A caption as the stills show it: without the cards' hint. */
export function stillCaption(id: FleetsCaption): string {
  const text: string = fleetsContent.captions[id];
  return text.endsWith(CARD_HINT)
    ? text.slice(0, -CARD_HINT.length).trimEnd()
    : text;
}

/** Half the crossfade's width about where a still comes in, screens (the caption before is gone by then and the next's not yet in). */
export const STILLS_FADE = 0.15;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Where a still's crossfade is centred, screens: the first of its beat
 * about the beat's start; a later one of the same beat (the review's) in
 * the middle of the gap between the caption before going out and its own
 * coming in, so a caption never changes its still while it shows.
 */
function centre(i: number): number {
  const still = FLEETS_STILLS[i];
  const before = FLEETS_STILLS[i - 1];
  if (before?.beat !== still.beat) return FLEETS_BEATS[still.beat][0];
  const out = FLEETS_CAPTIONS[before.captions[before.captions.length - 1]][3];
  const into = FLEETS_CAPTIONS[still.captions[0]][0];
  return (out + into) / 2;
}

/** Where a still begins to come in, screens: never within the join (where scene 2's last frame stands). */
const comesIn = (i: number) =>
  Math.max(centre(i) - STILLS_FADE, FLEETS_BEATS.join[1]);

/**
 * Each still's opacity at a screen of scene 3's scroll: it comes in over
 * the one before (the dawn's from the join's end, over scene 2's last
 * still, as the chart's descent from it begins) and that one stands whole
 * under it until it is whole, so no crossfade shows the stage's ground
 * through both.
 */
export function stillShares(screens: number, out: number[]): number[] {
  for (let i = 0; i < FLEETS_STILLS.length; i++) {
    const from = comesIn(i);
    // (Whole from the very screen at which the one under it goes.)
    const coming =
      screens >= from + 2 * STILLS_FADE
        ? 1
        : clamp01((screens - from) / (2 * STILLS_FADE));
    const nextWhole =
      i + 1 < FLEETS_STILLS.length
        ? comesIn(i + 1) + 2 * STILLS_FADE
        : Number.POSITIVE_INFINITY;
    out[i] = screens >= nextWhole ? 0 : coming;
  }
  return out;
}
