import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * The three lists of the 73 vessels of 21 October are one list (review of
 * 20 November 2026, finding 3.1): scene 2's fleets at dawn (by name), the
 * ships' data for the cards (`ships.data.ts`, by id) and the looks' roster
 * (`look/roster.ts`, by id), tied by `shipId` (`src/scenes/03-fleets/ids.ts`).
 * A ship whose name did not lead to her look would stay her scene 2 glyph
 * for ever, without an error. `npm run test:unit`.
 *
 * Scene 2's module uses the bundler's paths, so the lists are bundled here
 * with esbuild and imported from memory.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Bundle {
  dawn: { name: string; side: string; id: string }[];
  data: string[];
  roster: string[];
  looks: string[];
}

const entry = `
import { DAWN } from "./src/scenes/02-road/fleets";
import { shipId } from "./src/scenes/03-fleets/ids";
import { ROSTER } from "./src/scenes/03-fleets/look/roster";
import { SHIPS } from "./src/scenes/03-fleets/ships.data";
import { lookRegistry } from "./src/scenes/03-fleets/sprites/keys";
export const dawn = [...DAWN.keys()].map((s) => ({ name: s.name, side: s.side, id: shipId(s) }));
export const data = SHIPS.map((s) => s.id);
export const roster = Object.keys(ROSTER);
export const looks = [...lookRegistry().byShip.keys()];
`;

const bundled = await build({
  stdin: { contents: entry, resolveDir: ROOT, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  target: "es2022",
  alias: { "@": path.join(ROOT, "src") },
  logLevel: "error",
});
const S = (await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`
)) as Bundle;

describe("scene 3: one list of the 73 vessels (review 3.1)", () => {
  test("scene 2's ships at dawn have 73 ids, no two alike", () => {
    assert.equal(S.dawn.length, 73);
    const ids = new Set(S.dawn.map((s) => s.id));
    assert.equal(ids.size, 73, "two ships of scene 2 share an id");
    for (const s of S.dawn)
      assert.match(s.id, /^[a-z]+(-[a-z]+)*$/, `${s.name}: "${s.id}"`);
  });

  test("each is in the ships' data, in the roster, and has a look; and none is left over", () => {
    const data = new Set(S.data);
    const roster = new Set(S.roster);
    const looks = new Set(S.looks);
    for (const s of S.dawn) {
      assert.ok(
        data.has(s.id),
        `${s.name} (${s.side}): no "${s.id}" in ships.data.ts`,
      );
      assert.ok(
        roster.has(s.id),
        `${s.name} (${s.side}): no "${s.id}" in the roster`,
      );
      assert.ok(
        looks.has(s.id),
        `${s.name} (${s.side}): no look for "${s.id}"`,
      );
    }
    assert.equal(data.size, 73);
    assert.equal(roster.size, 73);
    assert.equal(looks.size, 73);
  });

  test("the namesakes are told apart by their side", () => {
    for (const name of ["neptune", "achille", "swiftsure"]) {
      const twins = S.dawn.filter((s) => s.id.startsWith(`${name}-`));
      assert.deepEqual(twins.map((s) => s.id).sort(), [
        `${name}-fr`,
        `${name}-gb`,
      ]);
    }
  });
});
