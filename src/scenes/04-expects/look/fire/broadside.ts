import { shipLook } from "@/scenes/03-fleets/look/catalog";
import type { V3 } from "@/scenes/03-fleets/look/math";
import type { Steps } from "../../slices";
import { END_MINUTE, LAST_MINUTE, PASS, shipAt, victoryAt } from "../chrono";
import { bearingDir, bearingOf } from "../space";
import { VICTORY_TYPE } from "../victory";
import { type Chip, type Opening, ShipChips } from "./Chips";
import {
  castAtSteps,
  gunMasses,
  type Place,
  type PlanMass,
  rngOf,
  shipPoint,
  windAxis,
} from "./kit";
import { BILLOW, JET, MASS, type Port, portsOf } from "./smokePlan";
import type { FireAccess, ShipLayer } from "./types";

/**
 * Beat 7, the first broadside (the owner's decision of 6 December 2026;
 * history-notes, "Beat 7: the first broadside", rulings 7.1 to 7.10;
 * session 97's samples, built into the scene in session 98 with his
 * corrections: docs/decisions.md, "Scene 4: beat 4 under fire and beat 7,
 * the first broadside, built into the scene"). From 12.55, her bow under
 * the Bucentaure's stern, to 12.57.30, the smoke over both ships:
 *
 * - the Victory goes on at her last way, 1.4 knots, and passes close under
 *   the Bucentaure's stern (7.1; `../chrono.ts`, `PASS`);
 * - the larboard 68-pounder carronade on her forecastle fires first, into
 *   the cabin windows (7.2), trained forward before her long guns bear;
 * - her larboard guns fire one after another from forward aft, each as it
 *   comes abreast of the stern (7.3: about fifty guns, "scarcely two
 *   minutes"); each gun's second is worked from where it stands along her
 *   side and her way;
 * - the stern's woodwork is broken in, shot by shot (7.4; a
 *   reconstruction): the carronade's round shot and its keg of musket
 *   balls break out the upper tier of the cabin windows across the stern
 *   (frames, glass, lengths of the gallery, splinters); then the guns, a
 *   window or a plank at each;
 * - the guns' smoke gathers in the gap between the two ships, billow on
 *   billow, and swells out of it until it closes over both (7.9); from
 *   about 12.56 the Redoutable, close on her starboard bow, fires on her
 *   (7.7).
 *
 * The smoke (the owner's correction 1 of session 98: session 97's bank
 * stood as transparent arcs and huge grey sheets before the eye): no mass
 * of the pass is a large one and none is seen through. Each gun leaves a
 * few lasting billows a few metres high, dense, white to grey, which
 * stand where they were thrown and rise to their own heights, so the gap
 * fills as a heap of them; from the heap more of the same roll out toward
 * the lee, where the eye stands, each born small and swelling, the
 * nearest never nearer the eye's last place than `ROLL_NEAR`, until they
 * close the frame at the beat's end.
 *
 * Every place here is the world's that rides with the Victory (her middle
 * at the origin) at the minute of the thing placed; the plan's ground
 * takes her run and the air's drift out (`kit.ts`, `withMassesSteps`).
 *
 * Liberties: the order among her decks, each gun's second within the
 * eighteen it bears, where each shot strikes the stern, how the stern
 * breaks, and how the smoke swells out to the eye.
 */

/** 12.55, minutes after 11.40: the pass begins. */
const T0 = LAST_MINUTE;

const BUCENTAURE = "bucentaure";
const REDOUTABLE = "redoutable";

/** The Victory through the pass: the world's origin, her head 095°. */
const HER: Place = { x: 0, z: 0, heading: victoryAt(T0).heading };
const WAY = bearingDir(PASS.course);

/** A point of the water as 12.55 has it (x east, z south of her middle then), in the world that rides with her at a minute. */
function atMinute(x: number, z: number, minute: number): [number, number] {
  const run = PASS.speed * 60 * Math.max(0, minute - T0);
  return [x - WAY[0] * run, z - WAY[2] * run];
}

/**
 * The eye of beat 7 (session 97's eye C, the owner's choice): where it
 * stands on the water of 12.55 (east and north of her middle then, m),
 * what it looks at there, and the seconds after 12.55. It stands off her
 * starboard bow at the stern's face until the carronade has fired and the
 * upper tier of the cabin windows has flown apart (its second key: it has
 * hardly moved), then
 * glides across her bows, well ahead of them, to leeward, where it looks
 * back into the gap between the two ships; from there it draws slowly
 * off to leeward as she comes on, so her bow never stands close before it.
 * `camera.ts` lays the scene's camera through these.
 */
export const PASS_EYE = {
  height: 3,
  vfov: 34,
  // (0.755 as the samples had it stood her hull's foot, and the
  // Bucentaure's, in the card's date line and the caption's first line at
  // 1280x720 and 1920x1080: the text check of session 98. With the horizon
  // here her waterline stands above the card.)
  horizon: 0.665,
  /** On its way from the end frame to her bow: round the Redoutable, to the east of her. */
  round: [138, -106],
  keys: [
    { seconds: 26, east: 112, north: -24, at: [60, 12] },
    { seconds: 42.5, east: 117, north: -19, at: [60, 12] },
    // (Near its last place already: the bank is laid on the last frame.)
    { seconds: 92, east: 156, north: 70, at: [58, 12] },
    { seconds: 150, east: 160, north: 74, at: [62, 12] },
  ],
} as const;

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

interface Pass {
  guns: Gun[];
  /** The Bucentaure's aft perpendicular on the water of 12.55, and her starboard hand. */
  stern: [number, number];
  across: V3;
}

let PASS_PLAN: Pass | null | undefined;

/** Her larboard guns' seconds, each as it comes abreast of the Bucentaure's stern. */
function pass(): Pass | null {
  if (PASS_PLAN !== undefined) return PASS_PLAN;
  PASS_PLAN = null;
  const b = shipAt(BUCENTAURE, T0);
  const look = shipLook(BUCENTAURE);
  if (!b || !look) return null;
  const bPlace = { x: b.x, z: b.z, heading: b.heading };
  const stern = shipPoint(bPlace, look.type.spec.hull.waterlineLength, 0, 0);
  const across = bearingDir(b.heading + 90);
  const rate = PASS.speed * (WAY[0] * across[0] + WAY[2] * across[2]);
  const L = VICTORY_TYPE.spec.hull.waterlineLength;
  const rng = rngOf(1805);
  const decks = VICTORY_TYPE.spec.gunDecks;
  const forecastle = decks.findIndex((d) => d.id === "forecastle");
  const ports = portsOf(VICTORY_TYPE);
  const foremost = ports
    .filter((p) => p.deck === forecastle)
    .reduce<Port | null>((a, p) => (!a || p.x > a.x ? p : a), null);
  const out: Gun[] = [];
  for (const port of ports) {
    const [gx, gz] = shipPoint(HER, L, port.x, -(port.z + 0.4));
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
  PASS_PLAN = { guns: out, stern, across };
  return PASS_PLAN;
}

/** The seconds after 12.55 her larboard guns fire, in their order (the carronade first). */
export function broadsideSeconds(): number[] {
  return pass()?.guns.map((g) => g.seconds) ?? [];
}

const clock = (seconds: number): string => {
  const s = Math.round(seconds);
  return `12.${55 + Math.floor(s / 60)}.${String(s % 60).padStart(2, "0")}`;
};

/**
 * The minute (after 11.40) from which the bank at the scene's end has
 * wholly covered each ship ("victory", a near ship's id, "far" for the far
 * drawings) at every size of window, so the stage leaves her out of the
 * frame itself (`stage.ts`, `covered`; session 99, the owner's order of 7
 * December 2026). Found by frames at the four sizes, by 0.05 screens from
 * 22.8 to 24 (`.claude/s99/covers.mjs`): each minute is one step (0.05
 * screens) after the first from which the frame with her and the frame
 * without her are the same to the pixel to the scene's end. The far
 * drawings and the Téméraire are covered from screen 23.35, the Redoutable
 * from 23.65, the Bucentaure from 23.70, the Santísima Trinidad (seen at
 * 3440x1440 alone) from 23.80; the Héros is not seen from 22.8. The
 * Victory: from 23.70 her frame differs only by faint traces of the shot
 * holes' rims in her sails within the bank, 13 levels of 255 at most on
 * some 650 to 950 pixels of a frame (her sails' holes drawn through the
 * smoke's depth): so of her the stage leaves out all but her sails, and
 * the frame is the same to the pixel.
 */
export const BANK_COVERS: Readonly<Record<string, number>> = {
  far: T0 + 120 / 60,
  temeraire: T0 + 120 / 60,
  heros: T0 + 120 / 60,
  redoutable: T0 + 135.5 / 60,
  bucentaure: T0 + 139 / 60,
  victory: T0 + 139 / 60,
  "santisima-trinidad": T0 + 145 / 60,
};

/** The nearest a billow that rolls out of the gap comes to the eye's last place, m, and the farthest of them. */
const ROLL_NEAR = 38;
// (No farther: her fore yard's lee studding sail boom reaches to some 54 m
// of that place at the beat's end, and the bank stands before it. Session
// 99: 46, not 50: with the bank's back at 46 to 50 m her sails stood
// between its billows, seen at their edges, and the frame was not closed.)
const ROLL_FAR = 46;

/**
 * A lasting billow of the pass: a few metres high, dense, never seen
 * through; thrown `thrown` m along `dir` from `at`, it comes to rest
 * `off` from there and stands `up` m over the water.
 */
function billow(
  at: readonly [number, number, number],
  dir: readonly [number, number],
  minute: number,
  rng: () => number,
  o: {
    half: number;
    thrown: number;
    up: number;
    off: readonly [number, number];
    swell: number;
  },
): PlanMass {
  const h = o.half;
  return {
    x: at[0],
    y: at[1],
    z: at[2],
    minute,
    dir,
    jet: o.thrown,
    rise: 0,
    len0: 0.3,
    len: h * (1.15 + 0.75 * rng()),
    stretch: 0.08 + 0.1 * rng(),
    life: 900,
    h0: 0.3,
    h,
    cross: 0.85,
    floor: 0.5 + 0.3 * rng(),
    off: [o.off[0], o.up - at[1], o.off[1]],
    tJet: 0.5 + 0.5 * rng(),
    tGrow: o.swell * (0.8 + 0.5 * rng()),
    tRise: 100,
    kind: BILLOW,
    axis: windAxis(rng()),
    lean: 0.05 + 0.12 * rng(),
    tail: 0.04 + 0.14 * rng(),
    thin: 0,
  };
}

/**
 * The carronade's blast as billows (session 99, the owner's remark of 7
 * December 2026: its jet, a gun's cone along its line, seen from its side
 * off her bow stood as a flat white strip, like a board; it is to be
 * billows, as her guns' smoke is). A train of small dense billows thrown
 * out along the gun's line to `reach` m, each at its place in a few tenths
 * of a second, the farther the later and the larger (some three quarters of
 * a metre in half height at the muzzle, about two at the train's end), born
 * at two fifths of that, apart about the line by a fifth of their distance
 * up, down and across (no row of beads), each swelling as her guns'
 * billows do, within a second; they stay, low
 * and short of the stern as the carronade's other billows. Their own
 * draws (`rngOf`), so no other mass of the pass changes.
 */
function blast(
  at: readonly [number, number, number],
  dir: readonly [number, number],
  minute: number,
  reach: number,
): PlanMass[] {
  const rng = rngOf(68);
  const out: PlanMass[] = [];
  const COUNT = 8;
  for (let i = 0; i < COUNT; i++) {
    const t = (i + 0.25 + 0.5 * rng()) / COUNT;
    const d = reach * (0.06 + 0.94 * t);
    const half = Math.min(2.2, 0.7 + 0.09 * d) * (0.85 + 0.3 * rng());
    out.push({
      x: at[0],
      y: at[1],
      z: at[2],
      minute: minute + (0.01 + 0.025 * i) / 60,
      dir,
      jet: d,
      rise: half * (0.15 + 0.25 * rng()),
      len0: half * 0.4,
      len: half * (1.0 + 0.35 * rng()),
      stretch: 0.05 + 0.06 * rng(),
      life: 900,
      h0: half * 0.4,
      h: half,
      cross: 0.85,
      floor: 0.5 + 0.3 * rng(),
      off: [
        (rng() - 0.5) * 0.22 * d,
        (rng() - 0.4) * 0.22 * d,
        (rng() - 0.5) * 0.22 * d,
      ],
      tJet: 0.05 + 0.07 * t,
      tGrow: 0.25 + 0.45 * t + 0.2 * rng(),
      tRise: 5 + 4 * rng(),
      kind: BILLOW,
      axis: windAxis(rng()),
      lean: 0.03 + 0.08 * rng(),
      tail: 0.03 + 0.1 * rng(),
      thin: 0,
    });
  }
  return out;
}

/**
 * A gun's own smoke as the pass has it: nothing of it seen through, and
 * the billow its jet leaves no larger than the heap's own (the schedule's
 * lone guns are seen from hundreds of metres, the pass from sixty).
 */
const dense = (masses: PlanMass[]): PlanMass[] =>
  masses.map((m) => {
    if (m.kind !== MASS) return { ...m, thin: 0 };
    const k = Math.min(1, 2.1 / m.h);
    return {
      ...m,
      kind: BILLOW,
      thin: 0,
      h: m.h * k,
      len: m.len * k,
      rise: m.rise * k,
    };
  });

/** The smoke of the pass: her guns', the heap in the gap, the Redoutable's fire, and what rolls out of the gap to leeward until it closes the frame. */
export function broadsideMasses(): PlanMass[] {
  const plan = pass();
  if (!plan) return [];
  const rng = rngOf(55);
  const L = VICTORY_TYPE.spec.hull.waterlineLength;
  const masses: PlanMass[] = [];
  plan.guns.forEach((g) => {
    const minute = T0 + g.seconds / 60;
    const at = shipPoint(HER, L, g.port.x, -(g.port.z + 0.4));
    // Toward where its shot strikes.
    const hit = atMinute(
      plan.stern[0] + plan.across[0] * g.across,
      plan.stern[1] + plan.across[2] * g.across,
      minute,
    );
    const tx = hit[0] - at[0];
    const tz = hit[1] - at[1];
    const tl = Math.hypot(tx, tz) || 1;
    const dir: [number, number] = [tx / tl, tz / tl];
    const origin: [number, number, number] = [at[0], g.port.y, at[1]];
    const own = dense(
      gunMasses(origin, dir, minute, rng, g.carronade ? 1.5 : 1),
    );
    if (g.carronade) {
      // Its jet as a train of billows (`blast`), the cone left out; the
      // draws of `rng` as they were, so every later gun's smoke is the same.
      const cone = own.find((m) => m.kind === JET);
      masses.push(...own.filter((m) => m.kind !== JET));
      if (cone) masses.push(...blast(origin, dir, minute, cone.jet * 2));
    } else masses.push(...own);
    // What each gun leaves in the gap: billows that stand, each at its own
    // height from the water to over the lower yards, a little to either
    // hand of the gun's line, so the gap fills gun by gun.
    // (The carronade's stay low and short of the stern, which is seen
    // breaking for the twelve seconds before the next gun.)
    const count = g.carronade ? 5 : 4;
    for (let k = 0; k < count; k++) {
      const up = g.carronade ? 2 + 7 * rng() : 1.5 + 24 * rng() ** 1.5;
      masses.push(
        billow(origin, dir, minute + (0.15 + 0.5 * k * rng()) / 60, rng, {
          half: 1.15 + 1.0 * rng() + 0.025 * up,
          thrown: g.carronade ? 2 + 5 * rng() : 4 + 11 * rng(),
          up,
          off: [(rng() - 0.5) * 16, (rng() - 0.5) * 10],
          swell: 2.5 + 0.25 * up,
        }),
      );
    }
  });
  // The Redoutable's larboard guns at the Victory as she passes (7.7): her
  // forward guns, one by one, from about 12.56.
  const redLook = shipLook(REDOUTABLE);
  if (redLook) {
    const Lr = redLook.type.spec.hull.waterlineLength;
    const ports = portsOf(redLook.type).filter((p) => p.x > Lr * 0.4);
    ports.forEach((p) => {
      const minute = T0 + (62 + ports.indexOf(p) * 2.6 + rng() * 2.2) / 60;
      const red = shipAt(REDOUTABLE, minute);
      if (!red) return;
      const out = bearingDir(red.heading - 90);
      const ahead = bearingDir(red.heading);
      const at = shipPoint(red, Lr, p.x, -(p.z + 0.4));
      const dx = out[0] + ahead[0] * 0.45;
      const dz = out[2] + ahead[2] * 0.45;
      const dl = Math.hypot(dx, dz);
      const dir: [number, number] = [dx / dl, dz / dl];
      const origin: [number, number, number] = [at[0], p.y, at[1]];
      masses.push(...dense(gunMasses(origin, dir, minute, rng)));
      masses.push(
        billow(origin, dir, minute + 0.2 / 60, rng, {
          half: 1.2 + 0.9 * rng(),
          thrown: 6 + 8 * rng(),
          up: 3 + 9 * rng(),
          off: [(rng() - 0.5) * 8, (rng() - 0.5) * 8],
          swell: 4,
        }),
      );
    });
  }
  // (From 12.56.32, FROM: the eye is then within six metres of its last
  // place, the third of PASS_EYE's keys; a billow born while it was still
  // on its way out stood far nearer it than it is laid for, large before
  // the eye, and behind the caption.)
  // Out of the gap to leeward: from 12.56.32 the heap swells toward the
  // eye's last place, billow by billow, each born small where the heap's
  // edge then stands and swelling as it rolls out to its own place; those
  // about the eye's line to the gap first, then to either hand and
  // upward, until at the beat's end they close the frame. Laid on the
  // eye's last frame (a wider window adds its width on the right:
  // `camera.ts`): none nearer it than ROLL_NEAR, each about a ninth of
  // the frame high where it stands (the owner's correction 1: no large
  // smoke before the eye), some six hundred of them; they are drawn
  // nearest the eye first (`order`), so the farther are not painted
  // where the nearer hide them.
  const last = PASS_EYE.keys[PASS_EYE.keys.length - 1];
  const eye: V3 = [last.east, PASS_EYE.height, -last.north];
  const look = bearingOf(eye, [last.at[0], 0, -last.at[1]]);
  const tan = Math.tan((PASS_EYE.vfov * Math.PI) / 360);
  const upMost = Math.atan(2 * tan * PASS_EYE.horizon);
  const leftMost = Math.atan(tan * (16 / 9));
  const rightMost = 2 * Math.atan(tan * 2.39) - leftMost;
  const cells: { a: number; e: number; rho: number; body: boolean }[] = [];
  const STEP = 0.064;
  for (let e = -0.03; e < upMost + STEP * 0.6; e += STEP * 0.72)
    for (let a = -leftMost - STEP * 0.4; a < rightMost + STEP * 0.6; a += STEP)
      for (let layer = 0; layer < 2; layer++) {
        const aj = a + (rng() - 0.5) * STEP * 0.9;
        const ej = e + (rng() - 0.5) * STEP * 0.7;
        // How far off the eye's line to the gap, the frame's width one.
        const rho = Math.hypot(aj / rightMost, (ej - 0.06) / (upMost * 1.25));
        cells.push({ a: aj, e: ej, rho, body: false });
      }
  // The bank's body: at its far side, larger billows, each born after the
  // nearer ones before it, so they are seen only between those: at the
  // beat's end nothing of the ships or of the sky shows through the bank
  // (the owner's correction 3: the smoke closes the frame).
  const BODY = 0.075;
  for (let e = 0; e < upMost + BODY * 0.6; e += BODY * 0.7)
    for (
      let a = -leftMost - BODY * 0.5;
      a < rightMost + BODY * 0.6;
      a += BODY
    ) {
      const aj = a + (rng() - 0.5) * BODY * 0.6;
      const ej = e + (rng() - 0.5) * BODY * 0.5;
      const rho = Math.hypot(aj / rightMost, (ej - 0.06) / (upMost * 1.25));
      cells.push({ a: aj, e: ej, rho, body: true });
    }
  // (The last of them born by 12.57.14 and whole before the beat's end.)
  const FROM = 92;
  const UNTIL = 128;
  for (const c of cells) {
    const far = c.body
      ? ROLL_FAR - 4 * rng()
      : ROLL_NEAR + (ROLL_FAR - ROLL_NEAR) * rng() ** 0.8;
    const b = bearingDir(look + (c.a * 180) / Math.PI);
    // (The farther and the lower first: the bank grows up from the water
    // about the gap and its front comes on toward the eye, which draws off
    // before it; no billow is born close before the eye, and none hangs
    // alone in the air before the bank has risen to it.)
    const near = c.body ? 1 : 1 - (far - ROLL_NEAR) / (ROLL_FAR - ROLL_NEAR);
    const high = Math.min(1, Math.max(0, c.e / upMost));
    const seconds =
      FROM +
      (UNTIL - FROM) *
        Math.min(
          1,
          0.3 * Math.min(1, c.rho) ** 0.85 + 0.3 * near + 0.4 * high ** 0.8,
        );
    const minute = T0 + (seconds + (c.body ? 3 + rng() * 3 : rng() * 5)) / 60;
    // Its place on the water of 12.55, the air's drift from its birth to
    // the end left out (the air brings it there).
    const half = far * (c.body ? 0.07 + 0.015 * rng() : 0.03 + 0.014 * rng());
    const up = Math.max(half * 0.9, eye[1] + far * Math.tan(c.e));
    const rest = atMinute(eye[0] + b[0] * far, eye[2] + b[2] * far, minute);
    // It rolls out of the heap: born some way back toward the gap, low.
    const gap = atMinute(last.at[0], -last.at[1], minute);
    const gx = gap[0] - rest[0];
    const gz = gap[1] - rest[1];
    const gl = Math.hypot(gx, gz) || 1;
    const back = Math.min(gl * 0.7, 9 + 9 * rng());
    const from: [number, number, number] = [
      rest[0] + (gx / gl) * back,
      Math.max(1.5, up * (0.45 + 0.3 * rng())),
      rest[1] + (gz / gl) * back,
    ];
    masses.push(
      billow(from, [-gx / gl, -gz / gl], minute, rng, {
        half,
        thrown: back,
        up,
        off: [0, 0],
        swell: c.body ? 3.5 : 4.5 + 3 * rng(),
      }),
    );
    // (Its throw's time: it rolls out over some seconds, not at a gun's pace.)
    const rolled = masses[masses.length - 1];
    rolled.tJet = c.body ? 2.5 : 3 + 3 * rng();
  }
  // The bank's skirt (session 99): a row of low billows on the water at its
  // back, across the whole frame and the widest window's, born as the
  // body's are, so the bank's foot is closed along the water everywhere (at
  // 3440x1440 a gap between the small billows' feet showed her hull at the
  // frame's end). Their own draws: nothing else of the bank changes.
  const skirt = rngOf(57);
  const SKIRT = 0.042;
  for (let a = -leftMost - SKIRT; a < rightMost + SKIRT; a += SKIRT) {
    const aj = a + (skirt() - 0.5) * SKIRT * 0.4;
    const e = -0.02 + 0.025 * skirt();
    const rho = Math.hypot(aj / rightMost, (e - 0.06) / (upMost * 1.25));
    const far = ROLL_FAR - 2 - 2 * skirt();
    const b = bearingDir(look + (aj * 180) / Math.PI);
    const seconds =
      FROM + (UNTIL - FROM) * Math.min(1, 0.3 * Math.min(1, rho) ** 0.85 + 0.3);
    const minute = T0 + (seconds + 3 + skirt() * 3) / 60;
    const half = far * (0.06 + 0.015 * skirt());
    const up = Math.max(half * 0.9, eye[1] + far * Math.tan(e));
    const rest = atMinute(eye[0] + b[0] * far, eye[2] + b[2] * far, minute);
    const gap = atMinute(last.at[0], -last.at[1], minute);
    const gx = gap[0] - rest[0];
    const gz = gap[1] - rest[1];
    const gl = Math.hypot(gx, gz) || 1;
    const back = Math.min(gl * 0.7, 9 + 9 * skirt());
    masses.push(
      billow(
        [rest[0] + (gx / gl) * back, 1.5, rest[1] + (gz / gl) * back],
        [-gx / gl, -gz / gl],
        minute,
        skirt,
        { half, thrown: back, up, off: [0, 0], swell: 3.5 },
      ),
    );
    masses[masses.length - 1].tJet = 2.5;
  }
  // The pass's masses are drawn before the schedule's and nearest the
  // eye's last place first (`kit.ts`, `order`): at the beat's end,
  // where they stand one before another over the whole frame, a billow
  // hidden by a nearer one is not painted (rough, on the owner's GPU: the
  // last frame 17 ms drawn the farthest first, 10 this way).
  for (const m of masses) {
    const x = m.x + m.dir[0] * m.jet + m.off[0];
    const z = m.z + m.dir[1] * m.jet + m.off[2];
    const run = PASS.speed * 60 * Math.max(0, m.minute - T0);
    m.order =
      -10 +
      Math.hypot(x + WAY[0] * run - eye[0], z + WAY[2] * run - eye[2]) / 1e4;
  }
  return masses.filter((m) => m.minute < END_MINUTE);
}

const WOOD: readonly V3[] = [
  [0.8, 0.68, 0.47],
  [0.86, 0.75, 0.55],
  [0.74, 0.6, 0.34],
  [0.74, 0.6, 0.34],
  [0.14, 0.12, 0.1],
  [0.2, 0.17, 0.14],
];
/** Window glass in the noon's light, and the frames' pale paint. */
const GLASS: readonly V3[] = [
  [0.74, 0.82, 0.86],
  [0.86, 0.91, 0.93],
  [0.62, 0.72, 0.78],
];
/** A window's sash let go whole: its glass in its pale frame, seen as one flat piece. */
const SASH: readonly V3[] = [
  [0.7, 0.78, 0.82],
  [0.84, 0.8, 0.66],
  [0.6, 0.7, 0.76],
];
const FRAME: readonly V3[] = [
  [0.88, 0.8, 0.6],
  [0.8, 0.7, 0.48],
  [0.92, 0.88, 0.76],
];

/** The stern's breaking: an opening where each shot strikes and the pieces it throws out into the gap. */
function* sternWreck(access: FireAccess): Steps<ShipLayer[]> {
  const plan = pass();
  yield "fire: the pass's plan";
  const ship = access.ships.get(BUCENTAURE);
  if (!plan || !ship) return [];
  const rng = rngOf(21101805);
  const openings: Opening[] = [];
  const chips: Chip[] = [];
  const pick = (tones: readonly V3[]) =>
    tones[Math.floor(rng() * tones.length)];
  /** Pieces thrown out of the stern at a place: aft into the gap, up and to either hand, clear of the smoke before they fall. */
  const thrown = (
    minute: number,
    at: V3,
    spread: number,
    count: number,
    kind: "wood" | "glass" | "frame" | "sash",
  ) => {
    for (let k = 0; k < count; k++) {
      const long = kind === "frame" || (kind === "wood" && rng() < 0.6);
      chips.push({
        minute: minute + (rng() * 0.12) / 60,
        at: [
          at[0] - 0.2,
          at[1] + (rng() - 0.5) * spread,
          at[2] + (rng() - 0.5) * spread,
        ],
        throw:
          kind === "sash"
            ? [-(3 + rng() * 7), 2 + rng() * 6, (rng() - 0.5) * 9]
            : [-(2 + rng() * 13), 1 + rng() * 11, (rng() - 0.5) * 18],
        life: 2.4 + rng() * 2,
        half:
          kind === "glass"
            ? [0.12 + rng() * 0.26, 0.1 + rng() * 0.2]
            : kind === "sash"
              ? [0.4 + rng() * 0.3, 0.28 + rng() * 0.22]
              : long
                ? [0.5 + rng() * 1.1, 0.06 + rng() * 0.08]
                : [0.24 + rng() * 0.45, 0.14 + rng() * 0.2],
        spin:
          (rng() < 0.5 ? -1 : 1) *
          (kind === "sash" ? 2 + rng() * 5 : 3 + rng() * 12),
        seed: rng(),
        tone: pick(
          kind === "glass"
            ? GLASS
            : kind === "frame"
              ? FRAME
              : kind === "sash"
                ? SASH
                : WOOD,
        ),
      });
    }
  };
  const strike = function* (
    minute: number,
    across: number,
    height: number,
    half: readonly [number, number],
    pieces: number,
    glass = 0,
  ): Steps<boolean> {
    const hit = yield* castAtSteps(ship, [-16, height, across], [1, 0, 0], 26);
    // The stern alone: a ray that passes it and finds her side forward is no strike.
    if (!hit || hit.point[0] > 5) return false;
    openings.push({
      minute,
      at: hit.point,
      normal: hit.normal,
      half: [half[0] * (0.85 + 0.3 * rng()), half[1] * (0.85 + 0.3 * rng())],
      seed: rng(),
    });
    const spread = Math.max(half[0], half[1]) * 1.6;
    thrown(minute, hit.point, spread, pieces, "wood");
    if (glass > 0) {
      thrown(minute, hit.point, spread, glass, "glass");
      thrown(minute, hit.point, spread, Math.ceil(glass * 0.5), "frame");
    }
    return true;
  };
  // A length of the gallery's rail or a window's frame, let go whole: it
  // turns slowly and falls to the water.
  const timber = (
    minute: number,
    across: number,
    height: number,
    count = 3,
  ) => {
    for (let k = 0; k < count; k++)
      chips.push({
        minute: minute + (0.1 + rng() * 0.6) / 60,
        at: [
          -1.2 - rng(),
          height + (rng() - 0.5) * 2,
          across + (rng() - 0.5) * 3,
        ],
        throw: [-(1 + rng() * 5), 1 + rng() * 5, (rng() - 0.5) * 6],
        life: 3.6,
        half: [1.0 + rng() * 1.5, 0.09 + rng() * 0.09],
        spin: (rng() < 0.5 ? -1 : 1) * (1 + rng() * 3),
        seed: rng(),
        tone: pick(rng() < 0.5 ? FRAME : WOOD),
      });
  };
  // The stern's tiers of lights: the upper one is the great cabin's.
  const tiers = [...ship.type.stern.tiers].sort((a, b) => a.y0 - b.y0);
  const upper = tiers[tiers.length - 1];
  const tierAt = (y: number) =>
    tiers.find((t) => y > t.y0 - 0.5 && y < t.y1 + 0.5);
  let first = Number.POSITIVE_INFINITY;
  let last = 0;
  let n = 0;
  for (const g of plan.guns) {
    // A ball's flight across the gap: a twentieth of a second.
    const minute = T0 + (g.seconds + 0.05) / 60;
    first = Math.min(first, g.seconds);
    last = Math.max(last, g.seconds);
    if (g.carronade) {
      // The round shot and the keg of five hundred musket balls into the
      // cabin windows (7.2): the upper tier's lights go out all across the
      // stern at once, window by window from her larboard quarter, their
      // frames, their glass and lengths of the gallery flung out.
      const mid = upper ? (upper.y0 + upper.y1) / 2 : g.height;
      const tall = upper ? (upper.y1 - upper.y0) / 2 + 0.2 : 0.9;
      const lights = Math.max(5, upper?.lights ?? 7);
      const pitch = (2 * (HALF_STERN - 0.9)) / lights;
      for (let k = 0; k < lights; k++) {
        const across = -(HALF_STERN - 0.9) + pitch * (k + 0.5);
        // The balls sweep across in a few hundredths of a second.
        const at = minute + (0.02 * k) / 60;
        if (
          yield* strike(at, across, mid, [pitch * 0.74, tall * 1.12], 14, 22)
        ) {
          const place: V3 = [-0.6, mid, across];
          thrown(at, place, pitch, 3, "sash");
          timber(at, across, mid + 0.6, 3);
        }
      }
      // The round shot itself, lower, through the counter.
      yield* strike(minute, g.across, mid - 1.5, [0.8, 0.7], 30);
      timber(minute, g.across, mid + 1, 6);
      continue;
    }
    // Double-shotted, some treble: a window and its frame go in whole, or
    // a plank's breadth of the counter.
    const tier = tierAt(g.height);
    const struck = tier
      ? yield* strike(
          minute,
          g.across,
          (tier.y0 + tier.y1) / 2,
          [0.75, (tier.y1 - tier.y0) / 2 + 0.15],
          14,
          tier === upper ? 6 : 10,
        )
      : yield* strike(minute, g.across, g.height, [0.62, 0.55], 20);
    if (struck && n++ % 3 === 0)
      timber(minute, g.across, Math.max(5.5, g.height));
  }
  return [
    new ShipChips(
      access,
      BUCENTAURE,
      `the stern's wreck (${plan.guns.length} guns, ${clock(first)} to ${clock(last)})`,
      chips,
      openings,
    ),
  ];
}

/** The layers of the broadside laid on the ships: the Bucentaure's stern breaking; in steps (`../../slices.ts`). */
export function broadsideLayers(access: FireAccess): Steps<ShipLayer[]> {
  return sternWreck(access);
}
