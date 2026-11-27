import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 3's paths (A3 part 3; `src/scenes/03-fleets/movements.ts` and its
 * generated knots): every ship of scene 2's last frame has a path; at 6.00
 * she stands where scene 2 left her, to the bit; no two ships come within
 * 130 m of each other at any quarter of a minute of the morning (centre to
 * centre: more than two of the longest hulls end to end); no ship's place,
 * speed or heading jumps; the two columns end on their two ships.
 * `npm run test:unit`.
 *
 * Scene 2's module uses the bundler's paths, so the paths are bundled here
 * with esbuild and imported from memory.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Bundle {
  ids: string[];
  sides: string[];
  dawn: { lon: number; lat: number; heading: number }[];
  from: number;
  to: number;
  nmPerLon: number;
  at: (clock: number) => { lon: number[]; lat: number[]; heading: number[] };
}

const entry = `
import { DAWN } from "./src/scenes/02-road/fleets";
import { MOVES_NM_PER_LON } from "./src/scenes/03-fleets/movements.data";
import { MORNING, Movements } from "./src/scenes/03-fleets/movements";
const moves = new Movements();
const out = moves.places();
export const ids = [...moves.ids];
export const sides = moves.ships.map((s) => s.side);
export const dawn = [...DAWN.values()].map((b) => ({ lon: b.lon, lat: b.lat, heading: b.heading }));
export const from = MORNING.from;
export const to = MORNING.to;
export const nmPerLon = MOVES_NM_PER_LON;
export const at = (clock) => {
  moves.at(clock, out);
  return { lon: [...out.lon], lat: [...out.lat], heading: [...out.heading] };
};
`;

const bundled = await build({
  stdin: { contents: entry, resolveDir: ROOT, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  target: "es2022",
  alias: { "@": path.join(ROOT, "src") },
  logLevel: "error",
});
const M = (await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`
)) as Bundle;

/** Nautical miles east and north of the first ship's dawn place. */
const nm = (lon: number, lat: number): [number, number] => [
  (lon - M.dawn[0].lon) * M.nmPerLon,
  (lat - M.dawn[0].lat) * 60,
];
const turn = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180;
const hm = (h: number) =>
  `${Math.floor(h)}.${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;

describe("scene 3: the fleets' paths from dawn to 11.40", () => {
  test("73 ships, each with a path, from 6.00 to 11.40", () => {
    assert.equal(M.ids.length, 73);
    assert.equal(M.from, 6);
    assert.ok(Math.abs(M.to - (11 + 40 / 60)) < 1e-9);
  });

  test("at 6.00 every ship stands where scene 2's last frame has her, to the bit", () => {
    const p = M.at(M.from);
    for (let i = 0; i < M.ids.length; i++) {
      assert.equal(p.lon[i], M.dawn[i].lon, `${M.ids[i]}: longitude`);
      assert.equal(p.lat[i], M.dawn[i].lat, `${M.ids[i]}: latitude`);
      assert.equal(
        p.heading[i],
        Math.fround(M.dawn[i].heading),
        `${M.ids[i]}: heading`,
      );
    }
  });

  test("no two ships within 130 m of each other at any quarter of a minute", () => {
    let least = Number.POSITIVE_INFINITY;
    let where = "";
    const steps = Math.round((M.to - M.from) * 240);
    for (let k = 0; k <= steps; k++) {
      const clock = M.from + k / 240;
      const p = M.at(clock);
      const at = p.lon.map((lon, i) => nm(lon, p.lat[i]));
      for (let i = 0; i < at.length; i++)
        for (let j = i + 1; j < at.length; j++) {
          const d = Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]);
          if (d < least) {
            least = d;
            where = `${M.ids[i]} and ${M.ids[j]} at ${hm(clock)}`;
          }
        }
    }
    assert.ok(
      least * 1852 >= 130,
      `${where}: ${Math.round(least * 1852)} m apart`,
    );
  });

  test("no ship's place, speed or heading jumps (every tenth of a minute)", () => {
    // A tenth of a minute of the clock: under 5 m of way at 2.6 kn.
    const dt = 1 / 600;
    const steps = Math.round((M.to - M.from) / dt);
    let before = M.at(M.from);
    let speed: number[] | null = null;
    let worstKn = 0;
    let worstJump = 0;
    let worstTurn = 0;
    let who = "";
    for (let k = 1; k <= steps; k++) {
      const now = M.at(M.from + k * dt);
      const kn = now.lon.map((lon, i) => {
        const a = nm(before.lon[i], before.lat[i]);
        const b = nm(lon, now.lat[i]);
        return Math.hypot(b[0] - a[0], b[1] - a[1]) / dt;
      });
      for (let i = 0; i < kn.length; i++) {
        worstKn = Math.max(worstKn, kn[i]);
        const t = Math.abs(turn(now.heading[i], before.heading[i]));
        worstTurn = Math.max(worstTurn, t);
        if (speed) {
          const jump = Math.abs(kn[i] - speed[i]);
          if (jump > worstJump) {
            worstJump = jump;
            who = `${M.ids[i]} at ${hm(M.from + k * dt)}`;
          }
        }
      }
      speed = kn;
      before = now;
    }
    // The fastest ship is the Africa, 2.6 kn; the logs' best is 3.
    assert.ok(worstKn <= 3, `a ship makes ${worstKn.toFixed(2)} kn`);
    // A ship's speed changes by under a twentieth of a knot in six seconds
    // of the clock (single precision's own noise is a hundredth): half a
    // knot a minute at the most, where a ship gives way to another.
    assert.ok(
      worstJump <= 0.05,
      `${who}: her speed changes by ${worstJump.toFixed(3)} kn in a tenth of a minute`,
    );
    // The quickest turn is the wear: about 21 degrees a minute.
    assert.ok(
      worstTurn <= 2.5,
      `a heading turns ${worstTurn.toFixed(2)} degrees in a tenth of a minute`,
    );
  });

  test("the columns end on their two ships: the Victory on the Bucentaure, the Royal Sovereign on the Santa Ana", () => {
    const p = M.at(M.to);
    const at = (id: string) => {
      const i = M.ids.indexOf(id);
      assert.ok(i >= 0, id);
      return nm(p.lon[i], p.lat[i]);
    };
    const from = (a: string, b: string) => {
      const [ax, ay] = at(a);
      const [bx, by] = at(b);
      return {
        nm: Math.hypot(bx - ax, by - ay),
        deg: ((Math.atan2(bx - ax, by - ay) * 180) / Math.PI + 360) % 360,
      };
    };
    // The join's numbers at 11.40 (continuity.md, "For the scene").
    const b = from("victory", "bucentaure");
    assert.ok(Math.abs(b.nm - 1.64) < 0.02, `the Bucentaure ${b.nm} nm`);
    assert.ok(Math.abs(b.deg - 84) < 1.5, `the Bucentaure on ${b.deg}`);
    const s = from("royal-sovereign", "santa-ana");
    assert.ok(Math.abs(s.nm - 1.38) < 0.02, `the Santa Ana ${s.nm} nm`);
    assert.ok(Math.abs(s.deg - 97) < 1.5, `the Santa Ana on ${s.deg}`);
  });

  test("the allied fleet has worn by 9.00: every ship of the line heads north", () => {
    const early = M.at(8);
    const late = M.at(9);
    let n = 0;
    for (let i = 0; i < M.ids.length; i++) {
      if (M.sides[i] !== "combined") continue;
      n++;
      // South (160 to 205 degrees, the research's range, and a frigate on her own way) before it.
      assert.ok(
        Math.abs(turn(early.heading[i], 187)) <= 90,
        `${M.ids[i]} heads ${early.heading[i].toFixed(0)} at 8.00`,
      );
      assert.ok(
        Math.abs(turn(late.heading[i], 350)) <= 90,
        `${M.ids[i]} heads ${late.heading[i].toFixed(0)} at 9.00`,
      );
    }
    assert.equal(n, 40);
  });
});
