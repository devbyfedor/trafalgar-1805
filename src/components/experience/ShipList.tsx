"use client";

import { type CSSProperties, type ReactNode, useState } from "react";
import { textItalicFace } from "@/fonts";
import { type ListGroup, listGroups } from "@/scenes/03-fleets/cards/list";
import { CARD_HEADS, type ShipCard } from "@/scenes/03-fleets/cards/model";

/**
 * The list of the ships for phones and tablets (docs/scene-03-brief.md,
 * `<fallbacks_and_accessibility>`; B3 part 1): under the fallback screen, the
 * 60 ships of the line by fleet and column, each column from its leader and
 * the allied line from its van, and a tap on a name unfolds her card under
 * it. A printed leaf of 1805 in the desktop card's manner
 * (`cards/ShipCardLeaf.tsx`): ink on the chart's paper in a double rule, the
 * heads in Bodoni Moda and Baskervville's italic, the names and the text in
 * Baskervville, rules drawn as lines, "Close" a word. No icon, no chevron,
 * no shadow, no rounded box.
 *
 * Loaded as its own chunk, and only where the fallback shows (`Fallback.tsx`
 * mounts it once the fallback query matches), so desktop pages load nothing
 * of it; its cards come from a small generated module and the cards' prose
 * (`cards/list.ts`), never from the ships' data module or anything of the
 * chart.
 *
 * Several cards may stand open at once: opening one closes none, so nothing
 * above the tapped name moves under the finger. Folding a card whose name
 * has scrolled out above the screen brings the name back to its top.
 */

/** The leaf's paper and its inks: the desktop card's (`ShipCardLeaf.tsx`). */
const PAPER = "#eae0ca";
const INK = "#2a221c";
const RULE = "#3d3127";

const italic: CSSProperties = {
  fontFamily: "var(--font-text-italic-face), var(--font-text)",
};

function Head({ children }: { children: ReactNode }) {
  return (
    <span className="italic" style={italic}>
      {children}
    </span>
  );
}

/** A ship's card, unfolded under her name: the desktop leaf's fields in its order, her name being the row above. */
function Card({
  card,
  labelledBy,
  onClose,
}: {
  card: ShipCard;
  labelledBy: string;
  onClose: () => void;
}) {
  return (
    <section
      id={`ship-list-card-${card.id}`}
      data-list-card={card.id}
      aria-labelledby={labelledBy}
      className="pb-5 sm:pl-[2.2rem]"
    >
      <p
        data-card-row="rate"
        className="text-[17px] leading-[1.35] italic sm:text-[18px]"
        style={italic}
      >
        {card.rate}
      </p>
      <div
        aria-hidden="true"
        className="mt-2.5 mb-2.5"
        style={{ borderTop: `1px solid ${RULE}` }}
      />
      <p data-card-row="lines" className="leading-[1.4]">
        <span className="block">{card.captain}</span>
        {card.flag ? <span className="block">{card.flag}</span> : null}
        <span className="block">{card.place}</span>
      </p>
      <div className="mt-3 space-y-2 leading-[1.45] [hyphens:manual] [text-wrap:pretty]">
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
          <p
            data-card-row="doubt"
            className="text-[16px] leading-[1.42] sm:text-[17px]"
          >
            <Head>{CARD_HEADS.doubt}</Head> {card.doubt}
          </p>
        ) : null}
      </div>
      <p className="mt-1 text-right">
        <button
          type="button"
          data-card-row="close"
          onClick={onClose}
          className="-mr-2 min-h-[44px] cursor-pointer border-0 bg-transparent px-2 text-[17px] italic underline-offset-[0.22em] hover:underline focus-visible:underline focus-visible:outline-none sm:text-[18px]"
          style={{ ...italic, color: INK, textDecorationThickness: "0.06em" }}
        >
          {CARD_HEADS.close}
        </button>
      </p>
    </section>
  );
}

function Column({
  group,
  index,
  open,
  toggle,
  close,
}: {
  group: ListGroup;
  index: number;
  open: ReadonlySet<string>;
  toggle: (id: string) => void;
  close: (id: string) => void;
}) {
  const head = `ship-list-group-${index}`;
  return (
    <div data-list-group={index} className="mt-7">
      <h4
        id={head}
        className="pb-1.5 text-[19px] leading-[1.3] italic sm:text-[20px]"
        style={{ ...italic, borderBottom: `1.5px solid ${RULE}` }}
      >
        {group.title}
      </h4>
      <ol aria-labelledby={head} className="m-0 list-none p-0">
        {group.cards.map((card, i) => {
          const isOpen = open.has(card.id);
          const name = `ship-list-name-${card.id}`;
          return (
            <li
              key={card.id}
              data-list-ship={card.id}
              style={{ borderBottom: `1px solid rgba(61, 49, 39, 0.35)` }}
            >
              <h5 className="m-0 font-normal">
                <button
                  id={name}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`ship-list-card-${card.id}`}
                  onClick={() => toggle(card.id)}
                  className="flex min-h-[48px] w-full cursor-pointer items-baseline gap-3 border-0 bg-transparent py-2.5 text-left text-[19px] leading-[1.25] focus-visible:underline focus-visible:outline-none sm:text-[20px]"
                  style={{
                    color: INK,
                    textDecorationThickness: "0.06em",
                    textUnderlineOffset: "0.22em",
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="w-[1.4rem] shrink-0 text-right text-[16px] italic opacity-70 [font-variant-numeric:oldstyle-nums]"
                    style={italic}
                  >
                    {i + 1}
                  </span>
                  <span data-list-name>{card.name}</span>
                </button>
              </h5>
              {isOpen ? (
                <Card
                  card={card}
                  labelledBy={name}
                  onClose={() => close(card.id)}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function ShipList() {
  const [groups] = useState(listGroups);
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());

  const toggle = (id: string) =>
    setOpen((was) => {
      const next = new Set(was);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const close = (id: string) => {
    setOpen((was) => {
      const next = new Set(was);
      next.delete(id);
      return next;
    });
    // Once folded: her name back in sight if it went out above, and the
    // keyboard's focus on it.
    requestAnimationFrame(() => {
      const name = document.getElementById(`ship-list-name-${id}`);
      if (!name) return;
      name.focus({ preventScroll: true });
      const top = name.getBoundingClientRect().top;
      if (top < 0) window.scrollBy(0, top - 12);
    });
  };

  const fleets: { fleet: string; columns: [ListGroup, number][] }[] = [];
  groups.forEach((group, i) => {
    const last = fleets.at(-1);
    if (last && last.fleet === group.fleet) last.columns.push([group, i]);
    else fleets.push({ fleet: group.fleet, columns: [[group, i]] });
  });

  return (
    <section
      data-ship-list
      aria-labelledby="ship-list-head"
      lang="en"
      className={`${textItalicFace.variable} hidden bg-deep-sea px-3 pt-8 pb-14 fallback:block sm:px-8 sm:pt-12 sm:pb-20`}
      style={{
        // From the colour the screen above ends in (its sea, #24363d, under
        // its last scrim, deep sea at 0.8) to the page's deep sea: no seam.
        backgroundImage:
          "linear-gradient(to bottom, rgb(29, 40, 45), rgba(27, 37, 41, 0) 12rem)",
      }}
    >
      {/* The leaf: its paper, a hairline at its edge, and a double rule
          within, a thick line and a thin one, as the desktop card's. */}
      <div
        className="mx-auto max-w-[37rem] p-[6px] sm:p-[8px]"
        style={{
          background: PAPER,
          color: INK,
          border: "1px solid rgba(61, 49, 39, 0.45)",
        }}
      >
        <div className="p-[2.5px]" style={{ border: `1.7px solid ${RULE}` }}>
          <div
            className="px-[18px] pt-7 pb-6 text-[17px] sm:px-9 sm:pt-10 sm:pb-9 sm:text-[18px]"
            style={{ border: `0.75px solid ${RULE}` }}
          >
            <h2
              id="ship-list-head"
              className="font-display font-medium text-[32px] leading-[1.06] tracking-[-0.005em] [font-optical-sizing:auto] sm:text-[40px]"
            >
              The ships of the line
            </h2>
            <p className="mt-3 leading-[1.4] italic" style={italic}>
              Sixty ships, by fleet and column: each British column from its
              leader, the allied line from its van. Touch a name to read her
              card.
            </p>
            {fleets.map(({ fleet, columns }, f) => (
              <section
                key={fleet}
                aria-labelledby={`ship-list-fleet-${f}`}
                className="mt-10 sm:mt-12"
              >
                <h3
                  id={`ship-list-fleet-${f}`}
                  className="font-display font-medium text-[26px] leading-[1.1] [font-optical-sizing:auto] sm:text-[30px]"
                >
                  {fleet}
                </h3>
                {columns.map(([group, i]) => (
                  <Column
                    key={group.title}
                    group={group}
                    index={i}
                    open={open}
                    toggle={toggle}
                    close={close}
                  />
                ))}
              </section>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
