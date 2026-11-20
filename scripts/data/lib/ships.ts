import {
  type BattleResult,
  type Doubt,
  FIELDS,
  type Field,
  type Formation,
  type Kind,
  LOST_IN_STORM,
  type Nation,
  type Ship,
  type Source,
  type SourceRef,
  type StormResult,
} from "../../../src/scenes/03-fleets/ships.ts";

/**
 * Builds scene 3's ships' data (src/scenes/03-fleets/ships.data.ts) from
 * session 45's research and the cards' one-line notes. Pure, so the test
 * (tests/unit/ships.test.ts) can build it again and check that the module
 * is current. Throws with every problem at once if the research and the
 * notes do not fit the owner's rules (decisions.md, "Scene 3: the owner's
 * decisions and answers").
 */

/** session 45's docs/research/order-of-battle.json, as far as it is read here. */
export interface Research {
  readonly sources: Readonly<Record<string, Source>>;
  readonly ships: readonly ResearchShip[];
}

export interface ResearchShip {
  readonly id: string;
  readonly name: string;
  readonly nameFull: string | null;
  readonly nation: string;
  readonly kind: string;
  readonly rate: string;
  readonly decks: number;
  readonly guns: { readonly rated: number; readonly note: string | null };
  readonly captain: {
    readonly name: string;
    readonly rank: string;
    readonly note: string | null;
  };
  readonly flag: {
    readonly officer: string;
    readonly rank: string;
    readonly role: string;
    readonly note: string | null;
  } | null;
  readonly station: {
    readonly formation: string;
    readonly place: number | null;
    readonly of: number | null;
    readonly squadron: string | null;
  };
  readonly battle: {
    readonly summary: string;
    readonly result: string;
    readonly struck: string | null;
    readonly killed: number | null;
    readonly wounded: number | null;
    readonly casualtyNote: string;
  };
  readonly storm: {
    readonly summary: string;
    readonly result: string;
    readonly date: string | null;
    readonly place: string | null;
  };
  readonly afterwards: string | null;
  readonly variants: readonly {
    readonly field: string;
    readonly readings: readonly {
      readonly value: string;
      readonly sources: readonly SourceRef[];
    }[];
  }[];
  readonly notFound: readonly string[];
}

/** docs/research/order-of-battle-facts.json: every field's sources, by ship id. */
export interface Facts {
  readonly facts: Readonly<
    Record<
      string,
      readonly {
        readonly field: string;
        readonly sources: readonly SourceRef[];
        readonly confidence: string;
      }[]
    >
  >;
}

/** A ship's one-line notes for her card (scripts/data/ship-notes.ts). */
export interface ShipNotes {
  /** The doubt about her place in the column or the line. */
  readonly place?: string;
  /** How the sources differ on her guns. */
  readonly guns?: string;
  /** Why her killed and wounded are not given, and what the sources give. */
  readonly casualties?: string;
  /** Why her later career is not given. */
  readonly afterwards?: string;
  /**
   * References a line rests on that her research entry does not list for
   * that field: works cited in the note's sections on the columns and the
   * line, or named in the research's text without a key. A work whose page
   * the research does not give is cited by its key alone, never a guessed
   * page.
   */
  readonly sources?: {
    readonly [K in
      | "place"
      | "guns"
      | "casualties"
      | "afterwards"]?: readonly SourceRef[];
  };
}

/**
 * The ships of the line whose guns the research shows the sources giving
 * differently in its note on her guns rather than as variants (e.g. the
 * Indomptable: "Collingwood's list calls her an 84; Troude counts 94
 * pieces"). With those that have variants, they get a "guns" line.
 */
export const GUNS_DISPUTED_IN_NOTE: readonly string[] = [
  "scipion",
  "formidable",
  "bucentaure",
  "indomptable",
  "monarca",
  "argonauta",
  "san-ildefonso",
];

/**
 * Flags hoisted only after the battle, left off the ship for the morning
 * the scene shows: Collingwood shifted his flag into the Euryalus about 6
 * p.m. on the 21st, as the Royal Sovereign's flag note says.
 */
export const FLAG_AFTER_THE_BATTLE: readonly string[] = ["euryalus"];

/**
 * The tails of the British columns, whose order no list of the day settles
 * (the research's "Open points": firm are the Victory, Téméraire and
 * Neptune at the head of the weather column, and the Royal Sovereign with
 * the next six, to the Achille, at the head of the lee column): the first
 * place of each tail.
 */
export const TAIL_FROM: Readonly<Partial<Record<Formation, number>>> = {
  "weather column": 4,
  "lee column": 8,
};

const NATIONS: readonly Nation[] = ["GB", "FR", "ES"];
const KINDS: readonly Kind[] = [
  "ship-of-the-line",
  "frigate",
  "brig",
  "schooner",
  "cutter",
];
const FORMATIONS: readonly Formation[] = [
  "weather column",
  "lee column",
  "allied line",
  "with the British fleet",
  "with the combined fleet",
];
const BATTLE_RESULTS: readonly BattleResult[] = [
  "fought-survived",
  "not-engaged",
  "escaped",
  "captured",
  "struck-retaken",
  "destroyed",
];
const STORM_RESULTS: readonly StormResult[] = [
  "survived",
  "reached-gibraltar",
  "towed-to-gibraltar",
  "reached-cadiz",
  "retaken",
  "wrecked",
  "burnt",
  "scuttled",
  "sank-in-tow",
  "lost-in-sortie",
  "not-applicable",
];

/**
 * The card fields a fact of the facts file is about. Its `field` names one
 * field or several ("name/nation/kind", "rate / decks", "nation, kind,
 * decks", "storm.date and storm.place"), sometimes with a gloss in brackets
 * ("battle.summary (prizes)"). Fields that are not on the card (launched,
 * the guns carried, the name's origin) give none; nor does a bare "guns"
 * with a date in its gloss ("guns (February 1806)"), a count of the guns
 * carried months from the battle: a year in the gloss, and only that (any
 * other gloss, "guns (by rate)", is the card's guns: review 3.2). A field
 * this does not know throws.
 */
export function cardFields(factField: string): Field[] {
  const bare = factField.replace(/\s*\(.*$/, "").trim();
  const gloss = factField.trim().slice(bare.length);
  if (bare === "guns" && /\b1[78]\d\d\b/.test(gloss)) return [];
  const out: Field[] = [];
  for (const part of bare.split(/\s*[/,]\s*|\s+and\s+/)) {
    const field = cardField(part.trim());
    if (field === undefined)
      throw new Error(`unknown field in the facts: "${factField}"`);
    if (field !== null && !out.includes(field)) out.push(field);
  }
  return out;
}

function cardField(name: string): Field | null | undefined {
  const [head, sub] = name.split(".");
  switch (head) {
    case "name":
    case "nameFull":
      return "name";
    case "nation":
    case "kind":
    case "captain":
    case "flag":
    case "station":
    case "storm":
    case "afterwards":
      return head;
    case "rate":
    case "decks":
      return "rate";
    case "guns":
      return sub === undefined || sub === "rated" ? "guns" : null;
    case "battle":
      if (sub === "struck") return "struck";
      if (
        sub === "killed" ||
        sub === "wounded" ||
        sub === "casualtyNote" ||
        sub === "casualties" ||
        sub === "officerLosses"
      )
        return "casualties";
      return "battle";
    case "launched":
    case "history":
      return null;
    default:
      return undefined;
  }
}

function pushAll(into: SourceRef[], refs: readonly SourceRef[]): void {
  for (const ref of refs) if (!into.includes(ref)) into.push(ref);
}

/**
 * The references a research text makes in passing ("... in Collingwood's
 * returns (navchron14 pp. 429–430; nicolas7) ..."): each source key that
 * stands as a word, with the page after it if there is one. A key that is
 * also an English word ("roll", in "a nominal roll of 1806") counts only
 * with a page after it; one with a figure, a hyphen or a colon in it
 * ("james3", "desbriere-annexes", "wp-en:...") counts alone. The longest
 * key wins where keys overlap ("desbriere-annexes" over "desbriere").
 */
export function refsIn(text: string, keys: readonly string[]): SourceRef[] {
  const refs: SourceRef[] = [];
  const taken: [number, number][] = [];
  for (const key of [...keys].sort((a, b) => b.length - a.length)) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const page = "(\\s+pp?\\.\\s*[0-9ivxlc]+(?:\\s*[-–]\\s*[0-9ivxlc]+)?)";
    const pattern = new RegExp(
      `(?<![\\w-])${escaped}(?![\\w-])${/[\d:-]/.test(key) ? `${page}?` : page}`,
      "g",
    );
    for (const match of text.matchAll(pattern)) {
      const start = match.index;
      const end = start + match[0].length;
      if (taken.some(([a, b]) => start < b && end > a)) continue;
      taken.push([start, end]);
      const ref = match[1] ? `${key} ${match[1].trim()}` : key;
      if (!refs.includes(ref)) refs.push(ref);
    }
  }
  return refs;
}

function oneOf<T extends string>(
  value: string,
  allowed: readonly T[],
  what: string,
  problems: string[],
): T {
  if (!(allowed as readonly string[]).includes(value))
    problems.push(`${what}: "${value}" is not one of ${allowed.join(", ")}`);
  return value as T;
}

export function buildShips(
  research: Research,
  facts: Facts,
  notes: Readonly<Record<string, ShipNotes>>,
): { ships: Ship[]; sources: Record<string, Source> } {
  const problems: string[] = [];
  const ships: Ship[] = [];

  for (const r of research.ships) {
    const at = (what: string) => `${r.id}: ${what}`;
    const note = notes[r.id] ?? {};
    const shipFacts = facts.facts[r.id];
    if (!shipFacts) {
      problems.push(at("no facts"));
      continue;
    }

    const kind = oneOf(r.kind, KINDS, at("kind"), problems);
    const line = kind === "ship-of-the-line";
    const formation = oneOf(
      r.station.formation,
      FORMATIONS,
      at("station.formation"),
      problems,
    );
    const stormResult = oneOf(
      r.storm.result,
      STORM_RESULTS,
      at("storm.result"),
      problems,
    );
    if (![1, 2, 3, 4].includes(r.decks)) problems.push(at(`decks ${r.decks}`));

    // Each card field's sources, from the facts it is made of.
    const sources = Object.fromEntries(
      FIELDS.map((f) => [f, [] as SourceRef[]]),
    ) as Record<Field, SourceRef[]>;
    for (const fact of shipFacts) {
      try {
        for (const field of cardFields(fact.field))
          pushAll(sources[field], fact.sources);
      } catch (error) {
        problems.push(at((error as Error).message));
      }
    }
    const variantSources = (test: (field: string) => boolean) => {
      const refs: SourceRef[] = [];
      for (const v of r.variants)
        if (test(v.field))
          for (const reading of v.readings) pushAll(refs, reading.sources);
      return refs;
    };
    const factSources = (test: (field: string) => boolean) => {
      const refs: SourceRef[] = [];
      for (const fact of shipFacts)
        if (test(fact.field)) pushAll(refs, fact.sources);
      return refs;
    };
    const extra = note.sources ?? {};

    // Two kinds of fact the facts file lists no sources for. The French
    // ships' names, which the lists it cites for their nation and kind give
    // with them; and the killed and wounded it did not find, whose readings
    // are in its casualty variants, or named in its casualty note and its
    // "not found" lines, or given in the notes (`sources.casualties`).
    if (sources.name.length === 0) {
      pushAll(sources.name, sources.nation);
      pushAll(sources.name, sources.kind);
    }
    const casualtiesUnknown =
      r.battle.killed === null || r.battle.wounded === null;
    if (casualtiesUnknown) {
      pushAll(
        sources.casualties,
        variantSources((f) => /^battle\.(killed|wounded|casualt)/.test(f)),
      );
      const searched = [
        r.battle.casualtyNote,
        ...r.notFound.filter((t) => /killed|wounded|casualt/i.test(t)),
      ].join(" ");
      pushAll(
        sources.casualties,
        refsIn(searched, Object.keys(research.sources)),
      );
    }
    pushAll(sources.casualties, extra.casualties ?? []);

    // The owner's answer 1: a line of doubt on the tails of the British
    // columns and wherever the research doubts the place.
    const tailFrom = TAIL_FROM[formation];
    const inTail =
      tailFrom !== undefined &&
      r.station.place !== null &&
      r.station.place >= tailFrom;
    const placeDoubted = shipFacts.some(
      (f) => f.field === "station.place" && f.confidence !== "high",
    );
    const wantsPlace = line && (inTail || placeDoubted);
    // The owner's answer 2: a note on the guns only where the sources differ.
    const gunsVariants = r.variants.filter(
      (v) => /^guns\.(rated|carried)\b/.test(v.field) && v.readings.length >= 2,
    );
    const wantsGuns =
      line && (gunsVariants.length > 0 || GUNS_DISPUTED_IN_NOTE.includes(r.id));
    if (GUNS_DISPUTED_IN_NOTE.includes(r.id) && !r.guns.note)
      problems.push(at("listed as disputed in its guns note, but has none"));
    const afterwardsUnknown =
      r.afterwards === null && !LOST_IN_STORM.includes(stormResult);

    const wanted: ["place" | "guns" | "casualties" | "afterwards", boolean][] =
      [
        ["place", wantsPlace],
        ["guns", wantsGuns],
        ["casualties", casualtiesUnknown],
        ["afterwards", afterwardsUnknown],
      ];
    for (const [key, wants] of wanted) {
      const text = note[key];
      if (wants && !text?.trim()) problems.push(at(`needs a "${key}" note`));
      if (!wants && text !== undefined)
        problems.push(at(`has a "${key}" note it should not have`));
    }

    const doubts: Doubt[] = [];
    if (wantsPlace && note.place)
      doubts.push({
        about: "place",
        line: note.place,
        sources: [
          ...new Set([
            ...variantSources((f) => f.startsWith("station.place")),
            ...factSources(
              (f) =>
                f.startsWith("station.place") || f.startsWith("station.note"),
            ),
            ...(extra.place ?? []),
          ]),
        ],
      });
    if (wantsGuns && note.guns)
      doubts.push({
        about: "guns",
        line: note.guns,
        sources: [
          ...new Set([
            ...variantSources((f) => /^guns\.(rated|carried)\b/.test(f)),
            ...factSources((f) => /^guns(\.(rated|carried|note))?\b/.test(f)),
            ...(extra.guns ?? []),
          ]),
        ],
      });
    for (const key of ["place", "guns", "afterwards"] as const)
      if (extra[key] && !note[key])
        problems.push(at(`has ${key} sources but no ${key} line`));
    if (extra.casualties && !casualtiesUnknown)
      problems.push(at("has casualty sources but her casualties are known"));

    const casualty = (value: number | null) =>
      value === null ? { unknown: note.casualties ?? "" } : value;
    let afterwards: Ship["afterwards"] = r.afterwards;
    if (afterwardsUnknown) {
      afterwards = { unknown: note.afterwards ?? "" };
      pushAll(
        sources.afterwards,
        variantSources((f) => f.startsWith("afterwards")),
      );
      pushAll(sources.afterwards, extra.afterwards ?? []);
    }
    // A flag hoisted only after the battle is not hers for the morning.
    const flag = FLAG_AFTER_THE_BATTLE.includes(r.id) ? null : r.flag;
    if (flag === null) sources.flag.length = 0;

    // Null only where the type allows it, and only by its rule.
    if (line !== (r.station.place !== null && r.station.of !== null))
      problems.push(at("a place in a line if and only if a ship of the line"));
    const struckResult = ["captured", "struck-retaken"].includes(
      r.battle.result,
    );
    if (struckResult !== (r.battle.struck !== null))
      problems.push(at(`struck "${r.battle.struck}" with ${r.battle.result}`));
    if ((stormResult === "not-applicable") !== (r.storm.date === null))
      problems.push(at("a storm date unless she did not live to the storm"));

    const ship: Ship = {
      id: r.id,
      name: r.name,
      nameFull: r.nameFull,
      nation: oneOf(r.nation, NATIONS, at("nation"), problems),
      kind,
      rate: r.rate,
      decks: r.decks as Ship["decks"],
      guns: r.guns.rated,
      captain: {
        name: r.captain.name,
        rank: r.captain.rank,
        note: r.captain.note,
      },
      flag: flag && {
        officer: flag.officer,
        rank: flag.rank,
        role: flag.role,
        note: flag.note,
      },
      station: {
        formation,
        place: r.station.place,
        of: r.station.of,
        squadron: r.station.squadron,
      },
      battle: {
        result: oneOf(
          r.battle.result,
          BATTLE_RESULTS,
          at("battle.result"),
          problems,
        ),
        summary: r.battle.summary,
        struck: r.battle.struck,
        killed: casualty(r.battle.killed),
        wounded: casualty(r.battle.wounded),
      },
      storm: {
        result: stormResult,
        summary: r.storm.summary,
        date: r.storm.date,
        place: r.storm.place,
      },
      afterwards,
      doubts,
      sources,
    };

    // Every field that holds something names its sources.
    const holds: Record<Field, boolean> = {
      name: true,
      nation: true,
      kind: true,
      rate: true,
      guns: true,
      captain: true,
      flag: ship.flag !== null,
      station: true,
      battle: true,
      struck: ship.battle.struck !== null,
      casualties: true,
      storm: true,
      afterwards: ship.afterwards !== null,
    };
    for (const [field, held] of Object.entries(holds))
      if (held && sources[field as Field].length === 0)
        problems.push(at(`no sources for ${field}`));
    for (const doubt of doubts)
      if (doubt.sources.length === 0)
        problems.push(at(`no sources for the ${doubt.about} doubt`));

    ships.push(ship);
  }

  for (const id of Object.keys(notes))
    if (!research.ships.some((s) => s.id === id))
      problems.push(`notes for "${id}", which is not in the research`);

  // The sources the ships name, in the research's order; each must resolve.
  const used = new Set<string>();
  const keys = Object.keys(research.sources);
  for (const ship of ships) {
    const refs = [
      ...Object.values(ship.sources).flat(),
      ...ship.doubts.flatMap((d) => d.sources),
    ];
    for (const ref of refs) {
      let best: string | null = null;
      for (const key of keys)
        if (
          (ref === key || ref.startsWith(`${key} `)) &&
          (best === null || key.length > best.length)
        )
          best = key;
      if (best === null)
        problems.push(`${ship.id}: unresolved source "${ref}"`);
      else used.add(best);
    }
  }
  const sources: Record<string, Source> = {};
  for (const key of keys)
    if (used.has(key))
      sources[key] = {
        cite: research.sources[key].cite,
        url: research.sources[key].url,
      };

  if (problems.length)
    throw new Error(
      `the ships' data does not build:\n  ${problems.join("\n  ")}`,
    );
  return { ships, sources };
}

/** The module's text, before Biome formats it. */
export function renderModule(
  ships: readonly Ship[],
  sources: Readonly<Record<string, Source>>,
): string {
  return `// Generated by \`npm run data:ships\` (scripts/data/ships.ts) from session 45's
// research (docs/research/order-of-battle.json and order-of-battle-facts.json)
// and the cards' notes (scripts/data/ship-notes.ts). Do not edit by hand:
// change those and run it again. Types and rules: ./ships.ts.

import type { Ship, Source } from "./ships";

/** The works the ships' data cites, by the keys its references start with. */
export const SOURCES: Readonly<Record<string, Source>> = ${JSON.stringify(sources)};

/**
 * The 73 ships of both fleets, in the research's order: Nelson's column and
 * Collingwood's from their leaders, the British frigates and small craft,
 * the allied line about noon from its van, the French frigates and brigs.
 */
export const SHIPS: readonly Ship[] = ${JSON.stringify(ships)};
`;
}
