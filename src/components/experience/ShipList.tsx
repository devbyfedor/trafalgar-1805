"use client";

import { useState } from "react";
import { textItalicFace } from "@/fonts";
import { DESKTOP_QUERY } from "@/lib/media";
import { type ListGroup, listGroups } from "@/scenes/03-fleets/cards/list";
import {
  CARD_HEADS,
  cardNation,
  type ShipCard,
} from "@/scenes/03-fleets/cards/model";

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
 * of it: not its code, not its cards (a small generated module and the
 * cards' prose, `cards/list.ts`, never the ships' data module or anything of
 * the chart), and not its styles, which are its own stylesheet below, in
 * its chunk, rather than utilities in the site's shared CSS.
 *
 * Several cards may stand open at once: opening one closes none, so nothing
 * above the tapped name moves under the finger. Folding a card whose name
 * has scrolled out above the screen brings the name back to its top.
 *
 * A name's accessible name is her name and her nation, "Neptune, British"
 * (the nation in a span only a screen reader has, `.sl-sr`: B3 part 2, the
 * owner's point 3), and her unfolded card is labelled by it.
 */

/*
 * The leaf's paper and its inks are the desktop card's (`ShipCardLeaf.tsx`:
 * PAPER #eae0ca, INK #2a221c, RULE #3d3127); the ground around it the page's
 * deep sea (#1b2529), from the colour the screen above ends in (its sea,
 * #24363d, under its last scrim, deep sea at 0.8: rgb(29, 40, 45)), so there
 * is no seam. Text at least 16 CSS px; a name's row at least 48 px tall; on
 * a tablet (640 px and wider) a step larger, in a measure of its own (the
 * leaf at most 37rem wide). Tailwind's preflight has already zeroed the
 * margins, the lists' marks and the buttons' boxes.
 */
const CSS = `
[data-ship-list]{display:block;padding:2rem .75rem 3.5rem;color:#2a221c;background:#1b2529 linear-gradient(to bottom,rgb(29,40,45),rgba(27,37,41,0) 12rem)}
@media ${DESKTOP_QUERY}{[data-ship-list]{display:none}}
.sl-leaf{max-width:37rem;margin:0 auto;padding:6px;background:#eae0ca;border:1px solid rgba(61,49,39,.45)}
.sl-rule{padding:2.5px;border:1.7px solid #3d3127}
.sl-body{padding:1.75rem 18px 1.5rem;border:.75px solid #3d3127;font-size:17px}
.sl-it{font-family:var(--font-text-italic-face),var(--font-text);font-style:italic}
.sl-display{font-family:var(--font-display-face),Georgia,serif;font-weight:500;font-optical-sizing:auto}
.sl-h2{font-size:clamp(26px,8vw,32px);line-height:1.06;letter-spacing:-.005em;text-wrap:balance}
.sl-lede{margin-top:.75rem;line-height:1.4}
.sl-fleet{margin-top:2.5rem}
.sl-h3{font-size:26px;line-height:1.1}
.sl-group{margin-top:1.75rem}
.sl-h4{padding-bottom:.375rem;font-size:19px;line-height:1.3;border-bottom:1.5px solid #3d3127}
.sl-ship{border-bottom:1px solid rgba(61,49,39,.35)}
.sl-name{display:flex;width:100%;min-height:48px;align-items:baseline;gap:.75rem;padding:.625rem 0;text-align:left;font-size:19px;line-height:1.25;cursor:pointer;text-decoration-thickness:.06em;text-underline-offset:.22em}
.sl-name:focus-visible,.sl-close:focus-visible,.sl-close:hover{outline:none;text-decoration-line:underline}
.sl-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.sl-num{width:1.4rem;flex-shrink:0;text-align:right;font-size:16px;opacity:.7;font-variant-numeric:oldstyle-nums}
.sl-card{padding-bottom:1.25rem}
.sl-rate{font-size:17px;line-height:1.35}
.sl-cardrule{margin:.625rem 0;border-top:1px solid #3d3127}
.sl-lines{line-height:1.4}
.sl-lines>span{display:block;padding-left:1em;text-indent:-1em}
.sl-clause{display:inline-block;max-width:100%;padding-left:1em;text-indent:-1em}
.sl-text{margin-top:.75rem;line-height:1.45;hyphens:manual;text-wrap:pretty}
.sl-text>*+*{margin-top:.5rem}
.sl-doubt{font-size:16px;line-height:1.42}
.sl-end{margin-top:.25rem;text-align:right}
.sl-close{margin-right:-.5rem;min-height:44px;padding:0 .5rem;font-size:17px;cursor:pointer;text-decoration-thickness:.06em;text-underline-offset:.22em}
@media (min-width:640px){
[data-ship-list]{padding:3rem 2rem 5rem}
.sl-leaf{padding:8px}
.sl-body{padding:2.5rem 2.25rem 2.25rem;font-size:18px}
.sl-h2{font-size:40px}
.sl-fleet{margin-top:3rem}
.sl-h3{font-size:30px}
.sl-h4,.sl-name{font-size:20px}
.sl-card{padding-left:2.2rem}
.sl-rate,.sl-close{font-size:18px}
.sl-doubt{font-size:17px}
}
`;

/**
 * One of the card's lines under her name (her commander, her admiral, her
 * place), as the desktop leaf sets them: where it is longer than the
 * measure it turns at a comma rather than within a clause ("Flagship of
 * Vice-Admiral Lord Nelson, / commander-in-chief"); a turned line hangs in
 * by an em, so it reads as the same line. Only a clause that fits the
 * narrowest measure (a phone 360 px wide: "Captain Thomas Masterman", 24
 * letters, fits, and no more) is kept whole; a longer one runs on as
 * text, else it would stand alone and push the next clause to a line of
 * its own.
 */
const WHOLE_CLAUSE = 24;

function Line({ text }: { text: string }) {
  const clauses = text.split(/(?<=,) /);
  return (
    <span>
      {clauses.map((clause, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a line's clauses in their order, never reordered
        <span key={i}>
          {i > 0 ? " " : null}
          {clause.length <= WHOLE_CLAUSE ? (
            <span className="sl-clause">{clause}</span>
          ) : (
            clause
          )}
        </span>
      ))}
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
      className="sl-card"
    >
      <p data-card-row="rate" className="sl-rate sl-it">
        {card.rate}
      </p>
      <div aria-hidden="true" className="sl-cardrule" />
      <p data-card-row="lines" className="sl-lines">
        <Line text={card.captain} />
        {card.flag ? <Line text={card.flag} /> : null}
        <Line text={card.place} />
      </p>
      <div className="sl-text">
        <p data-card-row="battle">
          <span className="sl-it">{CARD_HEADS.battle}</span> {card.battle}
        </p>
        {card.storm ? (
          <p data-card-row="storm">
            <span className="sl-it">{CARD_HEADS.storm}</span> {card.storm}
          </p>
        ) : null}
        {card.after ? (
          <p data-card-row="after">
            <span className="sl-it">{CARD_HEADS.after}</span> {card.after}
          </p>
        ) : null}
        {card.doubt ? (
          <p data-card-row="doubt" className="sl-doubt">
            <span className="sl-it">{CARD_HEADS.doubt}</span> {card.doubt}
          </p>
        ) : null}
      </div>
      <p className="sl-end">
        <button
          type="button"
          data-card-row="close"
          onClick={onClose}
          className="sl-close sl-it"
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
    <div data-list-group={index} className="sl-group">
      <h4 id={head} className="sl-h4 sl-it">
        {group.title}
      </h4>
      <ol aria-labelledby={head}>
        {group.cards.map((card, i) => {
          const isOpen = open.has(card.id);
          const name = `ship-list-name-${card.id}`;
          return (
            <li key={card.id} data-list-ship={card.id} className="sl-ship">
              <h5>
                <button
                  id={name}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`ship-list-card-${card.id}`}
                  onClick={() => toggle(card.id)}
                  className="sl-name"
                >
                  <span aria-hidden="true" className="sl-num sl-it">
                    {i + 1}
                  </span>
                  <span data-list-name>{card.name}</span>
                  <span className="sl-sr">, {cardNation(card)}</span>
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
      className={textItalicFace.variable}
    >
      <style>{CSS}</style>
      {/* The leaf: its paper, a hairline at its edge, and a double rule
          within, a thick line and a thin one, as the desktop card's. */}
      <div className="sl-leaf">
        <div className="sl-rule">
          <div className="sl-body">
            <h2 id="ship-list-head" className="sl-h2 sl-display">
              The ships of the line
            </h2>
            <p className="sl-lede sl-it">
              By fleet and column: each British column from its leader, the
              allied line from its van. Tap a name to read her card.
            </p>
            {fleets.map(({ fleet, columns }, f) => (
              <section
                key={fleet}
                aria-labelledby={`ship-list-fleet-${f}`}
                className="sl-fleet"
              >
                <h3 id={`ship-list-fleet-${f}`} className="sl-h3 sl-display">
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
