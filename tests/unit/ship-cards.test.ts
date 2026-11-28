import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { brotliDecompressSync } from "node:zlib";
import { build } from "esbuild";

/**
 * The ships' cards (stage B, B2 part 3; the owner's decisions of 28
 * November 2026, docs/decisions.md, "Scene 3, stage B: B2 part 3, the
 * card"; `src/scenes/03-fleets/cards/`): a card for each of the 60 ships of
 * the line; every field there, or said to be not known; no card over 120
 * words, its battle in at most two sentences, its storm, its later fate and
 * its doubt in one each; her name the data module's very string; her killed
 * and wounded the module's figures; no figure and no proper name the
 * module's entry for her does not have; every character in the faces the
 * site serves. And the list for reading, docs/research/scene-03/
 * card-texts.md, is the cards as they are. `npm run test:unit`.
 *
 * The scene's modules use the bundler's paths, so they are bundled here with
 * esbuild and imported from memory (as tests/unit/ship-names.test.ts).
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Card {
  id: string;
  name: string;
  rate: string;
  captain: string;
  flag: string | null;
  place: string;
  battle: string;
  storm: string | null;
  after: string | null;
  doubt: string | null;
}

interface DataShip {
  id: string;
  name: string;
  nation: "GB" | "FR" | "ES";
  kind: string;
  guns: number;
  captain: { name: string; rank: string; note: string | null };
  flag: { officer: string; rank: string; role: string } | null;
  station: { formation: string; place: number | null; of: number | null };
  battle: {
    killed: number | { unknown: string };
    wounded: number | { unknown: string };
  };
  storm: { result: string };
  afterwards: string | { unknown: string } | null;
  doubts: { about: string; line: string }[];
  sources: unknown;
}

interface Bundle {
  cards: Card[];
  words: number[];
  heads: Record<"battle" | "storm" | "after" | "doubt" | "close", string>;
  limit: number;
  proseIds: string[];
  data: DataShip[];
  markdown: string;
}

const entry = `
import { CARD_HEADS, CARD_WORDS, cardWords, shipCards } from "./src/scenes/03-fleets/cards/card";
import { CARD_PROSE } from "./src/scenes/03-fleets/cards/texts";
import { SHIPS } from "./src/scenes/03-fleets/ships.data";
import { cardTextsMarkdown } from "./scripts/data/card-texts";
export const cards = shipCards();
export const words = cards.map(cardWords);
export const heads = CARD_HEADS;
export const limit = CARD_WORDS;
export const proseIds = Object.keys(CARD_PROSE);
export const data = SHIPS;
export const markdown = cardTextsMarkdown();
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

const line = b.data.filter((s) => s.kind === "ship-of-the-line");
const byId = new Map(line.map((s) => [s.id, s]));
const shipOf = (card: Card): DataShip => {
  const ship = byId.get(card.id);
  assert.ok(ship, `${card.id} is not a ship of the line of the data module`);
  return ship;
};

/** The sentences a text ends: its full stops, question and exclamation marks before a space or its end. */
const sentences = (text: string): number =>
  (text.match(/[.!?]["”’)]?(?=\s|$)/g) ?? []).length;

/** A card's prose, each with its field's name. */
const prose = (card: Card): [string, string][] =>
  (
    [
      ["captain", card.captain],
      ["flag", card.flag],
      ["battle", card.battle],
      ["storm", card.storm],
      ["after", card.after],
      ["doubt", card.doubt],
    ] as [string, string | null][]
  ).filter((row): row is [string, string] => row[1] !== null);

describe("the ships' cards", () => {
  test("a card for each of the 60 ships of the line, 27 British and 33 allied, and for no other vessel", () => {
    assert.equal(line.length, 60);
    assert.equal(b.cards.length, 60);
    assert.deepEqual(
      b.cards.map((c) => c.id).sort(),
      line.map((s) => s.id).sort(),
    );
    assert.deepEqual([...b.proseIds].sort(), line.map((s) => s.id).sort());
    const nation = (c: Card) => shipOf(c).nation;
    assert.equal(b.cards.filter((c) => nation(c) === "GB").length, 27);
    assert.equal(b.cards.filter((c) => nation(c) !== "GB").length, 33);
  });

  test("listed by fleet and column, each column from its leader and the line from its van", () => {
    const order = ["weather column", "lee column", "allied line"];
    let last = -1;
    let place = 0;
    for (const card of b.cards) {
      const { formation, place: at } = shipOf(card).station;
      const group = order.indexOf(formation);
      assert.ok(group >= last, card.id);
      if (group > last) place = 0;
      last = group;
      assert.equal(at, place + 1, card.id);
      place = at ?? 0;
    }
  });

  test("her name is the data module's, letter for letter", () => {
    for (const card of b.cards) {
      assert.equal(card.name, shipOf(card).name, card.id);
      assert.ok(card.name.length > 0 && card.name.trim() === card.name);
    }
  });

  test("every field is there, or said to be not known", () => {
    for (const card of b.cards) {
      const ship = shipOf(card);
      const nation = { GB: "British", FR: "French", ES: "Spanish" }[
        ship.nation
      ];
      assert.ok(card.rate.startsWith(`${nation} `), `${card.id}: ${card.rate}`);
      assert.ok(
        card.rate.endsWith(`, ${ship.guns} guns`),
        `${card.id}: ${card.rate}`,
      );
      assert.ok(card.captain.trim().length > 0, `${card.id}: no commander`);
      // Whose flagship she is, where the module has a flag officer aboard, and only there.
      assert.equal(card.flag !== null, ship.flag !== null, `${card.id}: flag`);
      assert.ok(card.place.trim().length > 0, `${card.id}: no place`);
      assert.ok(card.battle.trim().length > 0, `${card.id}: no battle`);
      // The storm, but for the ship that did not live to it.
      assert.equal(
        card.storm !== null,
        ship.storm.result !== "not-applicable",
        `${card.id}: storm`,
      );
      // What became of her, but where she had no later career; said to be not known where the module says so.
      assert.equal(
        card.after !== null,
        ship.afterwards !== null,
        `${card.id}: after`,
      );
      if (card.after !== null && typeof ship.afterwards === "object")
        assert.match(card.after, /not known/i, `${card.id}: after`);
      // A line of doubt where the module records one, and only there.
      assert.equal(
        card.doubt !== null,
        ship.doubts.length > 0,
        `${card.id}: doubt`,
      );
      for (const [field, text] of prose(card))
        assert.ok(
          text.trim() === text && text.length > 0,
          `${card.id}: ${field}`,
        );
    }
  });

  test("her killed and wounded are the module's figures, or said to be not known", () => {
    for (const card of b.cards) {
      const { killed, wounded } = shipOf(card).battle;
      for (const [what, n] of [
        ["killed", killed],
        ["wounded", wounded],
      ] as const) {
        if (typeof n === "object") {
          assert.match(
            card.battle,
            /not known/i,
            `${card.id}: ${what} not known`,
          );
          continue;
        }
        assert.match(
          card.battle,
          new RegExp(`\\b${what}\\b`),
          `${card.id}: ${what}`,
        );
        if (n > 0)
          assert.match(
            card.battle,
            new RegExp(`\\b${n}\\b`),
            `${card.id}: ${what} ${n}`,
          );
        else
          assert.match(
            card.battle,
            /\b(no|none|not a|nobody|without)\b/i,
            `${card.id}: ${what} none`,
          );
      }
    }
  });

  test("short: at most 120 words; the battle in two sentences at most, the storm, the later fate and the doubt in one each", () => {
    assert.equal(b.limit, 120);
    b.cards.forEach((card, i) => {
      assert.ok(b.words[i] <= b.limit, `${card.id}: ${b.words[i]} words`);
      const n = sentences(card.battle);
      assert.ok(n >= 1 && n <= 2, `${card.id}: the battle in ${n} sentences`);
      for (const [field, text] of [
        ["storm", card.storm],
        ["after", card.after],
        ["doubt", card.doubt],
      ] as const)
        if (text !== null)
          assert.equal(sentences(text), 1, `${card.id}: ${field}: ${text}`);
      // Her commander and her admiral are lines, not sentences.
      assert.equal(sentences(card.captain), 0, `${card.id}: captain`);
      if (card.flag !== null)
        assert.equal(sentences(card.flag), 0, `${card.id}: flag`);
      for (const [field, text] of prose(card)) {
        // A full stop ends a sentence: no "a.m.", "p.m.", "H.M.S.", "St." and the like.
        assert.doesNotMatch(
          text,
          /\.\S|\b[ap]\.m\b|\bHMS\b/,
          `${card.id}: ${field}`,
        );
        if (field !== "captain" && field !== "flag")
          assert.match(text, /[.!?]$/, `${card.id}: ${field} has no end`);
        assert.doesNotMatch(text, / {2}|\n|\t/, `${card.id}: ${field}`);
      }
    });
  });

  test("the words the card itself adds are counted", () => {
    const victory = b.cards.find((c) => c.id === "victory");
    assert.ok(victory);
    const count = (t: string | null) => (t ? t.split(/\s+/).length : 0);
    const own =
      count(victory.name) +
      count(victory.rate) +
      count(victory.captain) +
      count(victory.flag) +
      count(victory.place) +
      count(victory.battle) +
      count(victory.storm) +
      count(victory.after) +
      count(victory.doubt);
    const heads = Object.values(b.heads).reduce((n, h) => n + count(h), 0);
    assert.equal(b.words[b.cards.indexOf(victory)], own + heads);
  });
});

/**
 * Nothing made up, as far as a rule can tell: every figure in a card's prose
 * and every proper name within a sentence is in the data module's entry for
 * that ship (her sources' references left out), or is one of the few words
 * below that every card may use.
 */
const EVERY_CARD = new Set(
  [
    "British",
    "French",
    "Spanish",
    "English",
    "England",
    "France",
    "Spain",
    "Trafalgar",
    "Cádiz",
    "Gibraltar",
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
    "Captain",
    "Lieutenant",
    "Commander",
    "Commodore",
    "Brigadier",
    "Admiral",
    "Rear-Admiral",
    "Vice-Admiral",
    "Lord",
    "Sir",
  ].map(plain),
);

/** A word as it is compared: without accents, in small letters, without a possessive's ending. */
function plain(word: string): string {
  return word
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’]s?$/, "");
}

const WORD = /\p{L}[\p{L}\p{M}]*(?:[-'’]\p{L}[\p{L}\p{M}]*)*['’]?/gu;

/** Every string of a value, its `sources` left out. */
function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (typeof value === "number") out.push(String(value));
  else if (Array.isArray(value)) for (const v of value) strings(v, out);
  else if (value && typeof value === "object")
    for (const [key, v] of Object.entries(value))
      if (key !== "sources") strings(v, out);
  return out;
}

describe("the cards say only what the data module has", () => {
  test("every figure of a card's prose is in her entry", () => {
    for (const card of b.cards) {
      const have = new Set(strings(shipOf(card)).join(" ").match(/\d+/g) ?? []);
      for (const [field, text] of prose(card))
        for (const n of text.match(/\d+/g) ?? [])
          assert.ok(have.has(n), `${card.id}: ${field}: the figure ${n}`);
    }
  });

  test("every proper name within a sentence of a card's prose is in her entry", () => {
    for (const card of b.cards) {
      const have = new Set<string>();
      for (const word of strings(shipOf(card)).join(" ").match(WORD) ?? []) {
        have.add(plain(word));
        for (const part of word.split("-")) have.add(plain(part));
      }
      const known = (word: string) =>
        have.has(plain(word)) || EVERY_CARD.has(plain(word));
      for (const [field, text] of prose(card)) {
        for (const match of text.matchAll(WORD)) {
          const word = match[0];
          const at = match.index ?? 0;
          if (
            word[0] !== word[0].toUpperCase() ||
            word[0] === word[0].toLowerCase()
          )
            continue;
          // A sentence's first word has its capital from the sentence.
          if (at === 0 || /[.!?]["”’)]?\s+$/.test(text.slice(0, at))) continue;
          if (word === "I") continue;
          assert.ok(
            known(word) || word.split("-").every(known),
            `${card.id}: ${field}: the name ${word}`,
          );
        }
      }
    }
  });

  test("her commander and her admiral are the module's", () => {
    const names = (text: string) =>
      new Set((text.match(WORD) ?? []).map(plain).filter((w) => w.length >= 4));
    for (const card of b.cards) {
      const ship = shipOf(card);
      const captain = names(ship.captain.name);
      assert.ok(
        [...names(card.captain)].some((w) => captain.has(w)),
        `${card.id}: ${card.captain} against ${ship.captain.name}`,
      );
      if (card.flag !== null && ship.flag) {
        const officer = names(ship.flag.officer);
        assert.ok(
          [...names(card.flag)].some((w) => officer.has(w)),
          `${card.id}: ${card.flag} against ${ship.flag.officer}`,
        );
      }
    }
  });
});

/**
 * The code points a WOFF2 file's character map covers. The map is not one
 * of the tables WOFF2 transforms, so it is read as it stands from the
 * decompressed stream (W3C, WOFF File Format 2.0, sections 4 and 5).
 */
function coverage(file: string): Set<number> {
  const bytes = readFileSync(file);
  assert.equal(bytes.toString("latin1", 0, 4), "wOF2", file);
  const numTables = bytes.readUInt16BE(12);
  const compressed = bytes.readUInt32BE(20);
  let at = 48;
  const base128 = (): number => {
    let value = 0;
    for (let i = 0; i < 5; i++) {
      const byte = bytes[at++];
      value = value * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return value;
    }
    throw new Error(`${file}: a length too long`);
  };
  let offset = 0;
  let cmapAt = -1;
  for (let t = 0; t < numTables; t++) {
    const flags = bytes[at++];
    const known = flags & 0x3f;
    if (known === 63) at += 4;
    const version = flags >> 6;
    const length = base128();
    // The glyphs and their index are transformed at version 0, any other table at any other.
    const transformed =
      known === 10 || known === 11 ? version === 0 : version !== 0;
    const stored = transformed ? base128() : length;
    if (known === 0) cmapAt = offset;
    offset += stored;
  }
  assert.ok(cmapAt >= 0, `${file}: no character map`);
  const data = brotliDecompressSync(bytes.subarray(at, at + compressed));
  const covered = new Set<number>();
  const tables = data.readUInt16BE(cmapAt + 2);
  for (let t = 0; t < tables; t++) {
    const sub = cmapAt + data.readUInt32BE(cmapAt + 4 + t * 8 + 4);
    const format = data.readUInt16BE(sub);
    if (format === 4) {
      const segs = data.readUInt16BE(sub + 6) / 2;
      const ends = sub + 14;
      const starts = ends + segs * 2 + 2;
      const deltas = starts + segs * 2;
      const ranges = deltas + segs * 2;
      for (let s = 0; s < segs; s++) {
        const end = data.readUInt16BE(ends + s * 2);
        const start = data.readUInt16BE(starts + s * 2);
        const delta = data.readUInt16BE(deltas + s * 2);
        const range = data.readUInt16BE(ranges + s * 2);
        for (let c = start; c <= end && c < 0xffff; c++) {
          let glyph: number;
          if (range === 0) glyph = (c + delta) & 0xffff;
          else {
            glyph = data.readUInt16BE(ranges + s * 2 + range + (c - start) * 2);
            if (glyph !== 0) glyph = (glyph + delta) & 0xffff;
          }
          if (glyph !== 0) covered.add(c);
        }
      }
    } else if (format === 12) {
      const groups = data.readUInt32BE(sub + 12);
      for (let g = 0; g < groups; g++) {
        const start = data.readUInt32BE(sub + 16 + g * 12);
        const end = data.readUInt32BE(sub + 16 + g * 12 + 4);
        const first = data.readUInt32BE(sub + 16 + g * 12 + 8);
        for (let c = start; c <= end; c++)
          if (first + (c - start) !== 0) covered.add(c);
      }
    }
  }
  return covered;
}

describe("the cards' letters", () => {
  const face = (name: string) =>
    coverage(path.join(ROOT, "src", "fonts", name));
  const display = face("BodoniModa-Variable.woff2");
  const text = face("Baskervville-Variable.woff2");
  const italic = face("Baskervville-Italic-Variable.woff2");
  const missing = (s: string, have: Set<number>): string[] =>
    [...s]
      .filter((ch) => !have.has(ch.codePointAt(0) ?? 0))
      .map(
        (ch) =>
          `U+${(ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")} (${ch})`,
      );

  test("the faces read as faces", () => {
    for (const have of [display, text, italic]) {
      assert.ok(have.size > 200);
      for (const ch of "Victory 100, é")
        assert.ok(have.has(ch.codePointAt(0) ?? 0));
      // (A character none of them has, so the check can fail.)
      assert.ok(!have.has(0x4e2d));
    }
  });

  test("every character of every name is in Bodoni Moda", () => {
    for (const card of b.cards)
      assert.deepEqual(missing(card.name, display), [], card.id);
  });

  test("every character of every other line is in Baskervville, upright and italic", () => {
    for (const card of b.cards) {
      // (Her name too: the list of ships will set it in the text face.)
      const all = [
        card.name,
        card.rate,
        card.place,
        ...prose(card).map((p) => p[1]),
      ];
      for (const s of all) {
        assert.deepEqual(missing(s, text), [], `${card.id}: ${s}`);
        assert.deepEqual(missing(s, italic), [], `${card.id}: ${s}`);
      }
    }
    for (const head of Object.values(b.heads)) {
      assert.deepEqual(missing(head, text), [], head);
      assert.deepEqual(missing(head, italic), [], head);
    }
  });
});

describe("the list for reading", () => {
  test("docs/research/scene-03/card-texts.md is the cards as they are (npm run data:cards)", () => {
    const file = path.join(
      ROOT,
      "docs",
      "research",
      "scene-03",
      "card-texts.md",
    );
    assert.equal(readFileSync(file, "utf8").replace(/\r\n/g, "\n"), b.markdown);
  });
});
