import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * The index of the ships (stage B, B3 part 1; `src/scenes/03-fleets/
 * shiplist/`): its entries are the 60 ships of the line in the data
 * module's order under the three groups (27 British in two columns, 12 and
 * 15; 33 allied), each with the module's very name and guns, and in the very
 * order of the cards; the two pass captions end with the cards' hint, which
 * the `caption` variant's sample takes the place of. `npm run test:unit`.
 *
 * The scene's modules use the bundler's paths, so they are bundled here with
 * esbuild and imported from memory (as tests/unit/ship-cards.test.ts).
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Entry {
  id: string;
  name: string;
  guns: number;
}
interface Group {
  fleet: string;
  title: string;
  formation: string;
  entries: Entry[];
}
interface Bundle {
  groups: Group[];
  cards: { id: string; name: string }[];
  ships: {
    id: string;
    name: string;
    kind: string;
    guns: number;
    station: { formation: string | null };
  }[];
  captions: Record<string, string>;
  hint: string;
  sample: readonly [string, string, string];
  variant: (search: string) => string;
}

const entry = `
import { indexGroups } from "./src/scenes/03-fleets/shiplist/entries";
import { shipCards } from "./src/scenes/03-fleets/cards/card";
import { SHIPS } from "./src/scenes/03-fleets/ships.data";
import { fleetsContent } from "./src/scenes/03-fleets/content";
import { CARD_HINT, HINT_SAMPLE, indexVariant } from "./src/scenes/03-fleets/shiplist/words";
export const groups = indexGroups();
export const cards = shipCards();
export const ships = SHIPS;
export const captions = fleetsContent.captions;
export const hint = CARD_HINT;
export const sample = HINT_SAMPLE;
export const variant = indexVariant;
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

/** The ships the passes never bring into the frame (beats.ts, CARD_CLICKS). */
const UNSEEN = [
  "neptuno",
  "scipion",
  "intrepide",
  "formidable",
  "duguay-trouin",
  "mont-blanc",
  "spartiate",
  "africa",
];

describe("the index of the ships", () => {
  test("three groups: Nelson's weather column, Collingwood's lee column, the allied line", () => {
    assert.deepEqual(
      b.groups.map((g) => [g.fleet, g.title, g.entries.length]),
      [
        ["The British fleet", "Nelson's weather column", 12],
        ["The British fleet", "Collingwood's lee column", 15],
        ["The combined fleet", "The allied line, from the van", 33],
      ],
    );
  });

  test("the 60 ships of the line, each once, in the data module's order by fleet and column", () => {
    const listed = b.groups.flatMap((g) => g.entries);
    assert.equal(listed.length, 60);
    assert.equal(new Set(listed.map((e) => e.id)).size, 60);
    const order = ["weather column", "lee column", "allied line"];
    const expected = order.flatMap((formation) =>
      b.ships.filter(
        (s) =>
          s.kind === "ship-of-the-line" && s.station.formation === formation,
      ),
    );
    assert.deepEqual(
      listed.map((e) => e.id),
      expected.map((s) => s.id),
    );
    // Her name the module's very string, her guns its figure.
    assert.deepEqual(
      listed.map((e) => [e.name, e.guns]),
      expected.map((s) => [s.name, s.guns]),
    );
    // Each in her own group.
    for (const g of b.groups)
      for (const e of g.entries)
        assert.equal(
          b.ships.find((s) => s.id === e.id)?.station.formation,
          g.formation,
          e.id,
        );
  });

  test("the very order and names of the cards, so a name opens her own card", () => {
    assert.deepEqual(
      b.groups.flatMap((g) => g.entries.map((e) => [e.id, e.name])),
      b.cards.map((c) => [c.id, c.name]),
    );
  });

  test("the eight ships the passes never show are in it", () => {
    const ids = new Set(b.groups.flatMap((g) => g.entries.map((e) => e.id)));
    for (const id of UNSEEN) assert.ok(ids.has(id), id);
  });

  test("the two pass captions end with the cards' hint, and the sample takes its place in the caption variant alone", () => {
    for (const [id, text] of Object.entries(b.captions))
      assert.equal(
        text.endsWith(b.hint),
        id === "british" || id === "allied",
        id,
      );
    assert.ok(b.sample.join("").startsWith(b.hint.slice(0, -1)));
    assert.equal(b.variant("?index=caption"), "caption");
    assert.equal(b.variant("?index=margin"), "margin");
    assert.equal(b.variant(""), "margin");
    assert.equal(b.variant("?index=other"), "margin");
  });
});
