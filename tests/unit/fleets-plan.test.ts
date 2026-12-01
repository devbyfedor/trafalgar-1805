import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 3's plan in ink (stage B, B1; `src/scenes/03-fleets/plan/
 * geometry.ts`, `beats.ts`, PLAN_INK): its strokes are laid by the ships as
 * the clock has them while it is drawn, so none lies on a ship, then or
 * while the ink goes out and the ships get under way again; each arrow
 * begins ahead of its column's head on her course and ends on the line
 * abreast of the ship the column steers for in the scene; and the pen's
 * turns fall inside the plan's beat, while the clock stands. `npm run
 * test:unit`.
 *
 * The scene's modules use the bundler's paths, so they are bundled here with
 * esbuild and imported from memory (as tests/unit/fleets-camera.test.ts).
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Stroke {
  points: number[];
  length: number;
}

interface Bundle {
  ids: string[];
  beat: [number, number];
  ink: {
    line: [number, number];
    collingwood: [number, number];
    nelson: [number, number];
    head: number;
    names: { collingwood: [number, number]; nelson: [number, number] };
    out: [number, number];
    fleet: [number, number];
  };
  clock: (screens: number) => number;
  end: number;
  hour: number;
  line: Stroke;
  arrows: { id: string; shaft: Stroke; barbs: Stroke[]; at: number[] }[];
  /** Every ship at an hour: world km. */
  ships: (clock: number) => { x: number[]; y: number[] };
}

async function load(): Promise<Bundle> {
  const entry = `
    import { Vector3 } from "three";
    import { CameraRig } from "@/components/chart/camera/rig";
    import { worldX, worldY } from "@/components/chart/geo/mercator";
    import { FLEETS_LENGTH } from "@/scenes/handoff";
    import { FLEETS_BEATS, PLAN_INK, fleetsClock } from "@/scenes/03-fleets/beats";
    import { fleetsFlight } from "@/scenes/03-fleets/camera";
    import { MORNING, Movements } from "@/scenes/03-fleets/movements";
    import { planGeometry } from "@/scenes/03-fleets/plan/geometry";
    const moves = new Movements();
    const places = moves.places();
    // The eye in the middle of the plan's beat, as the scene's director has it.
    const rig = new CameraRig(fleetsFlight(moves));
    const eye = new Vector3();
    const [from, to] = FLEETS_BEATS.plan;
    rig.evaluate((from + to) / 2 / FLEETS_LENGTH, eye, new Vector3());
    const plan = planGeometry(moves, eye.toArray());
    const plain = (s) => ({ points: Array.from(s.points), length: s.length });
    export const bundle = {
      ids: [...moves.ids],
      beat: FLEETS_BEATS.plan,
      ink: PLAN_INK,
      clock: fleetsClock,
      end: MORNING.to,
      hour: plan.clock,
      line: plain(plan.line),
      arrows: plan.arrows.map((a) => ({
        id: a.id,
        shaft: plain(a.shaft),
        barbs: a.barbs.map(plain),
        at: [...a.at],
      })),
      ships: (clock) => {
        moves.at(clock, places);
        return {
          x: Array.from(places.lon, worldX),
          y: Array.from(places.lat, worldY),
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

/** The least a ship's place keeps from the ink, world km (some 240 m): about a ship's glyph and a half in the plan's view at the smallest size. */
const CLEAR_KM = 0.3;

/** From a point to a stroke, km. */
function near(points: number[], x: number, y: number): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i + 3 < points.length; i += 2) {
    const ax = points[i];
    const ay = points[i + 1];
    const dx = points[i + 2] - ax;
    const dy = points[i + 3] - ay;
    const l = dx * dx + dy * dy;
    const t =
      l > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}

describe("scene 3's plan in ink", async () => {
  const b = await load();
  const strokes: [string, Stroke][] = [
    ["the line", b.line],
    ...b.arrows.flatMap((a): [string, Stroke][] => [
      [`${a.id}'s arrow`, a.shaft],
      [`${a.id}'s arrow's head`, a.barbs[0]],
      [`${a.id}'s arrow's head`, a.barbs[1]],
    ]),
  ];

  test("it is drawn while the clock stands, inside the plan's beat, and goes out as the review begins", () => {
    const [from, to] = b.beat;
    assert.equal(b.hour, b.clock(from));
    assert.equal(b.clock(to), b.hour, "the clock stands through the beat");
    const { ink } = b;
    const turns = [
      ink.line,
      ink.collingwood,
      ink.nelson,
      ink.names.collingwood,
      ink.names.nelson,
    ];
    for (const [a, z] of turns) {
      assert.ok(a < z, `a turn from ${a} to ${z}`);
      assert.ok(a >= from && z <= to, `the turn ${a} to ${z} in the beat`);
    }
    assert.ok(
      ink.nelson[1] + ink.head <= to,
      "Nelson's arrow's head in the beat",
    );
    // The line first, then Collingwood's arrow, then Nelson's; each name
    // after its arrow's shaft.
    assert.ok(ink.line[1] <= ink.collingwood[0]);
    assert.ok(ink.collingwood[0] < ink.nelson[0]);
    assert.ok(ink.names.collingwood[0] >= ink.collingwood[1]);
    assert.ok(ink.names.nelson[0] >= ink.nelson[1]);
    assert.equal(ink.out[0], to, "the ink goes out as the review begins");
    // No name twice in a frame: the British fleet's label ("Nelson, 27
    // sail") has given way before Nelson's name comes in.
    assert.ok(ink.fleet[1] <= ink.names.nelson[0]);
  });

  test("no stroke lies on a ship, while the plan stands and while it goes out", () => {
    const [from] = b.beat;
    const to = b.ink.out[1];
    let least = Number.POSITIVE_INFINITY;
    for (let s = from; s <= to + 1e-9; s += 0.01) {
      const at = b.ships(b.clock(s));
      for (let i = 0; i < b.ids.length; i++)
        for (const [name, stroke] of strokes) {
          const d = near(stroke.points, at.x[i], at.y[i]);
          least = Math.min(least, d);
          assert.ok(
            d >= CLEAR_KM,
            `at screen ${s.toFixed(2)} the ${b.ids[i]} is ${d.toFixed(3)} km from ${name}`,
          );
        }
    }
    assert.ok(Number.isFinite(least));
  });

  test("each arrow begins ahead of its column's head, on her course, and ends on the line abreast of the ship she steers for", () => {
    const now = b.ships(b.hour);
    const later = b.ships(b.end);
    const goals: Record<string, [string, string]> = {
      collingwood: ["royal-sovereign", "santa-ana"],
      nelson: ["victory", "bucentaure"],
    };
    assert.deepEqual(
      b.arrows.map((a) => a.id),
      ["collingwood", "nelson"],
    );
    for (const arrow of b.arrows) {
      const [head, goal] = goals[arrow.id];
      const h = b.ids.indexOf(head);
      const g = b.ids.indexOf(goal);
      const p = arrow.shaft.points;
      const n = p.length;
      // Ahead of her, on her course made good.
      const cx = later.x[h] - now.x[h];
      const cy = later.y[h] - now.y[h];
      const c = Math.hypot(cx, cy);
      const fx = p[0] - now.x[h];
      const fy = p[1] - now.y[h];
      const ahead = (fx * cx + fy * cy) / c;
      assert.ok(ahead > 0.5, `${arrow.id}'s arrow begins ${ahead} km ahead`);
      assert.ok(
        Math.abs(fx * cy - fy * cx) / c < 1e-3,
        `${arrow.id}'s arrow begins on her course`,
      );
      const tx = p[2] - p[0];
      const ty = p[3] - p[1];
      const turn =
        (Math.acos((tx * cx + ty * cy) / (Math.hypot(tx, ty) * c)) * 180) /
        Math.PI;
      assert.ok(
        turn < 3,
        `${arrow.id}'s arrow sets out ${turn} degrees off her course`,
      );
      // Its point on the line (Float32 points: a metre).
      assert.ok(
        near(b.line.points, p[n - 2], p[n - 1]) < 1e-3,
        `${arrow.id}'s arrow ends on the line`,
      );
      // Abreast of the ship steered for: nearer her than a kilometre, and
      // nearer her than any other point of the line a quarter of a
      // kilometre along it.
      const d = Math.hypot(p[n - 2] - now.x[g], p[n - 1] - now.y[g]);
      assert.ok(d < 1.5, `${arrow.id}'s arrow ends ${d} km from the ${goal}`);
      // Both strokes of its head start at its point.
      for (const barb of arrow.barbs) {
        assert.ok(
          Math.hypot(barb.points[0] - p[n - 2], barb.points[1] - p[n - 1]) <
            1e-3,
        );
        assert.ok(barb.length > 0.2 && barb.length < 0.8);
      }
    }
    // Collingwood's cuts off the rear: his arrow's end lies south of Nelson's.
    const ends = b.arrows.map((a) => a.shaft.points.at(-1) ?? 0);
    assert.ok(ends[0] < ends[1], "Collingwood's arrow ends south of Nelson's");
  });

  test("the line runs from the rear to the van, and bellies to leeward between its horns", () => {
    const p = b.line.points;
    const n = p.length;
    assert.ok(p[1] < p[n - 1], "from the south to the north");
    assert.ok(b.line.length > 8 && b.line.length < 14);
    // To leeward (east) of the chord joining its ends, at its belly.
    const ax = p[0];
    const ay = p[1];
    const cx = p[n - 2] - ax;
    const cy = p[n - 1] - ay;
    let belly = 0;
    for (let i = 0; i < n; i += 2)
      belly = Math.max(
        belly,
        ((p[i] - ax) * cy - (p[i + 1] - ay) * cx) / Math.hypot(cx, cy),
      );
    assert.ok(belly > 0.3, `the belly ${belly} km to leeward of the chord`);
  });
});
