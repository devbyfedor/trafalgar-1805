"use client";

import type { CSSProperties } from "react";
import { textItalicFace } from "@/fonts";
import { type Falls, softPatch } from "../../02-road/ink";
import {
  CARD_HINT,
  HINT_SAMPLE,
  INDEX_WORDS,
  type IndexVariant,
} from "./words";

/**
 * The words that open the index of the ships (stage B, B3 part 1), in the
 * two variants the page's address chooses between (`words.ts`). Each is a
 * `<button>` that looks like a word set in the text: in italic, as a
 * cross-reference in a printed text, over a thin rule that thickens under
 * the hand and on focus. No box, no icon.
 */

const italic: CSSProperties = {
  fontFamily: "var(--font-text-italic-face), var(--font-text)",
};

/** A cross-reference: a thin rule under it, thicker under the hand and on focus. */
const LINK = `${textItalicFace.variable} cursor-pointer border-0 bg-transparent p-0 italic underline decoration-[0.045em] underline-offset-[0.24em] hover:decoration-[0.1em] focus-visible:decoration-[0.1em] focus-visible:outline-none`;

/**
 * The running head's scrim: the chapter marker's (Scene03Fleets.tsx,
 * CHAPTER_FALLS), mirrored, as it stands at the frame's right. Its strength
 * runs with the marker's, by the screen (the scene's timeline).
 */
const PEAK = 0.65;
const PAD_X = 0.4;
const PAD_Y = 0.25;
const FALLS: Falls = [
  `min(3em, 4.6vh - ${PAD_Y}em)`,
  `min(5em, 4.6vw - ${PAD_X}em)`,
  "6em",
  "11em",
];
const INSET = FALLS.map(
  (fall, i) => `calc(-${i % 2 ? PAD_X : PAD_Y}em - ${fall})`,
).join(" ");
/** As the marker's scrim starts (Scene03Fleets.tsx, CHAPTER_SCRIM). */
export const INDEX_SCRIM = 0.68;

/**
 * The `margin` variant: "Index of the ships" in the frame's upper right, a
 * running head opposite the chapter marker, through the whole review (the
 * scene's timeline brings it in and out with CARD_CLICKS; it goes out with
 * the caption while a card is open).
 */
export function IndexMarginWord({
  shown,
  onOpen,
}: {
  /** False in the `caption` variant: not on the page at all. */
  shown: boolean;
  onOpen: () => void;
}) {
  return (
    <div
      data-el="index-box"
      className="absolute top-[4.6vh] right-[4.6vw] text-[clamp(14px,2vh,21px)] leading-none opacity-0"
      style={shown ? undefined : { display: "none" }}
    >
      {/* (Three boxes: its strength by the screen, the scene's timeline;
          by the `ground` share, out while a card is open; and out under
          the open index's leaf, `controller.ts`.) */}
      <div data-el="index-inner" style={{ visibility: "hidden" }}>
        <div data-el="index-fade">
          <div
            data-el="scrim-index"
            aria-hidden="true"
            className="absolute"
            style={{
              inset: INSET,
              opacity: INDEX_SCRIM,
              ...softPatch(PEAK, FALLS),
            }}
          />
          <button
            type="button"
            data-el="index-word"
            aria-haspopup="dialog"
            onClick={onOpen}
            className={`${LINK} pointer-events-auto relative block leading-none text-ink`}
            style={italic}
          >
            {INDEX_WORDS.opener}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * A caption's text: the two pass captions' hint sentence in a span of its
 * own (`data-el="card-hint"`, which the stills hide), as `content.ts` has
 * it; in the `caption` variant, the sample wording in its place, whose last
 * words open the index (the text layer takes no pointer: these words alone
 * do).
 */
export function CaptionText({
  text,
  variant,
  onOpen,
}: {
  text: string;
  variant: IndexVariant;
  onOpen: () => void;
}) {
  const at = text.lastIndexOf(CARD_HINT);
  if (at < 0) return text;
  const before = text.slice(0, at);
  const after = text.slice(at + CARD_HINT.length);
  if (variant !== "caption")
    return (
      <>
        {before}
        <span data-el="card-hint">{CARD_HINT}</span>
        {after}
      </>
    );
  return (
    <>
      {before}
      <span data-el="card-hint">
        {HINT_SAMPLE[0]}
        <button
          type="button"
          data-el="index-word"
          aria-haspopup="dialog"
          onClick={onOpen}
          className={`${LINK} pointer-events-auto text-ink`}
          style={{ ...italic, visibility: "hidden" }}
        >
          {HINT_SAMPLE[1]}
        </button>
        {HINT_SAMPLE[2]}
      </span>
      {after}
    </>
  );
}
