import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 4's frames for the look's samples (A2;
 * `src/scenes/04-expects/look/frames.ts`, `space.ts`, `chrono.ts`), against
 * what the history's chronology computed (docs/history-notes.md, "The
 * camera's frames, computed for A2's samples"): from her side (28° before
 * her beam, the owner's decision 1 of 4 December 2026) the Victory's rig
 * fills three fifths of the frame's height; on her quarter it stands 16°
 * high in an 80° frame, with the head of the allied centre to the right of
 * her; the noon sun is behind the camera's side. And the chronology's
 * table read back at its minutes: the Téméraire right astern within a
 * ship's length at 12.20, the Bucentaure ahead at the end, her last swing.
 * `npm run test:unit`.
 *
 * The scene's modules use the bundler's paths, so they are bundled here
 * with esbuild and imported from memory (as tests/unit/fleets-camera.test.ts).
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

type V3 = [number, number, number];

interface Frame {
  bearing: number;
  distance: number;
  eye: { low: number; high: number };
  lookRight: number;
  vfov: number;
  horizon: { low: number; high: number };
}

interface Bundle {
  frames: Record<"side" | "quarter" | "bow", Frame>;
  heading: number;
  truck: number;
  sun: { azimuth: number; elevation: number };
  ships: (minute: number) => { id: string; range: number; bearing: number }[];
  victoryAt: (minute: number) => { heading: number; knots: number };
  minuteOf: (fleet: string) => number;
  nm: number;
  view: (id: string, eye: "low" | "high") => { eye: V3; look: number };
  pxPerMetre: (vfov: number, height: number, distance: number) => number;
  bearingDir: (deg: number) => V3;
  alongBearing: (from: V3, deg: number, metres: number) => V3;
  bearingOf: (from: V3, to: V3) => number;
  shipYaw: (heading: number) => number;
  skyDir: (azimuth: number, elevation: number) => V3;
}

async function load(): Promise<Bundle> {
  const entry = `
    import { FRAMES, frameView, pxPerMetre } from "@/scenes/04-expects/look/frames";
    import { minuteOf, shipsAt, victoryAt } from "@/scenes/04-expects/look/chrono";
    import { alongBearing, bearingDir, bearingOf, NM, shipYaw, skyDir } from "@/scenes/04-expects/look/space";
    import { VICTORY_HEADING, VICTORY_TYPE } from "@/scenes/04-expects/look/victory";
    export const bundle = {
      frames: FRAMES,
      heading: VICTORY_HEADING,
      truck: Math.max(...VICTORY_TYPE.spec.rig.masts.map((m) => m.truckY)),
      // Noon's sun (history-notes, "12.00": 43.2° up at 180°).
      sun: { azimuth: 180, elevation: 43.2 },
      ships: shipsAt,
      victoryAt,
      minuteOf,
      nm: NM,
      view: (id, eye) => frameView(FRAMES[id], eye, [0, 0, 0], VICTORY_HEADING),
      pxPerMetre,
      bearingDir,
      alongBearing,
      bearingOf,
      shipYaw,
      skyDir,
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

const RAD = Math.PI / 180;
/** The angle from a to b, degrees, −180 to 180 (+ clockwise, to the right). */
const turn = (a: number, b: number): number => ((b - a + 540) % 360) - 180;

describe("scene 4's frames for the look's samples", async () => {
  const b = await load();

  test("a true bearing points north at 0 and east at 90; a ship's yaw lays her head along her heading", () => {
    const n = b.bearingDir(0);
    const e = b.bearingDir(90);
    assert.ok(Math.abs(n[0]) < 1e-12 && Math.abs(n[2] + 1) < 1e-12);
    assert.ok(Math.abs(e[0] - 1) < 1e-12 && Math.abs(e[2]) < 1e-12);
    // Her +x after the yaw about the world's y: (cos a, 0, −sin a).
    for (const h of [0, 64.7, 90, 200]) {
      const a = b.shipYaw(h);
      const d = b.bearingDir(h);
      assert.ok(Math.abs(Math.cos(a) - d[0]) < 1e-12, `heading ${h}, x`);
      assert.ok(Math.abs(-Math.sin(a) - d[2]) < 1e-12, `heading ${h}, z`);
    }
    const p = b.alongBearing([10, 0, -5], 213, 400);
    assert.ok(Math.abs(b.bearingOf([10, 0, -5], p) - 213) < 1e-9);
    const s = b.skyDir(180, 43.2);
    assert.ok(
      s[2] > 0 && s[1] > 0 && Math.abs(s[0]) < 1e-12,
      "the noon sun stands in the south",
    );
  });

  test("from her side, 28° before her beam, her rig fills three fifths of the frame's height, at any size", () => {
    const f = b.frames.side;
    assert.equal(f.bearing, 62);
    for (const h of [1080, 1440]) {
      const share = (b.truck * b.pxPerMetre(f.vfov, h, f.distance)) / h;
      assert.ok(
        share > 0.57 && share < 0.63,
        `her rig is ${share.toFixed(3)} of the frame`,
      );
    }
  });

  test("every frame's eye stands off her starboard side, low by the water and from a little height", () => {
    const starboard = b.bearingDir(b.heading + 90);
    for (const id of ["side", "quarter", "bow"] as const) {
      const lo = b.view(id, "low");
      const hi = b.view(id, "high");
      assert.ok(lo.eye[0] * starboard[0] + lo.eye[2] * starboard[2] > 0, id);
      assert.ok(lo.eye[1] >= 2 && lo.eye[1] <= 5, `${id}: low`);
      assert.ok(
        hi.eye[1] >= 15 && hi.eye[1] <= 30,
        `${id}: from a little height`,
      );
      const d = Math.hypot(lo.eye[0], lo.eye[2]);
      assert.ok(Math.abs(d - b.frames[id].distance) < 1e-9);
    }
  });

  test("on her quarter her rig stands about 16° high in a frame about 80° across", () => {
    const f = b.frames.quarter;
    assert.equal(f.bearing, 150);
    assert.ok(Math.abs(f.distance - 0.12 * b.nm) < 2);
    const high = Math.atan(b.truck / f.distance) / RAD;
    assert.ok(
      high > 15 && high < 17,
      `her rig stands ${high.toFixed(1)}° high`,
    );
    const across =
      (2 * Math.atan(Math.tan((f.vfov * RAD) / 2) * (16 / 9))) / RAD;
    assert.ok(
      across > 78 && across < 82,
      `the frame is ${across.toFixed(1)}° across`,
    );
  });

  test("on her quarter the head of the allied centre stands in the frame, to the right of her", () => {
    const f = b.frames.quarter;
    const v = b.view("quarter", "low");
    const half = Math.atan(Math.tan((f.vfov * RAD) / 2) * (16 / 9)) / RAD;
    const her = turn(v.look, b.bearingOf(v.eye, [0, 0, 0]));
    assert.ok(
      her < 0 && her > -half,
      `she stands ${her.toFixed(1)}° off the frame's middle`,
    );
    const noon = b.ships(20);
    for (const id of ["heros", "santisima-trinidad", "bucentaure"]) {
      const s = noon.find((x) => x.id === id);
      assert.ok(s, id);
      const at = b.alongBearing([0, 0, 0], s.bearing, s.range);
      const off = turn(v.look, b.bearingOf(v.eye, at));
      assert.ok(off > her, `${id} is right of her`);
      assert.ok(
        Math.abs(off) < half,
        `${id} is in the frame, ${off.toFixed(1)}° off its middle`,
      );
    }
  });

  test("from her side, the noon sun is behind the camera's shoulder, 120° to 135° off its line", () => {
    const v = b.view("side", "low");
    const off = Math.abs(turn(v.look, b.sun.azimuth));
    assert.ok(
      off >= 120 && off <= 135,
      `the sun is ${off.toFixed(1)}° off the camera's line`,
    );
  });

  test("the chronology's table read back at its minutes", () => {
    assert.equal(b.minuteOf("11.40"), 0);
    assert.equal(b.minuteOf("12.00"), 20);
    assert.equal(b.minuteOf("12.55"), 75);
    // 12.00, Tizard's frame (history-notes): the Bucentaure 1.17 nm at 078°.
    const buc = b.ships(20).find((s) => s.id === "bucentaure");
    assert.ok(buc);
    assert.ok(Math.abs(buc.range / b.nm - 1.17) < 0.01, `${buc.range / b.nm}`);
    assert.ok(Math.abs(buc.bearing - 78) < 1, `${buc.bearing}`);
    // 12.20: the Téméraire right astern, within a ship's length.
    const tem = b.ships(40).find((s) => s.id === "temeraire");
    assert.ok(tem);
    assert.ok(tem.range < 90, `the Téméraire ${tem.range.toFixed(0)} m off`);
    assert.ok(
      Math.abs(turn(64.7 + 180, tem.bearing)) < 12,
      `at ${tem.bearing.toFixed(0)}°`,
    );
    // Her head: 064.7° to 12.30, her run about 076° after the bear-up, 095° after the last swing.
    assert.ok(Math.abs(b.victoryAt(20).heading - 64.7) < 0.1);
    assert.ok(Math.abs(b.victoryAt(65).heading - 76.2) < 0.5);
    assert.ok(Math.abs(b.victoryAt(75).heading - 95) < 0.1);
    const way = b.victoryAt(40).knots;
    assert.ok(way > 1.2 && way < 1.7, `her way ${way.toFixed(2)} kn`);
  });
});
