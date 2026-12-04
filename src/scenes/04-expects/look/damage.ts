/**
 * The Victory's damage by the minute (A2 part 2b; docs/history-notes.md,
 * "Her damage, in order"): the shot through her main topgallant sail at
 * 12.23, her sails riddled from 12.25, the foremast's worst, every
 * studding-sail boom on the foremast shot off close to the yardarm between
 * 12.30 and 12.45, her mizzen topmast shot away two thirds up at 12.42.
 *
 * A stub of the lead's, for the seam: a ship built with `damage` in her
 * state (`victory.ts`, `ShipState`) carries her whole hour's damage in
 * her geometry, and `BuiltShip.setMinute` (`ship.ts`) shows it as it
 * stands at a fleet minute, with no rebuild. The helper's piece fills it.
 */

/** The first minute any damage shows (12.23, minutes after 11.40). */
export const DAMAGE_FROM = 43;
