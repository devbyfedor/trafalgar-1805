import type { Ship } from "../ships";
import { SHIPS } from "../ships.data";
import { CARD_PROSE } from "./texts";

/**
 * A ship's card (docs/scene-03-brief.md, `<concept>`, "The card"; the
 * owner's decisions of 28 November 2026, docs/decisions.md, "Scene 3, stage
 * B: B2 part 3, the card"): a short printed leaf beside her ship, at most
 * CARD_WORDS words in all, its fields in the brief's order: her name; her
 * nation, her rate and her guns; her commander, and her admiral if she is a
 * flagship; her place in her column or in the line; the battle, with her
 * killed and wounded; the storm; what became of her; a line where the
 * sources doubt.
 *
 * What can be said by rule is made here from the ships' data module
 * (`ships.data.ts`): her name, the very string; the line of her nation,
 * rate and guns; her place. The rest is the cards' prose (`texts.ts`),
 * written from the same module and checked against it
 * (tests/unit/ship-cards.test.ts). The module's full summaries do not go on
 * the card; they stay in the module.
 */

/** The most words a card may have in all, its name, heads and "Close" counted (the owner's decision 1). */
export const CARD_WORDS = 120;

/** The card's own words: the heads its paragraphs run in from, and the word that closes it. */
export const CARD_HEADS = {
  battle: "The battle.",
  storm: "The storm.",
  after: "Afterwards.",
  doubt: "In doubt.",
  close: "Close",
} as const;

export interface ShipCard {
  id: string;
  /** As the data module spells her, letter for letter. */
  name: string;
  /** Her nation, her rate and her guns: "British first rate, 100 guns". */
  rate: string;
  /** Her commander. */
  captain: string;
  /** Whose flagship she is; null: no flag officer aboard. */
  flag: string | null;
  /** Her place in her column or in the line. */
  place: string;
  battle: string;
  /** Null only for the ship that did not live to the storm. */
  storm: string | null;
  /** Null where she had no later career: lost in the battle or the storm. */
  after: string | null;
  /** Null where the sources do not doubt. */
  doubt: string | null;
}

const ORDINALS = [
  "First",
  "Second",
  "Third",
  "Fourth",
  "Fifth",
  "Sixth",
  "Seventh",
  "Eighth",
  "Ninth",
  "Tenth",
  "Eleventh",
  "Twelfth",
  "Thirteenth",
  "Fourteenth",
  "Fifteenth",
  "Sixteenth",
  "Seventeenth",
  "Eighteenth",
  "Nineteenth",
  "Twentieth",
  "Twenty-first",
  "Twenty-second",
  "Twenty-third",
  "Twenty-fourth",
  "Twenty-fifth",
  "Twenty-sixth",
  "Twenty-seventh",
  "Twenty-eighth",
  "Twenty-ninth",
  "Thirtieth",
  "Thirty-first",
  "Thirty-second",
  "Thirty-third",
] as const;

const COUNTS: Readonly<Record<number, string>> = {
  12: "twelve",
  15: "fifteen",
  33: "thirty-three",
};

const NATIONS = { GB: "British", FR: "French", ES: "Spanish" } as const;

const DECKERS = {
  1: "single-decker",
  2: "two-decker",
  3: "three-decker",
  4: "four-decker",
} as const;

/**
 * Her nation, her rate and her guns by her rate (the owner's answer of 18
 * November 2026: the Victory 100). A British ship by her rate, as the Navy
 * listed her; a French or a Spanish ship by her decks, in plain English
 * (their own services' terms, "vaisseau de 74", "navío de tres puentes",
 * stay in the module).
 */
export function rateLine(ship: Ship): string {
  const nation = NATIONS[ship.nation];
  if (ship.nation === "GB") {
    const rate = /^(First|Second|Third) rate/.exec(ship.rate)?.[1];
    if (!rate) throw new Error(`the cards: ${ship.id} has no British rate`);
    return `${nation} ${rate.toLowerCase()} rate, ${ship.guns} guns`;
  }
  return `${nation} ${DECKERS[ship.decks]}, ${ship.guns} guns`;
}

/**
 * Her place: in her column counted from its leader, in the allied line from
 * its van (the order about noon: `ships.ts`, `Formation`).
 */
export function placeLine(ship: Ship): string {
  const { formation, place, of } = ship.station;
  if (place === null || of === null)
    throw new Error(`the cards: ${ship.id} sails in no line`);
  const nth = ORDINALS[place - 1];
  const count = COUNTS[of];
  if (!nth || !count)
    throw new Error(`the cards: ${ship.id}'s place ${place} of ${of}`);
  if (formation === "weather column")
    return `${nth} of ${count} in Nelson's weather column`;
  if (formation === "lee column")
    return `${nth} of ${count} in Collingwood's lee column`;
  if (formation === "allied line")
    return `${nth} of ${count} in the allied line, from the van`;
  throw new Error(`the cards: ${ship.id} sails in no line`);
}

/** A ship of the line's card. */
export function shipCard(ship: Ship): ShipCard {
  const prose = CARD_PROSE[ship.id];
  if (!prose) throw new Error(`the cards: no text for ${ship.id}`);
  return {
    id: ship.id,
    name: ship.name,
    rate: rateLine(ship),
    captain: prose.captain,
    flag: prose.flag,
    place: placeLine(ship),
    battle: prose.battle,
    storm: prose.storm,
    after: prose.after,
    doubt: prose.doubt,
  };
}

/** The columns and the line, in the order the cards are listed. */
export const CARD_GROUPS = [
  {
    fleet: "The British fleet",
    title: "Nelson's weather column",
    formation: "weather column",
  },
  {
    fleet: "The British fleet",
    title: "Collingwood's lee column",
    formation: "lee column",
  },
  {
    fleet: "The combined fleet",
    title: "The allied line, from the van",
    formation: "allied line",
  },
] as const;

/** The ships of the line that have a text, by fleet and column and then by place (the data module's own order). */
export function shipCards(): ShipCard[] {
  const out: ShipCard[] = [];
  for (const group of CARD_GROUPS)
    for (const ship of SHIPS)
      if (
        ship.kind === "ship-of-the-line" &&
        ship.station.formation === group.formation &&
        CARD_PROSE[ship.id]
      )
        out.push(shipCard(ship));
  return out;
}

const count = (text: string | null): number =>
  text ? text.trim().split(/\s+/).length : 0;

/** Every word the card prints: her name, her lines, the heads of the paragraphs it has, and "Close". */
export function cardWords(card: ShipCard): number {
  return (
    count(card.name) +
    count(card.rate) +
    count(card.captain) +
    count(card.flag) +
    count(card.place) +
    count(CARD_HEADS.battle) +
    count(card.battle) +
    (card.storm ? count(CARD_HEADS.storm) + count(card.storm) : 0) +
    (card.after ? count(CARD_HEADS.after) + count(card.after) : 0) +
    (card.doubt ? count(CARD_HEADS.doubt) + count(card.doubt) : 0) +
    count(CARD_HEADS.close)
  );
}
