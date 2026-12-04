import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 4's damage to the Victory by the minute (A2 part 2b;
 * `src/scenes/04-expects/look/damage.ts`), against the history
 * (docs/history-notes.md, "Her damage, in order") and the rule of the
 * scroll (one position, one frame; no jump between two near minutes): no
 * damage before the first hit at 12.23; the hit's hole at 12.23 and the
 * others after 12.25, each large enough to read as a hole; the six studding sails shot away between 12.30 and
 * 12.45, each side's lower first, all gone by 12.45; the mizzen topmast
 * at 12.42, at rest after its fall and staying so to 12.55; every piece's
 * matrix continuous in the minute; the same minute, the same uniforms,
 * whatever came before. `npm run test:unit`.
 *
 * The scene's modules use the bundler's paths, so they are bundled here
 * with esbuild and imported from memory (as expects-frames.test.ts).
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

type V3 = [number, number, number];
interface M4 {
  elements: number[];
}
interface Uniforms {
  uPieceMat: { value: M4[] };
  uPieceState: { value: { x: number; y: number; z: number; w: number }[] };
  uHoleCount: { value: number };
}
interface Bundle {
  m: {
    DAMAGE_FROM: number;
    PIECES: number;
    TOPMAST_PIECE: number;
    TOPSAIL_PIECE: number;
    STUDDING_SHOTS: { which: string; side: number; minute: number }[];
    HOLES: number;
    HOLE_PLAN: {
      minute: number;
      mast: string;
      yard: string;
      radius: number;
      aspect: number;
    }[];
    DamageRecord: new () => {
      moves: unknown[];
      hole(h: unknown): void;
      holes: { minute: number }[];
    };
    damageUniforms: () => Uniforms;
    damageAt: (u: Uniforms, rec: unknown, minute: number) => void;
    studdingPieces: (
      which: string,
      side: number,
    ) => { cloth: number; boom: number };
  };
  fleet: (h: number, m: number, s?: number) => number;
}

async function load(): Promise<Bundle> {
  const entry = `
    import * as m from "@/scenes/04-expects/look/damage";
    import { fleet } from "@/scenes/04-expects/look/fire/schedule";
    export const bundle = { m, fleet };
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

describe("scene 4's damage to the Victory by the minute", async () => {
  const { m, fleet } = await load();

  /** A record as her rig lays it, with plausible hinges and heights. */
  const record = () => {
    const rec = new m.DamageRecord();
    for (const s of m.STUDDING_SHOTS) {
      const p = m.studdingPieces(s.which, s.side);
      const h = s.which === "lower" ? 21 : s.which === "topmast" ? 37 : 47;
      rec.moves[p.cloth] = { kind: "hang", shot: s.minute, height: h };
      rec.moves[p.boom] = {
        kind: "boom",
        shot: s.minute,
        hinge: [50, h - 1, s.side * 8] as V3,
        axis: [1, 0, 0] as V3,
        height: h - 1,
      };
    }
    rec.moves[m.TOPMAST_PIECE] = {
      kind: "topmast",
      shot: fleet(12, 42),
      pivot: [8, 33.7, 0] as V3,
    };
    rec.moves[m.TOPSAIL_PIECE] = { kind: "topsail", shot: fleet(12, 42) };
    m.HOLE_PLAN.forEach((h, i) => {
      rec.hole({
        minute: h.minute,
        centre: [0, 40, 0],
        across: [0, 0, 1],
        down: [0, -1, 0],
        normal: [1, 0, 0],
        radius: 0.4,
        aspect: 1,
        seed: i,
      });
    });
    return rec;
  };
  const snapshot = (u: Uniforms) => [
    u.uHoleCount.value,
    ...u.uPieceMat.value.flatMap((x) => [...x.elements]),
    ...u.uPieceState.value.flatMap((s) => [s.x, s.y, s.z, s.w]),
  ];
  const isIdentity = (e: number[]) =>
    e.every((v, i) => Math.abs(v - (i % 5 === 0 ? 1 : 0)) < 1e-12);

  test("nothing before the first hit at 12.23: every piece as she stands, no hole", () => {
    const rec = record();
    const u = m.damageUniforms();
    assert.equal(m.DAMAGE_FROM, fleet(12, 23));
    for (const minute of [0, 20, 40, 42.99]) {
      m.damageAt(u, rec, minute);
      assert.equal(u.uHoleCount.value, 0);
      for (let i = 0; i < m.PIECES; i++) {
        assert.ok(isIdentity(u.uPieceMat.value[i].elements), `piece ${i}`);
        assert.equal(u.uPieceState.value[i].w, 0, `piece ${i} not shot`);
        assert.equal(u.uPieceState.value[i].x, 0, `piece ${i} unfolded`);
      }
    }
  });

  test("the hit's hole at 12.23 in the main topgallant; the rest after 12.25, the foremast's most", () => {
    const first = m.HOLE_PLAN[0];
    assert.equal(first.minute, fleet(12, 23));
    assert.equal(`${first.mast} ${first.yard}`, "main topgallant");
    const rest = m.HOLE_PLAN.slice(1);
    assert.ok(rest.every((h) => h.minute >= fleet(12, 25)));
    const fore = rest.filter((h) => h.mast === "fore").length;
    assert.ok(fore > rest.length / 2, `${fore} of ${rest.length} in the fore`);
    const rec = record();
    const u = m.damageUniforms();
    let last = 0;
    for (let minute = 42; minute <= 75; minute += 0.05) {
      m.damageAt(u, rec, minute);
      assert.ok(u.uHoleCount.value >= last, "a hole once made stays");
      last = u.uHoleCount.value;
    }
    m.damageAt(u, rec, fleet(12, 23, 1));
    assert.equal(u.uHoleCount.value, 1);
  });

  test("the holes are few and large enough to read as holes: each open 0.6 to 1.1 m across, of more than one size", () => {
    assert.ok(m.HOLE_PLAN.length <= m.HOLES);
    // A hole's own round is 0.62 of its radius (`paint.ts`, `holeAt`): at
    // the side frame (some 10.6 device px a metre at 140 m) at least six
    // pixels across, never a dot.
    for (const h of m.HOLE_PLAN) {
      const open = 2 * 0.62 * h.radius;
      assert.ok(open >= 0.6 && open <= 1.1, `${h.mast} ${h.yard}: ${open}`);
      assert.ok(h.aspect > 0.8 && h.aspect < 1.25);
    }
    const sizes = new Set(m.HOLE_PLAN.map((h) => h.radius));
    assert.ok(sizes.size > m.HOLE_PLAN.length / 2, "not one size");
  });

  test("the six studding sails: shot between 12.30 and 12.45, each side's lower first, all gone by 12.45", () => {
    assert.equal(m.STUDDING_SHOTS.length, 6);
    for (const s of m.STUDDING_SHOTS) {
      assert.ok(s.minute > fleet(12, 30) && s.minute < fleet(12, 45));
    }
    for (const side of [1, -1]) {
      const t = (w: string) =>
        m.STUDDING_SHOTS.find((s) => s.side === side && s.which === w)
          ?.minute ?? Number.NaN;
      assert.ok(t("lower") < t("topmast") && t("topmast") < t("topgallant"));
    }
    const rec = record();
    const u = m.damageUniforms();
    m.damageAt(u, rec, fleet(12, 45));
    for (const s of m.STUDDING_SHOTS) {
      const p = m.studdingPieces(s.which, s.side);
      assert.equal(u.uPieceState.value[p.cloth].z, 0, `${s.which} ${s.side}`);
      assert.equal(
        u.uPieceState.value[p.boom].z,
        0,
        `${s.which} ${s.side} boom`,
      );
    }
  });

  test("every piece moves continuously in the minute (steps of a hundredth of a second)", () => {
    const rec = record();
    const u = m.damageUniforms();
    const step = 1 / 6000;
    for (let minute = 49; minute < 75; minute += step * 7) {
      m.damageAt(u, rec, minute);
      const a = u.uPieceMat.value.map((x) => [...x.elements]);
      const za = u.uPieceState.value.map((s) => s.z);
      const fa = u.uPieceState.value.map((s) => s.x);
      m.damageAt(u, rec, minute + step);
      for (let i = 1; i < m.PIECES; i++) {
        // A wreck under the sea is drawn to a point: not a jump one sees.
        if (za[i] === 0 || u.uPieceState.value[i].z === 0) continue;
        const b = u.uPieceMat.value[i].elements;
        // Points of the piece (within 10 m of its hinge each way) move
        // less than 0.6 m in 0.01 s: no faster than 60 m/s, as a falling
        // wreck's end may, never a jump.
        const mv = (rec.moves[i] ?? {}) as { hinge?: V3; pivot?: V3 };
        const o = mv.hinge ?? mv.pivot ?? [50, 40, 0];
        for (const dx of [-10, 10])
          for (const dy of [-10, 10])
            for (const dz of [-10, 10]) {
              const p = [o[0] + dx, o[1] + dy, o[2] + dz];
              let d = 0;
              for (let r = 0; r < 3; r++) {
                const at = (e: number[]) =>
                  e[r] * p[0] + e[4 + r] * p[1] + e[8 + r] * p[2] + e[12 + r];
                d = Math.max(d, Math.abs(at(a[i]) - at(b)));
              }
              assert.ok(d < 0.6, `piece ${i} at ${minute.toFixed(4)}: ${d}`);
            }
        assert.ok(Math.abs(fa[i] - u.uPieceState.value[i].x) < 0.05);
      }
    }
  });

  test("the mizzen topmast: shot at 12.42, at rest some seconds later, and so to 12.55", () => {
    const rec = record();
    const u = m.damageUniforms();
    m.damageAt(u, rec, fleet(12, 42) - 1e-6);
    assert.ok(isIdentity(u.uPieceMat.value[m.TOPMAST_PIECE].elements));
    m.damageAt(u, rec, fleet(12, 43));
    const rest = [...u.uPieceMat.value[m.TOPMAST_PIECE].elements];
    assert.ok(!isIdentity(rest));
    // Head down: the turned up axis points below the level.
    assert.ok(rest[5] < -0.5, `up turns to ${rest[5]}`);
    m.damageAt(u, rec, fleet(12, 55));
    const end = u.uPieceMat.value[m.TOPMAST_PIECE].elements;
    assert.ok(rest.every((v, i) => Math.abs(v - end[i]) < 1e-3));
    assert.equal(u.uPieceState.value[m.TOPSAIL_PIECE].w, 1);
  });

  test("the same minute gives the same uniforms, whatever minute came before", () => {
    const rec = record();
    const u = m.damageUniforms();
    for (const minute of [43.2, 54.4, 62.03, 62.5, 70]) {
      m.damageAt(u, rec, minute);
      const a = snapshot(u);
      m.damageAt(u, rec, 75);
      m.damageAt(u, rec, 10);
      m.damageAt(u, rec, minute);
      assert.deepEqual(snapshot(u), a, `minute ${minute}`);
    }
  });
});
