// Scene 3's join with scene 2, as data and rules: the frames, the research's
// end frame, the leaders' tracks, and the rules for the hours between as the
// join's final check left them (docs/research/scene-03/continuity.md, "The
// final check's findings, applied"). Read by scripts/research/scene3-join.ts
// (which prints the numbers behind the note) and by scripts/data/movements.ts
// (which draws the paths from them). Pure: reads scene 2's places, changes
// nothing.
import {
  type Berth,
  BRITISH,
  COMBINED,
  DAWN,
  type Ship,
  VICTORY_AT_DAWN,
} from "../../../src/scenes/02-road/fleets.ts";

export type P = readonly [number, number];
export const DEG = Math.PI / 180;

/** The frame of positions-british.md: nm east and north of the Victory's place in scene 2's last frame. */
export const LON0 = VICTORY_AT_DAWN.lon;
export const LAT0 = VICTORY_AT_DAWN.lat;
/** Nm per degree of longitude here (1′ = 0.807 nm, as both notes). */
export const K = 60 * Math.cos(36.14 * DEG);
export const bf = (b: { lon: number; lat: number }): P => [
  (b.lon - LON0) * K,
  (b.lat - LAT0) * 60,
];
export const ll = ([x, y]: P): P => [LON0 + x / K, LAT0 + y / 60];
/** The frame of positions-allied.md: O = 36°09.0′ N 6°14.0′ W. */
export const O: P = bf({ lon: -(6 + 14 / 60), lat: 36 + 9 / 60 });
export const toAF = ([x, y]: P): P => [x - O[0], y - O[1]];
export const fromAF = ([x, y]: P): P => [x + O[0], y + O[1]];
export const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: P, k: number): P => [a[0] * k, a[1] * k];
export const len = (a: P) => Math.hypot(a[0], a[1]);
export const brg = (a: P) => (Math.atan2(a[0], a[1]) / DEG + 360) % 360;
export const along = (a: P, deg: number) =>
  a[0] * Math.sin(deg * DEG) + a[1] * Math.cos(deg * DEG);
export const rot = ([x, y]: P, deg: number, s: number): P => {
  const c = Math.cos(deg * DEG);
  const n = Math.sin(deg * DEG);
  return [s * (x * c + y * n), s * (-x * n + y * c)];
};

/**
 * The story's clock: fleet time, the middle of the British logs (signals.md
 * C1; the allied journals within about 10 minutes of it). Scene 3's first
 * frame is scene 2's last, at 6.00 (the owner's answer of 18 November 2026 to
 * continuity.check.md F1: its ships stand at their first-light places, and
 * its sun, drawn about 4° up, is held until the computed sun reaches it at
 * about 6.50; continuity.md C1a), the scene's end just before "England
 * expects", and Tizard's frame at the first allied gun.
 */
export const T0 = 6;
export const TS = 11 + 40 / 60;
export const TE = 12;

// --- Scene 2's last frame ---------------------------------------------------
export const placed = (s: Ship): Berth => {
  const b = DAWN.get(s);
  if (!b) throw new Error(`no dawn berth for ${s.name}`);
  return b;
};
const at = new Map<Ship, P>();
for (const s of [...BRITISH, ...COMBINED])
  if (DAWN.has(s)) at.set(s, bf(placed(s)));
/** Every ship of scene 2's last frame, in DAWN's order. */
export const SHIPS: readonly Ship[] = [...DAWN.keys()];
export const berths = at.size;
export const has = (s: Ship) => at.has(s);
export const P0 = (s: Ship): P => at.get(s) ?? [Number.NaN, Number.NaN];
export const find = (side: Ship["side"], name: string): Ship => {
  const s = [...BRITISH, ...COMBINED].find(
    (x) => x.side === side && x.name === name && DAWN.has(x),
  );
  if (!s) throw new Error(`no ship ${side}:${name}`);
  return s;
};
export const isLine = (s: Ship) => s.group !== "frigates";
export const lineB = BRITISH.filter((s) => DAWN.has(s) && isLine(s));
export const lineA = COMBINED.filter((s) => DAWN.has(s) && isLine(s));

// --- The research's end frame ------------------------------------------------
/** positions-allied.md C19: offsets from the Bucentaure at 11.40 by the allied clocks, which run on fleet time (continuity.md C5), nm. */
export const ALLIED_END: Record<string, P> = {
  Neptuno: [-0.28, 0.86],
  Scipion: [-0.25, 0.78],
  Intrépide: [-0.22, 0.7],
  Formidable: [-0.19, 0.62],
  Rayo: [-0.08, 0.57],
  "Duguay-Trouin": [-0.06, 0.48],
  "Mont-Blanc": [-0.15, 0.42],
  "San Francisco de Asís": [-0.04, 0.33],
  "San Agustín": [0.02, 0.24],
  Héros: [-0.07, 0.14],
  "Santísima Trinidad": [-0.02, 0.08],
  Bucentaure: [0, 0],
  Redoutable: [0, -0.06],
  Neptune: [0.16, -0.06],
  "San Leandro": [0.19, -0.13],
  "San Justo": [0.22, -0.02],
  Indomptable: [0.24, -0.3],
  "Santa Ana": [0.2, -0.5],
  Fougueux: [0.16, -0.66],
  Monarca: [0.13, -0.76],
  Pluton: [0.09, -0.86],
  Algésiras: [0, -1.05],
  Bahama: [0.12, -1.22],
  Aigle: [-0.08, -1.25],
  Swiftsure: [-0.12, -1.34],
  Montañés: [0.12, -1.32],
  Argonaute: [-0.17, -1.42],
  Argonauta: [0.06, -1.48],
  "San Ildefonso": [-0.22, -1.48],
  Achille: [-0.27, -1.55],
  "Príncipe de Asturias": [-0.33, -1.62],
  Berwick: [-0.4, -1.68],
  "San Juan Nepomuceno": [-0.48, -1.74],
  Cornélie: [0.3, 0.62],
  Furet: [0.38, 0.1],
  Hortense: [0.42, 0],
  Rhin: [0.55, -0.4],
  Hermione: [0.4, -1.05],
  Argus: [0.15, -1.5],
  Thémis: [0.15, -1.65],
};
/**
 * positions-british.md C20 and C32: offsets from the Victory at the end
 * frame, nm. Three are the final check's (continuity.final-check.md, G1 and
 * G2; licences): the Defence falls back along the lee column to its tail,
 * about 0.6 nm astern of the Defiance on the column's line of bearing, within
 * her noon fix's ±3 nm (the note's (−3.3, −0.9) and its approach from the
 * north could not be had from scene 2's place); the Pickle ends near the
 * Sirius, to windward of the weather column; the Entreprenante between the
 * columns (the note: "with the fleet, between or astern of the columns").
 */
export const BRITISH_END: Record<string, P> = {
  Victory: [0, 0],
  Téméraire: [-0.09, -0.08],
  Neptune: [-0.2, -0.11],
  Conqueror: [-0.33, -0.15],
  Leviathan: [-0.45, -0.22],
  Britannia: [-0.82, -0.35],
  Ajax: [-1.22, -0.51],
  Orion: [-1.39, -0.6],
  Agamemnon: [-2.22, -0.92],
  Minotaur: [-2.85, -1.21],
  Spartiate: [-3.31, -1.41],
  "Royal Sovereign": [0.1, -0.8],
  Belleisle: [0.04, -0.99],
  Mars: [-0.09, -1.07],
  Tonnant: [-0.2, -1.16],
  Bellerophon: [-0.36, -1.23],
  Colossus: [-0.56, -1.29],
  Achille: [-0.74, -1.29],
  Revenge: [-0.92, -1.38],
  Prince: [-1.54, -0.97],
  Polyphemus: [-2.15, -1.62],
  Swiftsure: [-2.24, -1.55],
  Dreadnought: [-2.17, -1.68],
  Thunderer: [-2.0, -1.72],
  Defiance: [-2.6, -1.85],
  Defence: [-3.2, -2.1],
  Africa: [0, 1.6],
  Euryalus: [-0.2, 0.11],
  Sirius: [-1.9, 1.2],
  Naiad: [-4.85, 0.4],
  Phoebe: [-1.8, 0.5],
  Pickle: [-2.3, 1.5],
  Entreprenante: [-1.0, -0.9],
};
/** Tizard's plan (C20): the Bucentaure from the Victory at the end frame. */
export const TIZARD_BUC: P = [1.15, 0.24];
/** Tizard's plan (C20, as the check measured it): the Santa Ana from the Victory. */
export const TIZARD_SA: P = [0.97, -0.96];
/**
 * The second tie (the owner's answer to continuity.check.md F2: Nelson's
 * column onto the Bucentaure, Collingwood's onto the Santa Ana). Tizard's
 * three relations are kept (the Victory to the Bucentaure, the Royal
 * Sovereign to the Santa Ana, the leaders to each other), so the Santa Ana
 * lies where Tizard has her from the Bucentaure. The allied note's shape is
 * kept north of the Bucentaure; between her and the Santa Ana it is
 * stretched in proportion to each ship's distance south (the five ships out
 * of station to leeward there, positions-allied.md C14); from the Santa Ana
 * south it is moved whole.
 */
export const SA_SHIFT: P = sub(
  sub(TIZARD_SA, TIZARD_BUC),
  ALLIED_END["Santa Ana"],
);
export const tied = (o: P): P => {
  const ySA = ALLIED_END["Santa Ana"][1];
  const k = o[1] >= 0 ? 0 : Math.min(1, o[1] / ySA);
  return add(o, [SA_SHIFT[0] * k, SA_SHIFT[1] * k]);
};
export const allied = (name: string) => tied(ALLIED_END[name]);

// --- The leaders' tracks -------------------------------------------------------
export const buc = find("combined", "Bucentaure");
export const vic = find("british", "Victory");
export const rsov = find("british", "Royal Sovereign");
export const buc0 = P0(buc);
/** The chosen drift: south before the wear, east in it, north after it. */
export const DRIFT = {
  southKn: 0.26, // positions-allied.md C19: 0.58 nm in 2.25 h before the wear
  wearAt: 8.25, // 8.15 by the allied clocks, which run on fleet time (C5)
  wearEnd: 8.75, // 8.45
  wearEast: 0.15, // C10: a short run east before the wind
  northKn: 0.5, // rusi1913 p. 1508: north at half a knot or a little more
  setKn: 0.1, // C10: a leeward set to the east "throughout", from 6.00
};
export function bucAt(t: number): P {
  const d = DRIFT;
  const pre = Math.min(t, d.wearAt) - T0;
  const inWear = Math.max(0, Math.min(t, d.wearEnd) - d.wearAt);
  const post = Math.max(0, t - d.wearEnd);
  return [
    buc0[0] +
      (d.wearEast * inWear) / (d.wearEnd - d.wearAt) +
      d.setKn * (t - T0),
    buc0[1] - d.southKn * pre + d.northKn * post,
  ];
}
/**
 * The Victory's logged hull headings (C1; on fleet time, signals.md C4, C6),
 * true, and the base run at the logged speeds. Her log's entries up to 10.00
 * are taken as fleet time (the morning reading, continuity.md C2); her noon
 * hour (2.5 kn, logged for the hour ending noon by her clock) takes her noon
 * offset of about half an hour, so it runs from 11.30 fleet time (the final
 * check's G10: the two readings in one track, worth 0.01 nm at 11.40).
 */
export const LEGS: { from: number; to: number; deg: number; kn: number }[] = [
  { from: T0, to: 6 + 50 / 60, deg: 46.5, kn: 3 },
  { from: 6 + 50 / 60, to: 11.5, deg: 57.75, kn: 3 },
  { from: 11.5, to: TE, deg: 57.75, kn: 2.5 },
];
export function baseAt(t: number): P {
  let p: P = [0, 0];
  for (const l of LEGS) {
    const dt = Math.max(0, Math.min(t, l.to) - l.from);
    p = add(p, [
      Math.sin(l.deg * DEG) * l.kn * dt,
      Math.cos(l.deg * DEG) * l.kn * dt,
    ]);
  }
  return p;
}
export const baseEnd = baseAt(TE);
/** Reading C (continuity.md C6): the Bucentaure's end by the chosen drift, and the Victory at Tizard's place against her. */
export const BUC_END = bucAt(TE);
export const VIC_END = sub(BUC_END, TIZARD_BUC);
/** The C16 transform that brings the Victory's logged run to that end. */
export const THETA = brg(VIC_END) - brg(baseEnd);
export const SCALE = len(VIC_END) / len(baseEnd);
export const vicAt = (t: number): P => rot(baseAt(t), THETA, SCALE);
/** The Royal Sovereign's offset from the Victory: scene 2's, then 1.2 nm south at 10.00 (positions-british.md C8; her morning hours on fleet time, continuity.md C2), then Tizard's. */
export const R0 = sub(P0(rsov), P0(vic));
export const R10: P = [0, -1.2];
export const T10 = 10;
export const RE: P = BRITISH_END["Royal Sovereign"];
export const R = (t: number): P => {
  if (t <= T10) {
    const k = (t - T0) / (T10 - T0);
    return add(R0, [(R10[0] - R0[0]) * k, (R10[1] - R0[1]) * k]);
  }
  const k = (t - T10) / (TE - T10);
  return add(R10, [(RE[0] - R10[0]) * k, (RE[1] - R10[1]) * k]);
};
export const rsovAt = (t: number): P => add(vicAt(t), R(t));

/** A ship's place in Tizard's frame (12.00), reading C with the second tie. */
export const endOf = (s: Ship): P =>
  s.side === "combined"
    ? add(BUC_END, allied(s.name))
    : add(VIC_END, BRITISH_END[s.name]);

// --- The allied ease: each ship's schedule (the final check's G3, G4) --------
/**
 * The allied note's speeds over the ground (positions-allied.md C10): 0.2 to
 * 0.5 kn on about 180° before the wear; after it 0 to 0.3 kn northward for
 * the centre and rear, 0.3 to 0.8 kn for the van.
 */
export const ALLIED_KN = { pre: 0.5, van: 0.8, rest: 0.3 };
/** The van at the end: the ten ships north of the Santísima Trinidad. */
export const isVan = (name: string): boolean =>
  ALLIED_END[name][1] > ALLIED_END["Santísima Trinidad"][1];
/** The hours of the allied schedule: the wear's beginning and end, the line re-formed, the scene's end. */
export const ALLIED_HOURS = [DRIFT.wearAt, DRIFT.wearEnd, 10, TS] as const;

export interface AlliedPlan {
  /** Her offset from the Bucentaure in scene 2's last frame, and at the end (held from 11.40). */
  from: P;
  to: P;
  /** North (+) or south (−) she must gain on the Bucentaure, nm. */
  dy: number;
  /** What the allied note's speeds allow her, before the wear and after it, nm. */
  capPre: number;
  capPost: number;
  /**
   * |dy| over what the note's speeds allow her own end group (over 1: the
   * licence). A van ship that must come south cannot lie to after the wear
   * (the van makes at least 0.3 kn north), so her allowance after it is
   * smaller than the one her schedule uses.
   */
  ratio: number;
  /** The share of her north–south move done before the wear. */
  pre: number;
  /** Her speed over the ground, north (+), before the wear and after it, kn. */
  knPre: number;
  knPost: number;
}

/**
 * The rule (continuity.md C9, with the final check's G3 and G4): a ship that
 * must come south on the Bucentaure does it before the wear, while the line
 * heads south, and lies to after it; a ship that must come north lies to
 * before the wear and comes up after it, while the line heads north. Within
 * the note's speeds the move is shared between the two stretches as their
 * allowances are; over them, the stretch in which she sails with the line
 * takes the rest (the licence). Nothing of it in the wear itself (8.15 to
 * 8.45): the ships wear together. Each ship's allowance is her own end
 * group's (the van's 0.8 kn after the wear only for the ten ships north of
 * the Santísima Trinidad).
 */
export function alliedPlan(s: Ship): AlliedPlan {
  const from = sub(P0(s), buc0);
  const to = allied(s.name);
  const dy = to[1] - from[1];
  const preH = DRIFT.wearAt - T0;
  const postH = TS - DRIFT.wearEnd;
  let capPre: number;
  let capPost: number;
  if (dy < 0) {
    capPre = (ALLIED_KN.pre - DRIFT.southKn) * preH;
    capPost = DRIFT.northKn * postH;
  } else {
    capPre = DRIFT.southKn * preH;
    capPost =
      Math.max(
        0,
        (isLine(s) && isVan(s.name) ? ALLIED_KN.van : ALLIED_KN.rest) -
          DRIFT.northKn,
      ) * postH;
  }
  const need = Math.abs(dy);
  const cap = capPre + capPost;
  const allow =
    dy < 0 && isLine(s) && isVan(s.name)
      ? capPre + (DRIFT.northKn - ALLIED_KN.rest) * postH
      : cap;
  let pre: number;
  if (need <= 1e-9) pre = 0;
  else if (need <= cap) pre = capPre / cap;
  else if (dy < 0) pre = (need - capPost) / need;
  else pre = capPre / need;
  const knPre = -DRIFT.southKn + (dy * pre) / preH;
  const knPost = DRIFT.northKn + (dy * (1 - pre)) / postH;
  return {
    from,
    to,
    dy,
    capPre,
    capPost,
    ratio: need / allow,
    pre,
    knPre,
    knPost,
  };
}
/** How far her north–south move has gone at an hour, 0 to 1 (flat through the wear, done at 11.40). */
export function alliedShare(plan: AlliedPlan, t: number): number {
  if (t <= DRIFT.wearAt) return (plan.pre * (t - T0)) / (DRIFT.wearAt - T0);
  if (t <= DRIFT.wearEnd) return plan.pre;
  if (t >= TS) return 1;
  return (
    plan.pre + ((1 - plan.pre) * (t - DRIFT.wearEnd)) / (TS - DRIFT.wearEnd)
  );
}

// --- The British frigates and small craft on the way (G1, G5, G6) ------------
/**
 * Offsets from the Victory by the hour (nm east, north), eased between; each
 * a licence. The first is her scene 2 offset (`null`: read from DAWN).
 * - The Euryalus (G6): from 7 nm east-north-east she comes within about a
 *   mile of the Victory by 8.00 (2.2 nm, 1.1 kn made good, close-hauled:
 *   still a board to windward of what a square rig lies, named a licence),
 *   Blackwood going on board by boat; then the Victory comes down to her and
 *   she takes the larboard quarter by about 9.00.
 * - The Phoebe (G5): she crosses ahead of the weather column before 7.30, two
 *   miles and more from its head, to the windward side, and drops down it to
 *   her place north of its tail (the check's example was astern of the tail:
 *   ahead is the shorter way and meets no ship).
 * - The Pickle (G1): she lies to near her dawn place (the Victory WSW of her
 *   at 8, her log) until the weather column has passed, then follows on its
 *   windward side and ends near the Sirius. Her way is given over the ground
 *   (`PICKLE_GROUND`).
 * - The Entreprenante (G1): from the Victory's lee bow she drops back between
 *   the columns by about 10.30.
 */
export const BRITISH_WAYS: Record<string, [number, P | null][]> = {
  Euryalus: [
    [T0, null],
    [8, [0.95, 0.35]],
    [9, BRITISH_END.Euryalus],
    [TE, BRITISH_END.Euryalus],
  ],
  Phoebe: [
    [T0, null],
    [7.5, [2.2, 0.95]],
    [9.5, [-0.5, 0.8]],
    [11, BRITISH_END.Phoebe],
    [TE, BRITISH_END.Phoebe],
  ],
  Entreprenante: [
    [T0, null],
    [10.5, BRITISH_END.Entreprenante],
    [TE, BRITISH_END.Entreprenante],
  ],
};
/** The Pickle over the ground: lying to (the set's 0.1 kn east) until 9.00, then after the column. */
export const PICKLE_LIES_TO = 9;

// --- The allied frigates on the way (G5) ---------------------------------------
/**
 * The Hermione and the Thémis lie to windward of Gravina's squadron in scene
 * 2 and end to leeward of the rear (positions-allied.md C18, by about 10 to
 * 11): they go round the rear, south of the line's southernmost ship, not
 * through the line, the Thémis first (she lies further south), the Hermione
 * after her, and come up its lee side to their stations by 11.15 and 11.40
 * (the note: by about 10 to 11; later here, at a frigate's 1.2 to 1.6 kn).
 * Offsets from the Bucentaure by the hour; a licence.
 */
export const ALLIED_WAYS: Record<string, [number, P | null][]> = {
  Hermione: [
    [T0, null],
    [8, [-2.6, -3.3]],
    [9, [-1.9, -4.0]],
    [10, [-0.6, -3.3]],
    [TS, allied("Hermione")],
    [TE, allied("Hermione")],
  ],
  Thémis: [
    [T0, null],
    [7.5, [-2.7, -4.0]],
    [8.5, [-1.6, -4.5]],
    [9.75, [-0.4, -3.6]],
    [11.25, allied("Thémis")],
    [TE, allied("Thémis")],
  ],
};
