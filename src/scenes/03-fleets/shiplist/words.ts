/**
 * The index of the ships' own words (stage B, B3; docs/decisions.md, "Scene
 * 3, stage B: B3 part 1" and "B3 part 2"). It is opened by a standing word
 * in the frame's upper right through the whole review, a running head
 * opposite the chapter marker (the owner's choice of 30 November 2026, his
 * answer 1 in B3 part 2: the words in the pass captions, B3 part 1's other
 * variant, are gone from the code with their `?index=caption`).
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
