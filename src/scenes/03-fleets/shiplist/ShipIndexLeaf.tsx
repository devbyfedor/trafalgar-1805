"use client";

import {
  type CSSProperties,
  type Ref,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { textItalicFace } from "@/fonts";
import { INK, outline, PAPER, RULE, RULES } from "../cards/ShipCardLeaf";
import type { IndexGroup } from "./entries";
import { INDEX_WORDS } from "./words";

/**
 * The index of the ships as a printed leaf of 1805 (stage B, B3 part 1; the
 * owner's order of 30 November 2026): the card's paper, inks and double rule
 * (`cards/ShipCardLeaf.tsx`), its title in Bodoni Moda, and the 60 ships of
 * the line set as a list of the time was set: columns of names under their
 * heads, the fleets' and the columns' heads in Baskervville's italic, each
 * ship's guns after her name in the text's own old-style figures, and
 * "Close" a word. Four columns: Nelson's weather column (12), Collingwood's
 * lee column (15), and the allied line from the van in two (17 and 16, one
 * list set in two columns; 33 names will not stand in one column at
 * 1280×720).
 *
 * Each name's row, and so its button, is at least 24 px tall (ROW; before
 * publication, the owner's order of 1 December 2026: WCAG 2.2's target size,
 * 2.5.8; stage B's review, M9): its line is 1.27 of the leaf's em, 18.3 px
 * at 1280×720, so there the rows are opened to 24 px, and from a frame some
 * 945 px tall up they stand as before. At 1280×720 the leaf is then too tall
 * to stand above the beat's caption: the caption and the date line go while
 * it is open, as they go for a ship's card (the scene's `aside` share,
 * `Scene03Fleets.tsx`).
 *
 * Each name is a `<button>` that looks like a word, as "Close" on the card
 * (an underline under the hand, and for the keyboard's focus alone,
 * `:focus-visible`). Its accessible name is her name and her nation,
 * "Neptune, British" (B3 part 2, the owner's point 3: the Neptune, the
 * Achille and the Swiftsure each sailed in both fleets), by `aria-label`,
 * which begins with the name it shows: a visually hidden span after the
 * name, out of the flow, is a block to the browser's naming, and Chromium
 * gave "Neptune , British". The leaf is a labelled modal dialog (its
 * `tabIndex` -1 only for a script's last resort); its place is set here, by
 * the frame: at the chapter marker's height, at the frame's right as far in
 * as the marker is from its left, over the running head that opens it. Its
 * strength and its focus are set by the scene (`controller.ts`; the keys by
 * `keys.ts`).
 */

/** The width of a British column's list, and of each of the allied line's two, in the leaf's ems. */
const COLUMN_EM = 10.4;
const ALLIED_EM = 12.7;
const GAP_EM = 1.5;
/**
 * A name's row: one line of the leaf's text, 1.27 of its em, and 24 px at
 * the least, a target that tall (WCAG 2.2, 2.5.8). The leaf's em is
 * `clamp(14px, 2vh, 23px)`, so 1.27 of it is under 24 px in a frame up to
 * 944.88 px tall: there the line is 24 px (a media query on the frame's
 * height); above it, 1.27 as before. (Not `max(1.27em, 24px)`: a line set
 * as a length is laid out by the part of a px otherwise than the same line
 * set as a number, and at 1920×1080 the names stood a quarter of a px lower
 * than before.)
 */
const ROW = "leading-[1.27] [@media(max-height:944.9px)]:leading-[24px]";

const italic: CSSProperties = {
  fontFamily: "var(--font-text-italic-face), var(--font-text)",
};

/** A word that does something, set as the card's "Close": an underline on hover and on focus, no box. */
const WORD =
  "cursor-pointer whitespace-nowrap border-0 bg-transparent p-0 text-left underline-offset-[0.22em] hover:underline focus-visible:underline focus-visible:outline-none";

export function ShipIndexLeaf({
  groups,
  onPick,
  onClose,
  ref,
}: {
  /** The index's groups; null: closed (nothing is rendered). */
  groups: IndexGroup[] | null;
  onPick: (id: string) => void;
  onClose: () => void;
  ref: Ref<HTMLDivElement>;
}) {
  const box = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number; em: number }>({
    w: 0,
    h: 0,
    em: 14.4,
  });
  const open = groups !== null;

  // The rules are drawn to the leaf's own size, in px.
  // biome-ignore lint/correctness/useExhaustiveDependencies: measured again as it opens
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const em = Number.parseFloat(getComputedStyle(el).fontSize) || 14.4;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      setSize((was) =>
        was.w === w && was.h === h && was.em === em ? was : { w, h, em },
      );
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [open]);

  if (!groups) return null;
  const { w, h, em } = size;
  const k = em / 14.4;
  const rule = `${Math.max(1, 0.8 * k)}px solid ${RULE}`;
  // The fleets, each with its columns.
  const fleets: { fleet: string; groups: IndexGroup[] }[] = [];
  for (const group of groups) {
    const last = fleets[fleets.length - 1];
    if (last?.fleet === group.fleet) last.groups.push(group);
    else fleets.push({ fleet: group.fleet, groups: [group] });
  }
  return (
    <div
      ref={(el) => {
        box.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
      data-el="ship-index"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ship-index-title"
      tabIndex={-1}
      lang="en"
      className={`${textItalicFace.variable} pointer-events-auto absolute opacity-0 outline-none`}
      style={{
        top: "4.6vh",
        right: "4.6vw",
        fontSize: "clamp(14px, 2vh, 23px)",
        color: INK,
      }}
    >
      {/* The leaf's paper and its rules, drawn to its size, as the card's. */}
      {w > 0 && h > 0 ? (
        <svg
          aria-hidden="true"
          className="absolute top-0 left-0"
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
        >
          <path d={outline(w, h, 0)} fill={PAPER} />
          <path
            d={outline(w, h, 0.5)}
            fill="none"
            stroke={RULE}
            strokeOpacity={0.45}
            strokeWidth={Math.max(1, 0.7 * k)}
          />
          {RULES.map(([ems, px, thick]) => (
            <path
              key={`${ems}-${px}`}
              d={outline(w, h, ems * em + px * k)}
              fill="none"
              stroke={RULE}
              strokeWidth={thick * k}
            />
          ))}
        </svg>
      ) : null}
      <div className="relative" style={{ padding: "1.9em 2.1em 1.45em" }}>
        <h3
          id="ship-index-title"
          data-index-row="title"
          className="font-display font-medium text-[2.15em] leading-[1.08] tracking-[-0.005em] [font-optical-sizing:auto]"
        >
          {INDEX_WORDS.title}
        </h3>
        <div
          aria-hidden="true"
          className="mt-[0.6em] mb-[0.75em]"
          style={{ borderTop: rule }}
        />
        <div className="flex items-stretch">
          {fleets.map((fleet, i) => (
            <section
              key={fleet.fleet}
              aria-label={fleet.fleet}
              style={
                i > 0
                  ? {
                      marginLeft: `${GAP_EM}em`,
                      paddingLeft: `${GAP_EM}em`,
                      borderLeft: `${Math.max(1, 0.7 * k)}px solid ${RULE}`,
                    }
                  : undefined
              }
            >
              <h4
                data-index-row="fleet"
                className="text-[1.04em] leading-[1.3] italic"
                style={italic}
              >
                {fleet.fleet}
              </h4>
              <div
                className="mt-[0.3em] flex items-start"
                style={{ columnGap: `${GAP_EM}em` }}
              >
                {fleet.groups.map((group) => {
                  const two = group.entries.length > 20;
                  return (
                    <section
                      key={group.formation}
                      aria-labelledby={`ship-index-${group.formation.replace(/\s+/g, "-")}`}
                    >
                      <h5
                        id={`ship-index-${group.formation.replace(/\s+/g, "-")}`}
                        data-index-row="column"
                        className="mb-[0.25em] text-[0.93em] leading-[1.3] italic"
                        style={italic}
                      >
                        {group.title}
                      </h5>
                      <ol
                        data-el="ship-index-list"
                        data-formation={group.formation}
                        style={
                          two
                            ? {
                                width: `${2 * ALLIED_EM + GAP_EM}em`,
                                columnCount: 2,
                                columnGap: `${GAP_EM}em`,
                              }
                            : { width: `${COLUMN_EM}em` }
                        }
                      >
                        {group.entries.map((entry) => (
                          <li
                            key={entry.id}
                            data-index-row="ship"
                            // (Its button takes the line's height: the
                            // page's buttons inherit the font whole.)
                            className={`flex items-baseline justify-between gap-x-[0.6em] break-inside-avoid ${ROW}`}
                          >
                            <button
                              type="button"
                              data-el="ship-index-name"
                              data-ship={entry.id}
                              aria-label={`${entry.name}, ${entry.nation}`}
                              onClick={() => onPick(entry.id)}
                              className={WORD}
                              style={{
                                color: INK,
                                textDecorationThickness: "0.06em",
                              }}
                            >
                              {entry.name}
                            </button>
                            <span className="whitespace-nowrap [font-variant-numeric:oldstyle-nums]">
                              {entry.guns}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </section>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
        <p className="mt-[0.6em] text-right leading-none">
          <button
            type="button"
            data-el="ship-index-close"
            data-index-row="close"
            onClick={onClose}
            className={`${WORD} text-[1.04em] leading-[1.3] italic`}
            style={{ ...italic, color: INK, textDecorationThickness: "0.06em" }}
          >
            {INDEX_WORDS.close}
          </button>
        </p>
      </div>
    </div>
  );
}
