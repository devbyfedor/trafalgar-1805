import type { Moment } from "./types";

/**
 * The Spanish ships' sail through the morning (docs/history-notes.md, "How
 * the Spanish ships looked", "Sails"; research/scene-03/look-spanish.md
 * C23–C25). No colours of any kind to 11.40 (C21): they went up with the
 * first gun, in scene 4.
 */

/**
 * First light, heading south on the starboard tack, the wind about 280°
 * (from): the three topsails, the spanker and the fore-topmast staysail,
 * the courses hauled up, the topgallants furled on their yards, no royal
 * yards crossed (the Montañés's writer: the same sail as the flagship's).
 * The yards braced sharp, the lee (port) yardarms aft.
 */
export const SPANISH_DAWN: Moment = {
  id: "spanish-dawn",
  brace: { fore: -42, main: -42, mizzen: -45 },
  square: {
    "fore.course": { set: false },
    "main.course": { set: false },
    "fore.topgallant": { set: false },
    "main.topgallant": { set: false },
    "mizzen.mizzenTopgallant": { set: false },
    "fore.royal": { set: false, crossed: false },
    "main.royal": { set: false, crossed: false },
  },
  headsails: {
    foreStaysail: false,
    foreTopmastStaysail: true,
    jib: false,
    flyingJib: false,
  },
  spanker: true,
  studding: [],
  flags: [],
  windTo: 100,
  portsOpen: false,
};

/**
 * About 11.00, after the wear, heading north on the port tack: topsails,
 * the spanker and a headsail, the courses up, the main topsail laid aback
 * to keep her station in the crowded line (the Bahama to let the Montañés
 * pass, Gravina's flagship at 10.30); topgallants furled (most ships, by
 * the Montañés's journal). The yards braced sharp, the lee (starboard)
 * yardarms aft.
 */
export const SPANISH_FORENOON: Moment = {
  ...SPANISH_DAWN,
  id: "spanish-forenoon",
  brace: { fore: 42, main: 42, mizzen: 45 },
  square: {
    ...SPANISH_DAWN.square,
    "main.topsail": { set: true, aback: true },
  },
  windTo: 70,
};

/**
 * About 11.00 for the ships with topgallants set (the Neptuno at the head
 * "con gavias y juanetes"; Fernández Duro has most under topsails and
 * topgallants): topsails and topgallants, the main's laid aback.
 */
export const SPANISH_FORENOON_TOPGALLANTS: Moment = {
  ...SPANISH_FORENOON,
  id: "spanish-forenoon-topgallants",
  square: {
    "fore.course": { set: false },
    "main.course": { set: false },
    "main.topsail": { set: true, aback: true },
    "main.topgallant": { set: true, aback: true },
    "fore.royal": { set: false, crossed: false },
    "main.royal": { set: false, crossed: false },
  },
};

/**
 * The Santísima Trinidad about 11.00–11.30: lying to under topsails,
 * topgallants and royals, the jib and the spanker, the courses hauled up
 * (Badcock, from the Neptune), the main and mizzen topsails laid aback to
 * close the Bucentaure (an account from her own people).
 */
export const TRINIDAD_FORENOON: Moment = {
  ...SPANISH_FORENOON,
  id: "trinidad-forenoon",
  square: {
    "fore.course": { set: false },
    "main.course": { set: false },
    "main.topsail": { set: true, aback: true },
    "main.topgallant": { set: true, aback: true },
    "main.royal": { set: true, aback: true },
    "mizzen.mizzenTopsail": { set: true, aback: true },
    "mizzen.mizzenTopgallant": { set: true, aback: true },
  },
  headsails: {
    foreStaysail: false,
    foreTopmastStaysail: false,
    jib: true,
    flyingJib: false,
  },
};
