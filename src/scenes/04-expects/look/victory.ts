import type { MastId } from "@/components/ship/types";
import {
  BRITISH_APPROACH,
  BRITISH_THREE_DECKER,
} from "@/scenes/03-fleets/look/fleet";
import type { FlagShow, LookType, Moment } from "@/scenes/03-fleets/look/types";
import type { BuildOptions } from "./builders";
import type { DeckState } from "./deck/plan";
import type { FarFlag } from "./farMoments";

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

/** The second Union Jack, on the fore topmast stay, from about 12.00 to 12.05 (Beatty; history-notes, beat 2; the minute a liberty). */
const SECOND_JACK: FlagShow = {
  design: "union-flag",
  at: { kind: "stay", mast: "fore", along: 0.5 },
  hoist: 2.3,
  fly: 3.3,
};

export const VICTORY_NOON: Moment = {
  ...BRITISH_APPROACH,
  id: "victory-noon",
  brace: { fore: 8, main: 8, mizzen: 12 },
  windTo: 78,
  flags: [...BRITISH_APPROACH.flags, SECOND_JACK],
  portsOpen: false,
};

/** Her moment before the second jack: scene 3's last frame's colours. */
const VICTORY_ONE_JACK: Moment = {
  ...VICTORY_NOON,
  id: "victory-1140",
  flags: BRITISH_APPROACH.flags,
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

/**
 * Where her two sea boats are: in the quarter davits by the poop (to about
 * 12.05), then towed astern; "apart": not in her build (scene 4's stage
 * lays them by the minute, `boats.ts`).
 */
export type SeaBoats = "davits" | "towed" | "apart";

/** Her sea boats lowered and towed astern, minutes after 11.40: 12.05 (Beatty; V9, V35). */
export const BOATS_TOWED = 25;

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
  /** Her colours of the far ships' own designs (the Spanish ensign, flags and pendant: `farMoments.ts`), laid as her moment's flags are. */
  extra?: readonly FarFlag[];
  /**
   * Built with her damage of the scene's hour (`damage.ts`; the Victory
   * alone), shown by the minute through `BuiltShip.setMinute`. Off or
   * absent: she is whole.
   */
  damage?: boolean;
  /**
   * Her quarterdeck's furniture and people (A2 part 3, `deck/`): the
   * close-up's frames alone. Absent: her decks as every other frame has
   * them.
   */
  deck?: DeckState;
}

/** What the samples show of her, beyond her moment. */
export type VictoryState = ShipState;

/**
 * "England expects", the twelve hoists after Popham's telegraph flag (the
 * vocabulary's numbers; history-notes, beat 1): 253 England, 269 expects,
 * 863 that, 261 every, 471 man, 958 will, 220 do (the second 2 the
 * substitute), 370 his, 4 D, 21 U, 19 T, 24 Y. Each flag from the truck
 * down, the first digit uppermost.
 */
export const ENGLAND_EXPECTS: readonly (readonly SignalFlag[])[] = [
  ["2", "5", "3"],
  ["2", "6", "9"],
  ["8", "6", "3"],
  ["2", "6", "1"],
  ["4", "7", "1"],
  ["9", "5", "8"],
  ["2", "substitute", "0"],
  ["3", "7", "0"],
  ["4"],
  ["2", "1"],
  ["1", "9"],
  ["2", "4"],
];

/**
 * Her signals by the chronology's minutes (minutes after 11.40; history-
 * notes, "The chronology", beats 1 and 2; the minutes inside each source's
 * range are the scene's liberties, `decisions.md`):
 * - 11.42 Popham's telegraph flag at the mizzen topgallant masthead, kept
 *   up to 11.50; the twelve hoists at the main topgallant masthead, one
 *   after another, about thirty seconds each, 11.42 to 11.48, the last
 *   kept until the message is repeated, 11.50;
 * - 11.56 to 12.00 No. 63, the preparative, 6, 3 and the white flag;
 * - 12.00½ to 12.05½ No. 269 to the Téméraire, her pendants (yellow over
 *   yellow) over 2, 6, 9; from 12.03, once she answers, the Victory's own
 *   pendants (yellow over red) as the second hoist, at the mizzen;
 * - 12.07 No. 16, 1 over 6, at the main topgallant masthead, flying to the
 *   end of the scene.
 */
export function hoistsAt(minute: number): Hoist[] {
  const out: Hoist[] = [];
  for (const s of SIGNAL_PLAN)
    if (minute >= s.up && minute < s.down) out.push(s.hoist);
  return out;
}

/** A hoist of her signals and its minutes (after 11.40): at the masthead from `up` to `down`. */
export interface HoistTime {
  hoist: Hoist;
  up: number;
  down: number;
}

/**
 * Her signals as a plan (`hoistsAt` above; scene 4's stage hoists and
 * hauls down each one by its minutes, `signals.ts`), in the order a minute
 * lists them: the telegraph flag before the hoist at the main.
 */
export const SIGNAL_PLAN: readonly HoistTime[] = [
  { hoist: { mast: "mizzen", flags: ["telegraph"] }, up: 2, down: 10 },
  ...ENGLAND_EXPECTS.map((flags, k) => ({
    hoist: { mast: "main" as const, flags },
    up: 2 + 0.5 * k,
    down: k === ENGLAND_EXPECTS.length - 1 ? 10 : 2.5 + 0.5 * k,
  })),
  {
    hoist: { mast: "main", flags: ["preparative", "6", "3", "white"] },
    up: 16,
    down: 20,
  },
  {
    hoist: {
      mast: "main",
      flags: ["pendant-yellow", "pendant-yellow", "2", "6", "9"],
    },
    up: 20.5,
    down: 25.5,
  },
  {
    hoist: { mast: "mizzen", flags: ["pendant-yellow", "pendant-red"] },
    up: 23,
    down: 25.5,
  },
  {
    hoist: { mast: "main", flags: ["1", "6"] },
    up: 27,
    down: Number.POSITIVE_INFINITY,
  },
];

/**
 * Her state at a minute of the chronology (minutes after 11.40; A2 part
 * 2a, in place of part 1's sampler): her signals (`hoistsAt`), the second
 * jack from 12.02, her sea boats lowered and towed astern from 12.05
 * (Beatty, V9 and V35), her head (`chrono.ts`). Her starboard lids stay
 * shut to the end (the owner's answers of 3 and 4 December 2026); her
 * larboard lids open at 12.43, on the side the camera never sees, with the
 * fire of part 2b. Her sails and studding sails as at noon: the damage is
 * part 2b's.
 */
export function victoryStateAt(
  minute: number,
  heading: number,
): VictoryState & { build?: BuildOptions } {
  const moment = minute >= 22 ? VICTORY_NOON : VICTORY_ONE_JACK;
  const state: VictoryState = {
    moment,
    heading,
    hoists: hoistsAt(minute),
    seaBoats: minute >= BOATS_TOWED ? "towed" : "davits",
  };
  // Her larboard lids from 12.43, her log's minute (4a.6), her starboard
  // ones shut: `buildShip` opens the one side.
  return minute >= LARBOARD_OPEN
    ? {
        ...state,
        moment: { ...moment, portsOpen: true },
        build: { openSide: -1 },
      }
    : state;
}

/** Her larboard lids open, minutes after 11.40: 12.43. */
export const LARBOARD_OPEN = 63;

/** Her state at 12.00, Tizard's frame (the stage takes `victoryStateAt` at its own minute). */
export const VICTORY_SAMPLE: VictoryState = victoryStateAt(20, VICTORY_HEADING);
