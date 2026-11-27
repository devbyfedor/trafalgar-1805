import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 3's sun by the story's clock (A4 part 2; `src/scenes/03-fleets/
 * light.ts`): held where scene 2's last frame has it until 6.50, then the
 * computed table's (docs/history-notes.md, "Weather and light through the
 * morning", "The sun at the beats"), row for row, without a step and never
 * back. `npm run test:unit`.
 *
 * The module uses the bundler's paths, so it is bundled here with esbuild
 * and imported from memory (as tests/unit/fleets-camera.test.ts).
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Bundle {
  held: number;
  sun: (clock: number) => [number, number];
  lightAt: number;
  clockAt: (screens: number) => number;
  state: (clock: number, spread: number) => string;
}

async function load(): Promise<Bundle> {
  const entry = `
    import { SUN_HELD_TO, sunAt } from "@/scenes/03-fleets/light";
    import { fleetsClock } from "@/scenes/03-fleets/beats";
    import { FORENOON_LIGHT_AT, morningState } from "@/scenes/03-fleets/movements";
    export const bundle = {
      held: SUN_HELD_TO,
      sun: sunAt,
      lightAt: FORENOON_LIGHT_AT,
      clockAt: fleetsClock,
      state: morningState,
    };
  `;
  const out = await build({
    stdin: { contents: entry, resolveDir: ROOT, loader: "ts" },
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    tsconfig: path.join(ROOT, "tsconfig.json"),
    logLevel: "silent",
  });
  const url = `data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`;
  return ((await import(url)) as { bundle: Bundle }).bundle;
}

/** The history notes' table from 7.00: fleet time, altitude, azimuth. */
const TABLE: readonly (readonly [number, number, number])[] = [
  [7, 5.7, 107.4],
  [7.5, 11.3, 112.2],
  [8, 16.8, 117.2],
  [9, 26.9, 128.8],
  [10, 35.4, 143.0],
  [11, 41.1, 160.3],
  [11.5, 42.7, 170.0],
  [11 + 40 / 60, 43.0, 173.3],
];

describe("scene 3's sun by the clock", async () => {
  const b = await load();

  test("held at scene 2's last frame's, 4.1° up at 102.5°, until 6.50", () => {
    assert.equal(b.held, 6 + 50 / 60);
    for (const clock of [6, 6.25, 6.5, 6.75, b.held]) {
      const [alt, az] = b.sun(clock);
      assert.equal(alt, 4.1, `altitude at ${clock}`);
      assert.equal(az, 102.5, `azimuth at ${clock}`);
    }
  });

  test("the computed table's at each of its hours from 7.00", () => {
    for (const [clock, alt, az] of TABLE) {
      const s = b.sun(clock);
      assert.ok(Math.abs(s[0] - alt) < 1e-9, `altitude at ${clock}: ${s[0]}`);
      assert.ok(Math.abs(s[1] - az) < 1e-9, `azimuth at ${clock}: ${s[1]}`);
    }
  });

  test("never back and without a step: at most 0.7° of azimuth and 0.25° of altitude a minute (the hand-over takes up 4.9° over the ten minutes to 7.00)", () => {
    let last = b.sun(6);
    let worstAz = 0;
    let worstAlt = 0;
    for (let m = 1; m <= 340; m++) {
      const s = b.sun(6 + m / 60);
      const dAlt = s[0] - last[0];
      const dAz = s[1] - last[1];
      assert.ok(
        dAlt >= -1e-9 && dAz >= -1e-9,
        `the sun goes back at 6.00 + ${m} min`,
      );
      worstAlt = Math.max(worstAlt, dAlt);
      worstAz = Math.max(worstAz, dAz);
      last = s;
    }
    assert.ok(worstAz <= 0.7, `azimuth ${worstAz.toFixed(3)}° in a minute`);
    assert.ok(worstAlt <= 0.25, `altitude ${worstAlt.toFixed(3)}° in a minute`);
  });
});

/**
 * The drawings' light (A4 part 4, second half, item 3; the owner's decision
 * of session 58): the dawn's kept until the camera has risen over the wear,
 * and the change to the forenoon's made at once for every ship while all
 * are glyphs: at the screens where no ship shows a drawing at 1280×720 (from
 * 5.8) and at 2560×1440 (5.75 to 5.95), by .claude/s60/glyph-rise.mjs on the
 * production build of 884089a.
 */
describe("scene 3's drawings' light by the clock", async () => {
  const b = await load();

  test("the change to the forenoon's light falls where every ship is her glyph (screens 5.8 to 5.95)", () => {
    assert.ok(
      b.clockAt(5.8) < b.lightAt,
      `the clock at 5.8: ${b.clockAt(5.8)}`,
    );
    assert.ok(
      b.clockAt(5.95) > b.lightAt,
      `the clock at 5.95: ${b.clockAt(5.95)}`,
    );
  });

  test("the forenoon's sails in the dawn's light from the sails' change to it, every ship", () => {
    for (const spread of [0, 0.5, 1]) {
      assert.equal(b.state(6.9, spread), "dawn");
      assert.equal(b.state(7.45, spread), "morning");
      assert.equal(b.state(b.lightAt - 1e-6, spread), "morning");
      assert.equal(b.state(b.lightAt, spread), "forenoon");
      assert.equal(b.state(11, spread), "forenoon");
      assert.equal(b.state(11.7, spread), "approach");
    }
  });
});
