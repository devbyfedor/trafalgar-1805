import { shipLook } from "@/scenes/03-fleets/look/catalog";
import type { V3 } from "@/scenes/03-fleets/look/math";
import { LAST_MINUTE, shipAt, victoryAt } from "../chrono";
import { buildSmokePlan, type Port, portsOf } from "../fire/smokePlan";
import { bearingDir, bearingOf } from "../space";
import { VICTORY_TYPE } from "../victory";
import { type Chip, type Opening, SampleChips } from "./Chips";
import {
  bankMass,
  castAt,
  gunMasses,
  rngOf,
  type SampleMass,
  shipPoint,
  withMasses,
} from "./kit";
import type {
  SampleAccess,
  SampleLayer,
  SamplePlace,
  SampleView,
  StageSample,
} from "./types";

/**
 * Beat 7, the first broadside, the lab's samples (session 97; the owner's
 * decision of 6 December 2026; history-notes, "Beat 7: the first
 * broadside", rulings 7.1 to 7.10). From 12.55, her bow under the
 * Bucentaure's stern, to about 12.57.30, everything in smoke:
 *
 * - the Victory goes on at her last way, 1.4 knots, and passes close under
 *   the Bucentaure's stern (7.1: her side some 5 to 10 m from the
 *   taffrail);
 * - the larboard 68-pounder carronade on her forecastle fires first, into
 *   the cabin windows (7.2), trained forward before her long guns bear;
 * - her larboard guns fire one after another from forward aft, each as it
 *   comes abreast of the stern (7.3: about fifty guns, "scarcely two
 *   minutes"); here each gun's second is worked from where it stands
 *   along her side and her way;
 * - the stern's woodwork is broken in, shot by shot (7.4; a
 *   reconstruction: windows and their frames, the galleries, the
 *   taffrail), its pieces thrown out into the gap;
 * - the guns' smoke stands in the gap and covers both ships (7.9); from
 *   about 12.56 the Redoutable, close on her starboard bow, fires on her
 *   (7.7); by 12.57.30 the eye is in the smoke.
 *
 * The samples' liberties, kept to the samples (docs/decisions.md, session
 * 97, "The samples of the broadside"): the chronology's table ends at
 * 12.55, so the places after it are carried on here: the Victory along
 * 086° at her last speed with her head still 095° (she skids outward of
 * her swing), which brings her side to some 9 m from the taffrail; the
 * others lie where 12.55 has them, but the Redoutable, whom the table's
 * 12.55 lays across the Victory's stem, stands here 14 m farther east and
 * 40 m farther south, clear of her way and close on her starboard bow.
 * The order among her decks, each gun's second within its eighteen, where
 * each shot strikes the stern, and how the stern breaks are liberties.
 *
 * Three eyes, each outside her, low by the water, held still: A, ahead of
 * her to leeward, looking back west along the gap; B, astern of her to
 * windward through a long lens, looking east along her larboard side; C,
 * off her starboard bow, looking north-west at the stern's face.
 */

/** 12.55, minutes after 11.40: the pass begins. */
const T0 = LAST_MINUTE;
/** Her course made good through the pass, her speed (m/s, 1.4 knots), and the last frame's minute (12.57.30). */
const COURSE = 86;
const SPEED = 0.72;
export const BROADSIDE_END = T0 + 2.5;
/** The Redoutable's place in the samples, from the table's 12.55: east and north, m. */
const REDOUTABLE_SHIFT = { east: 14, north: -40 };

const BUCENTAURE = "bucentaure";
const REDOUTABLE = "redoutable";

/** The Victory's middle through the pass. */
function victoryPlace(minute: number): SamplePlace {
  const t = Math.max(0, (minute - T0) * 60);
  const d = bearingDir(COURSE);
  return {
    x: d[0] * SPEED * t,
    z: d[2] * SPEED * t,
    heading: victoryAt(T0).heading,
  };
}

function redoutablePlace(): SamplePlace | null {
  const at = shipAt(REDOUTABLE, T0);
  if (!at) return null;
  return {
    x: at.x + REDOUTABLE_SHIFT.east,
    z: at.z - REDOUTABLE_SHIFT.north,
    heading: at.heading,
  };
}

function place(id: string, minute: number): SamplePlace | null {
  if (minute < T0 - 1e-6) return null;
  if (id === "victory") return victoryPlace(minute);
  if (id === REDOUTABLE) return redoutablePlace();
  return null;
}

/** A gun of her larboard side: its port, the second it fires after 12.55, where its shot strikes the stern (the Bucentaure's own space: z across her, y up). */
interface Gun {
  port: Port;
  seconds: number;
  across: number;
  height: number;
  carronade: boolean;
}

/** The stern's half breadth the guns are laid on, m. */
const HALF_STERN = 5.4;

/** Her larboard guns' seconds, each as it comes abreast of the Bucentaure's stern. */
function guns(): { guns: Gun[]; stern: [number, number]; across: V3 } | null {
  const b = shipAt(BUCENTAURE, T0);
  const look = shipLook(BUCENTAURE);
  if (!b || !look) return null;
  const bPlace = { x: b.x, z: b.z, heading: b.heading };
  // Her aft perpendicular on the water, and her starboard hand: the way
  // the Victory crosses her stern.
  const stern = shipPoint(bPlace, look.type.spec.hull.waterlineLength, 0, 0);
  const across = bearingDir(b.heading + 90);
  const way = bearingDir(COURSE);
  const rate = SPEED * (way[0] * across[0] + way[2] * across[2]);
  const L = VICTORY_TYPE.spec.hull.waterlineLength;
  const start = victoryPlace(T0);
  const rng = rngOf(1805);
  const decks = VICTORY_TYPE.spec.gunDecks;
  const forecastle = decks.findIndex((d) => d.id === "forecastle");
  const ports = portsOf(VICTORY_TYPE);
  const foremost = ports
    .filter((p) => p.deck === forecastle)
    .reduce<Port | null>((a, p) => (!a || p.x > a.x ? p : a), null);
  const out: Gun[] = [];
  for (const port of ports) {
    const [gx, gz] = shipPoint(start, L, port.x, -(port.z + 0.4));
    const a0 = (gx - stern[0]) * across[0] + (gz - stern[1]) * across[2];
    const carronade = port === foremost;
    // The carronade is trained forward and fires before a long gun bears;
    // a long gun fires somewhere in the eighteen seconds it bears.
    const aim = carronade
      ? -HALF_STERN - 6
      : -HALF_STERN * 0.8 + rng() * HALF_STERN * 1.5;
    out.push({
      port,
      seconds: (aim - a0) / rate,
      across: carronade ? -1.2 : aim + (rng() - 0.5) * 1.2,
      height: carronade
        ? 7.6
        : Math.min(10.4, Math.max(2.2, port.y + (rng() - 0.45) * 1.5)),
      carronade,
    });
  }
  out.sort((p, q) => p.seconds - q.seconds);
  return { guns: out, stern, across };
}

const clock = (seconds: number): string => {
  const s = Math.round(seconds);
  return `12.${55 + Math.floor(s / 60)}.${String(s % 60).padStart(2, "0")}`;
};

/** The smoke of the pass: her guns', the bank in the gap, the Redoutable's fire, and what rolls over the eye at the end. */
function smokeMasses(eye: V3, look: number): SampleMass[] {
  const plan = guns();
  if (!plan) return [];
  const rng = rngOf(55);
  const L = VICTORY_TYPE.spec.hull.waterlineLength;
  const masses: SampleMass[] = [];
  plan.guns.forEach((g, n) => {
    const minute = T0 + g.seconds / 60;
    const at = shipPoint(victoryPlace(minute), L, g.port.x, -(g.port.z + 0.4));
    // Toward where its shot strikes.
    const tx = plan.stern[0] + plan.across[0] * g.across - at[0];
    const tz = plan.stern[1] + plan.across[2] * g.across - at[1];
    const tl = Math.hypot(tx, tz) || 1;
    const dir: [number, number] = [tx / tl, tz / tl];
    const origin: [number, number, number] = [at[0], g.port.y, at[1]];
    masses.push(...gunMasses(origin, dir, minute, rng, g.carronade ? 2.6 : 1));
    // The bank the guns' smoke merges into, between the two ships.
    if (n % 3 === 0 || g.carronade)
      masses.push(
        // (It swells over half a minute: the guns fire into a gap that
        // fills, not into a wall.)
        bankMass(origin, dir, minute + 0.01, rng, 0.9 + 0.7 * rng(), 1400, 16),
      );
  });
  // The Redoutable's larboard guns at the Victory as she passes (7.7): her
  // forward guns, one by one, from about 12.56.
  const red = redoutablePlace();
  const redLook = shipLook(REDOUTABLE);
  if (red && redLook) {
    const Lr = redLook.type.spec.hull.waterlineLength;
    const ports = portsOf(redLook.type).filter((p) => p.x > Lr * 0.4);
    const out = bearingDir(red.heading - 90);
    const ahead = bearingDir(red.heading);
    ports.forEach((p, n) => {
      const minute = T0 + (62 + n * 2.6 + rng() * 2.2) / 60;
      const at = shipPoint(red, Lr, p.x, -(p.z + 0.4));
      const dx = out[0] + ahead[0] * 0.45;
      const dz = out[2] + ahead[2] * 0.45;
      const dl = Math.hypot(dx, dz);
      const dir: [number, number] = [dx / dl, dz / dl];
      const origin: [number, number, number] = [at[0], p.y, at[1]];
      masses.push(...gunMasses(origin, dir, minute, rng));
      if (n % 4 === 0)
        masses.push(bankMass(origin, dir, minute + 0.01, rng, 1, 1400, 10));
    });
  }
  // The end: the smoke rolls over the eye. Over the last three quarters
  // of a minute a wall of it builds before the eye, row behind row, each
  // mass swelling in a few seconds, until nothing else is seen.
  const fwd = bearingDir(look);
  const right = bearingDir(look + 90);
  const ROWS: readonly (readonly [
    ahead: number,
    count: number,
    span: number,
    half: number,
    from: number,
  ])[] = [
    [52, 6, 60, 12, 96],
    [40, 5, 46, 10.5, 110],
    [30, 5, 36, 9, 122],
    [22, 4, 26, 8, 133],
  ];
  for (const [a, count, span, half, from] of ROWS) {
    for (let i = 0; i < count; i++) {
      const side = (i / (count - 1) - 0.5) * span + (rng() - 0.5) * 5;
      const x = eye[0] + fwd[0] * a + right[0] * side;
      const z = eye[2] + fwd[2] * a + right[2] * side;
      const h = half * (0.85 + 0.3 * rng());
      const m = bankMass(
        [x, 3, z],
        [-fwd[0], -fwd[2]],
        T0 + (from + rng() * 9) / 60,
        rng,
        1.6,
        1400,
        3.5,
      );
      masses.push({
        ...m,
        jet: 2 + 3 * rng(),
        len: (0.75 + 0.35 * rng()) * (span / count) * 1.5,
        h,
        // Its foot on the water, its head over the lower yards.
        off: [(rng() - 0.5) * 2, h - 2.2 + rng(), (rng() - 0.5) * 2],
        floor: 0.55,
        thin: 0,
        settle: 0,
      });
    }
  }
  return masses;
}

const WOOD: readonly V3[] = [
  [0.8, 0.68, 0.47],
  [0.86, 0.75, 0.55],
  [0.74, 0.6, 0.34],
  [0.74, 0.6, 0.34],
  [0.14, 0.12, 0.1],
  [0.2, 0.17, 0.14],
  [0.66, 0.72, 0.75],
];

/** The stern's breaking: an opening where each shot strikes and the pieces it throws out into the gap. */
function sternWreck(access: SampleAccess): SampleLayer[] {
  const plan = guns();
  const ship = access.ships.get(BUCENTAURE);
  if (!plan || !ship) return [];
  const rng = rngOf(21101805);
  const openings: Opening[] = [];
  const chips: Chip[] = [];
  const strike = (
    minute: number,
    across: number,
    height: number,
    size: number,
    pieces: number,
  ) => {
    const hit = castAt(ship, [-16, height, across], [1, 0, 0], 26);
    // The stern alone: a ray that passes it and finds her side forward is no strike.
    if (!hit || hit.point[0] > 5) return;
    openings.push({
      minute,
      at: hit.point,
      normal: hit.normal,
      half: [size * (0.8 + 0.5 * rng()), size * (0.7 + 0.45 * rng())],
      seed: rng(),
    });
    for (let k = 0; k < pieces; k++) {
      const long = rng() < 0.6;
      chips.push({
        minute: minute + (rng() * 0.1) / 60,
        at: [
          hit.point[0] - 0.2,
          hit.point[1] + (rng() - 0.5) * size,
          hit.point[2] + (rng() - 0.5) * size,
        ],
        // Out of the stern, aft into the gap, and to either hand.
        throw: [-(1.5 + rng() * 8), -1 + rng() * 7, (rng() - 0.5) * 9],
        life: 1.6 + rng() * 1.4,
        half: long
          ? [0.3 + rng() * 0.6, 0.04 + rng() * 0.05]
          : [0.18 + rng() * 0.3, 0.09 + rng() * 0.12],
        spin: (rng() < 0.5 ? -1 : 1) * (3 + rng() * 12),
        seed: rng(),
        tone: WOOD[Math.floor(rng() * WOOD.length)],
      });
    }
  };
  let first = Number.POSITIVE_INFINITY;
  let last = 0;
  for (const g of plan.guns) {
    // A ball's flight across the gap: a twentieth of a second.
    const minute = T0 + (g.seconds + 0.05) / 60;
    first = Math.min(first, g.seconds);
    last = Math.max(last, g.seconds);
    if (g.carronade) {
      // The round shot through the cabin windows, and the keg of musket
      // balls about it.
      strike(minute, g.across, g.height, 0.85, 22);
      for (let k = 0; k < 7; k++)
        strike(
          minute + 0.0005,
          g.across + (rng() - 0.5) * 6.5,
          g.height + (rng() - 0.5) * 2.6,
          0.24,
          3,
        );
      continue;
    }
    // Double-shotted, some treble: a window and its frame go in whole.
    strike(minute, g.across, g.height, g.height > 4.6 ? 0.72 : 0.5, 13);
  }
  return [
    new SampleChips(
      access,
      BUCENTAURE,
      `the stern's wreck (${plan.guns.length} guns, ${clock(first)} to ${clock(last)})`,
      chips,
      openings,
    ),
  ];
}

/** An eye of the samples: where it stands (east and north of her 12.55 middle, m; its height), what it looks at, its frame. */
interface Eye {
  east: number;
  north: number;
  height: number;
  /** The place it looks toward, east and north. */
  at: readonly [number, number];
  vfov: number;
  horizon: number;
}

function broadside(id: string, label: string, e: Eye): StageSample {
  const eye: V3 = [e.east, e.height, -e.north];
  const look = bearingOf(eye, [e.at[0], 0, -e.at[1]]);
  const view: SampleView = { eye, look, vfov: e.vfov, horizon: e.horizon };
  return {
    id,
    label,
    place,
    view: (minute) => (minute < T0 - 1e-6 ? null : view),
    smoke: () => withMasses(buildSmokePlan(), smokeMasses(eye, look), 97),
    layers: sternWreck,
  };
}

/** A: ahead of her to leeward, looking back west along the gap between the two ships. */
export const BROADSIDE_AHEAD = broadside(
  "b7-ahead",
  "the first broadside, from ahead of her to leeward",
  { east: 150, north: 22, height: 3, at: [58, 14], vfov: 30, horizon: 0.74 },
);

/** B: astern of her to windward, a long lens east along her larboard side. */
export const BROADSIDE_ASTERN = broadside(
  "b7-astern",
  "the first broadside, from astern of her to windward, a long lens",
  { east: -80, north: 23, height: 3, at: [58, 17], vfov: 17, horizon: 0.8 },
);

/** C: off her starboard bow, looking north-west at the stern's face, the Redoutable's head at the frame's left. */
export const BROADSIDE_BOW = broadside(
  "b7-bow",
  "the first broadside, from off her starboard bow",
  { east: 108, north: -24, height: 2.6, at: [60, 12], vfov: 36, horizon: 0.76 },
);
