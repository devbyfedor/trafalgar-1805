import { Movements } from "@/scenes/03-fleets/movements";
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

/** The scene's first and last minute: 11.40 and 12.55. */
export const FIRST_MINUTE = 0;
export const LAST_MINUTE = 75;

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
  out[0] = lerp(a[0], b[0], u);
  out[1] = lerp(a[1], b[1], u);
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
  redoutable: { east: 66, north: -22, heading: 350 },
  "santisima-trinidad": { east: 52, north: 118, heading: 352 },
};
const END_FROM = 70;

/** Every ship the chronology carries but the Victory, at a minute. */
export function shipsAt(minute: number): ShipAt[] {
  const [i, u] = rowAt(minute);
  const out: ShipAt[] = [];
  const toEnd = Math.min(
    1,
    Math.max(0, (minute - END_FROM) / (LAST_MINUTE - END_FROM)),
  );
  const k = toEnd * toEnd * (3 - 2 * toEnd);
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
