import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * The ships' names on the chart in scene 3's review (stage B, B2; the
 * owner's decision 1 of 28 November 2026; `src/scenes/03-fleets/names/
 * roll.ts`): exactly the 60 ships of the line, each lettered as the ships'
 * data module spells her, the name her card will have; none for a frigate
 * or a small craft; each tied to her own ship among the scene's vessels.
 * `npm run test:unit`.
 *
 * The scene's modules use the bundler's paths, so they are bundled here with
 * esbuild and imported from memory (as tests/unit/ship-ids.test.ts).
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Bundle {
  /** The scene's vessels, in its own order. */
  ids: string[];
  sides: string[];
  named: { index: number; id: string; name: string }[];
  data: { id: string; name: string; kind: string; nation: string }[];
  windows: { in: [number, number]; out: [number, number] };
  review: [number, number];
}

const entry = `
import { FLEETS_BEATS, SHIP_NAMES } from "./src/scenes/03-fleets/beats";
import { Movements } from "./src/scenes/03-fleets/movements";
import { namedShips } from "./src/scenes/03-fleets/names/roll";
import { SHIPS } from "./src/scenes/03-fleets/ships.data";
const moves = new Movements();
export const ids = [...moves.ids];
export const sides = moves.ships.map((s) => s.side);
export const named = namedShips(moves.ids);
export const data = SHIPS.map((s) => ({ id: s.id, name: s.name, kind: s.kind, nation: s.nation }));
export const windows = SHIP_NAMES;
export const review = FLEETS_BEATS.review;
`;

const bundled = await build({
  stdin: { contents: entry, resolveDir: ROOT, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  tsconfig: path.join(ROOT, "tsconfig.json"),
  logLevel: "silent",
});
const url = `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`;
const b = (await import(url)) as Bundle;

describe("the ships' names on the chart", () => {
  test("exactly the 60 ships of the line, 27 British and 33 allied", () => {
    assert.equal(b.named.length, 60);
    assert.equal(new Set(b.named.map((n) => n.id)).size, 60);
    const side = (id: string) => b.sides[b.ids.indexOf(id)];
    assert.equal(b.named.filter((n) => side(n.id) === "british").length, 27);
    assert.equal(b.named.filter((n) => side(n.id) !== "british").length, 33);
  });

  test("each spelt as the ships' data module spells her", () => {
    const byId = new Map(b.data.map((s) => [s.id, s]));
    for (const n of b.named) {
      const ship = byId.get(n.id);
      assert.ok(ship, `${n.id} is not in the data module`);
      assert.equal(ship.kind, "ship-of-the-line", n.id);
      // The very string: accents, capitals, spaces and hyphens.
      assert.equal(n.name, ship.name, n.id);
      assert.ok(n.name.trim() === n.name && n.name.length > 0, n.id);
    }
  });

  test("every ship of the line of the data module is named, and no other vessel", () => {
    const line = b.data.filter((s) => s.kind === "ship-of-the-line");
    assert.equal(line.length, 60);
    assert.deepEqual(
      b.named.map((n) => n.id).sort(),
      line.map((s) => s.id).sort(),
    );
    const others = b.data.filter((s) => s.kind !== "ship-of-the-line");
    assert.equal(others.length, 13);
    for (const s of others)
      assert.ok(!b.named.some((n) => n.id === s.id), `${s.id} has a name`);
  });

  test("each name is tied to her own ship among the scene's vessels", () => {
    for (const n of b.named) assert.equal(b.ids[n.index], n.id);
    assert.equal(new Set(b.named.map((n) => n.index)).size, 60);
  });

  test("the accents the fleets wrote are kept", () => {
    const name = (id: string) => b.named.find((n) => n.id === id)?.name;
    assert.equal(name("santisima-trinidad"), "Santísima Trinidad");
    assert.equal(name("temeraire"), "Téméraire");
    assert.equal(name("montanes"), "Montañés");
    assert.equal(name("principe-de-asturias"), "Príncipe de Asturias");
    // The namesakes of the two fleets are named alike.
    assert.equal(name("neptune-gb"), name("neptune-fr"));
    assert.equal(name("achille-gb"), name("achille-fr"));
    assert.equal(name("swiftsure-gb"), name("swiftsure-fr"));
  });

  test("the names show in the review's beat alone", () => {
    const [from, to] = b.review;
    assert.ok(b.windows.in[0] >= from && b.windows.in[1] > b.windows.in[0]);
    assert.ok(b.windows.out[1] <= to && b.windows.out[0] < b.windows.out[1]);
    assert.ok(b.windows.in[1] < b.windows.out[0]);
  });
});
