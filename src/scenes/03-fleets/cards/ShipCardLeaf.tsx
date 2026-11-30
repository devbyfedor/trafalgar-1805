"use client";

import {
  type CSSProperties,
  type ReactNode,
  type Ref,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { textItalicFace } from "@/fonts";
import { CARD_HEADS, cardNation, type ShipCard } from "./model";

/**
 * A ship's card as a printed leaf of 1805 (docs/scene-03-brief.md, "The
 * card"; docs/decisions.md, "Scene 3, stage B: B2 part 3, the card" and "B2
 * part 4"): ink on the chart's paper, her name in Bodoni Moda, the lines in
 * Baskervville, the heads the paragraphs run in from in its italic, and the
 * word "Close". Not an app's panel: no shadow, no rounded box, no icon; its
 * rules are drawn lines, its ground the flat paper of the chart.
 *
 * A plain leaf in a double rule, a thick line and a thin one within it, as
 * a plate tipped into a book; her name set to the left over a thin rule (the
 * owner's choice of 28 November 2026: the cartouche of part 3 is gone). Its
 * text is set to the left, ragged at the right: justified in so narrow a
 * measure it opened holes between the words (his edit of the same day).
 *
 * The scene lays it beside its ship (`Scene03Fleets.tsx`): its place and its
 * strength are set there, on the element this gives back by `ref`, and the
 * focus is given there as it opens, to the card itself (`shiplist/keys.ts`,
 * `focusCard`; the owner's edit of 30 November 2026: not to its "Close",
 * which Tab reaches from it). It is a modal dialog labelled by her name and
 * her nation, "Neptune, British" (B3 part 2, the owner's point 3; by
 * `aria-label`, as the index's names: `shiplist/ShipIndexLeaf.tsx`), and
 * described by her rate line, her lines and her paragraphs, so a reader
 * that enters it hears the card. Focused by the keyboard (`data-keyed`, set
 * there) it shows it by a third rule within its two (`FOCUS_RULE`), ink on
 * its own paper; focused by the pointer it shows nothing.
 */

/** The leaf's paper and its inks: the forenoon chart's (components/chart/light/states.ts), the paper a shade lighter, as a leaf laid on it. */
export const PAPER = "#eae0ca";
export const INK = "#2a221c";
export const RULE = "#3d3127";

/** The leaf's width, in its own ems (`leafEm`), and its type's size by the frame's height, CSS px. */
export const LEAF_WIDTH_EM = 26;
export const leafEm = (frameHeight: number): number =>
  Math.min(23, Math.max(14, 0.02 * frameHeight));

/** The leaf's two rules: how far within its edge, ems and px (at a 14.4 px em), and how thick, px. */
export const RULES: readonly (readonly [number, number, number])[] = [
  [0.5, 0, 1.7],
  [0.5, 3.6, 0.7],
];

/**
 * The keyboard's focus on the leaf itself: a third rule, the thin one again,
 * as far within it as it lies within the thick (the centres 2.8 px apart at
 * a 14.4 px em, the thin rule's own gap from the thick one's inner edge).
 */
export const FOCUS_RULE: readonly [number, number, number] = [0.5, 6.4, 0.7];

/**
 * The leaf laid in its place, or not yet (`data-laid`). It is rendered as
 * its card is asked for, to be measured, and laid only once the camera
 * rests by its ship, 0.9 to 1.4 s later: until then it is hidden, so it
 * takes no pointer where it lies unseen (the frame's top left, or the last
 * ship's place on a flight on) and is no dialog to a screen reader yet
 * (stage B's review, I2: a click there neither closed the card nor flew on,
 * and its unseen "Close" could be pressed). Hidden by a rule on the leaf not
 * laid, so laid it takes its ancestors' visibility (a `visible` of its own
 * would stand through a layer hidden for a still).
 */
export function layLeaf(leaf: HTMLElement | null, laid: boolean): void {
  leaf?.toggleAttribute("data-laid", laid);
}

/** The outline of a leaf w by h, `t` px within its edge. */
export const outline = (w: number, h: number, t: number): string =>
  `M${t} ${t}H${w - t}V${h - t}H${t}Z`;

function Head({ children }: { children: ReactNode }) {
  return (
    <span
      className="italic"
      style={{ fontFamily: "var(--font-text-italic-face), var(--font-text)" }}
    >
      {children}
    </span>
  );
}

/**
 * One of the leaf's lines under her name (her commander, her admiral, her
 * place): where it is longer than the leaf's measure it turns at a comma,
 * not within a clause ("Fourth of thirty-three in the allied line, / from
 * the van"), each clause kept whole unless it is itself longer than the
 * measure.
 */
function Line({ text }: { text: string }) {
  const clauses = text.split(/(?<=,) /);
  return (
    <span className="block">
      {clauses.map((clause, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a line's clauses in their order, never reordered
        <span key={i}>
          {i > 0 ? " " : null}
          <span className="inline-block max-w-full">{clause}</span>
        </span>
      ))}
    </span>
  );
}

export function ShipCardLeaf({
  card,
  onClose,
  ref,
}: {
  /** The card shown; null: none (nothing is rendered). */
  card: ShipCard | null;
  onClose: () => void;
  ref: Ref<HTMLDivElement>;
}) {
  const box = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number; em: number }>({
    w: 0,
    h: 0,
    em: 14.4,
  });

  // The rules are drawn to the leaf's own size, in px.
  // biome-ignore lint/correctness/useExhaustiveDependencies: measured again for another card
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
  }, [card?.id]);

  if (!card) return null;
  const { w, h, em } = size;
  const k = em / 14.4;
  const italic: CSSProperties = {
    fontFamily: "var(--font-text-italic-face), var(--font-text)",
  };
  return (
    <div
      ref={(el) => {
        box.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
      data-el="ship-card"
      data-ship={card.id}
      role="dialog"
      aria-modal="true"
      aria-label={`${card.name}, ${cardNation(card)}`}
      aria-describedby="ship-card-rate ship-card-lines ship-card-text"
      tabIndex={-1}
      lang="en"
      className={`${textItalicFace.variable} group/leaf pointer-events-auto absolute top-0 left-0 opacity-0 outline-none [&:not([data-laid])]:invisible`}
      style={{
        width: `${LEAF_WIDTH_EM}em`,
        fontSize: "clamp(14px, 2vh, 23px)",
        color: INK,
      }}
    >
      {/* The leaf's paper and its rules, drawn to its size. */}
      {w > 0 && h > 0 ? (
        <svg
          data-el="leaf-frame"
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
          {/* The keyboard's focus on the leaf itself (`focusCard`). */}
          <path
            data-el="leaf-focus"
            d={outline(w, h, FOCUS_RULE[0] * em + FOCUS_RULE[1] * k)}
            fill="none"
            stroke={RULE}
            strokeWidth={FOCUS_RULE[2] * k}
            className="opacity-0 group-data-keyed/leaf:group-focus/leaf:opacity-100"
          />
        </svg>
      ) : null}
      <div className="relative" style={{ padding: "1.9em 2.1em 1.45em" }}>
        <header>
          <h3
            id="ship-card-name"
            data-el="ship-card-name"
            data-card-row="name"
            className="font-display font-medium text-[2.15em] leading-[1.08] tracking-[-0.005em] [font-optical-sizing:auto]"
          >
            {card.name}
          </h3>
          <p
            id="ship-card-rate"
            data-el="ship-card-rate"
            data-card-row="rate"
            className="mt-[0.3em] text-[1.04em] leading-[1.3] italic"
            style={italic}
          >
            {card.rate}
          </p>
          <div
            aria-hidden="true"
            className="mt-[0.7em] mb-[0.65em]"
            style={{ borderTop: `${Math.max(1, 0.8 * k)}px solid ${RULE}` }}
          />
          <p
            id="ship-card-lines"
            data-el="ship-card-lines"
            data-card-row="lines"
            className="leading-[1.36]"
          >
            <Line text={card.captain} />
            {card.flag ? <Line text={card.flag} /> : null}
            <Line text={card.place} />
          </p>
        </header>
        {/* Set to the left, ragged at the right; no hyphenation of the
            browser's own (its dictionary is not on every machine, and the
            leaf's lines, so its height, must be the same everywhere). */}
        <div
          id="ship-card-text"
          data-el="ship-card-text"
          className="mt-[0.7em] space-y-[0.42em] text-left leading-[1.4] [hyphens:manual] [text-wrap:pretty]"
        >
          <p data-card-row="battle">
            <Head>{CARD_HEADS.battle}</Head> {card.battle}
          </p>
          {card.storm ? (
            <p data-card-row="storm">
              <Head>{CARD_HEADS.storm}</Head> {card.storm}
            </p>
          ) : null}
          {card.after ? (
            <p data-card-row="after">
              <Head>{CARD_HEADS.after}</Head> {card.after}
            </p>
          ) : null}
          {card.doubt ? (
            <p data-card-row="doubt" className="text-[0.93em] leading-[1.38]">
              <Head>{CARD_HEADS.doubt}</Head> {card.doubt}
            </p>
          ) : null}
        </div>
        <p className="mt-[0.75em] text-right leading-none">
          <button
            type="button"
            data-el="ship-card-close"
            data-card-row="close"
            onClick={onClose}
            className="cursor-pointer border-0 bg-transparent p-0 text-[1.04em] leading-[1.3] italic underline-offset-[0.22em] hover:underline focus-visible:underline focus-visible:outline-none"
            style={{ ...italic, color: INK, textDecorationThickness: "0.06em" }}
          >
            {CARD_HEADS.close}
          </button>
        </p>
      </div>
    </div>
  );
}
