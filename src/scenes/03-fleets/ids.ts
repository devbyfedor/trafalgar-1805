import type { Ship } from "@/scenes/02-road/fleets";

/**
 * Scene 3's id of a scene 2 ship: her name in plain lower-case letters and
 * hyphens, the three namesakes told apart by their side. The same id names
 * her in the ships' data (`ships.data.ts`), in the looks' roster
 * (`look/roster.ts`) and on the chart (scene 2's fleets, by name); a test
 * ties the three lists together (`tests/unit/ship-ids.test.ts`): a
 * misspelt name would leave a ship her scene 2 glyph for ever, in silence.
 */
export function shipId(ship: Pick<Ship, "name" | "side">): string {
  const base = ship.name
    .normalize("NFD")
    // The combining marks left by the accents (written as escapes: the
    // marks themselves in a source file are easily lost).
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, "-")
    .replace(/^-|-$/g, "");
  const twin = base === "neptune" || base === "achille" || base === "swiftsure";
  return twin ? `${base}-${ship.side === "british" ? "gb" : "fr"}` : base;
}
