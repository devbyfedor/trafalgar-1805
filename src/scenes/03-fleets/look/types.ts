import type {
  GunDeckSpec,
  HeadsailId,
  MastId,
  ShipSpec,
  YardId,
} from "@/components/ship/types";

/**
 * A type of ship as scene 3 draws her: scene 1's side elevation (a
 * `ShipSpec`, drawn by `components/ship/geometry`) plus what a drawing from
 * any heading needs and the elevation lacks: the hull's breadths and plan,
 * the stern seen from astern, the deck seen from above, and her nation's
 * paint (docs/history-notes.md, "Scene 3: the fleets and the plan", the
 * sections on how each fleet looked).
 */

export interface HullForm {
  /** Extreme breadth, m. */
  beam: number;
  /**
   * The midship section: half-breadth as a share of the extreme, by height
   * above the waterline (m), from the lowest to the highest; between the
   * points it is interpolated (the tumblehome).
   */
  section: readonly (readonly [number, number])[];
  /** The parallel middle body: shares of the hull's length from the stern. */
  middle: readonly [number, number];
  /** The bow's plan at the waterline and at the rail: a superellipse's exponent (2 round, higher fuller). */
  bowFullWater: number;
  bowFull: number;
  /** The run aft's plan exponent (lower is finer). */
  runFull: number;
  /** Half-width of the stern above the counter, as a share of the extreme. */
  sternShare: number;
  /** Depth of the deck below the rail where the side has no step (bulwark height), m. */
  bulwark: number;
  /**
   * The stern's profile: the counter's foot (the wing transom) above the
   * waterline and how high its sweep out to the overhang rises, m (a ship
   * of the line's 2.6 and 2.4 by default; a small craft's lower).
   */
  counter?: { y: number; sweep: number };
  /**
   * A small craft's raked square transom in place of a ship's counter
   * stern: its rake aft from the post's foot (degrees) and its width at
   * the waterline as a share of the extreme breadth (it widens to
   * `sternShare` at the rail).
   */
  transom?: { rakeDeg: number; low: number };
}

export interface SternTier {
  /** Heights of the window band (bottom and top) above the waterline. */
  y0: number;
  y1: number;
  /** Lights across the stern. */
  lights: number;
  /** An open gallery (a balcony) in front of this tier. */
  balcony?: boolean;
  /** How far across the stern the lights spread, a share of its half-width (0.86 by default). */
  spread?: number;
}

export interface SternDesign {
  tiers: readonly SternTier[];
  /** The counter: from the wing transom to the lowest tier. */
  counter: readonly [number, number];
  /** Lanterns on the taffrail. */
  lanterns: number;
  /** A painted name on the counter (drawn as a band of letters). */
  name: boolean;
  /** How far the quarter galleries stand out from the side, m. */
  galleryOut: number;
}

export interface LookPaint {
  hull: string;
  band: string;
  /** Lids on the bands: "chequer" (hull colour) or "plain" (band colour). */
  bandStyle: "chequer" | "plain";
  /**
   * One broad band instead of a band per tier (some allied ships), between
   * two heights above the waterline at the sheer's low point; it follows
   * the lower deck's sheer and is cut off at the rail.
   */
  broadBand?: { y0: number; y1: number } | null;
  /**
   * "none": the side all black, no band at all (the band's colour is kept
   * for the head's and the stern's trim). Otherwise the bands as above.
   */
  bands?: "tiers" | "none";
  /** A thin line of this colour along each band's edges (the Trinidad's white ribbons). */
  bandEdge?: string | null;
  portLid: string;
  /**
   * Tiers whose closed lids are painted red (the Spanish ships where a
   * source shows them so: the owner's answer of 19 November 2026), in
   * `lidRed`; the other tiers' lids as `portLid` or the band.
   */
  redLids?: readonly GunDeckSpec["id"][];
  lidRed?: string;
  copper: string;
  /** Inboard works: the bulwarks' inner faces. */
  inboard: string;
  deck: string;
  hammocks: string;
  lowerMast: string;
  /** Mast hoops: the British had them yellow, the allies black. */
  hoops: string;
  spar: string;
  sparDark: string;
  canvas: string;
  /** Canvas seams and linings (a little darker than the cloth). */
  seam: string;
  rope: string;
  running: string;
  sternGround: string;
  sternTrim: string;
  glass: string;
  figurehead: string;
  beakhead: string;
  boats: readonly string[];
}

/**
 * A fore-and-aft sail on a gaff (the brig's boom mainsail, the schooner's
 * foresail and mainsail, the cutter's mainsail), standing on its mast's
 * after side; heights above the waterline, m.
 */
export interface GaffSail {
  mast: MastId;
  throatY: number;
  gaffLength: number;
  /** The gaff's peak above the horizontal, degrees. */
  gaffAngleDeg: number;
  /** Its boom: the jaws' height, its length and how far its end rises. */
  boom?: { y: number; length: number; rise: number };
  /** Loose-footed (no boom): the foot's height at the mast and at the clew. */
  foot?: { y: number; clewY: number; length: number };
}

export interface LookType {
  id: string;
  label: string;
  spec: ShipSpec;
  form: HullForm;
  stern: SternDesign;
  paint: LookPaint;
  /**
   * The figurehead: one carved figure (the default), a group of figures
   * (the Trinidad's Holy Trinity), a lion (the Spanish ships' crowned
   * lion) or the crowned royal arms held by two cupids (the Victory's own);
   * `scale` its height against the head's (1 by default).
   */
  figure?: {
    group?: boolean;
    kind?: "figure" | "group" | "lion" | "arms" | "billet" | "none";
    scale?: number;
  };
  /**
   * Gaff sails in place of the ship's spanker on the mizzen (the small
   * craft); the last is the aftermost, whose peak carries the ensign.
   */
  gaffs?: readonly GaffSail[];
}

/** One square sail's state. */
export interface SquareState {
  /** Set and drawing; otherwise furled on its yard. */
  set: boolean;
  /** Pressed back against the mast (lying to). */
  aback?: boolean;
  /** Reefs taken in (the sail shorter, its yard lower). */
  reefs?: number;
  /** Shivering: set but lifting, its belly lost. */
  shiver?: boolean;
  /** False: the yard is not crossed at all (sent down on deck). */
  crossed?: boolean;
}

export type StuddingSail = "lower" | "topmast" | "topgallant";

export type FlagDesign =
  /** The White squadron's flag: white with the red cross (Nelson at the fore, Northesk at the mizzen). */
  | "vice-admiral-white"
  /** The Blue squadron's flag: plain blue (Collingwood at the fore). */
  | "admiral-blue"
  | "white-ensign"
  | "union-flag"
  | "french-ensign";

export interface FlagShow {
  design: FlagDesign;
  at:
    | { kind: "masthead"; mast: MastId }
    | { kind: "gaffPeak" }
    | { kind: "stay"; mast: MastId; along: number };
  hoist: number;
  fly: number;
}

/**
 * How a ship is rigged and dressed at one moment: her yards' bracing, the
 * sails set, the studding sails, the flags flying, and the wind.
 */
export interface Moment {
  id: string;
  /** Degrees from square; positive brings the starboard yardarms aft. */
  brace: Record<MastId, number>;
  /** Per sail, keyed `${mast}.${yard}`; a sail not named here is set. */
  square: Partial<Record<`${MastId}.${YardId}`, SquareState>>;
  headsails: Partial<Record<HeadsailId, boolean>>;
  spanker: boolean;
  /** Which gaff sails are set, by mast (a type with `gaffs`); by default as `spanker`. */
  gaffs?: Partial<Record<MastId, boolean>>;
  /** Studding sails: on which masts, on which sides (1 starboard, -1 port). */
  studding: readonly {
    mast: MastId;
    side: 1 | -1;
    sails: readonly StuddingSail[];
  }[];
  flags: readonly FlagShow[];
  /** Where the wind blows toward, degrees from north (it comes from the opposite). */
  windTo: number;
  /** Ports open (the red linings show) or closed. */
  portsOpen: boolean;
}
