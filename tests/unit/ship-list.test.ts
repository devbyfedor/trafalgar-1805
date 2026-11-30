import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * The list of the ships for phones and tablets (B3 part 1;
 * `src/components/experience/ShipList.tsx`): its cards are made from a
 * small generated module (`cards/list.data.ts`, `npm run data:cards`) and
 * the cards' prose, never from the ships' data module. They must be the
 * desktop's cards, card for card in the same order, in `CARD_GROUPS`'
 * groups; the generated module must be what the script writes now; and the
 * list's own code must not reach the data module. `npm run test:unit`.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

const bundle = async (contents: string) => {
  const out = await build({
    stdin: { contents, resolveDir: ROOT, loader: "ts" },
    bundle: true,
    write: false,
    metafile: true,
    format: "esm",
    platform: "node",
    tsconfig: path.join(ROOT, "tsconfig.json"),
    logLevel: "silent",
  });
  const url = `data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`;
  return {
    mod: await import(url),
    inputs: Object.keys(out.metafile.inputs),
    bytes: out.outputFiles[0].text.length,
  };
};

const truth = await bundle(`
import { CARD_GROUPS, shipCards } from "./src/scenes/03-fleets/cards/card";
import { SHIPS } from "./src/scenes/03-fleets/ships.data";
import { listModuleSource } from "./scripts/data/card-texts";
export const cards = shipCards();
export const groups = CARD_GROUPS;
export const formation = Object.fromEntries(SHIPS.map((s) => [s.id, s.station.formation]));
export const source = listModuleSource();
`);
const list = await bundle(`
export { listCards, listGroups } from "./src/scenes/03-fleets/cards/list";
export { LIST_GROUPS, LIST_SHIPS } from "./src/scenes/03-fleets/cards/list.data";
`);

describe("the list of the ships for phones and tablets", () => {
  test("its 60 cards are shipCards(), card for card, in the same order", () => {
    const cards = list.mod.listCards();
    assert.equal(cards.length, 60);
    assert.deepEqual(cards, truth.mod.cards);
  });

  test("its groups are CARD_GROUPS', with 12, 15 and 33 ships, each ship in her own formation's", () => {
    assert.deepEqual(list.mod.LIST_GROUPS, truth.mod.groups);
    const groups = list.mod.listGroups() as {
      fleet: string;
      title: string;
      cards: { id: string }[];
    }[];
    assert.deepEqual(
      groups.map((g) => [g.fleet, g.title, g.cards.length]),
      [
        ["The British fleet", "Nelson's weather column", 12],
        ["The British fleet", "Collingwood's lee column", 15],
        ["The combined fleet", "The allied line, from the van", 33],
      ],
    );
    groups.forEach((g, i) => {
      for (const card of g.cards)
        assert.equal(
          truth.mod.formation[card.id],
          truth.mod.groups[i].formation,
          card.id,
        );
    });
    assert.deepEqual(
      groups.flatMap((g) => g.cards),
      truth.mod.cards,
    );
  });

  test("cards/list.data.ts is what npm run data:cards writes", () => {
    const file = path.join(
      ROOT,
      "src",
      "scenes",
      "03-fleets",
      "cards",
      "list.data.ts",
    );
    assert.equal(
      readFileSync(file, "utf8").replace(/\r\n/g, "\n"),
      truth.mod.source,
    );
  });

  test("the list's code reaches neither the data module nor card.ts", () => {
    const reached = list.inputs.map((p) => p.replace(/\\/g, "/"));
    assert.ok(
      !reached.some((p) => /ships\.data\.ts$|cards\/card\.ts$/.test(p)),
      reached.join(", "),
    );
    // The prose (38 KB of source) and the small module, not the 418 KB of data.
    assert.ok(list.bytes < 80_000, `${list.bytes} bytes`);
  });
});
