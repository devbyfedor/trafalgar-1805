import type { MastId } from "@/components/ship/types";
import {
  BRITISH_APPROACH,
  BRITISH_THREE_DECKER,
} from "@/scenes/03-fleets/look/fleet";
import type { LookType, Moment } from "@/scenes/03-fleets/look/types";

/**
 * The Victory at noon, for scene 4's samples (docs/history-notes.md, "Scene
 * 4: England expects", "The Victory at noon"; the rulings in
 * docs/research/scene-04/rulings.md).
 *
 * Her type is scene 3's (scene 1's `VICTORY_1805` with her breadths, stern
 * and paint). Her moment is scene 3's approach brought to noon: all plain
 * sail with royals; the foremast's studding sails on both sides (lower,
 * topmast and topgallant), her main studding-sail booms stowed; the wind
 * light, from about west by south, a point on her larboard quarter, the
 * yards nearly square; the vice-admiral's flag at the fore, the White
 * Ensign at the gaff's peak, Union Jacks on the fore topgallant stay and
 * (from about noon, Beatty) on the fore topmast stay.
 */

export const VICTORY_TYPE: LookType = BRITISH_THREE_DECKER;

/** Her head at 12.00, degrees true (scene 3's last frame; her track runs on it to 12.30). */
export const VICTORY_HEADING = 64.7;

export const VICTORY_NOON: Moment = {
  ...BRITISH_APPROACH,
  id: "victory-noon",
  brace: { fore: 8, main: 8, mizzen: 12 },
  windTo: 78,
  flags: [
    ...BRITISH_APPROACH.flags,
    {
      design: "union-flag",
      at: { kind: "stay", mast: "fore", along: 0.5 },
      hoist: 2.3,
      fly: 3.3,
    },
  ],
  portsOpen: false,
};

/**
 * A signal flag of Popham's set of 1804 (history-notes, "The signals": the
 * numerals; the substitute, yellow with black bands; the preparative, five
 * stripes of blue and white; the telegraph flag, red and white diagonally,
 * the red in the upper triangle at the hoist, a liberty; the white flag,
 * which is also numeral 8).
 */
export type SignalFlag =
  | "0"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "substitute"
  | "preparative"
  | "telegraph"
  | "white"
  /**
   * Pendants (A2 part 2a): a ship's distinguishing pendants in a hoist (No.
   * 269: the Téméraire's yellow over yellow, the Victory's yellow over red,
   * from Nelson's pendant board), and a French ship's commission pendant
   * at her main truck, flown with her colours.
   */
  | "pendant-yellow"
  | "pendant-red"
  | "pendant-french";

/** One hoist at a topgallant masthead, its flags from the truck down. */
export interface Hoist {
  mast: MastId;
  flags: readonly SignalFlag[];
}

/**
 * The signal flags' size (decisions.md, "The liberties of scene 4's
 * history", 7): about ten breadths of bunting in the hoist and half as
 * long again in the fly, m.
 */
export const SIGNAL_FLAG = { hoist: 2.5, fly: 3.75 } as const;

/** Where her two sea boats are: in the quarter davits by the poop (to about 12.05), then towed astern. */
export type SeaBoats = "davits" | "towed";

/**
 * A ship as the painting builds her at one minute: her moment (sails,
 * yards, flags, wind), her head (the wind's side on her sails is reckoned
 * from it), her signal hoists and where her sea boats are.
 */
export interface ShipState {
  moment: Moment;
  /** Her head, degrees true. */
  heading: number;
  hoists: readonly Hoist[];
  seaBoats: SeaBoats;
}

/** What the samples show of her, beyond her moment. */
export type VictoryState = ShipState;

/**
 * The samples' state: "England expects" going up, its first hoist, 253
 * ("England"), at the main topgallant masthead under Popham's telegraph
 * flag at the mizzen (11.42 to 11.48 in the chronology), shown with both
 * jacks (the second is noon's): a sampler of what she wears through the
 * hour, not one minute of it (decisions.md).
 */
export const VICTORY_SAMPLE: VictoryState = {
  moment: VICTORY_NOON,
  heading: VICTORY_HEADING,
  hoists: [
    { mast: "main", flags: ["2", "5", "3"] },
    { mast: "mizzen", flags: ["telegraph"] },
  ],
  seaBoats: "davits",
};
