import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 4's stills (`src/scenes/04-expects/layers/stills.ts`), for reduced
 * motion, where WebGL fails and where the scene's own context is lost: one
 * still for each beat with a caption, every caption once and in the story's
 * order, each under its own beat's captions; each rendered at a screen where
 * one of its captions stands whole; the crossfade
 * never shows the stage's ground through the stills once the first is in,
 * and no caption changes its still while it shows at all.
 * `npm run test:unit`.
 *
 * The scene's modules use the bundler's paths, so they are bundled here
 * with esbuild and imported from memory (as tests/unit/fleets-stills.test.ts).
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Bundle {
  captions: Record<string, string>;
  stills: { id: string; beat: string; captions: string[]; at: number }[];
  beats: Record<string, [number, number]>;
  captionAt: Record<string, [number, number, number, number]>;
  alive: [number, number];
  length: number;
  window: (i: number) => [number, number];
  shares: (screens: number) => number[];
}

async function load(): Promise<Bundle> {
  const entry = `
    import { EXPECTS_BEATS, EXPECTS_CAPTIONS, EXPECTS_LENGTH, JOIN } from "@/scenes/04-expects/beats";
    import { expectsContent } from "@/scenes/04-expects/content";
    import { EXPECTS_STILLS, stillShares, stillWindow } from "@/scenes/04-expects/layers/stills";
    export const bundle = {
      captions: expectsContent.captions,
      stills: EXPECTS_STILLS.map((s) => ({ id: s.id, beat: s.beat, captions: [...s.captions], at: s.at })),
      beats: EXPECTS_BEATS,
      captionAt: EXPECTS_CAPTIONS,
      alive: JOIN.alive,
      length: EXPECTS_LENGTH,
      window: (i) => stillWindow(i),
      shares: (screens) => stillShares(screens, new Array(EXPECTS_STILLS.length).fill(0)),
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

describe("scene 4's stills", async () => {
  const b = await load();

  test("one still for each beat with a caption, every caption once, in the story's order, each under its own beat's", () => {
    assert.deepEqual(
      b.stills.map((s) => s.id),
      ["expects", "firstGun", "sovereign", "underFire", "stern", "broadside"],
    );
    // Every beat but the join and the way down (no caption of their own).
    const beats = Object.keys(b.beats).filter(
      (id) => id !== "join" && id !== "down",
    );
    assert.deepEqual(
      b.stills.map((s) => s.beat),
      beats,
    );
    const order = Object.keys(b.captions).sort(
      (x, y) => b.captionAt[x][0] - b.captionAt[y][0],
    );
    assert.deepEqual(
      b.stills.flatMap((s) => s.captions),
      order,
    );
    // A still stands under the captions that come in within its beat or
    // close to it (a caption may run on a little past its beat's end).
    for (const still of b.stills)
      for (const id of still.captions) {
        const [from, to] = b.beats[still.beat];
        const [into] = b.captionAt[id];
        assert.ok(
          into >= from - 0.5 && into < to + 0.5,
          `${still.id}: ${id} at ${into}`,
        );
      }
  });

  test("each still is rendered where one of its captions stands whole, and is itself whole and alone there", () => {
    for (const [i, still] of b.stills.entries()) {
      assert.ok(
        still.captions.some((id) => {
          const [, c1, c2] = b.captionAt[id];
          return still.at >= c1 && still.at <= c2;
        }),
        `${still.id} at ${still.at}`,
      );
      const shares = b.shares(still.at);
      assert.equal(shares[i], 1, still.id);
      assert.equal(shares.filter((v) => v > 0).length, 1, still.id);
      assert.ok(still.at > 0 && still.at <= b.length, still.id);
    }
  });

  test("the crossfade never shows the ground once the first is in, and no caption changes its still while it shows", () => {
    const [, alive] = b.alive;
    for (let k = 0; k <= b.length * 200; k++) {
      const s = k / 200;
      const shares = b.shares(s);
      for (const v of shares) assert.ok(v >= 0 && v <= 1);
      assert.ok(shares.filter((v) => v > 0).length <= 2, `at screen ${s}`);
      // Through the join scene 3's last still stands under the first.
      if (s < alive) continue;
      const lowest = shares.findIndex((v) => v > 0);
      assert.ok(lowest >= 0, `nothing shown at screen ${s}`);
      assert.equal(shares[lowest], 1, `at screen ${s}: ${shares.join(" ")}`);
    }
    // Under each caption its own still, whole and alone, all the while it
    // shows (from its first screen to its last).
    for (const [i, still] of b.stills.entries())
      for (const id of still.captions) {
        const [c0, , , c3] = b.captionAt[id];
        for (let k = Math.ceil(c0 * 200); k <= Math.floor(c3 * 200); k++) {
          const s = k / 200;
          const shares = b.shares(s);
          assert.equal(shares[i], 1, `${still.id} under ${id} at ${s}`);
          assert.equal(
            shares.filter((v) => v > 0).length,
            1,
            `${still.id} under ${id} at ${s}: ${shares.join(" ")}`,
          );
        }
      }
    // Before the painting would come in, nothing of scene 4's: scene 3's
    // last still alone; the first comes in over the join's `alive` screens.
    assert.deepEqual(b.window(0), b.alive);
    for (const s of [0, b.alive[0] / 2, b.alive[0]])
      assert.ok(
        b.shares(s).every((v) => v === 0),
        `at screen ${s}`,
      );
    // To the end, the last still stands.
    assert.equal(b.shares(b.length)[b.stills.length - 1], 1);
  });
});
