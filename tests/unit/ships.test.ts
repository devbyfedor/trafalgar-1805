import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import {
  buildShips,
  cardFields,
  type Facts,
  type Research,
} from "../../scripts/data/lib/ships.ts";
import { SHIP_NOTES } from "../../scripts/data/ship-notes.ts";
import { SHIPS, SOURCES } from "../../src/scenes/03-fleets/ships.data.ts";
import {
  FIELDS,
  isUnknown,
  LOST_IN_STORM,
  type Ship,
  sourceOf,
} from "../../src/scenes/03-fleets/ships.ts";

/**
 * Scene 3's ships' data (src/scenes/03-fleets/ships.data.ts) against the
 * brief (docs/scene-03-brief.md, `<technology>`: 60 ships of the line, 27
 * British and 33 allied; every field present or explicitly unknown; every
 * source named), the owner's answers (decisions.md, "Scene 3: the owner's
 * decisions and answers") and session 45's research it is built from.
 * `npm run test:unit`.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const research = JSON.parse(
  readFileSync(path.join(ROOT, "docs/research/order-of-battle.json"), "utf8"),
) as Research & {
  ships: (Research["ships"][number] & {
    guns: { rated: number; carried: number | null };
  })[];
};
const facts = JSON.parse(
  readFileSync(
    path.join(ROOT, "docs/research/order-of-battle-facts.json"),
    "utf8",
  ),
) as Facts;
const researchOf = (id: string) => {
  const found = research.ships.find((s) => s.id === id);
  assert.ok(found, `${id} is in the research`);
  return found;
};

const line = SHIPS.filter((s) => s.kind === "ship-of-the-line");
const others = SHIPS.filter((s) => s.kind !== "ship-of-the-line");
const inFormation = (formation: Ship["station"]["formation"]) =>
  line.filter((s) => s.station.formation === formation);

describe("the fleets", () => {
  test("60 ships of the line: 27 British and 33 allied", () => {
    assert.equal(SHIPS.length, 73);
    assert.equal(line.length, 60);
    const british = line.filter((s) => s.nation === "GB");
    const allied = line.filter((s) => s.nation !== "GB");
    assert.equal(british.length, 27);
    assert.equal(allied.length, 33);
    assert.equal(allied.filter((s) => s.nation === "FR").length, 18);
    assert.equal(allied.filter((s) => s.nation === "ES").length, 15);
    assert.equal(inFormation("weather column").length, 12);
    assert.equal(inFormation("lee column").length, 15);
    assert.equal(inFormation("allied line").length, 33);
    for (const s of british)
      assert.match(s.station.formation, /^(weather|lee) column$/, s.id);
    for (const s of allied) assert.equal(s.station.formation, "allied line");
  });

  test("13 frigates and small craft, with their fleets and in no line", () => {
    const count = (nation: string, kind: string) =>
      others.filter((s) => s.nation === nation && s.kind === kind).length;
    assert.equal(others.length, 13);
    assert.equal(count("GB", "frigate"), 4);
    assert.equal(count("GB", "schooner"), 1);
    assert.equal(count("GB", "cutter"), 1);
    assert.equal(count("FR", "frigate"), 5);
    assert.equal(count("FR", "brig"), 2);
    for (const s of others) {
      assert.equal(
        s.station.formation,
        s.nation === "GB"
          ? "with the British fleet"
          : "with the combined fleet",
        s.id,
      );
      assert.equal(s.station.place, null, s.id);
      assert.equal(s.station.of, null, s.id);
    }
  });

  test("ids unique and in kebab-case; names unique within a fleet", () => {
    const ids = SHIPS.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) assert.match(id, /^[a-z]+(-[a-z]+)*$/);
    for (const fleet of [["GB"], ["FR", "ES"]]) {
      const names = SHIPS.filter((s) => fleet.includes(s.nation)).map(
        (s) => s.name,
      );
      assert.equal(new Set(names).size, names.length, fleet.join("+"));
    }
    // The namesakes in both fleets.
    for (const name of ["Neptune", "Achille", "Swiftsure"]) {
      const both = SHIPS.filter((s) => s.name === name);
      assert.deepEqual(both.map((s) => s.nation).sort(), ["FR", "GB"], name);
    }
  });

  test("each column and the line in full: every place once", () => {
    for (const [formation, n] of [
      ["weather column", 12],
      ["lee column", 15],
      ["allied line", 33],
    ] as const) {
      const ships = inFormation(formation);
      assert.deepEqual(
        ships.map((s) => s.station.place).sort((a, b) => (a ?? 0) - (b ?? 0)),
        Array.from({ length: n }, (_, i) => i + 1),
        formation,
      );
      for (const s of ships) assert.equal(s.station.of, n, s.id);
    }
    // Firm in every list: the leaders, and the allied line's two ends.
    const at = (formation: Ship["station"]["formation"], place: number) =>
      inFormation(formation).find((s) => s.station.place === place)?.id;
    assert.equal(at("weather column", 1), "victory");
    assert.equal(at("lee column", 1), "royal-sovereign");
    assert.equal(at("allied line", 1), "neptuno");
    assert.equal(at("allied line", 33), "san-juan-nepomuceno");
  });

  test("the flagships and the one four-decker", () => {
    const flagships = SHIPS.filter((s) => s.flag !== null).map((s) => s.id);
    for (const id of [
      "victory",
      "royal-sovereign",
      "britannia",
      "bucentaure",
      "principe-de-asturias",
      "santa-ana",
      "santisima-trinidad",
      "formidable",
      "algesiras",
    ])
      assert.ok(flagships.includes(id), `${id} flies a flag`);
    for (const id of flagships)
      assert.ok(researchOf(id).flag, `${id}'s flag is in the research`);
    assert.deepEqual(
      SHIPS.filter((s) => s.decks === 4).map((s) => s.id),
      ["santisima-trinidad"],
    );
  });
});

/** The places where `null` is allowed, and when. */
function nullAllowed(ship: Ship, at: string): boolean {
  switch (at) {
    case "nameFull":
    case "captain.note":
    case "flag":
    case "flag.note":
    case "station.squadron":
      return true;
    case "station.place":
    case "station.of":
      return ship.kind !== "ship-of-the-line";
    case "battle.struck":
      return !["captured", "struck-retaken"].includes(ship.battle.result);
    case "storm.date":
    case "storm.place":
      return ship.storm.result === "not-applicable";
    case "afterwards":
      return LOST_IN_STORM.includes(ship.storm.result);
    default:
      return false;
  }
}

/** Every key of a ship, so that a stray or a missing one fails. */
const SHAPE = {
  id: 1,
  name: 1,
  nameFull: 1,
  nation: 1,
  kind: 1,
  rate: 1,
  decks: 1,
  guns: 1,
  captain: { name: 1, rank: 1, note: 1 },
  flag: { officer: 1, rank: 1, role: 1, note: 1 },
  station: { formation: 1, place: 1, of: 1, squadron: 1 },
  battle: { result: 1, summary: 1, struck: 1, killed: 1, wounded: 1 },
  storm: { result: 1, summary: 1, date: 1, place: 1 },
  afterwards: 1,
  doubts: 1,
  sources: 1,
} as const;

function checkShape(
  ship: Ship,
  value: Record<string, unknown>,
  shape: Record<string, unknown>,
  prefix: string,
): void {
  assert.deepEqual(
    Object.keys(value).sort(),
    Object.keys(shape).sort(),
    `${ship.id}: the keys of ${prefix || "the ship"}`,
  );
  for (const [key, inner] of Object.entries(shape)) {
    const at = prefix ? `${prefix}.${key}` : key;
    const v = value[key];
    assert.notEqual(v, undefined, `${ship.id}: ${at} is present`);
    if (v === null) {
      assert.ok(nullAllowed(ship, at), `${ship.id}: ${at} may not be null`);
      continue;
    }
    if (typeof inner === "object") {
      checkShape(
        ship,
        v as Record<string, unknown>,
        inner as Record<string, unknown>,
        at,
      );
      continue;
    }
    if (isUnknown(v)) {
      assert.ok(
        ["battle.killed", "battle.wounded", "afterwards"].includes(at),
        `${ship.id}: ${at} may not be unknown`,
      );
      assert.ok(v.unknown.trim().length > 0, `${ship.id}: ${at} says why`);
      continue;
    }
    if (typeof v === "string")
      assert.ok(v.trim().length > 0, `${ship.id}: ${at} is not empty`);
    if (typeof v === "number")
      assert.ok(Number.isInteger(v) && v >= 0, `${ship.id}: ${at} = ${v}`);
  }
}

describe("every field present or explicitly unknown", () => {
  test("no field missing, empty, or null where the type does not allow it", () => {
    for (const ship of SHIPS)
      checkShape(ship, ship as unknown as Record<string, unknown>, SHAPE, "");
  });

  test("null means none, by its rule; an unknown says why", () => {
    for (const ship of SHIPS) {
      const r = researchOf(ship.id);
      // A flag only where the research has one, and for the morning: the
      // Euryalus took Collingwood's flag only about 6 p.m.
      if (ship.id === "euryalus") {
        assert.equal(ship.flag, null);
        assert.match(r.flag?.note ?? "", /Not aboard during the battle/);
      } else
        assert.equal(ship.flag === null, r.flag === null, `${ship.id}: flag`);
      if (ship.afterwards === null)
        assert.ok(
          LOST_IN_STORM.includes(ship.storm.result),
          `${ship.id}: no later career only if she was lost`,
        );
      for (const key of ["killed", "wounded"] as const) {
        const value = ship.battle[key];
        assert.equal(
          isUnknown(value),
          r.battle[key] === null,
          `${ship.id}: ${key} unknown exactly where the research has none`,
        );
      }
    }
    // What is known not to be known: the casualties of eight allied ships
    // (battle and wreck mixed, or not found; the Algésiras's, the Pluton's and
    // the Argonaute's were found in Desbrière's tables in session 47) and the
    // Argonaute's later fate.
    const unknownCasualties = line
      .filter((s) => isUnknown(s.battle.killed))
      .map((s) => s.id);
    assert.equal(unknownCasualties.length, 8, unknownCasualties.join(" "));
    assert.deepEqual(
      SHIPS.filter((s) => isUnknown(s.afterwards)).map((s) => s.id),
      ["argonaute"],
    );
  });
});

describe("every source named", () => {
  const nullByDesign = (ship: Ship, field: (typeof FIELDS)[number]) =>
    (field === "flag" && ship.flag === null) ||
    (field === "struck" && ship.battle.struck === null) ||
    (field === "afterwards" && ship.afterwards === null);

  test("every field that holds something has its sources", () => {
    for (const ship of SHIPS) {
      assert.deepEqual(Object.keys(ship.sources).sort(), [...FIELDS].sort());
      for (const field of FIELDS) {
        const refs = ship.sources[field];
        if (nullByDesign(ship, field))
          assert.equal(refs.length, 0, `${ship.id}: ${field} holds nothing`);
        else assert.ok(refs.length > 0, `${ship.id}: ${field} has sources`);
      }
      for (const doubt of ship.doubts)
        assert.ok(doubt.sources.length > 0, `${ship.id}: ${doubt.about}`);
    }
  });

  test("every reference names a work with its citation and link", () => {
    const used = new Set<string>();
    for (const ship of SHIPS) {
      const refs = [
        ...Object.values(ship.sources).flat(),
        ...ship.doubts.flatMap((d) => d.sources),
      ];
      for (const ref of refs) {
        const found = sourceOf(ref, SOURCES);
        assert.ok(found, `${ship.id}: "${ref}" names a source`);
        used.add(found.key);
      }
    }
    for (const [key, source] of Object.entries(SOURCES)) {
      assert.ok(source.cite.trim().length > 10, `${key}: a citation`);
      assert.match(source.url, /^https:\/\/\S+$/, `${key}: a link`);
      assert.ok(used.has(key), `${key} is cited by a ship`);
    }
  });
});

describe("the owner's answers", () => {
  test("guns by rate for every ship, the Victory 100", () => {
    for (const ship of SHIPS)
      assert.equal(ship.guns, researchOf(ship.id).guns.rated, ship.id);
    assert.equal(SHIPS.find((s) => s.id === "victory")?.guns, 100);
  });

  test("a note on the guns only where the sources disagree", () => {
    // The ships whose guns the research gives in two readings or more:
    // as variants (the first thirteen) or in its note on her guns. Read
    // from the research by hand (session 46), not by the generator's rule.
    const disputed = [
      "victory",
      "belleisle",
      "tonnant",
      "neptuno",
      "rayo",
      "san-agustin",
      "santisima-trinidad",
      "neptune-fr",
      "san-leandro",
      "san-justo",
      "santa-ana",
      "montanes",
      "principe-de-asturias",
      "scipion",
      "formidable",
      "bucentaure",
      "indomptable",
      "monarca",
      "argonauta",
      "san-ildefonso",
    ];
    for (const ship of line) {
      const notes = ship.doubts.filter((d) => d.about === "guns");
      assert.equal(notes.length, disputed.includes(ship.id) ? 1 : 0, ship.id);
      // Every disagreement the research records as variants is among them.
      const variants = researchOf(ship.id).variants.some(
        (v) =>
          /^guns\.(rated|carried)\b/.test(v.field) && v.readings.length >= 2,
      );
      if (variants) assert.ok(disputed.includes(ship.id), ship.id);
    }
    const victory = SHIPS.find((s) => s.id === "victory");
    const note = victory?.doubts.find((d) => d.about === "guns")?.line ?? "";
    assert.match(note, /102/);
    assert.match(note, /104/);
  });

  test("the columns in full, a line of doubt on their tails", () => {
    for (const ship of line) {
      const { formation, place } = ship.station;
      const tail =
        (formation === "weather column" && (place ?? 0) >= 4) ||
        (formation === "lee column" && (place ?? 0) >= 8);
      const doubted = facts.facts[ship.id].some(
        (f) => f.field === "station.place" && f.confidence !== "high",
      );
      const lines = ship.doubts.filter((d) => d.about === "place");
      assert.equal(lines.length, tail || doubted ? 1 : 0, ship.id);
    }
    for (const ship of others)
      assert.equal(ship.doubts.length, 0, `${ship.id} has no card`);
  });
});

describe("the module and the research", () => {
  test("it is current: built again from the research and the notes, the same", () => {
    const built = buildShips(research, facts, SHIP_NOTES);
    assert.deepEqual(SHIPS, built.ships);
    assert.deepEqual(SOURCES, built.sources);
  });

  test("a fact about the guns is left off the card only for a date in its gloss (review 3.2)", () => {
    // The guns carried at another time: not the card's.
    assert.deepEqual(cardFields("guns (February 1806)"), []);
    assert.deepEqual(cardFields("guns (1803)"), []);
    // Any other gloss is still about the card's guns.
    assert.deepEqual(cardFields("guns (by rate)"), ["guns"]);
    assert.deepEqual(cardFields("guns"), ["guns"]);
    assert.deepEqual(cardFields("guns.rated (James)"), ["guns"]);
  });

  test("the cards' lines read as card lines", () => {
    // The research's own keys ("james3", "desbriere-annexes"), not the
    // historians' names a line may give ("James", "Desbrière").
    const keys = Object.keys(SOURCES).filter(
      (k) => /^[a-z0-9-]+$/.test(k) && /[\d-]/.test(k),
    );
    const lines = SHIPS.flatMap((ship) => [
      ...ship.doubts.map((d) => [ship.id, d.line] as const),
      ...[ship.battle.killed, ship.battle.wounded, ship.afterwards]
        .filter(isUnknown)
        .map((u) => [ship.id, u.unknown] as const),
    ]);
    for (const [id, text] of lines) {
      const words = text.split(/\s+/).length;
      assert.ok(words <= 40, `${id}: ${words} words: ${text}`);
      assert.match(text, /^[A-Z0-9].*\.$/, `${id}: one sentence: ${text}`);
      assert.doesNotMatch(text, /[[\](){}]/, `${id}: no brackets: ${text}`);
      assert.doesNotMatch(text, /\bpp?\.\s*\d/, `${id}: no pages: ${text}`);
      for (const key of keys)
        assert.doesNotMatch(
          text,
          new RegExp(`(?<![\\w-])${key}(?![\\w-])`),
          `${id}: no source key "${key}": ${text}`,
        );
    }
  });

  test("every character is one the cards' faces have", () => {
    // Latin with its accents (Latin-1 and Extended-A), and the period's
    // typographic marks; the site's Baskervville and Bodoni Moda are the
    // full Google Fonts faces (docs/fonts.md).
    const allowed = /^[ -~ -ÿĀ-ſ‘’“”–—…′″]*$/u;
    const walk = (id: string, value: unknown): void => {
      if (typeof value === "string")
        assert.match(value, allowed, `${id}: "${value}"`);
      else if (value && typeof value === "object")
        for (const inner of Object.values(value)) walk(id, inner);
    };
    for (const ship of SHIPS) walk(ship.id, ship);
  });
});
