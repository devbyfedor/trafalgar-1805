import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { gunzipSync } from "node:zlib";
import {
  apartAtLeast,
  clearOf,
  quadSides,
  quadsApart,
  SIDES,
} from "../../src/components/chart/lettering/clearance.ts";

/**
 * The fleets' labels' clearance with its cheap test first (stage B, B1 part
 * 3; `src/components/chart/lettering/clearance.ts`; docs/decisions.md,
 * "Scene 3, stage B: B1 part 3"): the label engine's decisions do not change
 * by a bit. The old full test (every quad's distance by quadsApart) and the
 * new one (the other quad's box against the place's sides first) give the
 * same clearance, reading for reading, on the readings recorded in scene 2
 * and in scene 3's plan (`tests/unit/fixtures/label-clearance.json.gz`,
 * `scripts/dev/clear-record.mjs`), and the same as the page read; and on
 * quads made up to lie about the yield's far edge, tilted, thin, flat to a
 * point, or not on screen. `npm run test:unit`.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const FIXTURE = path.join(
  ROOT,
  "tests",
  "unit",
  "fixtures",
  "label-clearance.json.gz",
);

/** Lettering's YIELD_PX (checked against its source below). */
const YIELD: readonly [number, number] = [4, 10];

/**
 * The old full test, as `HeadLabels.ts` and `Lettering.ts` had it before B1
 * part 3 (commit 7f3dc39), word for word: clearOf and quadsApart.
 */
function clearOfOld(
  q: Float64Array,
  other: Float64Array,
  weight: number,
): number {
  if (Number.isNaN(other[0])) return 1;
  const apart = quadsApartOld(q, other);
  return 1 - weight * (1 - smoothOld(YIELD[0], YIELD[1], apart));
}

function quadsApartOld(a: Float64Array, b: Float64Array): number {
  let best = Number.NEGATIVE_INFINITY;
  for (let side = 0; side < 2; side++) {
    const q = side === 0 ? a : b;
    for (let e = 0; e < 4; e++) {
      const ex = q[((e + 1) % 4) * 2] - q[e * 2];
      const ey = q[((e + 1) % 4) * 2 + 1] - q[e * 2 + 1];
      const len = Math.sqrt(ex * ex + ey * ey);
      if (len < 1e-9) continue;
      const nx = -ey / len;
      const ny = ex / len;
      let amin = Number.POSITIVE_INFINITY;
      let amax = Number.NEGATIVE_INFINITY;
      let bmin = Number.POSITIVE_INFINITY;
      let bmax = Number.NEGATIVE_INFINITY;
      for (let i = 0; i < 4; i++) {
        const pa = a[i * 2] * nx + a[i * 2 + 1] * ny;
        const pb = b[i * 2] * nx + b[i * 2 + 1] * ny;
        if (pa < amin) amin = pa;
        if (pa > amax) amax = pa;
        if (pb < bmin) bmin = pb;
        if (pb > bmax) bmax = pb;
      }
      const gap = Math.max(bmin - amax, amin - bmax);
      if (gap > best) best = gap;
    }
  }
  return best;
}

function smoothOld(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

interface Frame {
  scene: "road" | "fleets";
  at: number;
  readings: number;
  quads: string;
  calls: string;
  values: string;
}

function floats(b64: string): Float64Array {
  const b = Buffer.from(b64, "base64");
  return new Float64Array(
    b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
  );
}

function uints(b64: string): Uint32Array {
  const b = Buffer.from(b64, "base64");
  return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
}

const fixture = JSON.parse(
  gunzipSync(readFileSync(FIXTURE)).toString("utf8"),
) as {
  build: string;
  viewport: string;
  frames: Frame[];
};

/** A frame's quads, each its own Float64Array of 8. */
function quadsOf(f: Frame): Float64Array[] {
  const all = floats(f.quads);
  const out: Float64Array[] = [];
  for (let i = 0; i < all.length; i += 8) out.push(all.slice(i, i + 8));
  return out;
}

/** Bit for bit, NaN and the sign of zero included. */
const same = (a: number, b: number): boolean => Object.is(a, b);

describe("the labels' clearance: the cheap test changes nothing", () => {
  test("the yield's edges are Lettering's", () => {
    const src = readFileSync(
      path.join(
        ROOT,
        "src",
        "components",
        "chart",
        "lettering",
        "Lettering.ts",
      ),
      "utf8",
    );
    assert.match(src, /YIELD_PX: readonly \[number, number\] = \[4, 10\];/);
  });

  test("the recording has both scenes", () => {
    const road = fixture.frames.filter((f) => f.scene === "road");
    const plan = fixture.frames.filter((f) => f.scene === "fleets");
    assert.ok(road.length >= 10, `scene 2: ${road.length} frames`);
    assert.ok(plan.length >= 10, `the plan: ${plan.length} frames`);
    // The plan's frames lie in its beat, over the ink and the names.
    for (const f of plan) assert.ok(f.at >= 7.6 - 1e-9 && f.at <= 9.8 + 1e-9);
  });

  for (const scene of ["road", "fleets"] as const) {
    const label = scene === "road" ? "scene 2" : "scene 3's plan";
    test(`${label}: every reading recorded, old and new and the page's the same to the bit`, (t) => {
      const sides = new Float64Array(SIDES);
      let readings = 0;
      let byBox = 0;
      const wrong: string[] = [];
      for (const f of fixture.frames.filter((fr) => fr.scene === scene)) {
        const quads = quadsOf(f);
        const calls = uints(f.calls);
        const values = floats(f.values);
        for (let c = 0; c < calls.length / 2; c++) {
          const q = quads[calls[c * 2]];
          const other = quads[calls[c * 2 + 1]];
          const weight = values[c * 2];
          const page = values[c * 2 + 1];
          quadSides(q, sides);
          const old = clearOfOld(q, other, weight);
          const now = clearOf(q, sides, other, weight, YIELD);
          if (!Number.isNaN(other[0]) && apartAtLeast(sides, other, YIELD[1]))
            byBox++;
          readings++;
          if (!same(old, now) || !same(now, page))
            wrong.push(
              `${f.at.toFixed(4)} #${c}: old ${old}, new ${now}, page ${page}`,
            );
        }
      }
      t.diagnostic(
        `${readings} readings, ${byBox} (${((100 * byBox) / readings).toFixed(1)} %) decided by the box`,
      );
      assert.deepEqual(wrong.slice(0, 10), []);
      assert.ok(readings > 1000, `${readings} readings`);
      // The box decides many, and the full test is left many too: both
      // ways are held against the old.
      assert.ok(byBox > readings * 0.2, `${byBox} by the box`);
      assert.ok(readings - byBox > 100, `${readings - byBox} by the full test`);
    });

    test(`${label}: every place against every quad of its frame, at every weight read`, (t) => {
      const sides = new Float64Array(SIDES);
      let pairs = 0;
      let byBox = 0;
      const wrong: string[] = [];
      for (const f of fixture.frames.filter((fr) => fr.scene === scene)) {
        const quads = quadsOf(f);
        const calls = uints(f.calls);
        const values = floats(f.values);
        const places = new Set<number>();
        const others = new Map<number, Set<number>>();
        for (let c = 0; c < calls.length / 2; c++) {
          places.add(calls[c * 2]);
          const o = calls[c * 2 + 1];
          if (!others.has(o)) others.set(o, new Set());
          others.get(o)?.add(values[c * 2]);
        }
        for (const p of places) {
          const q = quads[p];
          quadSides(q, sides);
          for (const [o, weights] of others) {
            const other = quads[o];
            const far =
              !Number.isNaN(other[0]) && apartAtLeast(sides, other, YIELD[1]);
            if (far) {
              byBox++;
              // The box says far only where quadsApart says so too.
              assert.ok(quadsApartOld(q, other) >= YIELD[1]);
            }
            for (const w of weights) {
              pairs++;
              const old = clearOfOld(q, other, w);
              const now = clearOf(q, sides, other, w, YIELD);
              if (!same(old, now))
                wrong.push(
                  `${f.at.toFixed(4)} place ${p} quad ${o} w ${w}: old ${old}, new ${now}`,
                );
            }
          }
        }
      }
      t.diagnostic(`${pairs} pairs; the box decided ${byBox} place-quad pairs`);
      assert.deepEqual(wrong.slice(0, 10), []);
    });
  }

  test("quadsApart moved to clearance.ts word for word", () => {
    let n = 0;
    for (const f of fixture.frames) {
      const quads = quadsOf(f);
      const calls = uints(f.calls);
      for (let c = 0; c < calls.length / 2; c += 7) {
        const a = quads[calls[c * 2]];
        const b = quads[calls[c * 2 + 1]];
        assert.ok(same(quadsApart(a, b), quadsApartOld(a, b)));
        n++;
      }
    }
    assert.ok(n > 100);
  });

  test("a box test alone would not do: two squares turned 45°, boxes 10 px apart, read 7.07", () => {
    // Two diamonds side by side: their boxes 10.5 px apart along x, but
    // quadsApart reads across their own sides only, at 45°.
    const r = 20;
    const diamond = (cx: number, cy: number) =>
      Float64Array.from([cx, cy - r, cx + r, cy, cx, cy + r, cx - r, cy]);
    const a = diamond(0, 0);
    const b = diamond(2 * r + 10.5, 0);
    const apart = quadsApartOld(a, b);
    assert.ok(apart < 10 && apart > 7, `${apart}`);
    assert.ok(clearOfOld(a, b, 1) < 1);
    const sides = new Float64Array(SIDES);
    quadSides(a, sides);
    assert.equal(apartAtLeast(sides, b, YIELD[1]), false);
    assert.ok(same(clearOf(a, sides, b, 1, YIELD), clearOfOld(a, b, 1)));
  });

  test("made-up quads about the yield's far edge: old and new the same to the bit", (t) => {
    // A fixed sequence (mulberry32), so a failure is found again.
    let seed = 0x5eed1805;
    const rand = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
    const between = (a: number, b: number) => a + (b - a) * rand();
    /** A quad of some kind about (cx, cy). */
    const quad = (cx: number, cy: number): Float64Array => {
      const kind = Math.floor(rand() * 7);
      const q = new Float64Array(8);
      if (kind <= 2) {
        // A rectangle, turned (a label on screen, a stroke's piece).
        const w = kind === 2 ? between(0.5, 8) : between(4, 220);
        const h = kind === 1 ? between(0.2, 4) : between(4, 40);
        const a = between(0, Math.PI * 2);
        const c = Math.cos(a);
        const s = Math.sin(a);
        const pts = [
          -w / 2,
          -h / 2,
          w / 2,
          -h / 2,
          w / 2,
          h / 2,
          -w / 2,
          h / 2,
        ];
        for (let i = 0; i < 4; i++) {
          q[i * 2] = cx + pts[i * 2] * c - pts[i * 2 + 1] * s;
          q[i * 2 + 1] = cy + pts[i * 2] * s + pts[i * 2 + 1] * c;
        }
      } else if (kind <= 4) {
        // A rectangle lying on the chart, seen at a slant: a trapezoid.
        const w = between(10, 300);
        const h = between(2, 30);
        const k = between(0.3, 1);
        const sk = between(-40, 40);
        q.set([
          cx - w / 2,
          cy,
          cx + w / 2,
          cy,
          cx + (w / 2) * k + sk,
          cy - h,
          cx - (w / 2) * k + sk,
          cy - h,
        ]);
      } else if (kind === 5) {
        // Flat: a point, or a segment.
        const l = rand() < 0.5 ? 0 : between(0, 30);
        const a = between(0, Math.PI * 2);
        q.set([
          cx,
          cy,
          cx + l * Math.cos(a),
          cy + l * Math.sin(a),
          cx + l * Math.cos(a),
          cy + l * Math.sin(a),
          cx,
          cy,
        ]);
      } else {
        // Not on screen (the engine's mark), or a corner lost.
        q.set([cx, cy, cx + 10, cy, cx + 10, cy + 5, cx, cy + 5]);
        q[Math.floor(rand() * 8)] =
          rand() < 0.8 ? Number.NaN : Number.POSITIVE_INFINITY;
      }
      return q;
    };
    const sides = new Float64Array(SIDES);
    const weights = [1, 0.5, 0.002, 0.97, 0];
    let n = 0;
    let byBox = 0;
    let near = 0;
    const wrong: string[] = [];
    for (let i = 0; i < 60_000; i++) {
      const q = quad(between(0, 1280), between(0, 720));
      quadSides(q, sides);
      for (let j = 0; j < 8; j++) {
        const other = quad(between(-200, 1480), between(-200, 920));
        // Place half of them about the far edge: moved along the line
        // between the two until they stand 7 to 13 px apart (a few steps:
        // the distance is not linear in the move).
        const want = between(7, 13);
        for (let step = 0; j < 4 && step < 6; step++) {
          const apart = quadsApartOld(q, other);
          if (!Number.isFinite(apart) || Math.abs(apart - want) < 1e-3) break;
          const dx = (other[0] + other[4]) / 2 - (q[0] + q[4]) / 2;
          const dy = (other[1] + other[5]) / 2 - (q[1] + q[5]) / 2;
          const l = Math.hypot(dx, dy) || 1;
          for (let k = 0; k < 4; k++) {
            other[k * 2] += ((want - apart) * dx) / l;
            other[k * 2 + 1] += ((want - apart) * dy) / l;
          }
        }
        const a2 = quadsApartOld(q, other);
        if (a2 > 9 && a2 < 11) near++;
        const far = apartAtLeast(sides, other, YIELD[1]);
        if (far) {
          byBox++;
          if (!(a2 >= YIELD[1])) wrong.push(`box far at ${a2}`);
        }
        for (const w of weights) {
          n++;
          const old = clearOfOld(q, other, w);
          const now = clearOf(q, sides, other, w, YIELD);
          if (!same(old, now))
            wrong.push(`#${i}.${j} w ${w}: old ${old}, new ${now}`);
        }
      }
    }
    t.diagnostic(
      `${n} readings, ${byBox} pairs decided by the box, ${near} within 1 px of the far edge`,
    );
    assert.deepEqual(wrong.slice(0, 10), []);
    // (Of the 240,000 placed, a third land within 1 px of the edge.)
    assert.ok(near > 40_000, `${near} about the edge`);
  });
});
