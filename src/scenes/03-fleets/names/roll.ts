import { SHIPS } from "../ships.data";
import type { NamedShip } from "./ShipNames";

/**
 * The ships of the line to be named on the chart (stage B, B2; the owner's
 * decision 1 of 28 November 2026): the 60 of the ships' data module, each
 * by the name the module gives her, the one her card will have, accents and
 * all ("Santísima Trinidad", "Téméraire"; the namesakes of the two fleets,
 * the Neptune, the Achille and the Swiftsure, each named alike, as they
 * were). The frigates and the small craft get no name, as they get no card.
 *
 * `ids` are the scene's vessels in the scene's own order (`Movements.ids`):
 * each named ship's index among them. A ship of the line the scene does not
 * have is an error, not a ship left unnamed (tests/unit/ship-names.test.ts).
 */
export function namedShips(ids: readonly string[]): NamedShip[] {
  const out: NamedShip[] = [];
  for (const ship of SHIPS) {
    if (ship.kind !== "ship-of-the-line") continue;
    const index = ids.indexOf(ship.id);
    if (index < 0)
      throw new Error(`the ships' names: the scene has no ship ${ship.id}`);
    out.push({ index, id: ship.id, name: ship.name });
  }
  return out;
}
