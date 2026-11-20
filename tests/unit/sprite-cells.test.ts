import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 3's ships' drawings against the atlas's cells (review of 20
 * November 2026, findings 1.3a and 4.2): for every look of the roster,
 * every state of the morning, every heading's step, every step of the eye's
 * depression, every bearing of the plan's mix and the bearings half way
 * between, and every drawn size, the drawing's box (`look/draw.ts`,
 * `frameOf`) fits its size's cell (`sprites/cells.ts`). A drawing that did
 * not fit was thrown away and asked for again without end.
 *
 * The look's modules use the bundler's paths, so they are bundled here
 * with esbuild and imported from memory. `npm run test:unit`.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Frame {
  w: number;
  h: number;
  ox: number;
  oy: number;
  x: number;
  y: number;
  cw: number;
  ch: number;
}

interface Bundle {
  CELLS: readonly { px: number; w: number; h: number }[];
  STATES: readonly string[];
  DEPRESSIONS: readonly number[];
  BEARINGS: number;
  HEADING_STEP: number;
  looks: { ship: string; key: string; truck: number }[];
  reach(ship: string, state: string, heading: number): unknown;
  frame(
    ship: string,
    state: string,
    heading: number,
    bearing: number,
    depression: number,
    truckPx: number,
    reach: unknown,
  ): Frame;
}

const entry = `
import { shipLook } from "./src/scenes/03-fleets/look/catalog";
import { frameOf, reachOf } from "./src/scenes/03-fleets/look/draw";
import { CELLS } from "./src/scenes/03-fleets/sprites/cells";
import { BEARINGS, DEPRESSIONS, HEADING_STEP, lookRegistry, STATES } from "./src/scenes/03-fleets/sprites/keys";
import { viewFor } from "./src/scenes/03-fleets/sprites/paint";
export { BEARINGS, CELLS, DEPRESSIONS, HEADING_STEP, STATES };
export const looks = lookRegistry().looks.map((l) => ({ ship: l.ship, key: l.key, truck: l.truck }));
export function reach(ship, state, heading) {
  const look = shipLook(ship);
  return reachOf(look.type, look.moments[state], heading);
}
export function frame(ship, state, heading, bearing, depression, truckPx, reach) {
  const { sv, k } = viewFor({ ship, state, heading, bearing, depression, truckPx, colour: 1 });
  return frameOf(sv, k, reach);
}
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
const S = (await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`
)) as Bundle;

describe("scene 3: a ship's drawing fits its cell of the atlas", () => {
  test("the roster has its looks, and the cells their sizes", () => {
    assert.ok(S.looks.length >= 16, `${S.looks.length} looks`);
    assert.equal(S.CELLS.length, 4);
    assert.equal(S.BEARINGS, 32);
  });

  test("every look, state, heading, depression, bearing and size", () => {
    const over: string[] = [];
    let count = 0;
    // The fullest drawing of each size, as shares of its cell.
    const fullest = S.CELLS.map(() => ({ w: 0, h: 0 }));
    const step = 360 / S.BEARINGS / 2;
    for (const look of S.looks)
      for (const state of S.STATES)
        for (let hb = 0; hb < 360 / S.HEADING_STEP; hb++) {
          const heading = hb * S.HEADING_STEP;
          const reach = S.reach(look.ship, state, heading);
          for (const dep of S.DEPRESSIONS)
            for (let b = 0; b < S.BEARINGS * 2; b++)
              for (let c = 0; c < S.CELLS.length; c++) {
                const cell = S.CELLS[c];
                const f = S.frame(
                  look.ship,
                  state,
                  heading,
                  b * step,
                  dep,
                  cell.px,
                  reach,
                );
                count++;
                fullest[c].w = Math.max(fullest[c].w, f.cw / cell.w);
                fullest[c].h = Math.max(fullest[c].h, f.ch / cell.h);
                assert.ok(
                  f.cw > 0 && f.ch > 0 && f.x >= 0 && f.y >= 0,
                  "an empty box",
                );
                assert.ok(
                  f.x + f.cw <= f.w && f.y + f.ch <= f.h,
                  "a box outside its canvas",
                );
                if (f.cw > cell.w || f.ch > cell.h)
                  over.push(
                    `${look.ship} ${state} heading ${heading} bearing ${b * step} depression ${dep} at ${cell.px} px: ${f.cw} × ${f.ch} over ${cell.w} × ${cell.h}`,
                  );
              }
        }
    console.log(
      `${count} drawings' boxes; the fullest, as shares of the cell (width, height): ${fullest
        .map(
          (m, c) => `${S.CELLS[c].px} px ${m.w.toFixed(3)}, ${m.h.toFixed(3)}`,
        )
        .join("; ")}`,
    );
    assert.equal(
      over.length,
      0,
      `${over.length} drawings over their cells, the first:\n${over.slice(0, 8).join("\n")}`,
    );
  });
});
