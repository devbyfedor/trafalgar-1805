import { buildRig as buildLayout } from "@/components/ship/geometry/rig";
import { HullModel } from "@/scenes/03-fleets/look/form";
import { RAD, type V3 } from "@/scenes/03-fleets/look/math";
import { type Steps, whole } from "../../slices";
import { shipsAt, victoryAt } from "../chrono";
import { bearingDir } from "../space";
import { VICTORY_NOON, VICTORY_TYPE } from "../victory";
import { type Chip, ShipChips } from "./Chips";
import { castAtSteps, type PlanMass, rngOf, shipPoint, windAxis } from "./kit";
import { type LooseRope, LooseRopes } from "./Loose";
import { AT_VICTORY, fleet } from "./schedule";
import { MASS } from "./smokePlan";
import type { SplashEvent } from "./splashPlan";
import type { FireAccess, ShipLayer } from "./types";

/**
 * Beat 4 under fire (session 97's samples; built into the scene in session
 * 98 by the owner's choice of 6 December 2026: the denser, variant B). The
 * caption tells of half an hour under the fire of seven or eight ships;
 * the frame showed a ship sailing on quietly. What is added to A2's fire,
 * all of it by history-notes, "Her damage, in order", and the chronology:
 *
 * - more shot holes in her sails, each from its own minute, most in the
 *   foremast's; her foresail, by the end, torn in strips (`../damage.ts`,
 *   `UNDER_FIRE_HOLES`);
 * - rigging shot through, hanging and swinging (`Loose.ts`);
 * - more of the shot seen on the water about her: short of her at first,
 *   then over her (item 1 and the broadsides' fall, `splashPlan.ts`);
 * - splinters over the bulwarks of her quarterdeck and poop at the hits
 *   there (`Chips.ts`; items 6 and 7, and the round shot that swept her
 *   poop and quarterdeck in the last minutes), a small pale puff of dust
 *   with each.
 *
 * Her studding sails and her mizzen topmast go as A2 has them; the allied
 * broadsides' smoke drifts east as A2 has it.
 *
 * Liberties (docs/decisions.md, sessions 97 and 98): where and when each
 * added hole, rope, splash and burst of splinters falls; the splinters'
 * size (larger than life, to be seen at eighty metres).
 */

const M = (h: number, m: number, s = 0) => fleet(h, m, s);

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

function ropes(): LooseRope[] {
  const spec = VICTORY_TYPE.spec;
  const layout = buildLayout(spec);
  const out: LooseRope[] = [];
  ROPES.forEach(([mastId, yardId, side, length, minute], i) => {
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
function bursts(): {
  minute: number;
  side: 1 | -1;
  x: number;
  z: number;
  rng: () => number;
}[] {
  const hull = new HullModel(VICTORY_TYPE.spec, VICTORY_TYPE.form);
  return BURSTS.map(([minute, side], n) => {
    const rng = rngOf(977 + n * 131);
    const x = 2.5 + rng() * 22;
    return { minute, side, x, z: side * (hull.hb(x, 8.5) - 0.3), rng };
  });
}

/** A puff of dust at each burst: small, pale, gone in a few seconds. */
function dust(): PlanMass[] {
  const L = VICTORY_TYPE.spec.hull.waterlineLength;
  return bursts().map(({ minute, side, x, z, rng }) => {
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

function* splinters(access: FireAccess): Steps<Chip[]> {
  const her = access.ships.get("victory");
  if (!her) return [];
  const chips: Chip[] = [];
  for (const { minute, side, x, z, rng } of bursts()) {
    const hit = yield* castAtSteps(her, [x, 14, z], [0, -1, 0], 14);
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
    yield "fire: a burst of splinters";
  }
  return chips;
}

/** The shot seen on the water about her, added to A2's: `rate` strikes a minute at the height of the fire. */
function* strikes(
  base: readonly SplashEvent[],
  rate: number,
  seed: number,
): Steps<readonly SplashEvent[]> {
  const shot = AT_VICTORY[0];
  if (!shot) return base;
  const rng = rngOf(seed);
  const from = M(12, 25);
  const to = M(12, 53, 30);
  const out: SplashEvent[] = [...base];
  const count = Math.round(rate * (to - from));
  for (let i = 0; i < count; i++) {
    yield "splashes: a strike under fire";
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
      idle: true,
    });
  }
  out.sort((p, q) => p.minute - q.minute);
  return out;
}

/** Fourteen more strikes a minute on the water at the height of the fire, added to the plan's own. */
export function underFireStrikes(
  base: readonly SplashEvent[],
): readonly SplashEvent[] {
  return whole(underFireStrikesSteps(base));
}

/** `underFireStrikes` in steps (`../../slices.ts`). */
export function underFireStrikesSteps(
  base: readonly SplashEvent[],
): Steps<readonly SplashEvent[]> {
  return strikes(base, 14, 4107);
}

/** The dust of the bursts of splinters, for the smoke's plan. */
export function underFireDust(): PlanMass[] {
  return dust();
}

/** Her parted ropes and the splinters over her bulwarks, laid in her own space; in steps (`../../slices.ts`). */
export function* underFireLayers(access: FireAccess): Steps<ShipLayer[]> {
  const parted = ropes();
  yield "fire: the parted ropes";
  const loose = new LooseRopes(parted, access.painting);
  yield "fire: the loose ropes' layer";
  const chips = yield* splinters(access);
  const layer = new ShipChips(access, "victory", "splinters", chips);
  yield "fire: the splinters' layer";
  return [loose, layer];
}
