import type { Kit } from "../hull/kit";
import { buildFurniture } from "./furniture";
import { buildPeople } from "./people";
import { deckPlan } from "./plan";
import { buildSpiltHammocks, buildSplinters } from "./splinters";

/**
 * Her quarterdeck for the close-up (A2 part 3): the deck's furniture, the
 * splinters of the bitts and its people, built into the ship's own meshes when her state asks for
 * them (`ShipState.deck`, the close-up's frames alone; every other frame
 * is as it was).
 */
export function buildQuarterdeck(k: Kit): void {
  const deck = k.state.deck;
  if (!deck) return;
  const plan = deckPlan(k);
  buildFurniture(k, plan, deck);
  buildSplinters(k, plan, deck);
  buildSpiltHammocks(k, plan, deck);
  if (deck.people !== "none") buildPeople(k, plan, deck);
}
