import { shipLook } from "@/scenes/03-fleets/look/catalog";
import type { ShipAt } from "./chrono";
import type { ShipState } from "./victory";

/**
 * The ships built as geometry near the Victory (A2 part 2a): their states
 * at a minute of the chronology (sails, colours, signals), from the
 * history's notes on the other ships (docs/history-notes.md, "Scene 4:
 * England expects", "The other ships", "The chronology").
 *
 * For now her fleet's approach moment from scene 3's catalogue, no hoists.
 */
export function nearStateAt(at: ShipAt, _minute: number): ShipState | null {
  const look = shipLook(at.id);
  if (!look) return null;
  return {
    moment: look.moments.approach,
    heading: at.heading,
    hoists: [],
    seaBoats: "davits",
  };
}
