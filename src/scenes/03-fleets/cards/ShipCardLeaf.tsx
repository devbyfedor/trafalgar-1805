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
import { CARD_HEADS, type LeafDress, type ShipCard } from "./model";

/**
 * A ship's card as a printed leaf of 1805 (docs/scene-03-brief.md, "The
 * card"; docs/decisions.md, "Scene 3, stage B: B2 part 3, the card"): ink
 * on the chart's paper, her name in Bodoni Moda, the lines in Baskervville,
 * the heads the paragraphs run in from in its italic, and the word "Close".
 * Not an app's panel: no shadow, no rounded box, no icon; its rules are
 * drawn lines, its ground the flat paper of the chart.
 *
 * Two dresses for the owner's choice (`LeafDress`; the other goes):
 * - **plate:** a plain leaf in a double rule, a thick line and a thin one
 *   within it, as a plate tipped into a book; her name set to the left over
 *   a thin rule.
 * - **cartouche:** as the titles of the sea charts of the time: the tablet's
 *   corners scooped, three rules following them (thin, thick, thin); her
 *   name centred over a swelled rule.
 *
 * The scene lays it beside its ship (`Scene03Fleets.tsx`): its place and its
 * strength are set there, on the element this gives back by `ref`.
 */

/** The leaf's paper and its inks: the forenoon chart's (components/chart/light/states.ts), the paper a shade lighter, as a leaf laid on it. */
const PAPER = "#eae0ca";
const INK = "#2a221c";
const RULE = "#3d3127";

/** The leaf's width, in its own ems (`leafEm`), and its type's size by the frame's height, CSS px. */
export const LEAF_WIDTH_EM = 26;
export const leafEm = (frameHeight: number): number =>
  Math.min(21, Math.max(14, 0.02 * frameHeight));

interface Dress {
  /** The corners' scoop, ems (0: square). */
  scoop: number;
  /** The rules: how far within the leaf's edge, ems and px (at a 14.4 px em), and how thick, px. */
  rules: readonly (readonly [number, number, number])[];
  /** Her name and the lines under it centred. */
  centred: boolean;
}

const DRESS: Record<LeafDress, Dress> = {
  plate: {
    scoop: 0,
    rules: [
      [0.5, 0, 1.7],
      [0.5, 3.6, 0.7],
    ],
    centred: false,
  },
  cartouche: {
    scoop: 1.15,
    rules: [
      [0.4, 0, 0.7],
      [0.4, 3, 1.7],
      [0.4, 6, 0.7],
    ],
    centred: true,
  },
};

/**
 * The outline of a leaf w by h, `t` px within its edge, its corners scooped
 * by a quarter circle of `r` px about each corner of the leaf (so every
 * rule follows the scoop at its own distance); square for r = 0.
 */
function outline(w: number, h: number, t: number, r: number): string {
  if (r <= 0) return `M${t} ${t}H${w - t}V${h - t}H${t}Z`;
  const R = r + t;
  const d = Math.sqrt(R * R - t * t);
  const arc = `A${R} ${R} 0 0 0`;
  return `M${d} ${t}H${w - d}${arc} ${w - t} ${d}V${h - d}${arc} ${w - d} ${h - t}H${d}${arc} ${t} ${h - d}V${d}${arc} ${d} ${t}Z`;
}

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
  dress,
  onClose,
  ref,
}: {
  /** The card shown; null: none (nothing is rendered). */
  card: ShipCard | null;
  dress: LeafDress;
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
  }, [card?.id, dress]);

  if (!card) return null;
  const d = DRESS[dress];
  const { w, h, em } = size;
  const k = em / 14.4;
  const scoop = d.scoop * em;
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
      data-leaf={dress}
      data-ship={card.id}
      role="dialog"
      aria-labelledby="ship-card-name"
      lang="en"
      className={`${textItalicFace.variable} pointer-events-auto absolute top-0 left-0 opacity-0`}
      style={{
        width: `${LEAF_WIDTH_EM}em`,
        fontSize: "clamp(14px, 2vh, 21px)",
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
          <path d={outline(w, h, 0, scoop)} fill={PAPER} />
          <path
            d={outline(w, h, 0.5, scoop)}
            fill="none"
            stroke={RULE}
            strokeOpacity={0.45}
            strokeWidth={Math.max(1, 0.7 * k)}
          />
          {d.rules.map(([ems, px, thick]) => (
            <path
              key={`${ems}-${px}`}
              d={outline(w, h, ems * em + px * k, scoop)}
              fill="none"
              stroke={RULE}
              strokeWidth={thick * k}
            />
          ))}
        </svg>
      ) : null}
      <div
        className="relative"
        style={{
          padding: d.centred ? "2.05em 2.2em 1.5em" : "1.9em 2.1em 1.45em",
        }}
      >
        <header className={d.centred ? "text-center" : ""}>
          <h3
            id="ship-card-name"
            data-el="ship-card-name"
            data-card-row="name"
            className="font-display font-medium text-[2.15em] leading-[1.08] tracking-[-0.005em] [font-optical-sizing:auto]"
          >
            {card.name}
          </h3>
          <p
            data-el="ship-card-rate"
            data-card-row="rate"
            className="mt-[0.3em] text-[1.04em] leading-[1.3] italic"
            style={italic}
          >
            {card.rate}
          </p>
          {d.centred ? (
            // A swelled rule, with a lozenge at its middle.
            <svg
              aria-hidden="true"
              className="mx-auto mt-[0.75em] mb-[0.7em] block"
              width={`${7.2 * em}`}
              height={`${0.5 * em}`}
              viewBox="0 0 144 10"
            >
              <path
                d="M0 5Q34 3.5 62 5Q34 6.5 0 5ZM144 5Q110 3.5 82 5Q110 6.5 144 5ZM72 1.4L77.5 5L72 8.6L66.5 5Z"
                fill={RULE}
              />
            </svg>
          ) : (
            <div
              aria-hidden="true"
              className="mt-[0.7em] mb-[0.65em]"
              style={{ borderTop: `${Math.max(1, 0.8 * k)}px solid ${RULE}` }}
            />
          )}
          <p
            data-el="ship-card-lines"
            data-card-row="lines"
            className="leading-[1.36]"
          >
            <Line text={card.captain} />
            {card.flag ? <Line text={card.flag} /> : null}
            <Line text={card.place} />
          </p>
        </header>
        <div
          data-el="ship-card-text"
          className="mt-[0.7em] space-y-[0.42em] text-justify leading-[1.4] [hyphens:manual] [text-wrap:pretty]"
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
        <p
          className={`mt-[0.75em] leading-none ${d.centred ? "text-center" : "text-right"}`}
        >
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
