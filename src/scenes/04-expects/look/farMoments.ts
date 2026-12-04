import type { MastId } from "@/components/ship/types";
import { shipLook } from "@/scenes/03-fleets/look/catalog";
import { ALLIED_LINE, ROSTER } from "@/scenes/03-fleets/look/roster";
import type { FlagShow, Moment } from "@/scenes/03-fleets/look/types";

/**
 * The far ships at a minute of the scene (A2 part 2a): each one's sails
 * and colours, for the worker's drawings (`drawn/paint.ts`). Minutes after
 * 11.40 fleet time, as `chrono.ts` counts them. From docs/history-notes.md,
 * "Scene 4: England expects" (the chronology, "The other ships") and scene
 * 3's notes on the allied ships ("Ensign and pendant", "Admirals' flags",
 * "Flags of command", "Sails").
 *
 * Her sails start from her fleet's approach moment in scene 3's catalogue
 * (the allied line lying to, main topsails aback, courses up; the British
 * under all sail with their studding sails), changed where the hour's
 * notes change them. Her colours are put on that moment: those scene 3's
 * painter draws (the white ensign, the jacks, the French tricolour, the
 * British admirals' flags) as its own flags; those it has no design for
 * (the Spanish ensign, pendant and flags of command, the French pendant)
 * as scene 4's own (`drawn/flags.ts`), drawn in the same order of depth.
 */

/** A flag scene 3's painter has no design for: drawn by scene 4 (`drawn/flags.ts`). */
export type FarFlagDesign =
  /** The naval ensign of 1785: red, yellow (twice as deep), red, the crowned arms in the yellow toward the hoist. */
  | "spanish-ensign"
  /** A flag of command by the ordinance of 1802: square, the war flag's pattern and arms. */
  | "spanish-command"
  /** The pendant: the ensign's stripes along it, the arms on a yellow square at the hoist. */
  | "spanish-pendant"
  /** The flamme: one fifth blue, one fifth white, three fifths red. */
  | "french-pendant";

export interface FarFlag {
  design: FarFlagDesign;
  at: FlagShow["at"];
  hoist: number;
  fly: number;
}

export interface FarState {
  moment: Moment;
  /** Her colours that scene 3's painter has no design for. */
  extra: readonly FarFlag[];
}

/** The minutes of the scene's landmarks (after 11.40). */
const FIRST_GUN = 25; // 12.05, the Fougueux's broadside at the Royal Sovereign
const RS_THROUGH = 40; // 12.20, the Royal Sovereign through astern of the Santa Ana

/**
 * When each allied ship's colours go up (minutes after 11.40): with her
 * fire, about 12.05 to 12.25, the rear and the centre first (history-notes,
 * the chronology at 12.05 to 12.25; the French and Spanish records under
 * "When the colours went up"). The Bucentaure hoists hers with
 * Villeneuve's flag at about 12.00 to 12.05; the Fougueux with her first
 * broadside at 12.05, the Santa Ana and the Monarca firing with her. The
 * rest by their places in the line from the Santa Ana, the gap where the
 * Royal Sovereign cuts through: toward the rear a minute a ship, toward the
 * centre and the van a little slower, the van's head about 12.25 (the
 * Scipion has the fleet's ensigns about then). The minutes inside the
 * range are a liberty.
 */
const COLOURS_AT: Readonly<Record<string, number>> = {
  bucentaure: 22,
  fougueux: FIRST_GUN,
  "santa-ana": FIRST_GUN,
  monarca: FIRST_GUN + 0.5,
};

export function coloursUpAt(id: string): number | null {
  const fixed = COLOURS_AT[id];
  if (fixed !== undefined) return fixed;
  const line = ALLIED_LINE as readonly string[];
  const i = line.indexOf(id);
  if (i < 0) return null;
  const gap = line.indexOf("santa-ana");
  return i >= gap
    ? FIRST_GUN + (i - gap) * 1.1
    : Math.min(FIRST_GUN + 20, FIRST_GUN + (gap - i) * 1.2);
}

/**
 * The allied flag officers' flags (history-notes, "Admirals' flags", "Flags
 * of command"; scene 4's "The other ships"): Villeneuve's at the
 * Bucentaure's fore, Dumanoir's at the Formidable's mizzen, Magon's at the
 * Algésiras's mizzen (by the rule), nearly square tricolours; Álava's at
 * the Santa Ana's fore, Cisneros's at the Santísima Trinidad's mizzen,
 * Gravina's at the Príncipe de Asturias's fore (by the rule), square, in
 * the war flag's pattern by the ordinance of 1802.
 */
const COMMAND: Readonly<Record<string, MastId>> = {
  bucentaure: "fore",
  formidable: "mizzen",
  algesiras: "mizzen",
  "santa-ana": "fore",
  "santisima-trinidad": "mizzen",
  "principe-de-asturias": "fore",
};

/**
 * The great ensign, about 2 : 3: its fly her beam and its hoist two thirds
 * of it (Willaumez, for the French); the San Ildefonso's at Greenwich, 9.7
 * by 14.6 m on a 74 of 14.7 m beam, is the same rule for the Spanish.
 */
const ensignOf = (beam: number) => ({ hoist: (beam * 2) / 3, fly: beam });
/** A flag of command: nearly square, at most 10 by 8 ft for the French (Willaumez); the Spanish square, a little larger (a licence). */
const FRENCH_COMMAND = { hoist: 2.6, fly: 3.1 } as const;
const SPANISH_COMMAND = { hoist: 3.4, fly: 3.6 } as const;
/** The pendant: twice her beam long, about a metre deep at the hoist (Willaumez). */
const pendantOf = (beam: number) => ({ hoist: 1.0, fly: beam * 2 });

/** Whose colours she wears: by her roster's drawing, or her own nation where it is given. */
function nationOf(id: string): "british" | "french" | "spanish" {
  const r = ROSTER[id];
  if (!r) return "british";
  if (r.nation) return r.nation;
  const look = shipLook(id);
  if (look?.side === "british") return "british";
  return r.drawing.startsWith("french") ? "french" : "spanish";
}

/** Square sails' states, set over a moment's own. */
type Square = Moment["square"];

/**
 * Her sails at the minute (history-notes, scene 4's "The other ships" and
 * the chronology; scene 3's "Sails"):
 * - the Santa Ana lies to with her main and mizzen topsails aback;
 * - the Fougueux, at the gap, fills her main topsail, sets her foresail
 *   and hoists her topgallants to close up from about 12.05;
 * - the Redoutable crowds sail into the gap astern of the Bucentaure from
 *   about 12.20 (her topsails filled, her foresail and topgallants set);
 * - the Royal Sovereign under all sail with her studding sails until the
 *   line at 12.20, where they are cut and dropped into the water;
 * - the rest of both lines as scene 3's catalogue has them at the approach.
 */
function sailsAt(id: string, base: Moment, minute: number): Moment {
  const with_ = (square: Square): Moment => ({
    ...base,
    square: { ...base.square, ...square },
  });
  switch (id) {
    case "santa-ana":
      return with_({
        "main.topsail": { set: true, aback: true },
        "mizzen.mizzenTopsail": { set: true, aback: true },
      });
    case "fougueux":
      return minute < FIRST_GUN
        ? base
        : with_({
            "fore.course": { set: true },
            "main.topsail": { set: true },
            "fore.topgallant": { set: true },
            "main.topgallant": { set: true },
          });
    case "redoutable":
      return minute < RS_THROUGH
        ? base
        : with_({
            "fore.course": { set: true },
            "main.topsail": { set: true },
            "fore.topgallant": { set: true },
            "main.topgallant": { set: true },
          });
    case "royal-sovereign":
      return minute < RS_THROUGH ? base : { ...base, studding: [] };
    default:
      return base;
  }
}

/** Her colours at the minute: the moment's flags for scene 3's designs, and the rest. */
function coloursAt(
  id: string,
  moment: Moment,
  minute: number,
  beam: number,
): { flags: FlagShow[]; extra: FarFlag[] } {
  const flags = [...moment.flags];
  const extra: FarFlag[] = [];
  const nation = nationOf(id);
  if (nation === "british") return { flags, extra };
  const up = coloursUpAt(id);
  if (up === null || minute < up) return { flags, extra };
  const command = COMMAND[id];
  const ensign = ensignOf(beam);
  const pendant = pendantOf(beam);
  if (nation === "french") {
    flags.push({
      design: "french-ensign",
      at: { kind: "gaffPeak" },
      ...ensign,
    });
    // A flag officer's flag, or else the pendant at the main: a flagship
    // wears no pendant (Perrin's rule for the British, taken for all, a
    // liberty where the French and Spanish rules were not found).
    if (command)
      flags.push({
        design: "french-ensign",
        at: { kind: "masthead", mast: command },
        ...FRENCH_COMMAND,
      });
    else
      extra.push({
        design: "french-pendant",
        at: { kind: "masthead", mast: "main" },
        ...pendant,
      });
  } else {
    extra.push({
      design: "spanish-ensign",
      at: { kind: "gaffPeak" },
      ...ensign,
    });
    if (command)
      extra.push({
        design: "spanish-command",
        at: { kind: "masthead", mast: command },
        ...SPANISH_COMMAND,
      });
    else
      extra.push({
        design: "spanish-pendant",
        at: { kind: "masthead", mast: "main" },
        ...pendant,
      });
  }
  return { flags, extra };
}

/** A far ship of the roster at a minute (after 11.40): her sails and colours, or null if the roster has no drawing for her. */
export function farStateAt(id: string, minute: number): FarState | null {
  const look = shipLook(id);
  if (!look) return null;
  const sails = sailsAt(id, look.moments.approach, minute);
  const { flags, extra } = coloursAt(id, sails, minute, look.type.form.beam);
  return {
    moment: { ...sails, id: `${sails.id}-${farStateKey(id, minute)}`, flags },
    extra,
  };
}

/**
 * What of her state at a minute changes her drawing: her colours up or
 * not, and her sails' phase (`sailsAt`). Two minutes with the same key
 * draw her alike from the same eye.
 */
export function farStateKey(id: string, minute: number): string {
  const up = coloursUpAt(id);
  const colours = up !== null && minute >= up ? "colours" : "bare";
  const phase =
    id === "fougueux"
      ? minute >= FIRST_GUN
      : id === "redoutable" || id === "royal-sovereign"
        ? minute >= RS_THROUGH
        : false;
  return `${colours}-${phase ? 1 : 0}`;
}
