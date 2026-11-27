import { DAWN, type Ship } from "@/scenes/02-road/fleets";
import { shipId } from "./ids";
import {
  MOVES,
  MOVES_FROM,
  MOVES_KNOTS,
  MOVES_NM_PER_LON,
  MOVES_STEP,
  MOVES_TO,
} from "./movements.data";

/**
 * Scene 3's paths (A3 part 3): where every ship of scene 2's last frame is,
 * and how she heads, at any hour of the story's clock from 6.00 to 11.40.
 * The knots are generated from the join's data and rules
 * (`movements.data.ts`, `npm run data:movements`); here they are eased
 * between, with a spline through them, so a ship's place and heading never
 * step and her speed never jumps. At 6.00 every ship stands where scene 2's
 * last frame has her, to the bit: her place and heading are scene 2's own
 * (`DAWN`) plus what she has moved since, which is nothing then.
 *
 * What is the research's and what is interpolated: `docs/decisions.md`,
 * "A3 part 3"; `docs/research/scene-03/continuity.md`.
 */

/** The story's clock at the paths' two ends, hours (fleet time). */
export const MORNING = { from: MOVES_FROM, to: MOVES_TO } as const;

/**
 * The states of the morning a ship's drawing has, by the clock
 * (`sprites/keys.ts`, `STATES`): "morning" is the forenoon's sails in the
 * dawn's light (`morningState`).
 */
export type MorningState = "dawn" | "forenoon" | "approach" | "morning";

export interface FleetPlaces {
  /** Degrees. */
  lon: Float64Array;
  lat: Float64Array;
  /** Degrees from north, 0 to 360. */
  heading: Float32Array;
}

function numbers(run: string): Float32Array {
  const parts = run.split(" ");
  if (parts.length !== MOVES_KNOTS)
    throw new Error(`a run of ${parts.length} knots, not ${MOVES_KNOTS}`);
  return Float32Array.from(parts, Number);
}

/** A run of knots eased at `u` knots from its start (a Catmull-Rom spline; the generator's own, `eased`). */
function eased(a: Float32Array, u: number): number {
  const n = a.length;
  const i = Math.min(n - 2, Math.max(0, Math.floor(u)));
  const f = u - i;
  const p1 = a[i];
  const p2 = a[i + 1];
  const p0 = i > 0 ? a[i - 1] : 2 * p1 - p2;
  const p3 = i + 2 < n ? a[i + 2] : 2 * p2 - p1;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * f +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f +
      (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f)
  );
}

export class Movements {
  /** In scene 2's order at dawn (`DAWN`). */
  readonly ships: readonly Ship[];
  readonly ids: readonly string[];
  private readonly lon0: Float64Array;
  private readonly lat0: Float64Array;
  private readonly heading0: Float32Array;
  private readonly x: Float32Array[] = [];
  private readonly y: Float32Array[] = [];
  private readonly h: Float32Array[] = [];

  constructor() {
    const ships: Ship[] = [];
    const ids: string[] = [];
    const n = DAWN.size;
    this.lon0 = new Float64Array(n);
    this.lat0 = new Float64Array(n);
    this.heading0 = new Float32Array(n);
    let i = 0;
    for (const [ship, berth] of DAWN) {
      const id = shipId(ship);
      const run = MOVES[id];
      if (!run) throw new Error(`no path for ${ship.name} (${id})`);
      ships.push(ship);
      ids.push(id);
      this.lon0[i] = berth.lon;
      this.lat0[i] = berth.lat;
      this.heading0[i] = berth.heading;
      this.x.push(numbers(run[0]));
      this.y.push(numbers(run[1]));
      this.h.push(numbers(run[2]));
      i++;
    }
    this.ships = ships;
    this.ids = ids;
  }

  /** Room for `at`'s answer. */
  places(): FleetPlaces {
    const n = this.ids.length;
    return {
      lon: new Float64Array(n),
      lat: new Float64Array(n),
      heading: new Float32Array(n),
    };
  }

  /** Every ship at an hour of the story's clock (held at the paths' ends); allocates nothing. */
  at(clock: number, out: FleetPlaces): void {
    const t = Math.min(MOVES_TO, Math.max(MOVES_FROM, clock));
    const u = ((t - MOVES_FROM) * 60) / MOVES_STEP;
    for (let i = 0; i < this.ids.length; i++) {
      out.lon[i] = this.lon0[i] + eased(this.x[i], u) / 1e4 / MOVES_NM_PER_LON;
      out.lat[i] = this.lat0[i] + eased(this.y[i], u) / 1e4 / 60;
      const h = this.heading0[i] + eased(this.h[i], u) / 10;
      out.heading[i] = ((h % 360) + 360) % 360;
    }
  }
}

/**
 * The hour at which every drawing takes the forenoon's light (the owner's
 * decision of 20 November 2026, session 58; docs/decisions.md, "A4 part 4,
 * second half", item 3): the dawn's is kept until the camera rises over the
 * wear, and the change is made while every ship is her glyph, seen from
 * above. The clock reads 7.90 at screen 5.84 of the scroll (`beats.ts`):
 * no ship shows a drawing from screen 5.75 to 5.95 at 2560×1440 and from
 * 5.8 on at 1280×720, by `.claude/s60/glyph-rise.mjs` on the production
 * build (tests/unit/fleets-light.test.ts holds the screen to that window).
 */
export const FORENOON_LIGHT_AT = 7.9;

/**
 * The hour a ship's drawing shows, by the clock: dawn's sails and light to
 * about 7.00 (the British made more sail after bearing up, from about 6.50
 * to 7.30; the sun is held until about 6.50); then the forenoon's sails in
 * the dawn's light ("morning") until the camera has risen over the wear
 * (FORENOON_LIGHT_AT), every ship at once while all are glyphs; the
 * forenoon's sails and light from then; the approach's from about 11.30 (the
 * British colours; A2's three moments of a ship). Each ship changes her
 * sails at her own minute (`spread`, 0 to 1, hers), as a fleet's ships do:
 * to the forenoon's within the half hour from 6.55 to 7.25 (the research's
 * "from about 6.50 to 7.30", after the sun's hold ends at 6.50), to the
 * approach's colours within twelve minutes. The drawings have the dawn's
 * light and the forenoon's, no third (the owner's decision), while the
 * chart's own light moves by the clock (`light.ts`).
 */
export function morningState(clock: number, spread: number): MorningState {
  if (clock < 6.92 + 0.5 * spread) return "dawn";
  if (clock < FORENOON_LIGHT_AT) return "morning";
  if (clock < 11.45 + 0.2 * spread) return "forenoon";
  return "approach";
}
