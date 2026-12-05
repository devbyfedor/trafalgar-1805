import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 4 on the site (A3 part 1; `src/scenes/04-expects/`): its clock,
 * its captions' places, its camera's path and its ships, by the scroll.
 * - No ship on another: at every quarter of a fleet minute of the scene
 *   every two ships' hulls (her waterline's length by her breadth, about
 *   her middle and along her head) stand apart, the Victory's among them
 *   (scene 3's rule for its fleets' paths, the brief's "no ship on
 *   another").
 * - The camera stays outside every ship and above the water, and keeps
 *   clear of every hull (the brief: outside and with her; "compose round
 *   her, never through her").
 * - Through the join the camera stands at the chart's own last view.
 * - The clock runs on from 11.40 to 12.55 and never back; the captions
 *   come one at a time inside the scene; the date line's hour.
 * `npm run test:unit`. Bundled with esbuild and imported from memory.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface ShipAt {
  id: string;
  x: number;
  z: number;
  heading: number;
}
interface View {
  eye: [number, number, number];
  look: number;
  pitch: number;
  vfov: number;
  horizon: number;
}
interface Bundle {
  length: number;
  join: number;
  alive: readonly [number, number];
  clock: (s: number) => number;
  captions: Record<string, readonly [number, number, number, number]>;
  card: { in: readonly [number, number]; out: readonly [number, number] };
  hourText: (minute: number) => string;
  shipsAt: (minute: number) => ShipAt[];
  heading: (minute: number) => number;
  form: (id: string) => { length: number; beam: number } | null;
  chart: () => View;
  camera: (chart: View) => {
    viewAt: (s: number, heading: number, out: View) => View;
  };
}

async function load(): Promise<Bundle> {
  const entry = `
    import * as b from "@/scenes/04-expects/beats";
    import { EXPECTS_JOIN } from "@/scenes/handoff";
    import { hourText } from "@/scenes/04-expects/content";
    import { shipsAt, victoryAt } from "@/scenes/04-expects/look/chrono";
    import { shipLook } from "@/scenes/03-fleets/look/catalog";
    import { VICTORY_TYPE } from "@/scenes/04-expects/look/victory";
    import { chartView, ExpectsCamera } from "@/scenes/04-expects/camera";
    const form = (id) => {
      const t = id === "victory" ? VICTORY_TYPE : shipLook(id)?.type;
      return t ? { length: t.spec.hull.waterlineLength, beam: t.form.beam } : null;
    };
    export const bundle = {
      length: b.EXPECTS_LENGTH, join: EXPECTS_JOIN, alive: b.JOIN.alive,
      clock: b.expectsClock, captions: b.EXPECTS_CAPTIONS, card: b.EXPECTS_CARD,
      hourText, shipsAt, heading: (m) => victoryAt(m).heading, form,
      chart: chartView, camera: (v) => new ExpectsCamera(v),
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
/** A hull's corners on the water: her middle, her head, her length and breadth. */
function corners(x: number, z: number, heading: number, l: number, w: number) {
  const a = [Math.sin(heading * RAD), -Math.cos(heading * RAD)];
  const s = [-a[1], a[0]];
  return [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ].map(([u, v]) => [
    x + (a[0] * u * l) / 2 + (s[0] * v * w) / 2,
    z + (a[1] * u * l) / 2 + (s[1] * v * w) / 2,
  ]);
}
/** Whether two convex quads overlap (separating axes). */
function overlap(p: number[][], q: number[][]): boolean {
  for (const poly of [p, q])
    for (let i = 0; i < 4; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % 4];
      const n = [y2 - y1, x1 - x2];
      const proj = (r: number[][]) => r.map(([x, y]) => x * n[0] + y * n[1]);
      const a = proj(p);
      const b = proj(q);
      if (Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a))
        return false;
    }
  return true;
}
/** Distance from a point to a hull's quad (0 inside). */
function toHull(px: number, pz: number, quad: number[][]): number {
  let pos = 0;
  let neg = 0;
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = quad[i];
    const [x2, y2] = quad[(i + 1) % 4];
    const cross = (x2 - x1) * (pz - y1) - (y2 - y1) * (px - x1);
    if (cross > 0) pos++;
    if (cross < 0) neg++;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const t = Math.max(
      0,
      Math.min(1, ((px - x1) * dx + (pz - y1) * dy) / (dx * dx + dy * dy)),
    );
    best = Math.min(best, Math.hypot(px - (x1 + t * dx), pz - (y1 + t * dy)));
  }
  return pos === 4 || neg === 4 ? 0 : best;
}

describe("scene 4 on the site", async () => {
  const b = await load();

  test("the clock runs from 11.40 to 12.55 and never back", () => {
    assert.equal(b.clock(0), 0);
    assert.equal(b.clock(b.length), 75);
    let last = -1;
    for (let s = 0; s <= b.length + 1e-9; s += 0.005) {
      const m = b.clock(s);
      assert.ok(m >= last - 1e-9, `the clock goes back at screen ${s}`);
      last = m;
    }
    // It stands at 11.40 through the join: the chart's frame is 11.40's.
    for (let s = 0; s <= b.join; s += 0.05) assert.equal(b.clock(s), 0);
  });

  test("the captions come one at a time, inside the scene and the card", () => {
    const list = Object.values(b.captions).sort((p, q) => p[0] - q[0]);
    for (const [a, c, d, e] of list) {
      assert.ok(a < c && c <= d && d < e, `${a} ${c} ${d} ${e}`);
      assert.ok(a >= b.card.in[0] && e <= b.card.out[1]);
    }
    for (let i = 1; i < list.length; i++)
      assert.ok(
        list[i][0] >= list[i - 1][3],
        `captions ${i - 1} and ${i} overlap`,
      );
  });

  test("the date line's hour: 11.40 a.m., noon, 12.55 p.m.", () => {
    assert.equal(b.hourText(0), ", 11.40 a.m.");
    assert.equal(b.hourText(20), ", noon");
    assert.equal(b.hourText(25.2), ", 12.05 p.m.");
    assert.equal(b.hourText(75), ", 12.55 p.m.");
  });

  test("no ship on another: every two hulls apart at every quarter minute", () => {
    const victory = b.form("victory");
    assert.ok(victory);
    let pairs = 0;
    for (let m = 0; m <= 75; m += 0.25) {
      const hulls: { id: string; quad: number[][] }[] = [
        {
          id: "victory",
          quad: corners(0, 0, b.heading(m), victory.length, victory.beam),
        },
      ];
      for (const s of b.shipsAt(m)) {
        const f = b.form(s.id);
        if (f)
          hulls.push({
            id: s.id,
            quad: corners(s.x, s.z, s.heading, f.length, f.beam),
          });
      }
      for (let i = 0; i < hulls.length; i++)
        for (let j = i + 1; j < hulls.length; j++) {
          pairs++;
          assert.ok(
            !overlap(hulls[i].quad, hulls[j].quad),
            `${hulls[i].id} on ${hulls[j].id} at minute ${m}`,
          );
        }
    }
    assert.ok(pairs > 100000);
  });

  test("the camera stands at the chart's own view through the join, outside every ship after", () => {
    const chart = b.chart();
    const camera = b.camera(chart);
    const out: View = {
      eye: [0, 0, 0],
      look: 0,
      pitch: 0,
      vfov: 40,
      horizon: 0.5,
    };
    for (let s = 0; s <= b.alive[1]; s += 0.05) {
      camera.viewAt(s, b.heading(b.clock(s)), out);
      for (let k = 0; k < 3; k++)
        assert.ok(
          Math.abs(out.eye[k] - chart.eye[k]) < 1e-6,
          `the eye at ${s}`,
        );
      assert.ok(Math.abs(((out.look - chart.look + 540) % 360) - 180) < 1e-6);
      assert.ok(Math.abs(out.pitch - chart.pitch) < 1e-9);
      assert.ok(Math.abs(out.vfov - chart.vfov) < 1e-9);
    }
    const victory = b.form("victory");
    assert.ok(victory);
    let nearest = Number.POSITIVE_INFINITY;
    for (let s = 0; s <= b.length + 1e-9; s += 0.01) {
      const m = b.clock(s);
      camera.viewAt(s, b.heading(m), out);
      assert.ok(out.eye[1] >= 2.5, `the eye at ${out.eye[1]} m at screen ${s}`);
      const hulls = [
        {
          id: "victory",
          q: corners(
            0,
            0,
            b.heading(m),
            victory.length * 1.6,
            victory.beam * 3,
          ),
        },
      ];
      for (const sh of b.shipsAt(m)) {
        const f = b.form(sh.id);
        if (f)
          hulls.push({
            id: sh.id,
            q: corners(sh.x, sh.z, sh.heading, f.length * 1.6, f.beam * 3),
          });
      }
      for (const h of hulls) {
        const d = toHull(out.eye[0], out.eye[2], h.q);
        nearest = Math.min(nearest, d);
        // Her rig and bowsprit: 1.6 times her length, three times her breadth.
        assert.ok(
          d > 15,
          `the eye ${d.toFixed(0)} m from ${h.id}'s rig at screen ${s.toFixed(2)}`,
        );
      }
    }
    assert.ok(nearest < Number.POSITIVE_INFINITY);
  });
});
