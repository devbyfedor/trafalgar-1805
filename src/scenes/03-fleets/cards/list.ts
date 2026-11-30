import { LIST_GROUPS, LIST_SHIPS } from "./list.data";
import type { ShipCard } from "./model";
import { CARD_PROSE } from "./texts";

/**
 * The ships' cards for the list on phones and tablets (B3 part 1,
 * `src/components/experience/ShipList.tsx`): the small module `npm run
 * data:cards` writes (`list.data.ts`: what `card.ts` makes by rule from the
 * ships' data module) joined with the cards' prose (`texts.ts`), and
 * nothing else, so the phone never loads the data module (418 KB).
 * tests/unit/ship-list.test.ts: these are `shipCards()`, card for card, in
 * the same order, and the groups are `CARD_GROUPS`.
 */

export interface ListGroup {
  fleet: string;
  title: string;
  cards: ShipCard[];
}

/** The 60 cards, in the order of `shipCards()`. */
export function listCards(): ShipCard[] {
  return LIST_SHIPS.map((ship) => {
    const prose = CARD_PROSE[ship.id];
    if (!prose) throw new Error(`the list: no text for ${ship.id}`);
    return {
      id: ship.id,
      name: ship.name,
      rate: ship.rate,
      captain: prose.captain,
      flag: prose.flag,
      place: ship.place,
      battle: prose.battle,
      storm: prose.storm,
      after: prose.after,
      doubt: prose.doubt,
    };
  });
}

/** The columns and the line, each with its cards in their order. */
export function listGroups(): ListGroup[] {
  const cards = listCards();
  return LIST_GROUPS.map((group, i) => ({
    fleet: group.fleet,
    title: group.title,
    cards: cards.filter((_, k) => LIST_SHIPS[k].group === i),
  }));
}
