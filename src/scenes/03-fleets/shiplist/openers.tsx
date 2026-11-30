"use client";

import type { CSSProperties } from "react";
import { textItalicFace } from "@/fonts";
import { type Falls, softPatch } from "../../02-road/ink";
import { CARD_HINT, INDEX_WORDS } from "./words";

/**
 * The word that opens the index of the ships (stage B, B3; `words.ts`): a
 * `<button>` that looks like a word set in the text, in italic, as a
 * cross-reference in a printed text, over a thin rule that thickens under
 * the hand and doubles for the keyboard's focus. No box, no icon. It takes
 * the keyboard's focus only while it shows (hidden, `controller.ts`); Tab
 * from the scene reaches it (`Scene03Fleets.tsx`, `onKey`). And the pass
 * captions' text, with
 * the cards' hint in a span of its own.
 */

const italic: CSSProperties = {
  fontFamily: "var(--font-text-italic-face), var(--font-text)",
};

/**
 * A cross-reference: a thin rule under it, thicker under the hand; for the
 * keyboard's focus alone (`:focus-visible`, never after a click) the rule
 * doubled, as a printer's double rule (B3 part 2, the owner's point 2: the
 * focus always visible, and not the hover's mark).
 */
export const LINK = `${textItalicFace.variable} cursor-pointer border-0 bg-transparent p-0 italic underline decoration-[0.045em] underline-offset-[0.24em] hover:decoration-[0.1em] focus-visible:decoration-double focus-visible:decoration-[0.06em] focus-visible:outline-none`;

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
 * "Index of the ships" in the frame's upper right, a running head opposite
 * the chapter marker, through the whole review (the scene's timeline brings
 * it in and out with CARD_CLICKS; it goes out with the caption while a card
 * is open).
 */
export function IndexMarginWord({ onOpen }: { onOpen: () => void }) {
  return (
    <div
      data-el="index-box"
      className="absolute top-[4.6vh] right-[4.6vw] text-[clamp(14px,2vh,21px)] leading-none opacity-0"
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
 * own (`data-el="card-hint"`, which the stills hide), as `content.ts` has it.
 */
export function CaptionText({ text }: { text: string }) {
  const at = text.lastIndexOf(CARD_HINT);
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span data-el="card-hint">{CARD_HINT}</span>
      {text.slice(at + CARD_HINT.length)}
    </>
  );
}
