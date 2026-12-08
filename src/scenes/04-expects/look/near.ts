import { shipLook } from "@/scenes/03-fleets/look/catalog";
import { FRENCH_FORENOON } from "@/scenes/03-fleets/look/french";
import { ROSTER } from "@/scenes/03-fleets/look/roster";
import type { FlagShow, Moment } from "@/scenes/03-fleets/look/types";
import type { BuildOptions } from "./builders";
import type { ShipAt } from "./chrono";
import { farStateAt } from "./farMoments";
import type { Hoist, ShipState } from "./victory";

/**
 * The ships built as geometry near the Victory (A2 part 2a): their states
 * at a minute of the chronology (sails, colours, ports), from the
 * history's notes (docs/history-notes.md, "Scene 4: England expects",
 * "The chronology: beats 0 to 6" and "The other ships"). Minutes are
 * counted after 11.40 fleet time, as `chrono.ts` counts them.
 *
 * - **The allied centre** lay to with its heads to the northward, topsails
 *   shivering or aback, rolling on the beam swell (O8 to O13): scene 3's
 *   French forenoon (courses furled, the main topsail and topgallant aback,
 *   no royals) in the noon wind. **The Redoutable** crowds sail into the
 *   gap astern of the Bucentaure from about 12.20 (P20): her main topsail
 *   filled, her foresail set.
 * - **Their colours** go up with their fire, each ship as she opens, the
 *   rear and the centre first, from about 12.05 to 12.25 (T16, O12): the
 *   ensign at the peak and the commission pendant at the main, no
 *   pendant in a flagship; the Bucentaure hers with Villeneuve's flag at
 *   the fore at about 12.00 to 12.05, the flag small and limp (4a.15), the
 *   French national flag (the far ships' schedule, `farMoments.ts`).
 * - **Their ports:** shut in the approach; on the side toward the Victory
 *   open, the guns run out, from the minute each fires on her: the head of
 *   the centre from about 12.15 to 12.20 (the first ranging shots), the
 *   broadsides of seven or eight ships about 12.25, the Bucentaure's own
 *   guns from 12.30 (4a.3, 4a.5). The minutes for each ship are a choice
 *   inside those ranges. A French 74's upper deck has no lids (scene 3's
 *   type): open always.
 * - **The Téméraire** right astern: all sail, her studding sails on the
 *   larboard side only (the fore's lower, topmast and topgallant, the
 *   main's topmast and topgallant: scene 3's two-decker's), cut away about
 *   12.20 to 12.30 (the scene's 12.25), then hauled to the wind (4a.9); her
 *   colours as scene 3's last frame (the White Ensign at the peak, a jack
 *   on the fore topgallant stay); her lids shut to the end of the scene.
 */

/** Her nation by the roster (a hull taken from another nation sails as her captors' ships do). */
function nationOf(id: string): "british" | "french" | "spanish" {
  const r = ROSTER[id];
  if (r?.nation) return r.nation;
  const drawing = r?.drawing ?? "";
  if (drawing.startsWith("british")) return "british";
  if (drawing.startsWith("french")) return "french";
  return "spanish";
}

/** Minutes after 11.40 of a fleet time "h.mm". */
const at = (hhmm: number): number => {
  const h = Math.floor(hhmm);
  return (h - 11) * 60 + Math.round((hhmm - h) * 100) - 40;
};

/** The noon wind: from about west by south, as hers (`victory.ts`, VICTORY_NOON). */
const WIND_TO = 78;

interface AlliedPlan {
  /** The minute her guns open on the Victory: her ports toward her open, her guns run out. */
  fire: number;
  /** From this minute she fills and crowds sail (the Redoutable into the gap). */
  crowds?: number;
}

/**
 * Each near allied ship's fire (her colours are the far ships' schedule,
 * `farMoments.ts`): the Bucentaure's own guns from 12.30 (the Hortense), the
 * Redoutable from 12.25 as she crowds into the gap (from 12.20), the Héros
 * from 12.15 with the head of the centre, the French Neptune from 12.30.
 */
const ALLIED: Record<string, AlliedPlan> = {
  bucentaure: { fire: at(12.3) },
  redoutable: { fire: at(12.25), crowds: at(12.2) },
  heros: { fire: at(12.15) },
  "neptune-fr": { fire: at(12.3) },
};

/** Any other allied ship built near: her guns from 12.25. */
const ALLIED_DEFAULT: AlliedPlan = { fire: at(12.25) };

/**
 * Lying to: scene 3's French forenoon in the noon wind (the courses furled,
 * the main topsail and topgallant aback), the fore topsail and topgallant
 * shivering, "topsails shivering or aback" (O8 to O13).
 */
const LYING_TO: Moment = {
  ...FRENCH_FORENOON,
  id: "allied-noon-lying-to",
  square: {
    ...FRENCH_FORENOON.square,
    "fore.topsail": { set: true, shiver: true },
    "fore.topgallant": { set: true, shiver: true },
  },
  windTo: WIND_TO,
};

/** Crowding sail into the gap: the main topsail and topgallant filled, the foresail set, the yards a little squarer. */
const CROWDING: Moment = {
  ...LYING_TO,
  id: "allied-noon-crowding",
  brace: { fore: 30, main: 30, mizzen: 34 },
  square: {
    "main.course": { set: false },
    "fore.royal": { set: false, crossed: false },
    "main.royal": { set: false, crossed: false },
  },
  headsails: {},
};

function alliedState(s: ShipAt, minute: number, base: Moment): ShipState {
  const plan = ALLIED[s.id] ?? ALLIED_DEFAULT;
  const sails =
    plan.crowds !== undefined && minute >= plan.crowds ? CROWDING : LYING_TO;
  // Her colours as the far ships' schedule and rules have them
  // (`farMoments.ts`: the minute each ship's go up, the ensign about 2:3
  // with its fly her beam, an admiral's flag where one flew and no pendant
  // in a flagship), so a ship flies the same colours at the same minute
  // whether she is drawn far off or built near (session 87, the lead). A
  // Spanish ship's colours are the far ships' own designs (the ensign of
  // 1785, the flags of command of 1802, the pendant), laid from `extra`.
  const far = farStateAt(s.id, minute);
  const flags: FlagShow[] =
    nationOf(s.id) === "french" ? [...(far?.moment.flags ?? [])] : [];
  const hoists: Hoist[] = [];
  if (far?.extra.some((e) => e.design === "french-pendant"))
    hoists.push({ mast: "main", flags: ["pendant-french"] });
  // A French ship's sails by the hour; a Spanish one keeps her fleet's
  // own lying to (scene 3's: the main topsail aback).
  const moment = base.id.startsWith("french")
    ? sails
    : { ...base, windTo: WIND_TO };
  return {
    moment: {
      ...moment,
      id: `${s.id}-${minute}`,
      flags,
      portsOpen: minute >= plan.fire,
    },
    heading: s.heading,
    hoists,
    seaBoats: "davits",
    extra: nationOf(s.id) === "spanish" ? far?.extra : undefined,
  };
}

/** The Téméraire's studding sails, set on the larboard side only until she cut them away. */
const TEMERAIRE_STUDDING: Moment["studding"] = [
  { mast: "fore", side: -1, sails: ["lower", "topmast", "topgallant"] },
  { mast: "main", side: -1, sails: ["topmast", "topgallant"] },
];
const TEMERAIRE_CUTS = at(12.25);

function britishState(s: ShipAt, minute: number, base: Moment): ShipState {
  const temeraire = s.id === "temeraire";
  const cut = temeraire && minute >= TEMERAIRE_CUTS;
  return {
    moment: {
      ...base,
      id: `${s.id}-${minute}`,
      windTo: WIND_TO,
      brace: cut ? { fore: 20, main: 20, mizzen: 24 } : base.brace,
      studding: temeraire ? (cut ? [] : TEMERAIRE_STUDDING) : base.studding,
      portsOpen: false,
    },
    heading: s.heading,
    hoists: [],
    seaBoats: "davits",
  };
}

/**
 * A near ship's state, carrying how she is built (`build`, read by
 * `buildShip` under its own `options`): her name, figure and open side
 * travel with her state, so a caller that passes no options builds her
 * right but for the detail.
 */
export type NearState = ShipState & { build: BuildOptions };

/**
 * A near ship's state at a minute (minutes after 11.40), or null if the
 * roster does not know her.
 */
export function nearStateAt(at: ShipAt, minute: number): NearState | null {
  const look = shipLook(at.id);
  if (!look) return null;
  const base = look.moments.approach;
  const state =
    look.side === "allied"
      ? alliedState(at, minute, base)
      : britishState(at, minute, base);
  return { ...state, build: nearBuildOptions(at, minute) };
}

/** Names on the counters, as painted (no accents on a carved name). */
const NAMES: Record<string, string> = {
  temeraire: "TEMERAIRE",
  "neptune-gb": "NEPTUNE",
  "neptune-fr": "NEPTUNE",
  bucentaure: "BUCENTAURE",
  redoutable: "REDOUTABLE",
  heros: "HEROS",
  indomptable: "INDOMPTABLE",
  formidable: "FORMIDABLE",
  fougueux: "FOUGUEUX",
};

/** Beyond this distance from the eye a near ship is built light, m. */
export const LIGHT_BEYOND = 150;

/**
 * How a near ship is built at a minute (`ship.ts`, `buildShip`'s last
 * argument): her own name and figure (the Téméraire shares the Victory's
 * type), the side her open ports are on (toward the Victory), and the
 * light build beyond `LIGHT_BEYOND` metres from the eye, if `eyeRange` is
 * given.
 */
export function nearBuildOptions(
  s: ShipAt,
  _minute: number,
  eyeRange?: number,
): BuildOptions {
  const look = shipLook(s.id);
  const british = look?.side === "british";
  // The Victory from her: her bearing from the Victory turned about.
  const rel = ((s.bearing + 180 - s.heading) * Math.PI) / 180;
  return {
    // The Spanish ships carried no name on the counter: the band is plain.
    name:
      nationOf(s.id) === "spanish"
        ? ""
        : (NAMES[s.id] ?? s.id.replace(/-/g, " ").toUpperCase()),
    figure: british ? { kind: "figure" } : undefined,
    openSide: british ? undefined : Math.sin(rel) >= 0 ? 1 : -1,
    detail:
      eyeRange !== undefined && eyeRange > LIGHT_BEYOND ? "light" : "full",
  };
}
