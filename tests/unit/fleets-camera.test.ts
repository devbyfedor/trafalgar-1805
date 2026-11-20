import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 3's camera and clock (A4 part 1; `src/scenes/03-fleets/camera.ts`,
 * `beats.ts`): the flight begins on scene 2's last frame and holds it
 * through the join; the clock never runs back and stands through its
 * holds; and the eye never passes through a ship: at every 1/200 of a
 * screen of the scroll it keeps clear of every ship's hull, sails and
 * rigging (a box about her: her length with her bowsprit and boom, her
 * yards' breadth with her studding sails, her trucks' height), by 100 m at
 * the least. `npm run test:unit`.
 *
 * Scene 2's modules use the bundler's paths, so the scene's are bundled
 * here with esbuild and imported from memory (as tests/unit/movements.test.ts).
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Bundle {
  length: number;
  join: number;
  ids: string[];
  clock: (screens: number) => number;
  /** The eye and the target at a screen: world km. */
  camera: (screens: number) => number[];
  /** Every ship at an hour: world km and degrees. */
  ships: (clock: number) => { x: number[]; y: number[]; heading: number[] };
  last: number[];
  /** Real metres a world km at the fleets' latitude. */
  metres: number;
}

async function load(): Promise<Bundle> {
  const entry = `
    import { Vector3 } from "three";
    import { CameraRig } from "@/components/chart/camera/rig";
    import { worldX, worldY } from "@/components/chart/geo/mercator";
    import { ROAD_FLIGHT } from "@/scenes/02-road/camera";
    import { FLEETS_JOIN, FLEETS_LENGTH } from "@/scenes/handoff";
    import { fleetsClock } from "@/scenes/03-fleets/beats";
    import { fleetsFlight } from "@/scenes/03-fleets/camera";
    import { Movements } from "@/scenes/03-fleets/movements";
    const moves = new Movements();
    const rig = new CameraRig(fleetsFlight(moves));
    const road = new CameraRig(ROAD_FLIGHT);
    const eye = new Vector3();
    const target = new Vector3();
    const places = moves.places();
    road.evaluate(1, eye, target);
    export const bundle = {
      length: FLEETS_LENGTH,
      join: FLEETS_JOIN,
      ids: [...moves.ids],
      clock: fleetsClock,
      last: [eye.x, eye.y, eye.z, target.x, target.y, target.z],
      metres: 1000 * Math.cos((36.15 * Math.PI) / 180),
      camera: (screens) => {
        rig.evaluate(screens / FLEETS_LENGTH, eye, target);
        return [eye.x, eye.y, eye.z, target.x, target.y, target.z];
      },
      ships: (clock) => {
        moves.at(clock, places);
        return {
          x: Array.from(places.lon, worldX),
          y: Array.from(places.lat, worldY),
          heading: Array.from(places.heading),
        };
      },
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

/** A ship's box, m: half her length with her bowsprit and boom, half her yards' breadth with studding sails, her trucks' height. */
const HALF_LENGTH = 55;
const HALF_BREADTH = 22;
const HEIGHT = 68;
/** The least the eye keeps from any ship's box, m. */
const CLEAR = 100;

describe("scene 3's camera and clock", async () => {
  const b = await load();

  test("the flight begins on scene 2's last frame and holds it through the join", () => {
    for (const s of [0, b.join / 2, b.join]) {
      const c = b.camera(s);
      for (let k = 0; k < 6; k++)
        assert.ok(
          Math.abs(c[k] - b.last[k]) < 1e-9,
          `at ${s} screens the camera's ${k} is ${c[k]}, scene 2's ${b.last[k]}`,
        );
    }
  });

  test("the clock runs from 6.00 to 11.40, never back, and stands through its holds", () => {
    assert.equal(b.clock(0), 6);
    assert.equal(b.clock(b.join), 6);
    assert.ok(Math.abs(b.clock(b.length) - (11 + 40 / 60)) < 1e-9);
    let last = b.clock(0);
    for (let s = 0; s <= b.length + 1e-9; s += 0.01) {
      const c = b.clock(s);
      assert.ok(c >= last - 1e-12, `the clock runs back at ${s} screens`);
      last = c;
    }
    // The plan, and the review's passes with the two close-ups' places.
    assert.equal(b.clock(8.2), b.clock(9.2));
    assert.equal(b.clock(10.4), b.clock(15.3));
  });

  test("the eye never passes through a ship, her sails or her rigging", () => {
    let least = Number.POSITIVE_INFINITY;
    let where = "";
    let low = Number.POSITIVE_INFINITY;
    for (let s = b.join; s <= b.length + 1e-9; s += 1 / 200) {
      const c = b.camera(s);
      low = Math.min(low, c[2] * b.metres);
      const ships = b.ships(b.clock(s));
      for (let i = 0; i < b.ids.length; i++) {
        const h = (ships.heading[i] * Math.PI) / 180;
        const dx = (c[0] - ships.x[i]) * b.metres;
        const dy = (c[1] - ships.y[i]) * b.metres;
        // Along her keel and across it.
        const along = dx * Math.sin(h) + dy * Math.cos(h);
        const across = dx * Math.cos(h) - dy * Math.sin(h);
        const d = Math.hypot(
          Math.max(0, Math.abs(along) - HALF_LENGTH),
          Math.max(0, Math.abs(across) - HALF_BREADTH),
          Math.max(0, c[2] * b.metres - HEIGHT),
        );
        if (d < least) {
          least = d;
          where = `${b.ids[i]} at ${s.toFixed(3)} screens`;
        }
      }
    }
    console.log(
      `the eye's least distance from a ship's box: ${least.toFixed(0)} m (${where}); its least height ${low.toFixed(0)} m`,
    );
    assert.ok(
      least >= CLEAR,
      `the eye comes within ${least.toFixed(0)} m of ${where}`,
    );
    assert.ok(low >= 40, `the eye comes down to ${low.toFixed(0)} m`);
  });
});
