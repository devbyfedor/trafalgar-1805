import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 4's Victory by the chronology's minutes (A2 part 2a;
 * `src/scenes/04-expects/look/victory.ts`, `victoryStateAt`), against the
 * history (docs/history-notes.md, "Scene 4: England expects", "The
 * chronology", beats 1 and 2): Popham's telegraph flag and the twelve
 * hoists of "England expects" one after another from 11.42, No. 63 about
 * 11.56, No. 269 with the pendants about 12.00, the second jack, the boats
 * towed from about 12.05, No. 16 from 12.07 to the end. `npm run test:unit`.
 *
 * Bundled with esbuild and imported from memory, as the frames' test.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Hoist {
  mast: string;
  flags: readonly string[];
}
interface State {
  moment: { flags: readonly { design: string; at: { kind: string } }[] };
  heading: number;
  hoists: readonly Hoist[];
  seaBoats: string;
}
interface Bundle {
  stateAt: (minute: number, heading: number) => State;
  words: readonly (readonly string[])[];
  minuteOf: (fleet: string) => number;
}

async function load(): Promise<Bundle> {
  const entry = `
    import { ENGLAND_EXPECTS, victoryStateAt } from "@/scenes/04-expects/look/victory";
    import { minuteOf } from "@/scenes/04-expects/look/chrono";
    export const bundle = { stateAt: victoryStateAt, words: ENGLAND_EXPECTS, minuteOf };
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

describe("scene 4's Victory by the chronology's minutes", async () => {
  const b = await load();
  const at = (fleet: string, seconds = 0) =>
    b.stateAt(b.minuteOf(fleet) + seconds / 60, 64.7);
  const main = (s: State) => s.hoists.find((h) => h.mast === "main")?.flags;
  const mizzen = (s: State) => s.hoists.find((h) => h.mast === "mizzen")?.flags;
  const jacks = (s: State) =>
    s.moment.flags.filter((f) => f.design === "union-flag").length;

  test("at 11.40, scene 3's last frame: no hoist, one jack, the boats in their davits", () => {
    const s = at("11.40");
    assert.equal(s.hoists.length, 0);
    assert.equal(jacks(s), 1);
    assert.equal(s.seaBoats, "davits");
    assert.equal(s.heading, 64.7);
  });

  test("England expects: the telegraph flag at the mizzen and the twelve hoists at the main, one after another, 11.42 to 11.48", () => {
    // 253, 269, 863, 261, 471, 958, 220 (the substitute), 370, 4, 21, 19, 24.
    const numbers = b.words.map((h) =>
      h.map((f) => (f === "substitute" ? "2" : f)).join(""),
    );
    assert.deepEqual(numbers, [
      "253",
      "269",
      "863",
      "261",
      "471",
      "958",
      "220",
      "370",
      "4",
      "21",
      "19",
      "24",
    ]);
    assert.equal(b.words.flat().length, 31, "31 flags in all");
    for (let k = 0; k < 12; k++) {
      const s = at("11.42", k * 30 + 15);
      assert.deepEqual(
        mizzen(s),
        ["telegraph"],
        `hoist ${k + 1}: the telegraph flag`,
      );
      assert.deepEqual(main(s), b.words[k], `hoist ${k + 1} at the main`);
    }
    assert.deepEqual(
      main(at("11.49")),
      b.words[11],
      "the last kept until repeated",
    );
    assert.equal(at("11.51").hoists.length, 0, "down by 11.50");
  });

  test("No. 63 about 11.56: the preparative, 6, 3 and the white flag in one hoist", () => {
    assert.deepEqual(main(at("11.57")), ["preparative", "6", "3", "white"]);
  });

  test("No. 269 to the Téméraire about 12.00: her pendants over 2, 6, 9, then the Victory's as a second hoist", () => {
    assert.deepEqual(main(at("12.01")), [
      "pendant-yellow",
      "pendant-yellow",
      "2",
      "6",
      "9",
    ]);
    assert.equal(mizzen(at("12.01")), undefined);
    assert.deepEqual(mizzen(at("12.04")), ["pendant-yellow", "pendant-red"]);
  });

  test("the second jack from about 12.02, the boats towed from about 12.05", () => {
    assert.equal(jacks(at("12.01")), 1);
    assert.equal(jacks(at("12.03")), 2);
    assert.equal(at("12.04").seaBoats, "davits");
    assert.equal(at("12.06").seaBoats, "towed");
  });

  test("No. 16 at the main from 12.07 to the end, and nothing else", () => {
    for (const t of ["12.07", "12.20", "12.42", "12.55"]) {
      const s = at(t);
      assert.deepEqual(main(s), ["1", "6"], t);
      assert.equal(s.hoists.length, 1, t);
      assert.equal(jacks(s), 2, t);
    }
  });
});
