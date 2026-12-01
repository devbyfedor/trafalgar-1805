import { CARD_GROUPS, shipCards } from "../cards/card";
import { cardNation } from "../cards/model";
import { SHIPS } from "../ships.data";

/**
 * The index of the ships (stage B, B3 part 1; the owner's order of 30
 * November 2026): the 60 ships of the line by fleet and column, in the data
 * module's order (`cards/card.ts`, `shipCards`: the very order and set of the
 * cards), each with her name as the module spells her and her guns, as the
 * lists of 1805 printed them ("Victory 100"). Loaded with the cards, in the
 * scene's own chunk, on the index's first opening.
 */

export interface IndexEntry {
  id: string;
  /** As the data module spells her, letter for letter. */
  name: string;
  /** Her nation, as her card's rate line begins ("British"): said with her name to a screen reader (`ShipIndexLeaf.tsx`). */
  nation: string;
  guns: number;
}

export interface IndexGroup {
  /** The fleet's head ("The British fleet"), printed once over its columns. */
  fleet: string;
  /** The column's or the line's head ("Nelson's weather column"). */
  title: string;
  formation: string;
  entries: IndexEntry[];
}

/** The three groups, each with its ships in their order. */
export function indexGroups(): IndexGroup[] {
  const guns = new Map(SHIPS.map((ship) => [ship.id, ship.guns]));
  const formation = new Map(
    SHIPS.map((ship) => [ship.id, ship.station.formation as string]),
  );
  const cards = shipCards();
  return CARD_GROUPS.map((group) => ({
    fleet: group.fleet,
    title: group.title,
    formation: group.formation,
    entries: cards
      .filter((card) => formation.get(card.id) === group.formation)
      .map((card) => ({
        id: card.id,
        name: card.name,
        nation: cardNation(card),
        guns: guns.get(card.id) ?? 0,
      })),
  }));
}
