import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 4's splashes (A2 part 2b; `src/scenes/04-expects/look/fire/`,
 * `splashPlan.ts` and `Splashes.ts`), against the history
 * (docs/history-notes.md, "Scene 4: England expects", beat 4, "Her damage,
 * in order" item 1, "Smoke, fire and the sea at noon": the splash): the
 * ranging shots first short, then alongside, then over, each striking the
 * water its shot's flight after its gun; the broadsides' shot about her from
 * 12.25 to the end; the ricochets (A2 part 2c): a minority of the shot,
 * more of the short, each a row of low splashes along its line, lower and
 * closer one after another; never more alive than the layer holds; every
 * splash clear of every hull; and the layer a pure function of the fleet
 * minute. `npm run test:unit`.
 *
 * Bundled with esbuild and imported from memory, as the frames' test.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Shot {
  minute: number;
  ship: string;
  target: string;
  kind: string;
  fall?: string;
}
interface SplashEvent {
  minute: number;
  from: number;
  x: number;
  z: number;
  dx: number;
  dz: number;
  height: number;
  fall: string;
  skip: boolean;
  bounce: number;
  graze: SplashEvent | null;
  far: boolean;
  shot: Shot;
}
interface ShipAt {
  id: string;
  x: number;
  z: number;
  heading: number;
}
interface Layer {
  set(minute: number): void;
  update(time: number, camera: unknown): void;
  readonly figures: string;
  object: { visible: boolean };
  geometry: { instanceCount: number };
  place: { array: Float32Array };
  form: { array: Float32Array };
}
interface Bundle {
  plan: () => readonly SplashEvent[];
  life: number;
  max: number;
  ranging: readonly Shot[];
  atVictory: readonly Shot[];
  flight: (m: number) => number;
  shipsAt: (m: number) => ShipAt[];
  shipAt: (id: string, m: number) => ShipAt | null;
  victoryAt: (m: number) => { heading: number };
  carried: (
    x: number,
    z: number,
    from: number,
    to: number,
    out: [number, number],
    air?: number,
  ) => [number, number];
  minuteOf: (fleet: string) => number;
  layer: () => Layer;
}

async function load(): Promise<Bundle> {
  const entry = `
    import { splashPlan, SPLASH_LIFE } from "@/scenes/04-expects/look/fire/splashPlan";
    import { NoonSplashes, SPLASH_MAX } from "@/scenes/04-expects/look/fire/Splashes";
    import { RANGING, AT_VICTORY, flightMinutes, carried } from "@/scenes/04-expects/look/fire/schedule";
    import { shipsAt, shipAt, victoryAt, minuteOf } from "@/scenes/04-expects/look/chrono";
    import { Painting } from "@/scenes/04-expects/look/paint";
    import { swellHeight } from "@/scenes/04-expects/look/sea/swell";
    export const bundle = {
      plan: splashPlan, life: SPLASH_LIFE, max: SPLASH_MAX, ranging: RANGING, atVictory: AT_VICTORY,
      flight: flightMinutes, shipsAt, shipAt, victoryAt, carried, minuteOf,
      layer: () => new NoonSplashes({ painting: new Painting(), heightAt: swellHeight }),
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

/** Whether a point stands outside a hull's ellipse (half length, half beam) about a ship. */
function outside(
  px: number,
  pz: number,
  s: { x: number; z: number; heading: number },
  halfLength: number,
  halfBeam: number,
): boolean {
  const h = (s.heading * Math.PI) / 180;
  const ax = Math.sin(h);
  const az = -Math.cos(h);
  const rx = px - s.x;
  const rz = pz - s.z;
  const along = rx * ax + rz * az;
  const across = rx * -az + rz * ax;
  return (along / halfLength) ** 2 + (across / halfBeam) ** 2 > 1;
}

describe("scene 4's splashes", async () => {
  const b = await load();
  const plan = b.plan();

  test("the plan is made once, in the order the shot strikes", () => {
    assert.equal(b.plan(), plan);
    for (let i = 1; i < plan.length; i++)
      assert.ok(plan[i].minute >= plan[i - 1].minute);
  });

  test("the ranging shots: short, nearer, alongside, then over; no splash for the hit", () => {
    const single = plan.filter(
      (e) => e.shot.kind === "gun" && !e.skip && !e.far,
    );
    const misses = b.ranging.filter((s) => s.fall !== "hit");
    assert.equal(single.length, misses.length, "one splash a miss");
    const falls = single.map((e) => e.fall);
    const firstAlong = falls.indexOf("alongside");
    const firstOver = falls.indexOf("over");
    assert.equal(falls[0], "short", "the first falls short");
    assert.ok(
      firstAlong > 0 && firstOver > firstAlong,
      "then alongside, then over",
    );
    // The short ones come nearer her, one after another.
    const shorts = single.filter((e) => e.fall === "short");
    for (let i = 1; i < shorts.length; i++)
      assert.ok(
        Math.hypot(shorts[i].x, shorts[i].z) <
          Math.hypot(shorts[i - 1].x, shorts[i - 1].z),
      );
    // Each strikes its flight after its gun, before the next gun.
    for (const e of single) {
      const f = b.shipAt(e.shot.ship, e.shot.minute);
      assert.ok(f);
      const run = Math.hypot(e.x - f.x, e.z - f.z);
      assert.ok(Math.abs(e.minute - e.shot.minute - b.flight(run)) < 1e-9);
    }
    assert.ok(
      !plan.some((e) => e.shot.fall === "hit"),
      "the hit at 12.23 is the damage's",
    );
  });

  test("the broadsides' shot about her, at every minute from 12.26 to the end", () => {
    const withSplash = new Set(
      plan
        .filter((e) => e.shot.kind === "broadside" && !e.far)
        .map((e) => e.shot),
    );
    assert.ok(
      withSplash.size >= 0.9 * b.atVictory.length,
      `${withSplash.size} of ${b.atVictory.length} broadsides show their shot`,
    );
    // Never more than two minutes and a half without a shot striking near
    // her (the allied broadsides come one in three to five minutes a ship).
    const strikes = plan
      .filter((e) => !e.far && e.minute >= b.minuteOf("12.25"))
      .map((e) => e.minute);
    assert.ok(strikes[0] < b.minuteOf("12.26"));
    for (let i = 1; i < strikes.length; i++)
      assert.ok(strikes[i] - strikes[i - 1] < 2.5, `a lull at ${strikes[i]}`);
    assert.ok(strikes[strikes.length - 1] > b.minuteOf("12.53"));
    // Most pass over her.
    const fromBroadsides = plan.filter(
      (e) => e.shot.kind === "broadside" && !e.skip && !e.far,
    );
    const over = fromBroadsides.filter((e) => e.fall === "over").length;
    assert.ok(over > fromBroadsides.length / 2, "most fall beyond her");
  });

  test("far off, the shot at the Royal Sovereign from 12.04: ticks about her, none of them hers", () => {
    const far = plan.filter((e) => e.far);
    assert.ok(far.length > 20);
    for (const e of far) {
      assert.equal(e.shot.target, "royal-sovereign");
      const rs = b.shipAt("royal-sovereign", e.from);
      assert.ok(rs);
      const d = Math.hypot(e.x - rs.x, e.z - rs.z);
      assert.ok(d > 20 && d < 260, `${d.toFixed(0)} m from her`);
    }
    assert.ok(Math.min(...far.map((e) => e.minute)) > b.minuteOf("12.04"));
  });

  test("ricochets: a minority of the shot, more of the short; rows of low splashes along the line, each lower and closer than the last, a fraction of a second apart", () => {
    // A row: a shot's first strike and its skips.
    const rows = new Map<SplashEvent, SplashEvent[]>();
    for (const e of plan) {
      if (e.far) continue;
      const head = e.graze ?? e;
      const row = rows.get(head) ?? [];
      row.push(e);
      rows.set(head, row);
    }
    const firsts = plan.filter((e) => !e.far && e.bounce === 0);
    const skipping = [...rows.values()].filter((r) =>
      r.some((e) => e.bounce > 0),
    );
    assert.ok(skipping.length >= 8, `${skipping.length} rows`);
    assert.ok(
      skipping.length < 0.2 * firsts.length,
      `${skipping.length} of ${firsts.length} shot ricochet: a minority`,
    );
    const shareOf = (fall: string) =>
      skipping.filter((r) => r[0].fall === fall).length /
      Math.max(1, firsts.filter((e) => e.fall === fall).length);
    assert.ok(shareOf("short") > shareOf("over"), "more of the short ricochet");
    assert.equal(shareOf("alongside"), 0, "a plunge alongside never skips");
    // The scene's one ranging ricochet.
    assert.equal(
      skipping.filter((r) => r[0].shot.kind === "gun").length,
      1,
      "one ranging shot ricochets",
    );
    let three = 0;
    for (const row of skipping) {
      row.sort((a, b) => a.bounce - b.bounce);
      assert.ok(row.length >= 2 && row.length <= 5, `${row.length} in a row`);
      if (row.length >= 3) three++;
      row.forEach((e, i) => {
        assert.equal(e.bounce, i, "its skips in order, none missing");
        assert.equal(e.skip, i > 0);
      });
      const [first] = row;
      let lastHop = Number.POSITIVE_INFINITY;
      for (let i = 1; i < row.length; i++) {
        const a = row[i - 1];
        const e = row[i];
        assert.ok(e.height < a.height, "each lower than the last");
        const hop = Math.hypot(e.x - a.x, e.z - a.z);
        assert.ok(hop < lastHop, "each hop shorter than the last");
        lastHop = hop;
        const dt = (e.minute - a.minute) * 60;
        assert.ok(dt > 0.05 && dt < 0.6, `${dt.toFixed(2)} s apart`);
        // On along its line, little to either side.
        const along = (e.x - first.x) * first.dx + (e.z - first.z) * first.dz;
        const across = (e.x - first.x) * -first.dz + (e.z - first.z) * first.dx;
        assert.ok(along > 0 && Math.abs(across) < 0.1 * along);
      }
      assert.ok(
        row.length < 3 || row[row.length - 1].height < 0.5 * first.height,
        "the last of three or more low",
      );
    }
    assert.ok(three >= 0.7 * skipping.length, "most rows three or more");
  });

  test("never more splashes alive at once than the layer holds", () => {
    let most = 0;
    let lo = 0;
    for (let i = 0; i < plan.length; i++) {
      while (plan[lo].minute <= plan[i].minute - b.life / 60) lo++;
      most = Math.max(most, i - lo + 1);
    }
    assert.ok(most <= b.max, `${most} alive at the busiest`);
  });

  test("every splash clear of every hull through its ring's life", () => {
    const at: [number, number] = [0, 0];
    for (const e of plan) {
      for (let s = 0; s <= b.life; s += 8) {
        const m = e.minute + s / 60;
        b.carried(e.x, e.z, e.from, m, at, 0);
        const her = { x: 0, z: 0, heading: b.victoryAt(m).heading };
        assert.ok(
          outside(at[0], at[1], her, 34, 13),
          `clear of her: ${e.shot.ship} at ${e.minute.toFixed(3)}, ${s} s on`,
        );
        if (s % 16 === 0)
          for (const o of b.shipsAt(m))
            assert.ok(
              outside(at[0], at[1], o, 33, 12),
              `clear of ${o.id}: ${e.shot.ship} at ${e.minute.toFixed(3)}`,
            );
      }
    }
  });

  test("the layer is a function of the minute: the same minute, the same splashes; a second on, a little moved", () => {
    const layer = b.layer();
    const m = b.minuteOf("12.30") + 6 / 60;
    layer.set(m);
    layer.update(12, null);
    const n = layer.geometry.instanceCount;
    assert.ok(n > 0 && layer.object.visible);
    const place = Float32Array.from(layer.place.array.subarray(0, n * 4));
    layer.set(b.minuteOf("12.10"));
    layer.update(12, null);
    assert.equal(layer.geometry.instanceCount, 0);
    assert.equal(layer.object.visible, false);
    layer.set(m);
    layer.update(12, null);
    assert.deepEqual(
      Array.from(layer.place.array.subarray(0, n * 4)),
      Array.from(place),
      "the same to the bit",
    );
    // A tenth of a second later: the same splashes, each a little older and
    // a little astern (none born or gone in between here).
    layer.set(m + 0.1 / 60);
    layer.update(12, null);
    assert.equal(layer.geometry.instanceCount, n);
    const later = layer.place.array;
    for (let i = 0; i < n; i++) {
      assert.ok(Math.abs(later[i * 4 + 3] - place[i * 4 + 3] - 0.1) < 1e-3);
      assert.ok(
        Math.hypot(
          later[i * 4] - place[i * 4],
          later[i * 4 + 2] - place[i * 4 + 2],
        ) < 0.5,
      );
    }
  });
});
