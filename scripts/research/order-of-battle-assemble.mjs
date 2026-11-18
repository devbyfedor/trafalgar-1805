// Order of battle: apply the reconcile patches to the group files, then build
// docs/research/order-of-battle.json and docs/research/trafalgar-order-of-battle.md.
// The ship sections of the document are generated from the JSON, so the two cannot disagree.
//
// node scripts/research/order-of-battle-assemble.mjs patch <oob dir> <patch file>...      apply patches to the *.final.json files (writes them back)
// node scripts/research/order-of-battle-assemble.mjs build <oob dir> <repo dir> <head.md> <tail.md>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SHIP_GROUPS = [
  "gb-weather",
  "gb-lee-a",
  "gb-lee-b",
  "gb-small",
  "fr-a",
  "fr-b",
  "es-a",
  "es-b",
  "fr-small",
];
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function getPath(obj, path) {
  return path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
function setPath(obj, path, value) {
  const keys = path.split(".");
  let o = obj;
  for (const k of keys.slice(0, -1)) {
    if (o[k] == null || typeof o[k] !== "object") o[k] = {};
    o = o[k];
  }
  o[keys.at(-1)] = value;
}

function patch(dir, patchFiles) {
  const groups = Object.fromEntries(
    SHIP_GROUPS.map((k) => [k, readJson(join(dir, `${k}.final.json`))]),
  );
  const report = { applied: 0, refused: [] };
  for (const pf of patchFiles) {
    const p = readJson(pf);
    const touched = new Set();
    for (const x of p.patches ?? []) {
      const key = String(x.file)
        .replace(/\.final\.json$/, "")
        .replace(/^.*[\\/]/, "");
      const g = groups[key];
      const ship = x.id === "_group" ? g : g?.ships.find((s) => s.id === x.id);
      if (!ship) {
        report.refused.push({ patch: x, why: `no ship ${x.id} in ${key}` });
        continue;
      }
      if (x.op === "set") {
        const cur = getPath(ship, x.path);
        if (!same(cur ?? null, x.before ?? null)) {
          report.refused.push({
            patch: x,
            why: "before does not match",
            current: cur,
          });
          continue;
        }
        setPath(ship, x.path, x.after);
      } else if (x.op === "append") {
        const arr = getPath(ship, x.path);
        if (arr != null && !Array.isArray(arr)) {
          report.refused.push({ patch: x, why: `${x.path} is not an array` });
          continue;
        }
        if (arr == null) setPath(ship, x.path, [x.value]);
        else if (!arr.some((v) => same(v, x.value))) arr.push(x.value);
      } else {
        report.refused.push({ patch: x, why: `unknown op ${x.op}` });
        continue;
      }
      g.rulings ??= [];
      g.rulings.push({
        id: x.id,
        field: x.path,
        ruling: "reconcile",
        decision: x.op === "set" ? x.after : x.value,
        why: x.why,
        sources: x.sources ?? [],
      });
      touched.add(key);
      report.applied++;
    }
    for (const key of touched) {
      groups[key].sources = {
        ...(groups[key].sources ?? {}),
        ...(p.sourcesToAdd ?? {}),
      };
    }
  }
  for (const k of SHIP_GROUPS)
    writeFileSync(
      join(dir, `${k}.final.json`),
      `${JSON.stringify(groups[k], null, 2)}\n`,
    );
  console.log(JSON.stringify(report, null, 2));
}

// ---------- the document ----------

const NATION = { GB: "British", FR: "French", ES: "Spanish" };
const DECKS = { 2: "two-decker", 3: "three-decker", 4: "four-decker" };

function kindWord(s) {
  if (s.kind === "ship-of-the-line")
    return DECKS[s.decks] ?? "ship of the line";
  return s.kind;
}

function sourcesFor(s, prefixes) {
  const out = [];
  for (const f of s.facts ?? []) {
    const field = String(f.field);
    if (
      !prefixes.some(
        (p) =>
          field === p || field.startsWith(`${p}.`) || field.startsWith(`${p} `),
      )
    )
      continue;
    for (const src of f.sources ?? []) if (!out.includes(src)) out.push(src);
  }
  return out.length ? ` [${out.join("; ")}]` : "";
}

const clean = (t) =>
  String(t ?? "")
    .trim()
    .replace(/\s+/g, " ");
const sentence = (t) => {
  const c = clean(t);
  return c && !/[.!?]["'”’]?\)?$/.test(c) ? `${c}.` : c;
};

// ---------- house style, applied to the data before anything is written ----------

const PAGE_KEYS = [
  "nrs2",
  "nicolas7",
  "james3",
  "james4",
  "desbriere-annexes",
  "desbriere-esp",
  "desbriere",
  "fraser",
  "corbett",
  "clowes5",
  "navchron14",
  "roll",
  "beatty",
  "troude3",
  "ferrer",
  "relacion1851",
  "naufragios",
  "newbolt",
  "colomb",
];
const PAGE_RE = new RegExp(`^(${PAGE_KEYS.join("|")}) (\\d)`);
function tidySource(s) {
  let t = String(s).replace(/^gazette-15858 p\. 1346/, "gazette-15858 p. 1366");
  const m = t.match(PAGE_RE);
  if (m) {
    const rest = t.slice(m[1].length + 1);
    const range = /^\d+\s*[-–,]\s*\d/.test(rest);
    t = `${m[1]} ${range ? "pp." : "p."} ${rest}`;
  }
  return t;
}
// Prose: Cádiz with its accent and a.m./p.m., outside quotation marks only.
function tidyProse(s) {
  return String(s)
    .split(/("[^"]*"|“[^”]*”|‘[^’]*’|(?<=^|[\s([])'[^']*?'(?=[\s.,;:)\]]|$))/)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .replace(/\bCadiz\b/g, "Cádiz")
            .replace(/(\d)\s?(am|pm)\b/g, (_, d, x) => `${d} ${x[0]}.m.`),
    )
    .join("");
}
function tidy(node, key) {
  if (Array.isArray(node))
    return node.map((x) =>
      key === "sources" && typeof x === "string"
        ? tidyProse(tidySource(x))
        : tidy(x, key),
    );
  if (node && typeof node === "object") {
    const out = {};
    for (const [k, v] of Object.entries(node))
      out[k] = k === "url" || k === "cite" ? v : tidy(v, k);
    return out;
  }
  if (typeof node === "string")
    return key === "id" ||
      key === "nation" ||
      key === "kind" ||
      key === "result"
      ? node
      : tidyProse(node);
  return node;
}

// Fields under a bullet that rest on one source, or carry low confidence.
const WORDS = {
  "guns.carried": "guns carried",
  "guns.rated": "rating",
  "launched.place": "launch place",
  "launched.year": "launch year",
  "captain.name": "name",
  "captain.rank": "rank",
  "captain.note": "note",
  "flag.officer": "name",
  "flag.note": "note",
  "battle.struck": "time struck",
  "battle.killed": "killed",
  "battle.wounded": "wounded",
  "storm.date": "date",
  "storm.place": "place",
  "station.place": "place",
};
function caveats(s, prefixes) {
  const single = new Set();
  const low = new Set();
  for (const f of s.facts ?? []) {
    const field = String(f.field).split(/[ (]/)[0];
    if (!prefixes.some((p) => field === p || field.startsWith(`${p}.`)))
      continue;
    const name = WORDS[field] ?? field.split(".").slice(1).join(" ") ?? field;
    if (/single source/i.test(f.note ?? "") || (f.sources ?? []).length < 2)
      single.add(name || field);
    else if (f.confidence === "low") low.add(name || field);
  }
  const out = [];
  if (single.size) out.push(`single source: ${[...single].join(", ")}`);
  if (low.size) out.push(`low confidence: ${[...low].join(", ")}`);
  return out.length ? ` (${out.join("; ")})` : "";
}

function shipMd(s) {
  const L = [];
  const guns = s.guns ?? {};
  const head = [
    NATION[s.nation],
    guns.rated != null ? `${guns.rated} guns` : null,
    kindWord(s),
  ]
    .filter(Boolean)
    .join(", ");
  L.push(`### ${s.name} (${head})`, "");
  if (s.nameFull)
    L.push(`- Full name: ${s.nameFull}.${sourcesFor(s, ["nameFull"])}`);
  const rg = [
    s.rate,
    s.decks ? `${s.decks} gun deck${s.decks > 1 ? "s" : ""}` : null,
    guns.rated != null ? `rated at ${guns.rated} guns` : null,
    guns.carried != null ? `${guns.carried} carried` : "guns carried not found",
  ];
  L.push(
    `- Rate and guns: ${rg.filter(Boolean).join("; ")}.${guns.note ? ` ${sentence(guns.note)}` : ""}${sourcesFor(s, ["rate", "decks", "guns", "kind"])}${caveats(s, ["rate", "decks", "guns"])}`,
  );
  const la = s.launched ?? {};
  L.push(
    `- Launched: ${la.year ?? "year not found"}${la.place ? `, ${la.place}` : ""}.${sourcesFor(s, ["launched"])}${caveats(s, ["launched"])}`,
  );
  const c = s.captain ?? {};
  L.push(
    `- Captain: ${[c.rank, c.name].filter(Boolean).join(" ") || "not found"}.${c.note ? ` ${sentence(c.note)}` : ""}${sourcesFor(s, ["captain"])}${caveats(s, ["captain"])}`,
  );
  if (s.flag) {
    const f = s.flag;
    L.push(
      `- Flag: ${[f.rank, f.officer].filter(Boolean).join(" ")}${f.role ? `, ${f.role}` : ""}.${f.note ? ` ${sentence(f.note)}` : ""}${sourcesFor(s, ["flag"])}${caveats(s, ["flag"])}`,
    );
  }
  const st = s.station ?? {};
  const place =
    st.place != null
      ? `, ${ordinal(st.place)}${st.of ? ` of ${st.of}` : ""}`
      : "";
  L.push(
    `- Station: ${clean(st.formation) || "not found"}${place}${st.squadron ? ` (${clean(st.squadron)})` : ""}.${st.note ? ` ${sentence(st.note)}` : ""}${sourcesFor(s, ["station"])}${caveats(s, ["station"])}`,
  );
  const b = s.battle ?? {};
  const kw = [
    b.killed != null ? `killed ${b.killed}` : null,
    b.wounded != null ? `wounded ${b.wounded}` : null,
  ]
    .filter(Boolean)
    .join(", ");
  L.push(
    `- Battle: ${sentence(b.summary)}${b.struck ? ` Struck: ${sentence(b.struck)}` : ""}${kw ? ` Casualties: ${kw}.` : " Casualties not found."}${b.casualtyNote ? ` ${sentence(b.casualtyNote)}` : ""}${sourcesFor(s, ["battle"])}${caveats(s, ["battle"])}`,
  );
  const sm = s.storm ?? {};
  L.push(
    `- Storm: ${sentence(sm.summary) || "Not found."}${sourcesFor(s, ["storm"])}${caveats(s, ["storm"])}`,
  );
  if (s.afterwards)
    L.push(
      `- Afterwards: ${sentence(s.afterwards)}${sourcesFor(s, ["afterwards"])}${caveats(s, ["afterwards"])}`,
    );
  if (s.variants?.length) {
    L.push("- Sources differ:");
    for (const v of s.variants) {
      const readings = (v.readings ?? [])
        .map((r) => `${clean(r.value)} [${(r.sources ?? []).join("; ")}]`)
        .join("; or ");
      L.push(
        `  - ${clean(v.field)}: ${readings}. Chosen: ${/^null\.?$/i.test(clean(v.chosen)) ? "none." : sentence(v.chosen)} ${sentence(v.why)}`.trimEnd(),
      );
    }
  }
  if (s.notFound?.length) {
    L.push("- Not found:");
    for (const n of s.notFound) L.push(`  - ${sentence(n)}`);
  }
  return L.join("\n");
}

function ordinal(n) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

function groupMd(dir, key, g) {
  const agentMd = readFileSync(join(dir, `${key}.final.md`), "utf8");
  const lines = agentMd.split("\n");
  const h2 = lines.findIndex((l) => l.startsWith("## "));
  const firstShip = lines.findIndex((l) => l.startsWith("### "));
  const intro = lines
    .slice(h2, firstShip === -1 ? undefined : firstShip)
    .join("\n")
    .trim();
  const parts = [intro, ...g.ships.map(shipMd)];
  if (g.groupNotes) parts.push(`### About the group\n\n${clean(g.groupNotes)}`);
  return parts.join("\n\n");
}

const RESULT = {
  "fought-survived": "fought, survived",
  captured: "taken",
  "struck-retaken": "struck, retaken",
  destroyed: "destroyed",
  escaped: "escaped",
  "not-engaged": "not engaged",
};

const STORM = {
  survived: "survived",
  "towed-to-gibraltar": "towed to Gibraltar",
  "reached-gibraltar": "reached Gibraltar",
  "reached-cadiz": "reached Cádiz",
  retaken: "retaken",
  wrecked: "wrecked",
  scuttled: "scuttled",
  burnt: "burnt",
  foundered: "foundered",
  "sank-in-tow": "sank in tow",
  "lost-in-sortie": "lost after the sortie",
  "not-applicable": "–",
};

function overview(ordered) {
  const rows = [
    "| # | Ship | Nation | Guns | Captain | Flag officer | Battle | Storm |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ];
  for (const s of ordered) {
    const st = s.station ?? {};
    const where = /weather/i.test(st.formation ?? "")
      ? "W"
      : /lee/i.test(st.formation ?? "")
        ? "L"
        : s.kind === "ship-of-the-line" && s.nation !== "GB"
          ? "A"
          : "";
    const num = st.place != null && where ? `${where}${st.place}` : "–";
    rows.push(
      `| ${num} | ${s.name} | ${s.nation} | ${s.guns?.rated ?? "?"} | ${s.captain?.name ?? "not found"} | ${s.flag?.officer ?? ""} | ${RESULT[s.battle?.result] ?? s.battle?.result ?? ""} | ${STORM[s.storm?.result] ?? (s.storm?.result ?? "").replace(/-/g, " ")} |`,
    );
  }
  return rows.join("\n");
}

function build(dir, repo, headPath, tailPath) {
  const groups = Object.fromEntries(
    SHIP_GROUPS.map((k) => [k, tidy(readJson(join(dir, `${k}.final.json`)))]),
  );
  const fgb = tidy(readJson(join(dir, "formation-gb.final.json")));
  const fal = tidy(readJson(join(dir, "formation-allied.final.json")));

  // The groups describe the common sources in their own words; the standard keys get one citation.
  const IA = (id) => `https://archive.org/details/${id}`;
  const CANON = {
    nrs2: {
      cite: "T. Sturges Jackson (ed.), Logs of the Great Sea Fights, 1794–1805, vol. II, Navy Records Society vol. XVIII, 1900",
      url: IA("logsofgreatseaf02jack"),
    },
    nicolas7: {
      cite: "Sir N. Harris Nicolas (ed.), The Dispatches and Letters of Vice Admiral Lord Viscount Nelson, vol. VII, 1846",
      url: IA("dispatchesletter07nelsuoft"),
    },
    james3: {
      cite: "William James, The Naval History of Great Britain, new edition (London: R. Bentley, 1886), vol. III",
      url: IA("navalhistoryofgr03jameuoft"),
    },
    james4: {
      cite: "William James, The Naval History of Great Britain, new edition (Macmillan, 1902), vol. IV",
      url: IA("navalhistoryofgr04jameuoft"),
    },
    desbriere: {
      cite: "Édouard Desbrière, La campagne maritime de 1805: Trafalgar, Paris (Chapelot), 1907: the narrative, first pagination",
      url: IA("la-campagne-maritime-de-1805"),
    },
    "desbriere-annexes": {
      cite: "Desbrière 1907, the separately paged documents (letters, the lines of battle, the French reports). Its Spanish reports are a third run of pages, numbered 360–389 like part of the French run; where a citation of those pages names a Spanish ship or officer, it is that run (also keyed desbriere-esp)",
      url: IA("la-campagne-maritime-de-1805"),
    },
    "desbriere-esp": {
      cite: "Desbrière 1907, the supplement to the particular reports: the Spanish reports, a third run of pages numbered 360–389 (archive.org leaves 643–672)",
      url: IA("la-campagne-maritime-de-1805"),
    },
    fraser: {
      cite: "Edward Fraser, The Enemy at Trafalgar, 1906",
      url: IA("enemyattrafalgar00frasuoft"),
    },
    corbett: {
      cite: "Julian S. Corbett, The Campaign of Trafalgar, 1910",
      url: IA("campaignoftrafal00corb"),
    },
    clowes5: {
      cite: "William Laird Clowes, The Royal Navy: A History from the Earliest Times to the Present, vol. V, 1900",
      url: IA("royalnavyhistory05clowuoft"),
    },
    navchron14: {
      cite: "The Naval Chronicle, vol. XIV (July–December 1805)",
      url: IA("navalchronicleco14londiala"),
    },
    roll: {
      cite: "Robert Holden Mackenzie, The Trafalgar Roll, 1913",
      url: IA("trafalgarrollcon0000mack"),
    },
    beatty: {
      cite: "William Beatty, Authentic Narrative of the Death of Lord Nelson, 1807",
      url: IA("authenticnarrati00beat"),
    },
    troude3: {
      cite: "O. Troude, Batailles navales de la France, vol. III, 1867",
      url: IA("bataillesnavale03trougoog"),
    },
    ferrer: {
      cite: "José Ferrer de Couto, Historia del combate naval de Trafalgar, Madrid, 1851",
      url: IA("historiadelcomba00ferr"),
    },
    relacion1851: {
      cite: "Combate naval de Trafalgar (relación histórica), Madrid, 1851",
      url: IA("A11402702"),
    },
    naufragios: {
      cite: "Naufragios de la Armada española, Madrid, 1867",
      url: IA("bub_gb_0NFSAAAAcAAJ"),
    },
    newbolt: {
      cite: "Henry Newbolt, The Year of Trafalgar, 1905",
      url: IA("yearoftrafalgarb00newbuoft"),
    },
    colomb: {
      cite: "P. H. Colomb, The Battle of Trafalgar, 1905",
      url: IA("battletrafalgar00cologoog"),
    },
    "gazette-15858": {
      cite: "The London Gazette Extraordinary, no. 15858, 6 November 1805: Collingwood's dispatches of 22 and 24 October, his general order, the order in which the British ships attacked, the returns of killed and wounded",
      url: "https://www.thegazette.co.uk/London/issue/15858",
    },
    "gazette-15859": {
      cite: "The London Gazette, no. 15859, 5–9 November 1805",
      url: "https://www.thegazette.co.uk/London/issue/15859",
    },
  };
  const sources = { ...CANON };
  const clashes = [];
  for (const g of [...Object.values(groups), fgb, fal]) {
    for (const [k, v] of Object.entries(g.sources ?? {})) {
      if (CANON[k]) continue;
      if (sources[k] && !same(sources[k], v))
        clashes.push({ key: k, kept: sources[k], other: v, group: g.group });
      else sources[k] ??= v;
    }
  }

  // Keep only the sources something cites (the maps carry a few leads that were not used).
  const usedText = JSON.stringify(
    [...Object.values(groups), fgb, fal].map(({ sources: _, ...rest }) => rest),
  );
  const dropped = [];
  for (const k of Object.keys(sources))
    if (!usedText.includes(k)) {
      dropped.push(k);
      delete sources[k];
    }

  const strip = ({ rulings, ...rest }) => rest;
  const all = SHIP_GROUPS.flatMap((k) =>
    groups[k].ships.map((s) => ({ ...s, group: k })),
  );
  const placeOf = (s) => s.station?.place ?? 999;
  const isLine = (s) => s.kind === "ship-of-the-line";
  const weather = all
    .filter(
      (s) =>
        s.nation === "GB" &&
        isLine(s) &&
        /weather/i.test(s.station?.formation ?? ""),
    )
    .sort((a, b) => placeOf(a) - placeOf(b));
  const lee = all
    .filter(
      (s) =>
        s.nation === "GB" &&
        isLine(s) &&
        /lee/i.test(s.station?.formation ?? ""),
    )
    .sort((a, b) => placeOf(a) - placeOf(b));
  const gbRest = all.filter(
    (s) => s.nation === "GB" && !weather.includes(s) && !lee.includes(s),
  );
  const allied = all
    .filter((s) => s.nation !== "GB" && isLine(s))
    .sort((a, b) => placeOf(a) - placeOf(b));
  const alliedSmall = all.filter((s) => s.nation !== "GB" && !isLine(s));
  const ordered = [...weather, ...lee, ...gbRest, ...allied, ...alliedSmall];

  const problems = [];
  const ids = ordered.map((s) => s.id);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupes.length) problems.push(`duplicate ids: ${dupes.join(", ")}`);
  if (ordered.length !== all.length)
    problems.push(`ordered ${ordered.length} of ${all.length}`);
  const count = (pred) => all.filter(pred).length;
  const counts = {
    britishLine: count((s) => s.nation === "GB" && isLine(s)),
    britishFrigatesAndSmall: count((s) => s.nation === "GB" && !isLine(s)),
    frenchLine: count((s) => s.nation === "FR" && isLine(s)),
    spanishLine: count((s) => s.nation === "ES" && isLine(s)),
    alliedFrigatesAndBrigs: count((s) => s.nation !== "GB" && !isLine(s)),
  };
  const expected = {
    britishLine: 27,
    britishFrigatesAndSmall: 6,
    frenchLine: 18,
    spanishLine: 15,
    alliedFrigatesAndBrigs: 7,
  };
  for (const [k, v] of Object.entries(expected))
    if (counts[k] !== v) problems.push(`${k}: ${counts[k]}, expected ${v}`);
  const places = (list) => list.map((s) => s.station?.place);
  const gaps = (list, name) => {
    const p = places(list).filter((x) => x != null);
    const want = p.map((_, i) => i + 1);
    if (!same(p, want)) problems.push(`${name} places ${JSON.stringify(p)}`);
  };
  gaps(weather, "weather column");
  gaps(lee, "lee column");
  gaps(allied, "allied line");

  // Facts with fewer than two sources and not marked as single source.
  const thin = [];
  for (const s of all)
    for (const f of s.facts ?? [])
      if ((f.sources ?? []).length < 2 && !/single source/i.test(f.note ?? ""))
        thin.push(`${s.id} ${f.field}`);
  // Non-null fields without any fact.
  const unfacted = [];
  for (const s of all) {
    const fields = new Set(
      (s.facts ?? []).map((f) => String(f.field).split(/[ (]/)[0]),
    );
    for (const p of [
      "guns.rated",
      "captain.name",
      "station.place",
      "battle.summary",
      "storm.summary",
    ]) {
      if (getPath(s, p) != null && !fields.has(p))
        unfacted.push(`${s.id} ${p}`);
    }
  }

  const json = {
    meta: {
      title: "The order of battle at Trafalgar, 21 October 1805 (draft data)",
      status:
        "Draft research data for the merged scene 3 (the fleets on the chart with a card for each ship, then Nelson's plan). Not used by the site.",
      session: 45,
      date: "2026-11-18",
      document: "docs/research/trafalgar-order-of-battle.md",
      conventions: {
        order:
          "The weather column and the lee column from their leaders, the British frigates and small craft, the allied line about noon from its van (the leading ship, northward, after the wear), then the French frigates and brigs.",
        ids: "Kebab-case. Ships of the same name in both fleets carry -gb or -fr: neptune-gb, neptune-fr, achille-gb, achille-fr, swiftsure-gb, swiftsure-fr.",
        guns: "rated is the nominal rating; carried is the number actually mounted at Trafalgar where a source gives it.",
        station:
          "place 1 is a British column's leader, or the van ship of the allied line about noon; of is the number of ships in that column or line. The Africa, which came down separately from the north, is counted last (12th) in the weather column.",
        times:
          "Ships' clocks, which differ by up to an hour; whose clock is said where it matters.",
        facts:
          "Each non-null field of a ship is listed, with its sources (at least two, or the note says single source) and a confidence, in order-of-battle-facts.json beside this file, under the ship's id; it is kept apart only to keep each file under the linter's size limit. variants record where the sources differ, the reading chosen and why; notFound lists what was looked for and not found.",
        sources:
          "Keys resolve in the top-level sources map, or are self-describing (wp-en:, wp-es:, wp-fr:, threedecks:, todoavante:); pages are printed pages.",
      },
      counts,
    },
    sources,
    ships: ordered.map(({ facts, ...rest }) => rest),
    formation: { british: strip(fgb), allied: strip(fal) },
  };
  delete json.formation.british.sources;
  delete json.formation.allied.sources;
  writeFileSync(
    join(repo, "docs/research/order-of-battle.json"),
    `${JSON.stringify(json, null, 2)}\n`,
  );
  const factsJson = {
    meta: {
      title:
        "The order of battle at Trafalgar: the sources of every field (draft data)",
      status:
        "The companion of order-of-battle.json: for each ship, by id, every non-null field with its sources, confidence and note. Not used by the site.",
      session: 45,
      date: "2026-11-18",
      sources:
        "Keys resolve in the sources map of order-of-battle.json; pages are printed pages.",
    },
    facts: Object.fromEntries(ordered.map((s) => [s.id, s.facts ?? []])),
  };
  writeFileSync(
    join(repo, "docs/research/order-of-battle-facts.json"),
    `${JSON.stringify(factsJson, null, 2)}\n`,
  );

  const fmMd = (k) =>
    readFileSync(join(dir, `${k}.final.md`), "utf8")
      .trim()
      .replace(/^## /m, "### ");
  const srcList = Object.entries(sources)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([k, v]) => `- **${k}**: ${clean(v.cite)}${v.url ? ` <${v.url}>` : ""}`,
    )
    .join("\n");
  const md = [
    readFileSync(headPath, "utf8").trim(),
    "## At a glance",
    "W and L: place in the weather and lee columns; A: place in the allied line about noon, from the van. Battle and storm in a word; the sections below give the detail and the sources.",
    overview(ordered),
    "## Positions and the order of the columns at dawn and about noon",
    "For Nelson's plan: where the fleets were, how the British line became two columns, and the allied line about noon.",
    fmMd("formation-gb"),
    fmMd("formation-allied"),
    ...SHIP_GROUPS.map((k) => groupMd(dir, k, groups[k])),
    readFileSync(tailPath, "utf8").trim(),
    "## Sources",
    "The keys used in the brackets above. Page numbers are printed pages; the archive.org scans were read through their OCR text and, where it mattered, the page images.",
    srcList,
  ].join("\n\n");
  writeFileSync(
    join(repo, "docs/research/trafalgar-order-of-battle.md"),
    `${md}\n`,
  );

  console.log(
    JSON.stringify(
      {
        dropped,
        ships: ordered.length,
        counts,
        problems,
        thin: thin.length,
        thinSample: thin.slice(0, 15),
        unfacted,
        clashes: clashes.map((c) => c.key),
      },
      null,
      2,
    ),
  );
}

const [mode, ...rest] = process.argv.slice(2);
if (mode === "patch") patch(rest[0], rest.slice(1));
else if (mode === "build") build(...rest);
else
  console.error(
    "usage: patch <dir> <files...> | build <dir> <repo> <head> <tail>",
  );
