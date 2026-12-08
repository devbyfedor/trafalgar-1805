import { victoryPlaceAt } from "../chrono";
import { bearingDir, NM } from "../space";

/**
 * The fire's schedule (A2 part 2b): who fires at whom and when, on fleet
 * time, by the chronology (docs/history-notes.md, "Scene 4: England
 * expects", beats 2 to 6, "Her damage, in order" and "Smoke, fire and the
 * sea at noon"). The smoke, the splashes and the Victory's damage all read
 * this one list, so a gun's puff, its shot's splash and the hole it makes
 * belong to one another at every minute.
 *
 * The sources give the order of things and a few minutes; every minute
 * inside a range, every ship's rate of fire and which gun fired are the
 * scene's liberties (`decisions.md`, "Scene 4, stage A: A2 part 2b").
 *
 * Minutes are minutes after 11.40 (`../chrono.ts`), with their fraction.
 */

/** Minutes after 11.40 of a fleet time: `fleet(12, 23, 30)` is 12.23 and a half. */
export function fleet(hour: number, minute: number, second = 0): number {
  return (hour - 11) * 60 + minute - 40 + second / 60;
}

/** She herself in the schedule (every other ship by scene 3's roster id). */
export const VICTORY = "victory";

/**
 * Where a single shot at the Victory fell (James and Beatty: the first
 * short, the next alongside, the next over, others the same, until one
 * went through her main topgallant sail).
 */
export type Fall = "short" | "alongside" | "over" | "hit";

export interface Shot {
  /** The minute the gun, or the broadside's first gun, fires. */
  minute: number;
  /** Who fires. */
  ship: string;
  /** At whom: the guns are on her side toward the target, unless `side` says. */
  target: string;
  /** One gun, or a side's guns in a ripple from one end. */
  kind: "gun" | "broadside";
  /** The side the guns are on where the target does not tell it: 1 starboard, -1 larboard. */
  side?: 1 | -1;
  /** A single gun's place along her gun deck, 0 at her stern to 1 at her bow. */
  along?: number;
  /** A broadside: the share of the side's guns that fire, 0 to 1. */
  share?: number;
  /** A single shot at the Victory: where it fell. */
  fall?: Fall;
  /** How far short of her or over her it fell, m (along the shot's line; `short` and `over`). */
  miss?: number;
  /** A whole number that shapes this shot's smoke and splash, kept for its life. */
  seed: number;
}

/** The first gun, 12.05: the Fougueux's broadside at the Royal Sovereign. */
export const FIRST_GUN = fleet(12, 5);
/** The Royal Sovereign goes through under the Santa Ana's stern, 12.20. */
export const SOVEREIGN_THROUGH = fleet(12, 20);
/** The first hit: a shot through the Victory's main topgallant sail, 12.23. */
export const FIRST_HIT = fleet(12, 23);
/** The broadsides of seven or eight ships open on her, 12.25. */
export const BROADSIDES_OPEN = fleet(12, 25);
/** Her mizzen topmast is shot away, 12.42. */
export const TOPMAST_SHOT = fleet(12, 42);
/** Her own forward larboard guns open, one at a time, 12.43. */
export const VICTORY_OPENS = fleet(12, 43);
/** The scene's last minute, 12.55. */
export const LAST = fleet(12, 55);

/**
 * The single guns, in order.
 *
 * - 12.02 and 12.04: one or two single guns at the lee column's head before
 *   any broadside (T37, S7), the San Agustín's among the first in the
 *   centre (scene 3).
 * - 12.12 to 12.19: the Royal Sovereign's single guns, fired to cover her
 *   with smoke in the last minutes before she breaks the line (S8).
 * - 12.15 to 12.23: the ranging shots at the Victory from the head of the
 *   allied centre, one gun at a time (Beatty: eight or nine of them): the
 *   first short, then alongside, then over, until one goes through her main
 *   topgallant sail at 12.23; a minute or two of silence follows.
 * - 12.24: one of her own foremost starboard guns goes off by accident
 *   (James, Beatty): one puff on the camera's side.
 * - 12.43 to the end: her forward larboard guns, as they bear, at the
 *   Santísima Trinidad and the Héros on her larboard bow (her log; the
 *   owner's answer of 4 December 2026): from her starboard side only their
 *   smoke beyond her is seen.
 */
const GUNS: Omit<Shot, "seed" | "kind">[] = [
  {
    minute: fleet(12, 2, 10),
    ship: "san-agustin",
    target: VICTORY,
    along: 0.7,
  },
  {
    minute: fleet(12, 4),
    ship: "monarca",
    target: "royal-sovereign",
    along: 0.6,
  },
  // The Royal Sovereign's covering guns.
  ...[12, 13.5, 15, 16.2, 17.3, 18.2, 19].map((m, i) => ({
    minute: fleet(12, 0) + m,
    ship: "royal-sovereign",
    target: i % 2 ? "fougueux" : "santa-ana",
    along: 0.25 + 0.12 * ((i * 5) % 6),
  })),
  // The ranging shots at the Victory.
  {
    minute: fleet(12, 15, 20),
    ship: "heros",
    target: VICTORY,
    along: 0.55,
    fall: "short",
    miss: 420,
  },
  {
    minute: fleet(12, 16, 50),
    ship: "santisima-trinidad",
    target: VICTORY,
    along: 0.6,
    fall: "short",
    miss: 300,
  },
  {
    minute: fleet(12, 18, 10),
    ship: "bucentaure",
    target: VICTORY,
    along: 0.5,
    fall: "short",
    miss: 210,
  },
  {
    minute: fleet(12, 19, 20),
    ship: "heros",
    target: VICTORY,
    along: 0.4,
    fall: "short",
    miss: 120,
  },
  {
    minute: fleet(12, 20, 10),
    ship: "bucentaure",
    target: VICTORY,
    along: 0.62,
    fall: "short",
    miss: 55,
  },
  {
    minute: fleet(12, 21),
    ship: "santisima-trinidad",
    target: VICTORY,
    along: 0.45,
    fall: "alongside",
  },
  {
    minute: fleet(12, 21, 50),
    ship: "heros",
    target: VICTORY,
    along: 0.66,
    fall: "over",
    miss: 90,
  },
  {
    minute: fleet(12, 22, 30),
    ship: "bucentaure",
    target: VICTORY,
    along: 0.38,
    fall: "over",
    miss: 160,
  },
  {
    minute: fleet(12, 23) - 0.06,
    ship: "bucentaure",
    target: VICTORY,
    along: 0.55,
    fall: "hit",
  },
  // Her own gun, by accident: a foremost starboard gun.
  {
    minute: fleet(12, 24),
    ship: VICTORY,
    target: "redoutable",
    side: 1,
    along: 0.86,
  },
  // Her forward larboard guns, one at a time, as they bear.
  ...[
    0, 0.7, 1.5, 2.1, 3.0, 3.8, 4.4, 5.3, 6.0, 6.9, 7.6, 8.5, 9.3, 10.1, 11,
  ].map((m, i) => ({
    minute: fleet(12, 43) + m,
    ship: VICTORY,
    target: i % 3 === 2 ? "heros" : "santisima-trinidad",
    side: -1 as const,
    along: 0.74 + 0.06 * ((i * 2) % 4),
  })),
];

/** A ship's broadsides at one target: from a minute, every so many minutes, until a minute. */
interface Rule {
  ship: string;
  target: string;
  from: number;
  until: number;
  every: number;
  /** The share of the side's guns in each. */
  share: number;
}

/**
 * The broadsides.
 *
 * At the lee column's head (seen from by the Victory 0.8 to 1.3 nm off to
 * the south): the Fougueux at 12.05 with the Santa Ana and the Monarca;
 * the Royal Sovereign's answer within two minutes; at 12.20 her larboard
 * broadside, double-shotted, into the Santa Ana's stern and her starboard
 * one into the Fougueux, then the two three-deckers side by side; the
 * Belleisle through 8 to 20 minutes after her (12.28 here), the Mars and
 * the Tonnant after.
 *
 * At the Victory: at 12.25, after the silence, the broadsides of seven or
 * eight ships, aimed high: the Héros, the Santísima Trinidad, the
 * Redoutable, the French Neptune and the San Leandro of the centre, the
 * San Agustín and the San Francisco de Asís from the van's weathermost
 * ships at long range (T39); the Bucentaure's own broadsides from 12.30
 * (the Hortense). An allied ship rolling beam-on to the swell fires
 * slowly: one broadside in three to five minutes here; a British one in
 * about two.
 */
const RULES: Rule[] = [
  // The allied rear on the Royal Sovereign.
  {
    ship: "fougueux",
    target: "royal-sovereign",
    from: FIRST_GUN,
    until: 39,
    every: 3.4,
    share: 0.8,
  },
  {
    ship: "santa-ana",
    target: "royal-sovereign",
    from: FIRST_GUN + 0.3,
    until: LAST,
    every: 3.1,
    share: 0.85,
  },
  {
    ship: "monarca",
    target: "royal-sovereign",
    from: FIRST_GUN + 0.6,
    until: 44,
    every: 4.2,
    share: 0.7,
  },
  {
    ship: "indomptable",
    target: "royal-sovereign",
    from: fleet(12, 9),
    until: LAST,
    every: 4.6,
    share: 0.6,
  },
  {
    ship: "san-justo",
    target: "royal-sovereign",
    from: fleet(12, 11),
    until: 52,
    every: 5.1,
    share: 0.5,
  },
  // The Royal Sovereign: her answer from her bow guns' side as they bear,
  // then through the line and alongside the Santa Ana.
  {
    ship: "royal-sovereign",
    target: "santa-ana",
    from: fleet(12, 6, 30),
    until: 38,
    every: 4,
    share: 0.25,
  },
  {
    ship: "royal-sovereign",
    target: "santa-ana",
    from: SOVEREIGN_THROUGH,
    until: LAST,
    every: 1.9,
    share: 1,
  },
  {
    ship: "royal-sovereign",
    target: "fougueux",
    from: SOVEREIGN_THROUGH + 0.35,
    until: 47,
    every: 2.4,
    share: 0.9,
  },
  // The Fougueux turns on the Belleisle as she comes up, and the Belleisle
  // goes through.
  {
    ship: "fougueux",
    target: "belleisle",
    from: fleet(12, 23),
    until: LAST,
    every: 3.3,
    share: 0.8,
  },
  {
    ship: "belleisle",
    target: "santa-ana",
    from: fleet(12, 28),
    until: 53,
    every: 2.3,
    share: 0.9,
  },
  {
    ship: "belleisle",
    target: "fougueux",
    from: fleet(12, 28, 30),
    until: LAST,
    every: 2.2,
    share: 0.9,
  },
  {
    ship: "monarca",
    target: "mars",
    from: fleet(12, 30),
    until: LAST,
    every: 3.9,
    share: 0.7,
  },
  {
    ship: "pluton",
    target: "mars",
    from: fleet(12, 33),
    until: LAST,
    every: 3.6,
    share: 0.8,
  },
  {
    ship: "mars",
    target: "pluton",
    from: fleet(12, 35),
    until: LAST,
    every: 2.2,
    share: 0.9,
  },
  {
    ship: "algesiras",
    target: "tonnant",
    from: fleet(12, 38),
    until: LAST,
    every: 3.5,
    share: 0.8,
  },
  {
    ship: "tonnant",
    target: "algesiras",
    from: fleet(12, 40),
    until: LAST,
    every: 2.1,
    share: 0.9,
  },
  // The allied centre and the van's weathermost ships on the Victory.
  {
    ship: "heros",
    target: VICTORY,
    from: BROADSIDES_OPEN,
    until: LAST,
    every: 3.6,
    share: 0.8,
  },
  {
    ship: "santisima-trinidad",
    target: VICTORY,
    from: BROADSIDES_OPEN + 0.2,
    until: LAST,
    every: 4.3,
    share: 0.8,
  },
  {
    ship: "redoutable",
    target: VICTORY,
    from: BROADSIDES_OPEN + 0.5,
    until: LAST,
    every: 3.2,
    share: 0.75,
  },
  {
    ship: "neptune-fr",
    target: VICTORY,
    from: BROADSIDES_OPEN + 0.8,
    until: LAST,
    every: 4.0,
    share: 0.7,
  },
  {
    ship: "san-leandro",
    target: VICTORY,
    from: BROADSIDES_OPEN + 1.1,
    until: LAST,
    every: 4.8,
    share: 0.6,
  },
  {
    ship: "san-agustin",
    target: VICTORY,
    from: BROADSIDES_OPEN + 0.4,
    until: LAST,
    every: 4.4,
    share: 0.6,
  },
  {
    ship: "san-francisco-de-asis",
    target: VICTORY,
    from: BROADSIDES_OPEN + 1.4,
    until: LAST,
    every: 5.0,
    share: 0.5,
  },
  {
    ship: "bucentaure",
    target: VICTORY,
    from: fleet(12, 30),
    until: LAST,
    every: 3.4,
    share: 0.85,
  },
];

/** A whole number from a string and a count, the same every time. */
function seedOf(text: string, n: number): number {
  let h = 2166136261 ^ n;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100000;
}

function build(): Shot[] {
  const out: Shot[] = [];
  GUNS.forEach((g, i) => {
    out.push({ ...g, kind: "gun", seed: seedOf(g.ship + g.target, i) });
  });
  for (const r of RULES) {
    let k = 0;
    for (let m = r.from; m <= r.until; k++) {
      const seed = seedOf(r.ship + r.target, k);
      out.push({
        minute: m,
        ship: r.ship,
        target: r.target,
        kind: "broadside",
        share: r.share,
        seed,
      });
      // No ship fires by the clock: each interval is a little longer or
      // shorter than her rate, by her own seed.
      m += r.every * (0.82 + 0.36 * ((seed % 1000) / 1000));
    }
  }
  return out.sort((a, b) => a.minute - b.minute);
}

/** Every shot of the scene's hour, in order of time. */
export const SHOTS: readonly Shot[] = build();

/** The single shots at the Victory, in order (the ranging shots and the first hit). */
export const RANGING: readonly Shot[] = SHOTS.filter(
  (s) => s.kind === "gun" && s.target === VICTORY && s.fall !== undefined,
);

/** The broadsides at the Victory, in order. */
export const AT_VICTORY: readonly Shot[] = SHOTS.filter(
  (s) => s.kind === "broadside" && s.target === VICTORY,
);

/**
 * A full broadside's ripple, seconds, from its first gun to its last: a
 * British ship's ran along her side in a few seconds; an allied ship's,
 * rolling on the beam swell, more raggedly (a liberty). The smoke's jets
 * and the shot's splashes both keep it, so each puff and its splash belong
 * together.
 */
export function rippleSeconds(british: boolean): number {
  return british ? 3.5 : 6;
}

/**
 * A round shot's flight, minutes: about 450 m/s over the water at these
 * ranges (a heavy gun's shot leaves at some 480 m/s and slows), so a shot
 * from 0.75 nm falls about three seconds after its smoke.
 */
export function flightMinutes(metres: number): number {
  return metres / 450 / 60;
}

/**
 * The air (history-notes, "Smoke, fire and the sea at noon"): light airs
 * from about west by south (toward 078°, as the ships' sails have it),
 * dying after the firing began to "a mere breath" by the break. The smoke
 * goes with it, east, away from the Victory, over and beyond the allied
 * hulls: toward this bearing, at this many knots at a minute (1.6 kn to
 * 12.05, falling evenly to 0.5 kn at 12.55; no source has a number: a
 * liberty).
 */
export const SMOKE_TOWARD = 78;
const DRIFT_FULL = 1.6;
const DRIFT_LAST = 0.5;

export function driftKnots(minute: number): number {
  const u = Math.min(1, Math.max(0, (minute - FIRST_GUN) / (LAST - FIRST_GUN)));
  return DRIFT_FULL + (DRIFT_LAST - DRIFT_FULL) * u;
}

/** Metres the air has carried what it holds from the scene's start to a minute (the integral of `driftKnots`). */
function driftTo(minute: number): number {
  const perMinute = NM / 60;
  const a = Math.min(minute, FIRST_GUN);
  const b = Math.min(Math.max(minute, FIRST_GUN), LAST);
  const c = Math.max(minute, LAST);
  const span = LAST - FIRST_GUN;
  const u = (b - FIRST_GUN) / span;
  // To the first gun at the full rate; then the falling line's own integral;
  // then, past the end, the last rate.
  const falling =
    span * (DRIFT_FULL * u + ((DRIFT_LAST - DRIFT_FULL) * u * u) / 2);
  return perMinute * (DRIFT_FULL * a + falling + DRIFT_LAST * (c - LAST));
}

/** Metres the air carries a thing between two minutes. */
export function driftBetween(from: number, to: number): number {
  return driftTo(to) - driftTo(from);
}

const DRIFT_DIR = bearingDir(SMOKE_TOWARD);
const PLACE_A: [number, number] = [0, 0];
const PLACE_B: [number, number] = [0, 0];

/**
 * Where a thing left at world point (`x`, `z`) at minute `from` stands at
 * minute `to`, in the world that rides with the Victory (`../space.ts`):
 * it falls astern as she sails on, and the air carries it downwind by
 * `air` of its drift (1 for smoke clear of the water, 0 for a ring of foam
 * on it). Written into `out` (x, z); nothing is allocated.
 */
export function carried(
  x: number,
  z: number,
  from: number,
  to: number,
  out: [number, number],
  air = 1,
): [number, number] {
  victoryPlaceAt(from, PLACE_A);
  victoryPlaceAt(to, PLACE_B);
  const d = DRIFT_DIR;
  const run = air * driftBetween(from, to);
  out[0] = x + (PLACE_A[0] - PLACE_B[0]) + d[0] * run;
  out[1] = z - (PLACE_A[1] - PLACE_B[1]) + d[2] * run;
  return out;
}
