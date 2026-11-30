/**
 * A ship's card as the site prints it (docs/scene-03-brief.md, "The card";
 * the owner's decisions of 28 November 2026, docs/decisions.md, "Scene 3,
 * stage B: B2 part 3, the card"): its lines, the heads its paragraphs run in
 * from, and its count of words. No data here, so the page's own code can
 * read it without the ships' data module (`card.ts` makes the cards from
 * that, in scene 3's own chunk).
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

/**
 * Her nation, the first word of her rate line ("British", "French",
 * "Spanish"): said after her name to a screen reader, so that two ships of
 * one name (the Neptune, the Achille, the Swiftsure) are told apart (B3
 * part 2; the owner's point 3).
 */
export const cardNation = (card: Pick<ShipCard, "rate">): string =>
  card.rate.slice(0, card.rate.indexOf(" "));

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
