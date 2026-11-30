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
 * its still and the review one for each of its four captions, in the
 * story's order; the crossfade never shows the stage's ground through the
 * stills, and no caption changes its still while it stands whole (the
 * review's, while it shows at all).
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
  stills: { id: string; beat: string; captions: string[] }[];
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
      stills: FLEETS_STILLS.map((s) => ({ id: s.id, beat: s.beat, captions: [...s.captions] })),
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

  test("one still for each beat after the join and one for each of the review's captions, every caption once, in the story's order", () => {
    // Nine: the review's four one per caption (B3 part 2, the owner's point 5).
    assert.deepEqual(
      b.stills.map((s) => s.id),
      [
        "dawn",
        "columns",
        "wear",
        "plan",
        "british",
        "victory",
        "allied",
        "trinidad",
        "approach",
      ],
    );
    const beats = Object.keys(b.beats).filter((id) => id !== "join");
    assert.deepEqual([...new Set(b.stills.map((s) => s.beat))], beats);
    const order = Object.keys(b.captions).sort(
      (x, y) => b.captionAt[x][0] - b.captionAt[y][0],
    );
    assert.deepEqual(
      b.stills.flatMap((s) => s.captions),
      order,
    );
    // One caption each, of the still's own beat; the review's four keep
    // their beat, and each is named by its caption.
    for (const still of b.stills) {
      assert.equal(still.captions.length, 1, still.id);
      const [from, to] = b.beats[still.beat];
      const [into] = b.captionAt[still.captions[0]];
      assert.ok(into >= from && into < to, `${still.id}: ${into}`);
    }
    for (const id of ["british", "victory", "allied", "trinidad"]) {
      const still = b.stills.find((s) => s.id === id);
      assert.equal(still?.beat, "review", id);
      assert.deepEqual(still?.captions, [id]);
    }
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
    // Under each caption its own still, whole and alone, every 1/200 screen:
    // through the stretch where the caption stands whole (FLEETS_CAPTIONS'
    // inner two), and for the review's four through all of the time it
    // shows (its outer two), so none of them changes its still while it
    // shows: the review's three new crossfades lie in the gaps between its
    // captions.
    for (const [i, still] of b.stills.entries()) {
      const [c0, c1, c2, c3] = b.captionAt[still.captions[0]];
      const [from, to] = still.beat === "review" ? [c0, c3] : [c1, c2];
      for (let k = Math.ceil(from * 200); k <= Math.floor(to * 200); k++) {
        const s = k / 200;
        const shares = b.shares(s);
        assert.equal(shares[i], 1, `${still.id} at ${s}`);
        assert.equal(
          shares.filter((v) => v > 0).length,
          1,
          `${still.id} at ${s}: ${shares.join(" ")}`,
        );
      }
    }
    // The review's three later stills each come in within the gap between
    // the caption before going out and its own coming in.
    for (const [before, id] of [
      ["british", "victory"],
      ["victory", "allied"],
      ["allied", "trinidad"],
    ]) {
      const i = b.stills.findIndex((s) => s.id === id);
      const out = b.captionAt[before][3];
      const into = b.captionAt[id][0];
      const changing: number[] = [];
      for (let k = 0; k <= b.length * 200; k++) {
        const v = b.shares(k / 200)[i];
        if (v > 0 && v < 1) changing.push(k / 200);
      }
      assert.ok(changing.length > 0, id);
      assert.ok(
        changing[0] > out && changing[changing.length - 1] < into,
        `${id} crossfades from ${changing[0]} to ${changing[changing.length - 1]}, outside ${out} to ${into}`,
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
