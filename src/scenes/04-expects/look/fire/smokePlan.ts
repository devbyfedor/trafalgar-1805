import { sheerY } from "@/components/ship/geometry/sheer";
import type { ShipSpec } from "@/components/ship/types";
import { shipLook } from "@/scenes/03-fleets/look/catalog";
import { HullModel } from "@/scenes/03-fleets/look/form";
import type { LookType } from "@/scenes/03-fleets/look/types";
import { type Steps, whole } from "../../slices";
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
 * The smoke's plan (A2 parts 2b and 2c): every mass of every gun's and
 * every broadside's smoke of the hour, laid out once, at construction, as
 * the numbers its whole life is drawn from (`Smoke.ts`). A mass is born at
 * its minute at its place in the world that rode with the Victory then;
 * from there its life is a function of its age alone (the jet out of the
 * port, its swelling, its lengthening along the air's way, its tearing at
 * the end) and of the air that carries it (`schedule.ts`, `carried`),
 * which the shader adds as one shift a frame.
 *
 * What a shot leaves (history-notes, "Smoke, fire and the sea at noon";
 * smoke-light S7 to S22; the owner's remarks 1 and 4 of part 2c, his
 * answers 1 and 2 and his remark on the smoke of part 2d):
 *
 * - a gun: a jet, a cone along the gun's line that is at its length (some
 *   seven to eleven metres) in half a second and is gone in a few; the
 *   flash at its root, a short tongue of flame a metre or two long, a
 *   quarter of a second; and the billow the jet leaves at its end, larger
 *   than the port within two or three seconds; a lone gun's rises over her
 *   side toward the lower yards, hangs, and only then settles and draws
 *   out downwind;
 * - a broadside: the guns' jets in a ripple along the side from one end,
 *   and the bank they merge into: a few large masses of sizes drawn at
 *   random along the side, which roll out from it and stand about the hull
 *   up to the lower yards or the gaffs, the upper masts and the flags clear
 *   above them, their feet lifted off the water by one to five metres,
 *   lengthening along the air's way, east, over the allied hulls and on,
 *   and coming down a little over the minutes. The bank of a line is the
 *   sum of its ships' banks: it builds by itself.
 *
 * The detail is chosen by the firing ship's distance from the Victory (the
 * frames' eyes stand within some 200 m of her): near, every gun's jet,
 * flash and billow; within 1400 m, every other gun's; beyond 500 m the
 * bank is fewer, larger masses, and beyond 1400 m two or three great ones
 * (the owner's answer 3 of part 2c). It is fixed per shot, so nothing
 * changes as the minute or the eye moves.
 *
 * The end's frame (the owner's answer 2 of part 2c): the smoke that will
 * lie about the Victory's bow and the gap astern of the Bucentaure at
 * 12.55 is kept low and thin, as in part 2c, so that her bow under the
 * Bucentaure's stern and the gap read (`lowAtTheEnd`); what will stand
 * beyond the gap, behind the Bucentaure and on along the line, is taller
 * and has fewer thin places (`wallAtTheEnd`).
 */

/** Floats a mass: eight vec4s (`Smoke.ts` reads them in this order). */
export const MASS_FLOATS = 32;

/** A mass's kind (the fourth float of its sixth vec4). */
export const MASS = 0;
export const FLASH = 1;
export const JET = 2;
/**
 * A billow of the first broadside (session 98): a mass in everything but
 * the fineness of its drawing. Hundreds of them stand one before another
 * over the whole frame at the beat's end, each small in it, so the shader
 * leaves out four of a mass's eight rows of heads for them (the small
 * heads on the large, the torn edge, the lumps of the underside and of
 * the tones): about a third of the smoke's cost there.
 */
export const BILLOW = 3;
/** A mass that hangs clear of the water: its underside lumpy. */
export const HIGH = 3;

/** The firing ship's distance from the Victory below which every gun's jet, flash and billow is drawn, m. */
const NEAR = 500;
/** Below this, every other gun's; beyond, the bank alone, m. */
const MID = 1400;

/**
 * A bank mass's size by a draw: most middling, a few small, one in four or
 * so large (part 2d: a fixed turn of sizes gave the far banks rows of the
 * same ridges).
 */
function sizeOf(r: number): number {
  return 0.45 + 1.35 * r ** 1.6;
}

/** A gun port of one side (starboard), ship space: x from the aft perpendicular, y up, z out. */
export interface Port {
  x: number;
  y: number;
  z: number;
  deck: number;
}

const PORTS = new Map<ShipSpec, Port[]>();

/** Her ports on the starboard side, aft to fore within each deck. */
export function portsOf(type: LookType): Port[] {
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

/** A mass, as the plan lays it (`Smoke.ts` has what each number does). */
interface Mass {
  /** Its birth: the world then (x east, y up, z south), the fleet minute. */
  x: number;
  y: number;
  z: number;
  minute: number;
  /** The way it is thrown, how far (m) and how far it rises (m). */
  dir: readonly [number, number];
  jet: number;
  rise: number;
  /** Half its length at birth and grown, m; its lengthening by the root of its age; its life, s. */
  len0: number;
  len: number;
  stretch: number;
  life: number;
  /** Half its height at birth and grown, m; its breadth by its height; its density's floor (0 pale, 1 dense). */
  h0: number;
  h: number;
  cross: number;
  floor: number;
  /** Where it settles from its birth, m. */
  off: readonly [number, number, number];
  /** The times of its throw, its swelling and its rise, s. */
  tJet: number;
  tGrow: number;
  tRise: number;
  kind: number;
  /** Its long axis (the air's way, or a gun's line), its lean downwind, its tail's tearing. */
  axis: readonly [number, number];
  lean: number;
  tail: number;
  /**
   * How far it settles after it has risen (m), and the middle of its
   * settling (s): her guns' billows rise over her side, hang, and only then
   * come down (the owner's answer 1 of part 2c). 0 for none.
   */
  settle?: number;
  tSettle?: number;
  /** Its share of thin places, 0 to 1 (drawn half seen through, `Smoke.ts`). */
  thin?: number;
}

/** The plan: the masses, sorted by their birth, and their births alone for a quick search. */
export interface SmokePlan {
  data: Float32Array;
  births: Float32Array;
  count: number;
  /** The place the Victory's track is measured from (her place at 12.25): the shader's shift is about it. */
  ref: [number, number];
}

const DRIFT = bearingDir(SMOKE_TOWARD);

/** The end's minute (12.55) and the box about her bow and the gap that the end's frame looks through, her own axes, m. */
const END = 75;
const END_BOX = { aft: -5, fore: 85, port: -95, starboard: 180, edge: 30 };

export function buildSmokePlan(): SmokePlan {
  return whole(buildSmokePlanSteps());
}

/** `buildSmokePlan` in steps (`../../slices.ts`): a shot's smoke a step. */
export function* buildSmokePlanSteps(): Steps<SmokePlan> {
  const rows: number[][] = [];
  const ref = victoryPlaceAt(45, [0, 0]);
  const place: [number, number] = [0, 0];

  // The shader's shift at the end's minute, and her own axes then.
  const endPlace = victoryPlaceAt(END, [0, 0]);
  const endRun = driftBetween(0, END);
  const endX = -(endPlace[0] - ref[0]) + DRIFT[0] * endRun;
  const endZ = endPlace[1] - ref[1] + DRIFT[2] * endRun;
  const endHead = victoryAt(END).heading;
  const endAhead = bearingDir(endHead);
  const endBeam = bearingDir(endHead + 90);
  /**
   * How far a mass that rests at (x, z) of the plan's own ground will
   * stand, at 12.55, inside the box about her bow and the gap: 0 outside
   * it, 1 well inside.
   */
  const lowAtTheEnd = (x: number, z: number): number => {
    const wx = x + endX;
    const wz = z + endZ;
    const fore = wx * endAhead[0] + wz * endAhead[2];
    const beam = wx * endBeam[0] + wz * endBeam[2];
    const out = Math.max(
      END_BOX.aft - fore,
      fore - END_BOX.fore,
      END_BOX.port - beam,
      beam - END_BOX.starboard,
      0,
    );
    const u = Math.min(1, out / END_BOX.edge);
    return 1 - u * u * (3 - 2 * u);
  };
  /**
   * How far a mass that rests at (x, z) of the plan's own ground stands, at
   * 12.55, beyond the gap: ahead of her bow past the box, behind the
   * Bucentaure and on along the line (the owner's answer 2 of part 2c: the
   * wall there denser and taller). 0 short of it, 1 well beyond.
   */
  const wallAtTheEnd = (x: number, z: number): number => {
    const wx = x + endX;
    const wz = z + endZ;
    const fore = wx * endAhead[0] + wz * endAhead[2];
    const u = Math.min(
      1,
      Math.max(0, (fore - END_BOX.fore - END_BOX.edge) / 50),
    );
    return u * u * (3 - 2 * u);
  };

  for (const shot of SHOTS) {
    yield "smoke: a shot's";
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
    const single = shot.kind === "gun";
    // The life of this shot's cloud, s: its masses live about as long as
    // one another, so the cloud thins as one and tears at its end.
    const cloudLife = single
      ? 200 + rng() * 130
      : range < NEAR
        ? 1200 + rng() * 600
        : 1800 + rng() * 1000;

    // Where the air has the shot's minute: the constant part of `carried`.
    victoryPlaceAt(shot.minute, place);
    const dFrom = driftBetween(0, shot.minute);
    const baseX = place[0] - ref[0] - DRIFT[0] * dFrom;
    const baseZ = -(place[1] - ref[1]) - DRIFT[2] * dFrom;

    /** The air's way, a little off it for each mass. */
    const windAxis = (): [number, number] => {
      const a = (rng() - 0.5) * 0.42;
      const c = Math.cos(a);
      const s = Math.sin(a);
      return [DRIFT[0] * c - DRIFT[2] * s, DRIFT[0] * s + DRIFT[2] * c];
    };

    const push = (m: Mass, box?: { h: number; offY: number }) => {
      let { h0, h, len, rise, y } = m;
      let offY = m.off[1];
      let thin = m.thin ?? 1;
      const bank = m.kind === MASS || m.kind === HIGH;
      if (bank && m.life > 120 && m.minute + m.life / 60 > END - 2) {
        const atX = m.x + baseX + m.dir[0] * m.jet + m.off[0];
        const atZ = m.z + baseZ + m.dir[1] * m.jet + m.off[2];
        // The end's frame: what will lie about her bow and the gap is kept
        // low and thin as in part 2c (about half of it left out, the rest
        // some three tenths of part 2c's height and on the water).
        const low = lowAtTheEnd(atX, atZ);
        if (low > 0) {
          if (rng() < (m.kind === HIGH ? 1 : 0.6) * low) return;
          const k = 0.28;
          const hb = box?.h ?? h;
          h += (hb * k - h) * low;
          h0 *= 1 - 0.72 * low;
          offY += ((box?.offY ?? offY) - offY) * low;
          len *= 1 - 0.2 * low;
          rise *= 1 - low;
          y = y + (Math.min(y, 2.5) - y) * low;
        }
        // Beyond the gap, behind the Bucentaure and on along the line: the
        // wall taller and denser.
        const wall = low > 0 ? 0 : wallAtTheEnd(atX, atZ);
        if (wall > 0) {
          const k = 1 + 0.3 * wall;
          offY += h * (k - 1);
          h *= k;
          len *= 1 + 0.15 * wall;
          thin *= 1 - 0.7 * wall;
        }
      }
      rows.push([
        m.x + baseX,
        y,
        m.z + baseZ,
        m.minute,
        m.dir[0],
        m.dir[1],
        m.jet,
        rise,
        m.len0,
        len,
        m.stretch,
        m.life,
        h0,
        h,
        m.cross,
        m.floor,
        m.off[0],
        offY,
        m.off[2],
        rng() * 6.283,
        m.tJet,
        m.tGrow,
        m.tRise,
        m.kind,
        m.axis[0],
        m.axis[1],
        m.lean,
        m.tail,
        m.settle ?? 0,
        m.tSettle ?? 1e4,
        thin,
        rng(),
      ]);
    };

    const ports = portsOf(ship.type);
    // The guns that fire, and when (seconds after the shot's minute).
    const guns: { port: Port; delay: number }[] = [];
    if (single) {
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

    // Each gun: its jet, its flash, and the billow the jet leaves.
    guns.forEach((g, n) => {
      if (lod === 2 && !single) return;
      if (lod === 1 && !single && n % 2 === 1) return;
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
      const far = lod === 0 ? 1 : 1.5;
      const reach = (9 + rng() * 5) * far;
      // The jet: a cone from the muzzle, at its length in half a second,
      // thinning and torn within a few.
      if (lod < 2) {
        const tJet = 0.15 + rng() * 0.06;
        push({
          x: mx,
          y: p.y,
          z: mz,
          minute,
          dir,
          jet: reach / 2,
          rise: 0.3,
          len0: 0.25,
          len: reach / 2,
          stretch: 0,
          life: 4.5 + rng() * 3.5,
          h0: 0.2,
          h: (1.3 + rng() * 0.5) * far,
          cross: 0.28,
          floor: 1,
          off: [0, 0, 0],
          tJet,
          tGrow: tJet,
          tRise: 6,
          kind: JET,
          axis: dir,
          lean: 0,
          tail: 0,
        });
        // The flash: a tongue of flame out of the port, a quarter second.
        push({
          x: mx,
          y: p.y,
          z: mz,
          minute,
          dir,
          jet: 0,
          rise: 0,
          len0: 0.45,
          len: 1.4 + rng() * 0.6,
          stretch: 0,
          life: 0.22 + rng() * 0.08,
          h0: 0,
          h: 0,
          cross: 1,
          floor: 0,
          off: [0, 0, 0],
          tJet: 1,
          tGrow: 1,
          tRise: 1,
          kind: FLASH,
          axis: dir,
          lean: 0,
          tail: 0,
        });
      }
      // The billow at the jet's end: larger than the port in two or three
      // seconds. A lone gun's rises over her side, past the hammock
      // nettings, toward the lower yards, and only then settles and draws
      // out downwind (the owner's answer 1 of part 2c: from our side her
      // larboard guns' smoke is seen over her deck); a broadside's goes into
      // the bank. A far lone gun's is larger, to be seen at all.
      const billows = single ? 2 : lod === 0 && n % 3 === 0 ? 1 : 0;
      for (let k = 0; k < billows; k++) {
        const big =
          (single ? (lod === 0 ? 1 : 1.7) : 0.7 + 1.1 * rng() * rng()) *
          far *
          (1 - 0.3 * k) *
          (0.75 + 0.5 * rng());
        const h = single
          ? (3.6 + rng() * 1.8) * big
          : (1.9 + rng() * 0.8) * big * (0.8 + 0.12 * p.y);
        // Where its middle stands once it has risen: a lone gun's some 13
        // to 18 m up (her lower yards stand some 20 m over the water), the
        // second billow lower; a broadside's a little over its port.
        const up = single
          ? 14 + rng() * 5 - 4 * k
          : p.y + h * (0.5 + 0.6 * rng());
        const rise = Math.max(0, up - p.y);
        // And where it comes down to, lifted off the water by a few metres.
        const rest = h + 1.2 + rng() * 2.5;
        push({
          x: mx,
          y: p.y,
          z: mz,
          minute: minute + (0.12 + 0.5 * k) / 60,
          dir,
          jet: reach * (0.9 - 0.3 * k) * (0.85 + rng() * 0.2),
          rise,
          len0: 0.3,
          len: h * (1.3 + rng() * 0.9),
          stretch: single ? 0.45 : 0.14,
          life: single ? cloudLife * (0.9 + rng() * 0.2) : 45 + rng() * 45,
          h0: 0.3,
          h,
          cross: 0.8,
          floor: 0.3,
          off: [(rng() - 0.5) * 1.2, (rng() - 0.3) * 0.8, (rng() - 0.5) * 1.2],
          tJet: 0.45 + 0.25 * k,
          tGrow: 1.5 + rng() * 0.8 + 0.8 * k,
          tRise: single ? 3.5 + rng() * 2.5 : 6 + rng() * 4,
          kind: MASS,
          axis: windAxis(),
          lean: 0.08 + rng() * 0.15,
          tail: 0.05 + rng() * 0.2,
          settle: single ? Math.max(0, up - rest) : 0,
          // (Its settling's middle, s: it starts some half a minute on.)
          tSettle: 70 + rng() * 50,
        });
      }
    });
    if (single) continue;

    // The bank the guns' smoke merges into: a few unequal masses along the
    // fired span that roll out over the water and stand up to the lower
    // yards. Beyond 500 m fewer and larger; beyond 1400 m two or three great
    // ones.
    const fx = guns.map((g) => g.port.x);
    const a = Math.min(...fx) - 1.5;
    const b = Math.max(...fx) + 1.5;
    const span = b - a;
    const count =
      lod === 0
        ? Math.max(4, Math.min(8, Math.round(span / 8)))
        : lod === 1
          ? Math.max(3, Math.min(5, Math.round(span / 12)))
          : span > 30
            ? 3
            : 2;
    const meanY = guns.reduce((s, g) => s + g.port.y, 0) / guns.length;
    const half = Math.max(...ports.map((p) => p.z)) * 0.95;
    // One of a bank's masses at least is a large one.
    const largest = Math.floor(rng() * count);
    const scale = lod === 0 ? 1 : lod === 1 ? 2.4 : 3.8;
    const stretch = lod === 0 ? 0.2 : lod === 1 ? 0.3 : 0.45;
    for (let k = 0; k < count; k++) {
      const t = count === 1 ? 0.5 : k / (count - 1);
      const x = a + span * t + ((rng() - 0.5) * span) / count;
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
      const f = Math.max(sizeOf(rng()), k === largest ? 1.35 : 0);
      const life = cloudLife * (0.85 + rng() * 0.3);
      // A broadside's smoke shoots well out toward her target before it
      // stops and hangs, then the air brings it back over her hull.
      const thrown = (8 + rng() * 14) * (0.6 + 0.4 * f);
      // It stands about the hull up to the lower yards or the gaffs, the
      // upper masts and the flags clear above it (history-notes, "Smoke,
      // fire and the sea at noon"; the owner's remark of part 2c: it stood
      // as a strip at the water), its foot lifted off the water by one to five
      // metres, ragged, the water and the hulls seen in its breaks.
      const h =
        (lod === 0 ? 5.5 + 3 * rng() : 6.5 + 3.5 * rng()) *
        f ** 0.45 *
        scale ** 0.55;
      const lift = 1.2 + rng() * 4.3;
      // Part 2c's height, for the end's gap, which stays as it was.
      const hBox = 4.5 * f ** 0.6 * scale ** 0.75;
      push(
        {
          x: wx,
          y: meanY,
          z: wz,
          minute,
          dir: out,
          jet: thrown,
          rise: 0,
          len0: 0.4,
          len: (6 + 4 * rng()) * f * scale ** 0.8,
          stretch,
          life,
          h0: 0.3,
          h,
          cross: 0.5,
          floor: Math.max(0.1, 0.4 - 0.014 * thrown),
          // It rolls out and up as it grows.
          off: [(rng() - 0.5) * 3, h + lift - meanY, (rng() - 0.5) * 3],
          tJet: 2.4,
          tGrow: 5 + rng() * 3,
          tRise: 100,
          kind: MASS,
          axis: windAxis(),
          lean: 0.08 + rng() * 0.2,
          tail: 0.35 + rng() * 0.55,
          // Over the minutes it comes down a little as it draws out east.
          settle: h * (0.12 + 0.12 * rng()),
          tSettle: 300 + rng() * 200,
        },
        { h: hBox, offY: hBox - meanY },
      );
    }
  }

  yield "smoke: the last shot's";
  rows.sort((p, q) => p[3] - q[3]);
  yield "smoke: the rows in order";
  const count = rows.length;
  const data = new Float32Array(count * MASS_FLOATS);
  const births = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const l = rows[i];
    data.set(l, i * MASS_FLOATS);
    births[i] = l[3];
    if (i % 1024 === 1023) yield "smoke: the rows packed";
  }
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
