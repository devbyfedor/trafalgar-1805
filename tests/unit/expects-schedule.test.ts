import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * The fire's schedule of scene 4 (A2 part 2b;
 * `src/scenes/04-expects/look/fire/schedule.ts`), against the history
 * (docs/history-notes.md, "Scene 4: England expects", beats 2 to 6): no
 * broadside before 12.05; the ranging shots at the Victory from 12.15, the
 * first short, then alongside, then over, the last through her main
 * topgallant sail at 12.23; then silence, but for her own accidental gun,
 * until the broadsides of seven or eight ships at 12.25; the Royal
 * Sovereign's two broadsides at 12.20; the Victory's own guns from 12.43,
 * one at a time, on her larboard side; nothing after 12.55. And what is
 * left in the air or on the water is carried smoothly, the same both ways.
 * `npm run test:unit`.
 *
 * Bundled with esbuild and imported from memory, as the frames' test.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Shot {
  minute: number;
  ship: string;
  target: string;
  kind: "gun" | "broadside";
  side?: 1 | -1;
  fall?: "short" | "alongside" | "over" | "hit";
  seed: number;
}
interface Bundle {
  shots: readonly Shot[];
  ranging: readonly Shot[];
  atVictory: readonly Shot[];
  minuteOf: (fleet: string) => number;
  driftKnots: (minute: number) => number;
  driftBetween: (from: number, to: number) => number;
  carried: (
    x: number,
    z: number,
    from: number,
    to: number,
    out: [number, number],
    air?: number,
  ) => [number, number];
  flightMinutes: (metres: number) => number;
}

async function load(): Promise<Bundle> {
  const entry = `
    import * as s from "@/scenes/04-expects/look/fire/schedule";
    import { minuteOf } from "@/scenes/04-expects/look/chrono";
    export const bundle = {
      shots: s.SHOTS, ranging: s.RANGING, atVictory: s.AT_VICTORY, minuteOf,
      driftKnots: s.driftKnots, driftBetween: s.driftBetween,
      carried: s.carried, flightMinutes: s.flightMinutes,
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

describe("scene 4's fire by the chronology's minutes", async () => {
  const b = await load();
  const m = b.minuteOf;
  const VICTORY = "victory";

  test("the list is in order of time, inside the scene's hour, every seed a whole number", () => {
    assert.ok(b.shots.length > 60);
    for (let i = 0; i < b.shots.length; i++) {
      const s = b.shots[i];
      assert.ok(s.minute >= m("12.00") && s.minute <= m("12.55"), s.ship);
      assert.ok(Number.isInteger(s.seed) && s.seed >= 0);
      if (i) assert.ok(s.minute >= b.shots[i - 1].minute);
    }
  });

  test("no broadside before 12.05, and the first is the Fougueux's at the Royal Sovereign", () => {
    const first = b.shots.find((s) => s.kind === "broadside");
    assert.ok(first);
    assert.equal(first.minute, m("12.05"));
    assert.equal(first.ship, "fougueux");
    assert.equal(first.target, "royal-sovereign");
  });

  test("the Royal Sovereign fires both her sides at 12.20, into the Santa Ana and the Fougueux", () => {
    const at = b.shots.filter(
      (s) =>
        s.ship === "royal-sovereign" &&
        s.kind === "broadside" &&
        Math.abs(s.minute - m("12.20")) < 0.5,
    );
    const targets = at.map((s) => s.target).sort();
    assert.deepEqual(targets, ["fougueux", "santa-ana"]);
  });

  test("the ranging shots at the Victory: eight or nine single guns from 12.15, short, then alongside, then over, the last a hit at 12.23", () => {
    const r = b.ranging;
    assert.ok(r.length >= 8 && r.length <= 9, String(r.length));
    assert.ok(r[0].minute >= m("12.15"));
    // First the shorts, then alongside, then the overs: never back.
    const rank = { short: 0, alongside: 1, over: 2, hit: 3 } as const;
    assert.equal(r[0].fall, "short");
    for (let i = 1; i < r.length; i++) {
      const a = r[i - 1].fall;
      const c = r[i].fall;
      assert.ok(a && c && rank[c] >= rank[a], `${a} then ${c}`);
    }
    for (const fall of ["short", "alongside", "over"])
      assert.ok(
        r.some((s) => s.fall === fall),
        fall,
      );
    const last = r[r.length - 1];
    assert.equal(last.fall, "hit");
    // Its gun fires a few seconds before, by the shot's flight.
    assert.ok(last.minute <= m("12.23") && last.minute > m("12.22.50"));
    assert.equal(r.filter((s) => s.fall === "hit").length, 1);
    for (const s of r) assert.equal(s.kind, "gun");
  });

  test("after the hit a silence: nothing at her until 12.25, and her own accidental gun alone at 12.24", () => {
    const between = b.shots.filter(
      (s) => s.minute > m("12.23") && s.minute < m("12.25"),
    );
    const atHer = between.filter((s) => s.target === VICTORY);
    assert.equal(atHer.length, 0);
    const hers = between.filter((s) => s.ship === VICTORY);
    assert.equal(hers.length, 1);
    assert.equal(hers[0].kind, "gun");
    assert.equal(hers[0].side, 1);
  });

  test("from 12.25 the broadsides of seven or eight ships at her, to the end", () => {
    const ships = new Set(b.atVictory.map((s) => s.ship));
    assert.ok(ships.size >= 7 && ships.size <= 8, [...ships].join(" "));
    assert.equal(b.atVictory[0].minute, m("12.25"));
    for (const s of b.atVictory) assert.ok(s.minute >= m("12.25"));
    // The Bucentaure's own broadsides from 12.30.
    const buc = b.atVictory.filter((s) => s.ship === "bucentaure");
    assert.ok(buc.length > 0);
    assert.ok(buc[0].minute >= m("12.30"));
    // No gap of more than two minutes without a broadside at her.
    let last = m("12.25");
    for (const s of b.atVictory) {
      assert.ok(s.minute - last <= 2, `a gap before ${s.minute}`);
      last = s.minute;
    }
    assert.ok(m("12.55") - last <= 2);
  });

  test("the Victory holds her fire to 12.43, then single guns of her larboard side, no broadside", () => {
    const hers = b.shots.filter(
      (s) => s.ship === VICTORY && s.minute > m("12.24.30"),
    );
    assert.ok(hers.length >= 6);
    assert.equal(hers[0].minute, m("12.43"));
    for (const s of hers) {
      assert.equal(s.kind, "gun");
      assert.notEqual(s.side, 1);
    }
  });

  test("the air: 1.6 knots to the first gun, falling evenly to 0.5 at the end, never rising", () => {
    assert.equal(b.driftKnots(m("11.45")), 1.6);
    assert.equal(b.driftKnots(m("12.05")), 1.6);
    assert.ok(Math.abs(b.driftKnots(m("12.55")) - 0.5) < 1e-9);
    for (let t = 0; t < 75; t += 0.5)
      assert.ok(b.driftKnots(t + 0.5) <= b.driftKnots(t) + 1e-12);
  });

  test("what the air carries: additive over time, the same forward and back, smooth by the second", () => {
    const a = b.driftBetween(m("12.10"), m("12.30"));
    const c = b.driftBetween(m("12.30"), m("12.50"));
    assert.ok(Math.abs(a + c - b.driftBetween(m("12.10"), m("12.50"))) < 1e-9);
    assert.ok(
      Math.abs(
        b.driftBetween(m("12.30"), m("12.10")) +
          b.driftBetween(m("12.10"), m("12.30")),
      ) < 1e-9,
    );
    // A puff left at a point: one second of fleet time moves it by less
    // than three metres (her run and the air together), at every minute.
    const p: [number, number] = [0, 0];
    const q: [number, number] = [0, 0];
    for (let t = m("12.05"); t < m("12.55"); t += 1) {
      b.carried(100, -50, m("12.05"), t, p);
      b.carried(100, -50, m("12.05"), t + 1 / 60, q);
      assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) < 3, `at ${t}`);
    }
    // Carried to its own minute it stays where it was left.
    b.carried(100, -50, m("12.30"), m("12.30"), p);
    assert.deepEqual(p, [100, -50]);
    // A ring of foam goes with the water alone: astern by her run, not downwind.
    b.carried(0, 0, m("12.30"), m("12.31"), p, 0);
    b.carried(0, 0, m("12.30"), m("12.31"), q, 1);
    assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) > 10);
  });

  test("a shot from three quarters of a mile falls about three seconds after its smoke", () => {
    const s = b.flightMinutes(0.75 * 1852) * 60;
    assert.ok(s > 2.5 && s < 3.6, String(s));
  });
});
