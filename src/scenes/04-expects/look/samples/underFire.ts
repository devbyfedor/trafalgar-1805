import { buildRig as buildLayout } from "@/components/ship/geometry/rig";
import { HullModel } from "@/scenes/03-fleets/look/form";
import { RAD, type V3 } from "@/scenes/03-fleets/look/math";
import { shipsAt, victoryAt } from "../chrono";
import type { HoleRow } from "../damage";
import { AT_VICTORY, fleet } from "../fire/schedule";
import { buildSmokePlan, MASS } from "../fire/smokePlan";
import { type SplashEvent, splashPlan } from "../fire/splashPlan";
import { bearingDir } from "../space";
import { VICTORY_NOON, VICTORY_TYPE } from "../victory";
import { type Chip, SampleChips } from "./Chips";
import {
  castAt,
  rngOf,
  type SampleMass,
  shipPoint,
  windAxis,
  withMasses,
} from "./kit";
import { type LooseRope, SampleLoose } from "./Loose";
import type { SampleAccess, SampleLayer, StageSample } from "./types";

/**
 * Beat 4 under fire, the lab's samples (session 97; the owner's order of 6
 * December 2026: the caption tells of half an hour under the fire of seven
 * or eight ships, the frame showed a ship sailing on quietly). What is
 * added to A2's fire, all of it by history-notes, "Her damage, in order",
 * and the chronology:
 *
 * - more shot holes in her sails, each from its own minute, most in the
 *   foremast's; her foresail, by the end, torn in strips (item 3: riddled
 *   from 12.25, the foremast's worst, 80 to 100 yards of the foresail
 *   stripped from the yard by the end);
 * - rigging shot through, hanging and swinging (`Loose.ts`);
 * - more of the shot seen on the water about her: short of her at first,
 *   then over her (item 1 and the broadsides' fall, `splashPlan.ts`);
 * - splinters over the bulwarks of her quarterdeck and poop at the hits
 *   there (`Chips.ts`; items 6 and 7, and the round shot that swept her
 *   poop and quarterdeck in the last minutes).
 *
 * Her studding sails and her mizzen topmast go as A2 has them; the allied
 * broadsides' smoke drifts east as A2 has it. The samples differ in how
 * dense the hits are; the camera is the address's (`?frame=quarter` with
 * its bearing and distance).
 *
 * Liberties (docs/decisions.md, session 97): where and when each added
 * hole, rope, splash and burst of splinters falls; the splinters' size
 * (larger than life, to be seen at a hundred metres).
 */

const M = (h: number, m: number, s = 0) => fleet(h, m, s);

/** The foresail torn in strips by the end: long rents down its cloths, from 12.44 on. */
const STRIPS: HoleRow[] = [
  [0.5, 0.5, 4.6, 2.3, M(12, 44, 20)],
  [0.22, 0.56, 4.2, 2.8, M(12, 46, 40)],
  [0.78, 0.5, 4.6, 2.5, M(12, 48, 30)],
  [0.36, 0.46, 4.0, 3.0, M(12, 50, 10)],
  [0.64, 0.56, 4.4, 2.7, M(12, 51, 40)],
  [0.09, 0.5, 3.8, 3.0, M(12, 53, 5)],
  [0.91, 0.54, 3.9, 2.8, M(12, 54, 10)],
].map(([u, v, radius, aspect, minute]) => ({
  mast: "fore" as const,
  yard: "course" as const,
  u,
  v,
  radius,
  aspect,
  minute,
  thickness: 3,
}));

/** More holes, in the order of their minutes (the plan's own eleven stand before them). */
const MORE_HOLES: HoleRow[] = (
  [
    ["fore", "topsail", 0.78, 0.3, 0.6, 1, M(12, 27, 10)],
    ["fore", "topgallant", 0.66, 0.36, 0.48, 1.1, M(12, 28, 30)],
    ["main", "topsail", 0.5, 0.5, 0.62, 0.95, M(12, 29, 40)],
    ["fore", "topsail", 0.16, 0.62, 0.66, 1, M(12, 31, 20)],
    ["fore", "course", 0.84, 0.28, 0.72, 0.9, M(12, 32, 30)],
    ["main", "topgallant", 0.3, 0.6, 0.5, 1, M(12, 33, 50)],
    ["fore", "topsail", 0.56, 0.2, 0.58, 1.05, M(12, 35, 10)],
    ["fore", "royal", 0.5, 0.5, 0.4, 1, M(12, 36, 20)],
    ["main", "course", 0.66, 0.56, 0.75, 0.9, M(12, 37, 30)],
    ["fore", "topsail", 0.86, 0.72, 0.7, 1, M(12, 38, 40)],
    ["fore", "topgallant", 0.2, 0.3, 0.46, 1, M(12, 39, 50)],
    ["fore", "course", 0.14, 0.26, 0.68, 1.1, M(12, 40, 40)],
    ["main", "topsail", 0.84, 0.74, 0.66, 1, M(12, 41, 30)],
    ["fore", "topsail", 0.38, 0.52, 0.8, 0.9, M(12, 42, 40)],
    ["main", "topsail", 0.14, 0.3, 0.56, 1, M(12, 43, 30)],
    ["fore", "topgallant", 0.8, 0.7, 0.5, 1, M(12, 45, 20)],
    ["fore", "topsail", 0.7, 0.44, 0.74, 0.95, M(12, 47, 30)],
    ["main", "course", 0.16, 0.6, 0.7, 1, M(12, 49, 10)],
    ["fore", "topsail", 0.24, 0.16, 0.6, 1.1, M(12, 50, 50)],
    ["main", "topgallant", 0.7, 0.3, 0.5, 1, M(12, 52, 20)],
    ["fore", "topsail", 0.5, 0.64, 0.86, 0.9, M(12, 53, 30)],
  ] as const
).map(([mast, yard, u, v, radius, aspect, minute]) => ({
  mast,
  yard,
  u,
  v,
  // Torn canvas opens: each a rent a metre and a half or two across, to
  // read as riddled from a hundred metres.
  radius: radius * 1.45,
  aspect,
  minute,
  thickness: 1,
}));

/** The minutes a burst of splinters flies at her quarterdeck or her poop, and the side struck (1 starboard, the camera's). */
const BURSTS: readonly (readonly [minute: number, side: 1 | -1])[] = [
  [M(12, 28, 40), 1],
  [M(12, 31, 50), -1],
  [M(12, 34, 5), 1],
  [M(12, 36, 45), 1],
  [M(12, 39, 10), -1],
  // The wheel's minute (item 6): a shot across the quarterdeck.
  [M(12, 42, 5), 1],
  [M(12, 43, 50), 1],
  [M(12, 45, 30), -1],
  // The shot through the hammocks into the bitts (item 7), her larboard side.
  [M(12, 47, 3), -1],
  [M(12, 48, 20), 1],
  [M(12, 49, 40), 1],
  [M(12, 50, 55), -1],
  [M(12, 52, 0), 1],
  [M(12, 52, 50), 1],
  [M(12, 53, 40), -1],
  [M(12, 54, 25), 1],
];

/** The ropes parted: which yardarm or top holds the end left hanging, its length, its minute. */
const ROPES: readonly (readonly [
  mast: "fore" | "main" | "mizzen",
  yard: "course" | "topsail" | "topgallant" | "top",
  side: 1 | -1,
  length: number,
  minute: number,
])[] = [
  ["fore", "course", 1, 13, M(12, 27, 30)],
  ["fore", "topsail", -1, 11, M(12, 30, 10)],
  ["main", "course", 1, 15, M(12, 32, 50)],
  ["fore", "top", 1, 12, M(12, 35, 30)],
  ["fore", "topgallant", 1, 9, M(12, 37, 50)],
  ["main", "topsail", 1, 12, M(12, 40, 10)],
  ["fore", "course", -1, 12, M(12, 41, 20)],
  ["mizzen", "top", 1, 10, M(12, 43, 40)],
  ["fore", "topsail", 1, 14, M(12, 45, 50)],
  ["main", "top", -1, 13, M(12, 47, 40)],
  ["main", "course", -1, 14, M(12, 49, 30)],
  ["fore", "course", 1, 9, M(12, 51, 20)],
  ["main", "topgallant", 1, 10, M(12, 52, 40)],
  ["fore", "top", -1, 11, M(12, 53, 50)],
];

/** Every `step`th of a list, from its first. */
const thin = <T>(list: readonly T[], step: number): T[] =>
  list.filter((_, i) => i % step === 0);

function ropes(step: number): LooseRope[] {
  const spec = VICTORY_TYPE.spec;
  const layout = buildLayout(spec);
  const out: LooseRope[] = [];
  thin(ROPES, step).forEach(([mastId, yardId, side, length, minute], i) => {
    const mast = spec.rig.masts.find((m) => m.id === mastId);
    const lay = layout.masts.get(mastId);
    if (!mast || !lay) return;
    let at: V3;
    if (yardId === "top") {
      const axis = lay.lowerAt(mast.topY);
      at = [axis[0], mast.topY, (side * mast.topWidth * 1.3) / 2];
    } else {
      const yard = mast.yards.find((y) =>
        yardId === "topsail"
          ? y.id === "topsail" || y.id === "mizzenTopsail"
          : y.id === yardId,
      );
      if (!yard) return;
      const axis =
        yardId === "course"
          ? lay.lowerAt(yard.y)
          : yardId === "topsail"
            ? lay.topmastAt(yard.y)
            : lay.topgallantAt(yard.y);
      const b = (VICTORY_NOON.brace[mastId] ?? 0) * RAD;
      const half = (yard.length / 2) * 0.97;
      at = [
        axis[0] - Math.sin(b) * half * side,
        yard.y - 0.2,
        Math.cos(b) * half * side,
      ];
    }
    // It was stretched aft and a little inboard (a brace's lead), or
    // outboard from a top (a backstay's).
    const a = yardId === "top" ? 0.5 * side : -0.35 * side;
    const l = Math.hypot(-1, a);
    out.push({
      minute,
      at,
      length: Math.min(length, at[1] - 1.5),
      toward: [-1 / l, a / l],
      seed: (i * 0.618) % 1,
    });
  });
  return out;
}

const TONES: readonly V3[] = [
  [0.8, 0.68, 0.47],
  [0.8, 0.68, 0.47],
  [0.86, 0.75, 0.55],
  [0.15, 0.13, 0.11],
  [0.72, 0.56, 0.27],
  [0.87, 0.85, 0.79],
];

/** Where each burst strikes: somewhere along her poop or her quarterdeck, on the rail's line (ship space; its height found on her as built). */
function bursts(step: number): {
  minute: number;
  side: 1 | -1;
  x: number;
  z: number;
  rng: () => number;
}[] {
  const hull = new HullModel(VICTORY_TYPE.spec, VICTORY_TYPE.form);
  return thin(BURSTS, step).map(([minute, side], n) => {
    const rng = rngOf(977 + n * 131);
    const x = 2.5 + rng() * 22;
    return { minute, side, x, z: side * (hull.hb(x, 8.5) - 0.3), rng };
  });
}

/** A puff of dust at each burst: small, pale, gone in a few seconds. */
function dust(step: number): SampleMass[] {
  const L = VICTORY_TYPE.spec.hull.waterlineLength;
  return bursts(step).map(({ minute, side, x, z, rng }) => {
    const heading = victoryAt(minute).heading;
    const at = shipPoint({ x: 0, z: 0, heading }, L, x, z);
    const inboard = bearingDir(heading + (side > 0 ? -90 : 90));
    return {
      x: at[0],
      y: 9.6,
      z: at[1],
      minute,
      dir: [inboard[0], inboard[2]],
      jet: 2.2,
      rise: 2.4,
      len0: 0.3,
      len: 2.4 + rng() * 0.8,
      stretch: 0.1,
      life: 7 + rng() * 4,
      h0: 0.3,
      h: 1.5 + rng() * 0.5,
      cross: 0.8,
      floor: 0.15,
      off: [0, 0.6, 0],
      tJet: 0.35,
      tGrow: 0.9,
      tRise: 2.5,
      kind: MASS,
      axis: windAxis(rng()),
      lean: 0.1,
      tail: 0.2,
      thin: 1,
    };
  });
}

function splinters(access: SampleAccess, step: number): Chip[] {
  const her = access.ships.get("victory");
  if (!her) return [];
  const chips: Chip[] = [];
  bursts(step).forEach(({ minute, side, x, z, rng }) => {
    const hit = castAt(her, [x, 14, z], [0, -1, 0], 14);
    const at: V3 = hit ? hit.point : [x, 9.5, z];
    const count = 34 + Math.floor(rng() * 14);
    for (let k = 0; k < count; k++) {
      const up = 5 + rng() * 8;
      const inboard = (1.5 + rng() * 7) * (rng() < 0.75 ? -side : side);
      chips.push({
        minute: minute + (rng() * 0.08) / 60,
        at: [
          at[0] + (rng() - 0.5) * 1.4,
          at[1] + rng() * 0.5,
          at[2] + (rng() - 0.5) * 0.4,
        ],
        // The shot comes from ahead: the splinters fly aft, inboard and up.
        throw: [-(1 + rng() * 6), up, inboard],
        life: 1.8 + rng() * 1.2,
        half: [0.3 + rng() * 0.5, 0.07 + rng() * 0.08],
        spin: (rng() < 0.5 ? -1 : 1) * (5 + rng() * 14),
        seed: rng(),
        tone: TONES[Math.floor(rng() * TONES.length)],
      });
    }
  });
  return chips;
}

/** The shot seen on the water about her, added to A2's: `rate` strikes a minute at the height of the fire. */
function strikes(rate: number, seed: number): readonly SplashEvent[] {
  const base = splashPlan();
  const shot = AT_VICTORY[0];
  if (!shot) return base;
  const rng = rngOf(seed);
  const from = M(12, 25);
  const to = M(12, 53, 30);
  const out: SplashEvent[] = [...base];
  const count = Math.round(rate * (to - from));
  for (let i = 0; i < count; i++) {
    const minute = from + ((i + rng()) / count) * (to - from);
    const t = (minute - from) / (to - from);
    // Short of her at first, then over her, a few close alongside throughout.
    const r = rng();
    const pShort = 0.75 - 0.5 * t;
    const fall: SplashEvent["fall"] =
      r < 0.3 ? "alongside" : r < 0.3 + 0.7 * pShort ? "short" : "over";
    const heading = victoryAt(minute).heading;
    const ahead = bearingDir(heading);
    const stbd = bearingDir(heading + 90);
    const others = shipsAt(minute);
    let x = 0;
    let z = 0;
    let ok = false;
    for (let attempt = 0; attempt < 12 && !ok; attempt++) {
      let along: number;
      let across: number;
      if (fall === "alongside") {
        // By her side, her starboard (the eye's) the oftener.
        along = -18 + rng() * 70;
        across = (rng() < 0.7 ? 1 : -1) * (15 + rng() * 34);
      } else if (fall === "short") {
        along = 45 + rng() * 130;
        across = -75 + rng() * 150;
      } else {
        along = -40 - rng() * 130;
        across = -75 + rng() * 150;
      }
      // Clear of her own hull, of the eye's places on her starboard quarter
      // (the samples' cameras stand some 85 to 130 m off, 120° to 150° from
      // her bow), and of every other hull.
      const own = (along / 42) ** 2 + (across / 21) ** 2 > 1;
      const eye = along > -20 || across < 20 || Math.hypot(along, across) > 150;
      x = ahead[0] * along + stbd[0] * across;
      z = ahead[2] * along + stbd[2] * across;
      const clear = others.every((s) => Math.hypot(s.x - x, s.z - z) > 48);
      ok = own && eye && clear;
    }
    if (!ok) continue;
    // The shot comes from the line ahead of her.
    const a = heading + 180 + (rng() - 0.5) * 50;
    const way = bearingDir(a);
    out.push({
      minute,
      from: minute,
      x,
      z,
      dx: way[0],
      dz: way[2],
      height: 4.8 + rng() * 3.8,
      seed: rng(),
      fall,
      skip: false,
      bounce: 0,
      graze: null,
      shot,
      far: false,
    });
  }
  out.sort((p, q) => p.minute - q.minute);
  return out;
}

function underFire(
  id: string,
  label: string,
  o: {
    holes: readonly HoleRow[];
    rate: number;
    bursts: number;
    ropes: number;
  },
): StageSample {
  return {
    id,
    label,
    holes: [...o.holes].sort((a, b) => a.minute - b.minute),
    splashes: () => strikes(o.rate, 4107),
    smoke: () => withMasses(buildSmokePlan(), dust(o.bursts), 4108),
    layers(access): SampleLayer[] {
      return [
        new SampleLoose(ropes(o.ropes), access.painting),
        new SampleChips(
          access,
          "victory",
          "splinters",
          splinters(access, o.bursts),
        ),
      ];
    },
  };
}

/** The lighter sample: about half as many hits again as A2 shows. */
export const UNDER_FIRE_LIGHT = underFire(
  "b4-light",
  "beat 4 under fire, the lighter",
  {
    holes: [...thin(MORE_HOLES, 3), ...thin(STRIPS, 3)],
    rate: 5,
    bursts: 3,
    ropes: 3,
  },
);

/** The denser sample: her sails riddled, her foresail in strips by the end. */
export const UNDER_FIRE_DENSE = underFire(
  "b4-dense",
  "beat 4 under fire, the denser",
  {
    holes: [...MORE_HOLES, ...STRIPS],
    rate: 14,
    bursts: 1,
    ropes: 1,
  },
);
