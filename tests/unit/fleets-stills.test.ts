import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 3's stills (`src/scenes/03-fleets/layers/stills.ts`), for reduced
 * motion and where WebGL fails: the cards' hint is cut from what they show,
 * so both captions that carry it must still end with that very sentence (an
 * edit of either would otherwise slip past the cut and the false sentence
 * would show where nothing can be clicked); each beat after the join has
 * its still, the review's four captions in the story's order; and the
 * crossfade never shows the stage's ground through the stills.
 * `npm run test:unit`.
 *
 * The scene's modules use the bundler's paths, so they are bundled here
 * with esbuild and imported from memory (as tests/unit/fleets-camera.test.ts).
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Bundle {
  hint: string;
  hinted: string[];
  captions: Record<string, string>;
  stills: { beat: string; captions: string[] }[];
  beats: Record<string, [number, number]>;
  captionAt: Record<string, number[]>;
  length: number;
  fade: number;
  stillCaption: (id: string) => string;
  shares: (screens: number) => number[];
}

async function load(): Promise<Bundle> {
  const entry = `
    import { FLEETS_LENGTH } from "@/scenes/handoff";
    import { FLEETS_BEATS, FLEETS_CAPTIONS } from "@/scenes/03-fleets/beats";
    import { fleetsContent } from "@/scenes/03-fleets/content";
    import {
      CARD_HINT,
      FLEETS_STILLS,
      HINTED,
      STILLS_FADE,
      stillCaption,
      stillShares,
    } from "@/scenes/03-fleets/layers/stills";
    export const bundle = {
      hint: CARD_HINT,
      hinted: [...HINTED],
      captions: fleetsContent.captions,
      stills: FLEETS_STILLS.map((s) => ({ beat: s.beat, captions: [...s.captions] })),
      beats: FLEETS_BEATS,
      captionAt: FLEETS_CAPTIONS,
      length: FLEETS_LENGTH,
      fade: STILLS_FADE,
      stillCaption,
      shares: (screens) => stillShares(screens, new Array(FLEETS_STILLS.length).fill(0)),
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

describe("scene 3's stills", async () => {
  const b = await load();

  test("the review's two passes' captions still end with the cards' hint, which the stills cut", () => {
    assert.equal(b.hint, "Click any ship of the line to open her card.");
    assert.deepEqual(b.hinted, ["british", "allied"]);
    for (const id of b.hinted) {
      assert.ok(
        b.captions[id].endsWith(` ${b.hint}`),
        `the "${id}" caption no longer ends with the cards' hint: the stills' cut (layers/stills.ts) must follow it`,
      );
      const shown = b.stillCaption(id);
      assert.ok(
        !shown.includes("Click"),
        `"${id}" as the stills show it: ${shown}`,
      );
      assert.equal(`${shown} ${b.hint}`, b.captions[id]);
    }
    // No other caption has it, and the others are shown whole.
    for (const [id, text] of Object.entries(b.captions)) {
      if (b.hinted.includes(id)) continue;
      assert.ok(!text.includes(b.hint), `"${id}" has the hint too`);
      assert.equal(b.stillCaption(id), text);
    }
  });

  test("one still for each beat after the join, with every caption once, in the story's order", () => {
    const beats = Object.keys(b.beats).filter((id) => id !== "join");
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
    assert.deepEqual(b.stills.find((s) => s.beat === "review")?.captions, [
      "british",
      "victory",
      "allied",
      "trinidad",
    ]);
  });

  test("the crossfade never shows the ground: one still whole under any that comes in", () => {
    const [, joinEnd] = b.beats.join;
    for (let k = 0; k <= b.length * 200; k++) {
      const s = k / 200;
      const shares = b.shares(s);
      for (const v of shares) assert.ok(v >= 0 && v <= 1);
      // Through the join and the dawn's coming in, scene 2's last still stands under it.
      if (s < joinEnd + 2 * b.fade) continue;
      // The lowest still shown is whole: each comes in over one that stays until it is whole.
      const lowest = shares.findIndex((v) => v > 0);
      assert.ok(lowest >= 0, `nothing shown at screen ${s}`);
      assert.equal(shares[lowest], 1, `at screen ${s}: ${shares.join(" ")}`);
      // At most two at once.
      assert.ok(shares.filter((v) => v > 0).length <= 2, `at screen ${s}`);
    }
    // The beat in progress is whole between the crossfades, and only it.
    for (const [i, still] of b.stills.entries()) {
      const [from, to] = b.beats[still.beat];
      const mid = (from + to) / 2;
      const shares = b.shares(mid);
      assert.equal(shares[i], 1, `${still.beat} at ${mid}`);
      assert.equal(
        shares.filter((v) => v > 0).length,
        1,
        `${still.beat} at ${mid}`,
      );
    }
    // Through the join nothing of scene 3's: scene 2's last still alone.
    for (const s of [0, joinEnd / 2, joinEnd])
      assert.ok(
        b.shares(s).every((v) => v === 0),
        `at screen ${s}`,
      );
  });
});
