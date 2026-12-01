import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * The index of the ships (stage B, B3 part 1; `src/scenes/03-fleets/
 * shiplist/`): its entries are the 60 ships of the line in the data
 * module's order under the three groups (27 British in two columns, 12 and
 * 15; 33 allied), each with the module's very name and guns, and in the very
 * order of the cards; the two pass captions end with the cards' hint.
 * `npm run test:unit`.
 *
 * The scene's modules use the bundler's paths, so they are bundled here with
 * esbuild and imported from memory (as tests/unit/ship-cards.test.ts).
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Entry {
  id: string;
  name: string;
  nation: string;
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
  cards: { id: string; name: string; rate: string }[];
  ships: {
    id: string;
    name: string;
    nation: string;
    kind: string;
    guns: number;
    station: { formation: string | null };
  }[];
  captions: Record<string, string>;
  hint: string;
}

const entry = `
import { indexGroups } from "./src/scenes/03-fleets/shiplist/entries";
import { shipCards } from "./src/scenes/03-fleets/cards/card";
import { SHIPS } from "./src/scenes/03-fleets/ships.data";
import { fleetsContent } from "./src/scenes/03-fleets/content";
import { CARD_HINT } from "./src/scenes/03-fleets/shiplist/words";
export const groups = indexGroups();
export const cards = shipCards();
export const ships = SHIPS;
export const captions = fleetsContent.captions;
export const hint = CARD_HINT;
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

  test("each name's nation, for a screen reader, is the module's and her card's; the six of three shared names are told apart", () => {
    const NATION: Record<string, string> = {
      GB: "British",
      FR: "French",
      ES: "Spanish",
    };
    const cards = new Map(b.cards.map((c) => [c.id, c]));
    const listed = b.groups.flatMap((g) => g.entries);
    for (const e of listed) {
      const ship = b.ships.find((s) => s.id === e.id);
      assert.equal(e.nation, NATION[ship?.nation ?? ""], e.id);
      assert.ok(cards.get(e.id)?.rate.startsWith(`${e.nation} `), e.id);
    }
    // Her name and nation as a screen reader has them: each once.
    const said = listed.map((e) => `${e.name}, ${e.nation}`);
    assert.equal(new Set(said).size, 60);
    for (const name of ["Neptune", "Achille", "Swiftsure"])
      assert.deepEqual(
        said.filter((s) => s.startsWith(`${name},`)),
        [`${name}, British`, `${name}, French`],
        name,
      );
  });

  test("the eight ships the passes never show are in it", () => {
    const ids = new Set(b.groups.flatMap((g) => g.entries.map((e) => e.id)));
    for (const id of UNSEEN) assert.ok(ids.has(id), id);
  });

  test("the two pass captions, and they alone, end with the cards' hint", () => {
    for (const [id, text] of Object.entries(b.captions))
      assert.equal(
        text.endsWith(b.hint),
        id === "british" || id === "allied",
        id,
      );
  });
});
