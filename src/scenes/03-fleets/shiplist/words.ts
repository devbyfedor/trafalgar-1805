/**
 * The index of the ships' own words (stage B, B3 part 1), and the two ways
 * it is opened, by the page's address (the owner's order of 30 November
 * 2026: two variants to choose from):
 *
 * - `margin` (the default): a standing word in the frame's upper right
 *   through the whole review, a running head opposite the chapter marker;
 * - `caption` (`?index=caption`): no standing word; the review's two pass
 *   captions end with a SAMPLE wording whose last words open the index.
 *   The captions in `content.ts` are the owner's and stay as they are: the
 *   sample is shown only in this variant.
 *
 * No data here, so the page's own code can read it.
 */

export const INDEX_WORDS = {
  /** The standing word in the margin. */
  opener: "Index of the ships",
  /** The leaf's title. */
  title: "The ships of the line",
  close: "Close",
} as const;

/** The two pass captions' last sentence, the one hint of the cards (content.ts, the owner's). */
export const CARD_HINT = "Click any ship of the line to open her card.";

/** The sample that takes its place in the `caption` variant: before, the words that open the index, after. */
export const HINT_SAMPLE = [
  "Click any ship of the line to open her card, or find her in ",
  "the index of the ships",
  ".",
] as const;

export type IndexVariant = "margin" | "caption";

/** The variant the page's address asks for (`?index=caption`); `margin` otherwise. */
export function indexVariant(search: string): IndexVariant {
  return new URLSearchParams(search).get("index") === "caption"
    ? "caption"
    : "margin";
}
