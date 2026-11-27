import type { Chart } from "@/components/chart/engine/Chart";
import type { LightBlend } from "@/components/chart/light/states";
import { monotoneCurve } from "@/lib/curve";

/**
 * The light of scene 3's morning by the story's clock (docs/history-notes.md,
 * "Weather and light through the morning"; docs/decisions.md, "Scene 3, A4
 * part 2", "The light of the whole morning").
 *
 * - **The sun** stands where scene 2's last frame has it, 4.1° up at 102.5°,
 *   until 6.50 (the owner's decision of 18 November 2026: the held sun of the
 *   first hour); then it follows the computed table, taken up over the ten
 *   minutes to 7.00 without a jump, and on through its rows to 11.40.
 * - **The sky, the haze and the sea** go from the chart's dawn state (scene
 *   2's last frame, held as long as the sun) through the morning's (about
 *   8.00) to the forenoon's (11.00), and stay the forenoon's to 11.40:
 *   between 11.00 and 11.40 the sun climbs under two degrees.
 *
 * Until 6.50 nothing is set here: the light is the one scene 2's director
 * set for its last frame.
 */

/** The hour to which the dawn's light is held. */
export const SUN_HELD_TO = 6 + 50 / 60;

/** Fleet time (hours), the sun's altitude and azimuth (degrees): the held dawn, then the table's rows. */
const SUN: readonly (readonly [number, number, number])[] = [
  [SUN_HELD_TO, 4.1, 102.5],
  [7, 5.7, 107.4],
  [7.5, 11.3, 112.2],
  [8, 16.8, 117.2],
  [9, 26.9, 128.8],
  [10, 35.4, 143.0],
  [11, 41.1, 160.3],
  [11.5, 42.7, 170.0],
  [11 + 40 / 60, 43.0, 173.3],
];

const altitude = monotoneCurve(
  SUN.map(([h, alt]) => [h, alt] as const),
  ["rest", "secant"],
);
const azimuth = monotoneCurve(
  SUN.map(([h, , az]) => [h, az] as const),
  ["rest", "secant"],
);
/** The states' share by the hour: 0 the dawn's, 1 the morning's, 2 the forenoon's. */
const palette = monotoneCurve(
  [
    [SUN_HELD_TO, 0],
    [8, 1],
    [11, 2],
  ],
  "rest",
);

const RAD = Math.PI / 180;
/** This frame's sun, for `setSun` (no closure made a frame). */
let az = 0;
let alt = 0;

const setSun = (light: LightBlend): void => {
  const a = az * RAD;
  const e = alt * RAD;
  light.sunDir.set(
    Math.sin(a) * Math.cos(e),
    Math.cos(a) * Math.cos(e),
    Math.sin(e),
  );
};

/** The sun at an hour of the clock: [altitude, azimuth], degrees (checks). */
export function sunAt(clock: number): [number, number] {
  return [altitude(clock), azimuth(clock)];
}

/**
 * Sets the chart's light for an hour of the story's clock, over the light
 * scene 2's director has just set for its last frame; allocates nothing.
 */
export function morningLight(chart: Chart, clock: number): void {
  if (clock <= SUN_HELD_TO) return;
  az = azimuth(clock);
  alt = altitude(clock);
  const share = palette(clock);
  if (share < 1) chart.setLightWith("dawn", "morning", share, setSun);
  else
    chart.setLightWith("morning", "forenoon", Math.min(1, share - 1), setSun);
}
