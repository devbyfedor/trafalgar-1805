import { Movements } from "@/scenes/03-fleets/movements";
import { type Steps, whole } from "../slices";
import {
  CHRONO_MINUTES,
  CHRONO_SHIPS,
  CHRONO_SUN,
  CHRONO_VICTORY,
} from "./chrono-table";
import { NM } from "./space";

/**
 * The scene's hour as the samples read it (A2 part 2a): fleet time as
 * minutes after 11.40 (0 at scene 3's last frame, 75 at the end, 12.55),
 * and every ship's place, head and way at a minute, from the chronology's
 * table (`chrono-table.ts`), the Victory's middle at the world's origin.
 *
 * World space is `space.ts`'s: x east, y up, z south, metres.
 */

/**
 * Minutes after 11.40 of a fleet time written as hours and minutes ("12.55"
 * or 12.55), with seconds if a third part is given ("12.42.30" is 62.5:
 * the fire's samples of A2 part 2b stand between the minutes), and the
 * second's decimals if a fourth ("12.21.03.4" is 3.4 s past 12.21: a
 * splash rises in under a second).
 */
export function minuteOf(fleet: string | number): number {
  const v = typeof fleet === "number" ? fleet.toFixed(2) : fleet;
  const parts = v.split(/[.:]/);
  const [h, m, sec] = parts.map(Number);
  const part = parts[3] ? Number(`0.${parts[3]}`) : 0;
  return (h - 11) * 60 + (m ?? 0) - 40 + ((sec ?? 0) + part) / 60;
}

/** The fleet time of a minute after 11.40, as "12.05" (with its seconds, "12.42.30", where it stands between two minutes). */
export function fleetTime(minute: number): string {
  const seconds = Math.round((11 * 60 + 40 + minute) * 60);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor(seconds / 60) % 60;
  const s = seconds % 60;
  const hm = `${h}.${String(m).padStart(2, "0")}`;
  return s ? `${hm}.${String(s).padStart(2, "0")}` : hm;
}

/** The scene's first minute, 11.40, and the last minute of the chronology's table, 12.55. */
export const FIRST_MINUTE = 0;
export const LAST_MINUTE = 75;

/**
 * The pass under the Bucentaure's stern (beat 7, the first broadside;
 * history-notes, "Beat 7: the first broadside"; docs/decisions.md, session
 * 98): the table ends at 12.55, and from there the Victory is carried on
 * along 086° at 0.72 m/s (1.4 knots) with her head still 095°, her
 * larboard side some 9 m from the Bucentaure's taffrail, to the scene's
 * last minute. The others lie on the water where 12.55 has them: in the
 * world that rides with her they fall astern by her run.
 */
export const PASS = { course: 86, speed: 0.72 } as const;
/** The scene's last minute: 12.57.30, the broadside's smoke over both ships. */
export const END_MINUTE = 77.5;

const PASS_EAST = Math.sin((PASS.course * Math.PI) / 180);
const PASS_NORTH = Math.cos((PASS.course * Math.PI) / 180);

/** Metres she has run since 12.55 at a minute (0 before it). */
function passRun(minute: number): number {
  return (
    PASS.speed *
    60 *
    (Math.min(END_MINUTE, Math.max(LAST_MINUTE, minute)) - LAST_MINUTE)
  );
}

/** Row index and share between it and the next, for a minute. */
function rowAt(minute: number): [number, number] {
  const m = Math.min(LAST_MINUTE, Math.max(FIRST_MINUTE, minute));
  const rows = CHRONO_MINUTES;
  let i = 0;
  while (i < rows.length - 2 && rows[i + 1] <= m) i++;
  const u = (m - rows[i]) / (rows[i + 1] - rows[i]);
  return [i, Math.min(1, Math.max(0, u))];
}

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

/** Degrees between two headings, the short way, b's side positive. */
function turn(a: number, b: number): number {
  return ((b - a + 540) % 360) - 180;
}

const lerpDeg = (a: number, b: number, u: number) =>
  (a + turn(a, b) * u + 360) % 360;

/**
 * The last swing (history-notes, beat 6): at about 12.53, at half
 * pistol-shot under the Bucentaure's stern, she puts her helm hard over and
 * swings to starboard, to about 095° to 105° (the model stops at her run's
 * 076°). The scene takes 095° by 12.55, eased.
 */
const SWING = { from: 73, to: 75, heading: 95 } as const;

export interface VictoryAt {
  /** Her hull's head, degrees true. */
  heading: number;
  /** Her way through the water, knots. */
  knots: number;
}

export function victoryAt(minute: number): VictoryAt {
  const [i, u] = rowAt(minute);
  const a = CHRONO_VICTORY[i];
  const b = CHRONO_VICTORY[i + 1];
  let heading = lerpDeg(a[2], b[2], u);
  if (minute > SWING.from) {
    const k = Math.min(1, (minute - SWING.from) / (SWING.to - SWING.from));
    heading = lerpDeg(heading, SWING.heading, k * k * (3 - 2 * k));
  }
  // Through the pass, her own steady way (`PASS`).
  if (minute > LAST_MINUTE)
    return { heading: SWING.heading, knots: (PASS.speed * 3600) / NM };
  const dt = CHRONO_MINUTES[i + 1] - CHRONO_MINUTES[i];
  const run = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { heading, knots: (run / NM) * (60 / dt) };
}

/**
 * Where her middle is on the model's own ground at a minute: metres east
 * and north of its origin (`chrono-table.ts`). The world's origin rides
 * with her, so whatever is left on the water or in the air (a gun's smoke,
 * a shot's ring of foam) falls astern by the difference of two of these
 * (`fire/schedule.ts`, `carried`). Written into `out` (east, north).
 */
export function victoryPlaceAt(
  minute: number,
  out: [number, number] = [0, 0],
): [number, number] {
  const [i, u] = rowAt(minute);
  const a = CHRONO_VICTORY[i];
  const b = CHRONO_VICTORY[i + 1];
  const run = passRun(minute);
  out[0] = lerp(a[0], b[0], u) + PASS_EAST * run;
  out[1] = lerp(a[1], b[1], u) + PASS_NORTH * run;
  return out;
}

/** The sun at a minute: degrees from north, clockwise, and above the horizon. */
export function sunAt(minute: number): {
  azimuth: number;
  elevation: number;
} {
  const [i, u] = rowAt(minute);
  const a = CHRONO_SUN[i];
  const b = CHRONO_SUN[i + 1];
  return { azimuth: lerp(a[0], b[0], u), elevation: lerp(a[1], b[1], u) };
}

export interface ShipAt {
  /** Scene 3's roster id. */
  id: string;
  side: "allied" | "british";
  /** Her middle on the waterline, world metres (the Victory's at the origin). */
  x: number;
  z: number;
  /** Her head, degrees true. */
  heading: number;
  /** Her way through the water, knots. */
  knots: number;
  /** From the Victory's middle: metres, and the true bearing. */
  range: number;
  bearing: number;
}

/**
 * Her head where the model gives only a track (`chrono-table.ts`).
 *
 * The allied line lay to with its heads to the northward, rolling on the
 * beam swell (history-notes, "The other ships"): its ships keep the heads
 * scene 3's last frame gives them, whatever their slow drift (the
 * Bucentaure's 350° is the model's own hull for her). The British ships
 * keep scene 3's heads to 12.00, then head along their tracks; the Royal
 * Sovereign, once through the line under the Santa Ana's stern at 12.20,
 * comes up alongside her to leeward and lies on her head by 12.28.
 */
function headOf(
  id: string,
  side: ShipAt["side"],
  track: number,
  minute: number,
): number {
  const join = joinHeads().get(id);
  if (side === "allied") return join ?? 355;
  if (id === "royal-sovereign" && minute > 40) {
    const k = Math.min(1, (minute - 40) / 8);
    return lerpDeg(track, 5, k * k * (3 - 2 * k));
  }
  if (join === undefined) return track;
  // To 12.00 her hull as scene 3's last frame has it (the model's track
  // then carries the join's crab, 15° off her hull); from 12.00 to 12.05
  // eased onto her track, which from then on is her hull's line.
  const k = Math.min(1, Math.max(0, (minute - 20) / 5));
  return lerpDeg(join, track, k * k * (3 - 2 * k));
}

let JOIN: Map<string, number> | null = null;

/**
 * Every ship's head in scene 3's last frame, 11.40 (`03-fleets/movements.ts`
 * at its paths' end): scene 4's first frame is that frame, to the bit. The
 * allied line lies to and keeps them (its crescent: the van about 332° to
 * 346°, the centre 350° to 356°, the rear 001° to 010°).
 */
function joinHeads(): Map<string, number> {
  if (JOIN) return JOIN;
  const m = new Movements();
  const p = m.places();
  m.at(11 + 40 / 60, p);
  JOIN = new Map(m.ids.map((id, i) => [id, p.heading[i]]));
  return JOIN;
}

/**
 * The end, 12.55, placed by the history's words where the model cannot
 * (history-notes, beat 6: the model's Redoutable, 0.02 nm off, overlaps
 * her hull, and its bow offset makes the close bearings good to 10° to 30°
 * only): metres east and north of her middle, and the head.
 *
 * - The Bucentaure on her port bow, 0.04 nm between their centres, at 46°
 *   true (−49° from her head of 095° after the last swing), heading 350°:
 *   her taffrail some 35 m from the Victory's stem, under her bowsprit.
 * - The Redoutable astern of the Bucentaure in her wake, her bowsprit at the
 *   Bucentaure's taffrail (Lucas; P20, P27): her middle 0.04 nm off the
 *   Victory's starboard bow, a few tens of metres, the gap between the two
 *   French ships right before the Victory's stem.
 * - The Santísima Trinidad closed up on the Bucentaure's bow, almost
 *   touching her and sagging to leeward (P21; the model keeps her 0.09 nm
 *   off): her stern a few metres off the Bucentaure's bow, a little east.
 * The others stay where the model has them (the Héros, the French Neptune,
 * the San Justo, the Téméraire sheering out on her starboard quarter).
 * Between 12.50 and 12.55 these three are eased from the model's places
 * to these.
 */
export const END_PLACES: Readonly<
  Record<string, { east: number; north: number; heading: number }>
> = {
  bucentaure: { east: 53, north: 51, heading: 350 },
  // (The Redoutable 14 m east and 40 m south of the history's words'
  // place, 66 east and 22 south: there she lay across the Victory's stem,
  // and nothing could follow 12.55. Session 97's samples moved her clear of
  // the Victory's way, close on her starboard bow; the owner's answer 3 of
  // 6 December 2026 keeps her so.)
  redoutable: { east: 80, north: -62, heading: 350 },
  "santisima-trinidad": { east: 52, north: 118, heading: 352 },
};
const END_FROM = 70;

/** Every ship the chronology carries but the Victory, at a minute. */
/**
 * The lee column's ships after the Royal Sovereign do not sail through the
 * allied line (A3 part 1; docs/decisions.md, "Scene 4, stage A: A3 part
 * 1", "The lee column stops at the line"). The positions' model carries
 * them on along their course past their break (its check: a model fitted
 * to the sources' order of things), so the scene's check of hulls found
 * the Belleisle through the Monarca at 12.20 and the ships astern of her
 * through the line after. A liberty: each British ship (the Royal
 * Sovereign aside, whom `headOf` brings alongside the Santa Ana), from the
 * first minute her middle would come within `LEE_CLEAR` of an allied ship's
 * or of a ship already stopped so, keeps her place by that ship, moving
 * with her, and turns onto her head over `LEE_TURN` minutes: alongside, as
 * the column's ships ended, each engaged with an enemy. Found once by a
 * scan of the scene's minutes.
 */
const LEE_CLEAR = 95;
const LEE_TURN = 8;
const LEE_STEP = 0.25;

interface LeeStop {
  from: number;
  partner: string;
  /** Her place from her partner's at `from`, m east and north. */
  east: number;
  north: number;
  heading: number;
}

let LEE: Map<string, LeeStop> | null = null;

function leeStops(): Map<string, LeeStop> {
  return LEE ?? whole(leeStopsSteps());
}

/**
 * The scan in steps (`../slices.ts`; session 103): the stage runs it
 * first, a slice at a time, so the chronology's first question does not
 * wait for the whole of it. The stops are the chronology's only once the
 * scan is whole (a question that comes meanwhile makes its own, the same).
 */
export function* leeStopsSteps(): Steps<Map<string, LeeStop>> {
  if (LEE) return LEE;
  const stops = new Map<string, LeeStop>();
  for (let m = FIRST_MINUTE; m <= LAST_MINUTE + 1e-9; m += LEE_STEP) {
    yield "chrono: a step of the lee column's scan";
    const ships = placesAt(m);
    const at = (id: string) => ships.find((s) => s.id === id);
    for (const s of ships) {
      if (s.side !== "british" || s.id === "royal-sovereign" || stops.has(s.id))
        continue;
      for (const o of ships) {
        if (o === s) continue;
        const stopped = stops.get(o.id);
        if (o.side !== "allied" && !stopped) continue;
        const ox = stopped ? stoppedPlace(o.id, stopped, m, at)[0] : o.x;
        const oz = stopped ? stoppedPlace(o.id, stopped, m, at)[1] : o.z;
        if (Math.hypot(s.x - ox, s.z - oz) >= LEE_CLEAR) continue;
        // Stopped a step before she comes so near.
        const back = placesAt(Math.max(FIRST_MINUTE, m - LEE_STEP));
        const was = back.find((x) => x.id === s.id);
        const partner = stopped ? (stops.get(o.id) as LeeStop).partner : o.id;
        const p = back.find((x) => x.id === partner);
        if (!was || !p) continue;
        stops.set(s.id, {
          from: Math.max(FIRST_MINUTE, m - LEE_STEP),
          partner,
          east: was.x - p.x,
          north: -(was.z - p.z),
          heading: p.heading,
        });
        break;
      }
    }
  }
  LEE = stops;
  return stops;
}

/** Where a stopped ship stands at a minute: by her partner, as she was placed. */
function stoppedPlace(
  _id: string,
  stop: LeeStop,
  _minute: number,
  at: (id: string) => ShipAt | undefined,
): [number, number] {
  const p = at(stop.partner);
  if (!p) return [0, 0];
  return [p.x + stop.east, p.z - stop.north];
}

export function shipsAt(minute: number): ShipAt[] {
  const out = placesAt(minute);
  const stops = leeStops();
  if (!stops.size) return out;
  const at = (id: string) => out.find((s) => s.id === id);
  for (const s of out) {
    const stop = stops.get(s.id);
    if (!stop || minute < stop.from) continue;
    const p = at(stop.partner);
    if (!p) continue;
    const east = p.x + stop.east;
    const north = -p.z + stop.north;
    const k = Math.min(1, (minute - stop.from) / LEE_TURN);
    s.x = east;
    s.z = -north;
    s.heading = lerpDeg(s.heading, p.heading, k * k * (3 - 2 * k));
    s.knots = p.knots;
    s.range = Math.hypot(east, north);
    s.bearing = (Math.atan2(east, north) * (180 / Math.PI) + 360) % 360;
  }
  return out;
}

/** The chronology's places at a minute, as the table has them (the lee column not yet stopped). */
function placesAt(minute: number): ShipAt[] {
  const [i, u] = rowAt(minute);
  const out: ShipAt[] = [];
  const toEnd = Math.min(
    1,
    Math.max(0, (minute - END_FROM) / (LAST_MINUTE - END_FROM)),
  );
  const k = toEnd * toEnd * (3 - 2 * toEnd);
  // Through the pass the world rides on with her: the others fall astern.
  const run = passRun(minute);
  for (const [id, row] of Object.entries(CHRONO_SHIPS)) {
    const a = row.at[i];
    const b = row.at[i + 1];
    let east = lerp(a[0], b[0], u);
    let north = lerp(a[1], b[1], u);
    const track = lerpDeg(a[2], b[2], u);
    let heading = headOf(id, row.side, track, minute);
    const end = END_PLACES[id];
    if (end && k > 0) {
      east = lerp(east, end.east, k);
      north = lerp(north, end.north, k);
      heading = lerpDeg(heading, end.heading, k);
    }
    east -= PASS_EAST * run;
    north -= PASS_NORTH * run;
    out.push({
      id,
      side: row.side,
      x: east,
      z: -north,
      heading,
      knots: lerp(a[3], b[3], u),
      range: Math.hypot(east, north),
      bearing: (Math.atan2(east, north) * (180 / Math.PI) + 360) % 360,
    });
  }
  return out;
}

/** One ship at a minute, or null if the chronology does not carry her. */
export function shipAt(id: string, minute: number): ShipAt | null {
  return shipsAt(minute).find((s) => s.id === id) ?? null;
}
