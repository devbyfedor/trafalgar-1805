import { sheerY } from "@/components/ship/geometry/sheer";
import type { ShipSpec } from "@/components/ship/types";
import { shipLook } from "@/scenes/03-fleets/look/catalog";
import { HullModel } from "@/scenes/03-fleets/look/form";
import type { LookType } from "@/scenes/03-fleets/look/types";
import { type ShipAt, shipsAt, victoryAt, victoryPlaceAt } from "../chrono";
import { portCentres } from "../hull/sides";
import { bearingDir, shipYaw } from "../space";
import { VICTORY_TYPE } from "../victory";
import {
  driftBetween,
  rippleSeconds,
  SHOTS,
  type Shot,
  SMOKE_TOWARD,
  VICTORY,
} from "./schedule";

/**
 * The smoke's plan (A2 part 2b): every lobe of every gun's and every
 * broadside's smoke of the hour, laid out once, at construction, as the
 * numbers its whole life is drawn from (`Smoke.ts`). A lobe is born at its
 * minute at its place in the world that rode with the Victory then; from
 * there its life is a function of its age alone (the jet out of the port,
 * its growth, its rise, its shrinking at the end) and of the air that
 * carries it (`schedule.ts`, `carried`), which the shader adds as one
 * shift a frame.
 *
 * What a shot leaves (history-notes, "Smoke, fire and the sea at noon";
 * smoke-light S7 to S22):
 *
 * - a gun: a jet of three lobes out of its port that at once becomes a
 *   small, quickly spreading cloud at the muzzle, and the flash, a short
 *   tongue of flame a metre or two long, a quarter of a second;
 * - a broadside: the guns' jets in a ripple along the side from one end,
 *   and the bank they merge into: two rows of larger lobes along the side
 *   that roll out from it, rise toward the lower yards over minutes and
 *   hang, carried slowly east by the air back over and beyond the hull.
 *   The bank of a line is the sum of its ships' banks: it builds by itself.
 *
 * The detail is chosen by the firing ship's distance from the Victory (the
 * frames' eyes stand within some 200 m of her): near, every gun's jet and
 * flash; within 1400 m, every other gun's; beyond, the bank alone, in
 * fewer, larger lobes. It is fixed per shot, so nothing changes as the
 * minute or the eye moves.
 */

/** Floats a lobe: five vec4s (`Smoke.ts` reads them in this order). */
export const LOBE_FLOATS = 20;

/** A lobe's kind (the fourth float of its fifth vec4). */
export const SMOKE = 0;
export const FLASH = 1;

/** The firing ship's distance from the Victory below which every gun's jet and flash is drawn, m. */
const NEAR = 500;
/** Below this, every other gun's; beyond, the bank alone, m. */
const MID = 1400;

/** A gun port of one side (starboard), ship space: x from the aft perpendicular, y up, z out. */
interface Port {
  x: number;
  y: number;
  z: number;
  deck: number;
}

const PORTS = new Map<ShipSpec, Port[]>();

/** Her ports on the starboard side, aft to fore within each deck. */
function portsOf(type: LookType): Port[] {
  const spec = type.spec;
  const known = PORTS.get(spec);
  if (known) return known;
  const hull = new HullModel(spec, type.form);
  const out: Port[] = [];
  spec.gunDecks.forEach((deck, k) => {
    for (const x of portCentres(deck)) {
      const y = sheerY(deck.sill, spec.hull.sheer, x) + deck.port.height * 0.5;
      out.push({ x, y, z: hull.hb(x, y), deck: k });
    }
  });
  PORTS.set(spec, out);
  return out;
}

/** A small seeded generator (mulberry32): the same numbers for the same seed, every time. */
function rngOf(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A ship at a minute: her place, head, type and side. */
interface Placed {
  x: number;
  z: number;
  heading: number;
  type: LookType;
  british: boolean;
}

const ROSTER_CACHE = new Map<number, ShipAt[]>();

function placed(id: string, minute: number): Placed | null {
  if (id === VICTORY)
    return {
      x: 0,
      z: 0,
      heading: victoryAt(minute).heading,
      type: VICTORY_TYPE,
      british: true,
    };
  let ships = ROSTER_CACHE.get(minute);
  if (!ships) {
    ships = shipsAt(minute);
    ROSTER_CACHE.set(minute, ships);
  }
  const at = ships.find((s) => s.id === id);
  const look = shipLook(id);
  if (!at || !look) return null;
  return {
    x: at.x,
    z: at.z,
    heading: at.heading,
    type: look.type,
    british: at.side === "british",
  };
}

/** The plan: the lobes, sorted by their birth, and their births alone for a quick search. */
export interface SmokePlan {
  data: Float32Array;
  births: Float32Array;
  count: number;
  /** The place the Victory's track is measured from (her place at 12.25): the shader's shift is about it. */
  ref: [number, number];
}

const DRIFT = bearingDir(SMOKE_TOWARD);

export function buildSmokePlan(): SmokePlan {
  const lobes: number[][] = [];
  const ref = victoryPlaceAt(45, [0, 0]);
  const place: [number, number] = [0, 0];

  for (const shot of SHOTS) {
    const ship = placed(shot.ship, shot.minute);
    if (!ship) continue;
    const target =
      shot.target === VICTORY
        ? { x: 0, z: 0 }
        : (placed(shot.target, shot.minute) ?? { x: 0, z: 0 });
    const yaw = shipYaw(ship.heading);
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    // Ship space to the world at the shot's minute.
    const L = ship.type.spec.hull.waterlineLength;
    const toWorld = (x: number, z: number): [number, number] => {
      const lx = x - L / 2;
      return [ship.x + lx * cos + z * sin, ship.z - lx * sin + z * cos];
    };
    const starboard: [number, number] = [sin, cos];
    const ahead: [number, number] = [cos, -sin];
    const side =
      shot.side ??
      ((target.x - ship.x) * starboard[0] +
        (target.z - ship.z) * starboard[1] >=
      0
        ? 1
        : -1);
    const out: [number, number] = [starboard[0] * side, starboard[1] * side];
    const range = Math.hypot(ship.x, ship.z);
    const lod = range < NEAR ? 0 : range < MID ? 1 : 2;
    const rng = rngOf(shot.seed + 7919);
    // The life of this shot's cloud, s: its lobes live about as long as one
    // another, so the cloud thins as one and breaks up raggedly at its end.
    const cloudLife =
      shot.kind === "gun"
        ? 200 + rng() * 130
        : range < NEAR
          ? 900 + rng() * 600
          : 1300 + rng() * 1000;

    // Where the air has the shot's minute: the constant part of `carried`.
    victoryPlaceAt(shot.minute, place);
    const dFrom = driftBetween(0, shot.minute);
    const baseX = place[0] - ref[0] - DRIFT[0] * dFrom;
    const baseZ = -(place[1] - ref[1]) - DRIFT[2] * dFrom;

    const push = (
      wx: number,
      y: number,
      wz: number,
      minute: number,
      dir: [number, number],
      jet: number,
      rise: number,
      r0: number,
      rMax: number,
      growth: number,
      life: number,
      off: [number, number, number],
      tJet: number,
      tGrow: number,
      tRise: number,
      kind: number,
    ) => {
      lobes.push([
        wx + baseX,
        y,
        wz + baseZ,
        minute,
        dir[0],
        dir[1],
        jet,
        rise,
        r0,
        rMax,
        growth,
        life,
        off[0],
        off[1],
        off[2],
        rng() * 6.283,
        tJet,
        tGrow,
        tRise,
        kind,
      ]);
    };

    const ports = portsOf(ship.type);
    // The guns that fire, and when (seconds after the shot's minute).
    const guns: { port: Port; delay: number }[] = [];
    if (shot.kind === "gun") {
      const decks = ship.type.spec.gunDecks
        .map((d, k) => ({ d, k }))
        .filter(({ d }) => d.id !== "quarterdeck" && d.id !== "forecastle");
      const deck = decks[Math.min(decks.length - 1, shot.seed % 2)]?.k ?? 0;
      const row = ports.filter((p) => p.deck === deck);
      const along = shot.along ?? 0.5;
      const i = Math.round(along * (row.length - 1));
      if (row[i]) guns.push({ port: row[i], delay: 0 });
    } else {
      const share = shot.share ?? 1;
      const xs = ports.map((p) => p.x);
      const x0 = Math.min(...xs);
      const x1 = Math.max(...xs);
      const fromBow = shot.seed % 2 === 0;
      // A British ship's broadside ran along her side in a few seconds; an
      // allied ship's, rolling on the beam swell, more raggedly.
      const ripple = rippleSeconds(ship.british);
      for (const port of ports) {
        if (rng() > share) continue;
        const t = (port.x - x0) / Math.max(1, x1 - x0);
        const delay =
          ripple * (fromBow ? 1 - t : t) + (rng() - 0.5) * 0.7 + 0.35;
        guns.push({ port, delay: Math.max(0, delay) });
      }
    }
    if (guns.length === 0) continue;

    // The jets and the flashes.
    guns.forEach((g, n) => {
      if (lod === 2) return;
      if (lod === 1 && n % 2 === 1) return;
      const p = g.port;
      const [mx, mz] = toWorld(p.x, side * (p.z + 0.4));
      const minute = shot.minute + g.delay / 60;
      // The gun trained a little toward her target along the side.
      const toward =
        ((target.x - ship.x) * ahead[0] + (target.z - ship.z) * ahead[1]) /
        Math.max(1, Math.hypot(target.x - ship.x, target.z - ship.z));
      const dx = out[0] + ahead[0] * toward * 0.35 + (rng() - 0.5) * 0.12;
      const dz = out[1] + ahead[1] * toward * 0.35 + (rng() - 0.5) * 0.12;
      const dl = Math.hypot(dx, dz);
      const dir: [number, number] = [dx / dl, dz / dl];
      const reach = (lod === 0 ? 6 : 8) + rng() * 4;
      const us = lod === 0 ? [0.28, 0.62, 1] : [0.5, 1];
      for (const u of us) {
        push(
          mx,
          p.y,
          mz,
          minute,
          dir,
          reach * u,
          1.5 + rng() * 2,
          0.12,
          (0.9 + 1.7 * u) * (0.85 + rng() * 0.3) * (lod === 0 ? 1 : 1.4),
          0.1,
          35 + rng() * 45,
          [(rng() - 0.5) * 1.2, rng() * 0.8, (rng() - 0.5) * 1.2],
          0.32 + 0.1 * u,
          0.7 + 0.5 * u,
          25,
          SMOKE,
        );
      }
      // The flash: a tongue of flame out of the port, a quarter second.
      push(
        mx,
        p.y,
        mz,
        minute,
        dir,
        0,
        0,
        0.45,
        1.4 + rng() * 0.6,
        0,
        0.22 + rng() * 0.08,
        [0, 0, 0],
        1,
        1,
        1,
        FLASH,
      );
    });

    // The bank the guns' smoke merges into: rows of lobes along the fired
    // span, irregular in size and place, the low row rolling out over the
    // water, the upper rows rising toward the lower yards as a crown.
    const fx = guns.map((g) => g.port.x);
    const a = Math.min(...fx) - 1.5;
    const b = Math.max(...fx) + 1.5;
    const single = shot.kind === "gun";
    const step = single ? 2.2 : lod === 0 ? 2.4 : lod === 1 ? 4.4 : 6;
    const count = single
      ? 3
      : Math.max(3, Math.min(30, Math.ceil((b - a) / step) + 1));
    const meanY = guns.reduce((s, g) => s + g.port.y, 0) / guns.length;
    const big = single ? 0.8 : lod === 0 ? 0.52 : lod === 1 ? 1.05 : 1.35;
    // How a lobe goes on growing after its first minute (by the root of its age).
    const spread = single ? 0.16 : lod === 0 ? 0.15 : lod === 1 ? 0.27 : 0.36;
    const half = Math.max(...ports.map((p) => p.z)) * 0.95;
    for (let k = 0; k < count; k++) {
      const t = count === 1 ? 0.5 : k / (count - 1);
      const x =
        (single ? fx[0] + (k - 1) * step : a + (b - a) * t) +
        (rng() - 0.5) * step * 1.3;
      // When the ripple reaches this place along the side.
      let delay = 0;
      let best = Number.POSITIVE_INFINITY;
      for (const g of guns) {
        const d = Math.abs(g.port.x - x);
        if (d < best) {
          best = d;
          delay = g.delay;
        }
      }
      const [wx, wz] = toWorld(x, side * half);
      const minute = shot.minute + (delay + 0.6 + rng() * 0.8) / 60;
      // Unequal: mostly smaller lobes and now and then a big one.
      const swell = 0.55 + rng() * rng() * 1.3;
      const life = cloudLife * (0.88 + rng() * 0.24);
      // The low row: the gun decks' smoke rolling out over the water.
      push(
        wx,
        meanY,
        wz,
        minute,
        out,
        // A broadside's smoke shoots well out toward her target before it
        // stops and hangs, then the air brings it back over her hull.
        (single ? 3 : 8 + rng() * 14) * (0.6 + 0.4 * swell),
        (single ? 3.5 : 2.5) + rng() * 4,
        0.25,
        (4.4 + rng() * 2.4) * big * swell,
        spread,
        life,
        [(rng() - 0.5) * 3, -0.6 - rng() * 2.6, (rng() - 0.5) * 3],
        2.4,
        5 + rng() * 3,
        110 + rng() * 60,
        SMOKE,
      );
      // The crown: rising lobes over the low row.
      // A single gun's cloud rises clear of her rail as it hangs: from her
      // other side it is what is seen of her guns (history-notes, beat 5).
      const crown = single
        ? 1
        : lod === 0
          ? 1 + (rng() < 0.8 ? 1 : 0) + (rng() < 0.4 ? 1 : 0)
          : 2 + (rng() < 0.6 ? 1 : 0);
      for (let c = 0; c < crown; c++) {
        const lift = 1 + c;
        push(
          wx,
          meanY + 1.5 * lift,
          wz,
          minute + (0.4 + c * 0.5) / 60,
          out,
          (single ? 2 : 4 + rng() * 10) * (0.6 + 0.4 * swell),
          (single ? 9 : lod === 0 ? 5 + 3 * c : 6 + 5 * c) + rng() * 5,
          0.25,
          (3.6 + rng() * 2.2) * big * (1 - 0.12 * c),
          spread * 0.9,
          life * (0.92 + rng() * 0.16),
          [(rng() - 0.5) * 3, (1.2 + rng() * 1.2) * lift, (rng() - 0.5) * 3],
          3.2,
          7 + rng() * 4,
          single ? 45 + rng() * 30 : 150 + rng() * 80,
          SMOKE,
        );
      }
    }
  }

  lobes.sort((p, q) => p[3] - q[3]);
  const count = lobes.length;
  const data = new Float32Array(count * LOBE_FLOATS);
  const births = new Float32Array(count);
  lobes.forEach((l, i) => {
    data.set(l, i * LOBE_FLOATS);
    births[i] = l[3];
  });
  ROSTER_CACHE.clear();
  return { data, births, count, ref };
}

/** The shots fired by a minute (a count, for the lab's panel). */
export function shotsBy(
  minute: number,
  shots: readonly Shot[] = SHOTS,
): number {
  let lo = 0;
  let hi = shots.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (shots[mid].minute <= minute) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
