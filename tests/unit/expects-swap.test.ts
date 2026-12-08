import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 4's near ships change from a drawing to geometry out of the frame
 * (A3 part 3; `src/scenes/04-expects/nearSwap.ts`): at each of the four
 * sizes' aspects, every ship built near that comes in during the scroll
 * has her change at or before her crossing of 300 m, found (none "seen
 * through"), and she is out of the frame (with the search's margin) at
 * every 0.005 of a screen over the stretch before it that a fast scroll's
 * frame can come from; the Téméraire, near from the first minute, is
 * geometry from the first screen. `npm run test:unit`. Bundled with esbuild
 * and imported from memory.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Swap {
  id: string;
  fromScreen: number;
  toScreen: number;
  fromMinute: number;
  seenThrough: boolean;
}
interface Span {
  id: string;
  type: unknown;
  from: number;
  to: number;
}
interface Bundle {
  spans: () => Span[];
  swaps: (spans: Span[], aspect: number) => Swap[];
  screenOf: (minute: number) => number;
  /** Whether she shows in the frame at screen `s` for `aspect` (the search's own test, its margin unless given). */
  seen: (id: string, s: number, aspect: number, margin?: number) => boolean;
  /** The near shadow maps' changes of holder with a ship in the frame itself, by the stage's rule, every `step` screens. */
  mapChanges: (aspect: number, step: number) => string[];
  run: number;
}

async function load(): Promise<Bundle> {
  const entry = `
    import { PerspectiveCamera } from "three";
    import { expectsClock } from "@/scenes/04-expects/beats";
    import { chartView, ExpectsCamera } from "@/scenes/04-expects/camera";
    import { shipsAt, victoryAt } from "@/scenes/04-expects/look/chrono";
    import { formOf, inFrame, layView, mayHoldMap, nearSpans, nearSwaps, RUN, screenOf, wantsMap } from "@/scenes/04-expects/nearSwap";
    import { EXPECTS_LENGTH } from "@/scenes/04-expects/beats";
    const camera = new ExpectsCamera(chartView());
    const lens = new PerspectiveCamera(40, 16 / 9, 2, 60000);
    const view = { eye: [0, 0, 0], look: 0, pitch: 0, vfov: 40, horizon: 0.5 };
    const spans = nearSpans();
    const lay = (s, aspect) => {
      const m = expectsClock(s);
      camera.viewAt(s, victoryAt(m).heading, view, aspect);
      layView(lens, view, aspect);
      return shipsAt(m);
    };
    const seen = (id, s, aspect, margin) => {
      const at = lay(s, aspect).find((x) => x.id === id);
      const span = spans.find((x) => x.id === id);
      return !!at && !!span && inFrame(lens, at, formOf(span.type), margin);
    };
    // The near maps' holders by the stage's rule (stage.ts, assignMaps): the
    // geometry ships that may hold one and ask, in the order of their time near, two at most;
    // each change of a holder with the ships in it that stand in the frame
    // itself (no margin).
    const mapChanges = (aspect, step) => {
      const swaps = nearSwaps(spans, camera, aspect);
      const out = [];
      let last = null;
      for (let s = 0; s <= EXPECTS_LENGTH + 1e-9; s += step) {
        const ships = lay(s, aspect);
        const eye = { x: view.eye[0], z: view.eye[2] };
        const picks = [];
        for (const span of spans) {
          if (picks.length === 2) break;
          const w = swaps.find((x) => x.id === span.id);
          if (!w || s < w.fromScreen || s > w.toScreen) continue;
          const at = ships.find((x) => x.id === span.id);
          if (at && mayHoldMap(span.id) && wantsMap(lens, eye, at, formOf(span.type))) picks.push(span.id);
        }
        const before = last ?? picks;
        const changed = [...new Set([...picks, ...before])].filter((id) => picks.includes(id) !== before.includes(id));
        for (const id of changed) {
          const at = ships.find((x) => x.id === id);
          const span = spans.find((x) => x.id === id);
          if (at && span && inFrame(lens, at, formOf(span.type), 0)) out.push(id + " at " + s.toFixed(3));
        }
        last = picks;
      }
      return out;
    };
    export const bundle = {
      spans: () => spans,
      swaps: (list, aspect) => nearSwaps(list, camera, aspect),
      screenOf, seen, mapChanges, run: RUN,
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

const ASPECTS: readonly [string, number][] = [
  ["1280x720", 1280 / 720],
  ["1920x1080", 1920 / 1080],
  ["2560x1440", 2560 / 1440],
  ["3440x1440", 3440 / 1440],
];

describe("scene 4: the near ships' change from a drawing to geometry", async () => {
  const b = await load();
  const spans = b.spans();

  test("the ships built near, the Téméraire from the first minute", () => {
    const ids = spans.map((s) => s.id);
    assert.ok(ids.includes("temeraire"), ids.join(", "));
    assert.equal(spans.find((s) => s.id === "temeraire")?.from, 0);
    assert.ok(ids.length >= 2, ids.join(", "));
  });

  for (const [name, aspect] of ASPECTS)
    test(`each change out of the frame at ${name}`, () => {
      const swaps = b.swaps(spans, aspect);
      assert.equal(swaps.length, spans.length);
      for (const w of swaps) {
        const span = spans.find((s) => s.id === w.id);
        assert.ok(span);
        assert.equal(
          w.seenThrough,
          false,
          `${w.id}: no stretch out of the frame`,
        );
        if (span.from === 0) {
          assert.equal(w.fromScreen, 0, `${w.id} is geometry from the start`);
          continue;
        }
        const cross = b.screenOf(span.from);
        assert.ok(
          w.fromScreen <= cross + 1e-9,
          `${w.id}: changes at ${w.fromScreen} after her 300 m at ${cross}`,
        );
        // Out of the frame at her change and over the stretch before it.
        for (let s = w.fromScreen - 0.06; s <= w.fromScreen + 1e-9; s += 0.005)
          assert.equal(
            b.seen(w.id, s, aspect),
            false,
            `${w.id} in the frame at ${s.toFixed(3)} (her change at ${w.fromScreen.toFixed(3)})`,
          );
      }
    });

  for (const [name, aspect] of ASPECTS)
    test(`no ship gains or loses a near shadow map in the frame at ${name}`, () => {
      assert.deepEqual(b.mapChanges(aspect, 0.005), []);
    });

  test("the same changes every time (one position, one frame)", () => {
    const a = b.swaps(spans, 16 / 9);
    const c = b.swaps(spans, 16 / 9);
    assert.deepEqual(a, c);
  });
});
