import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 4's far ships at the chronology's minutes (A2 part 2a;
 * `src/scenes/04-expects/look/farMoments.ts`, `far.ts`), against the
 * history (docs/history-notes.md, "Scene 4: England expects": the
 * chronology at 12.05 to 12.25, "The other ships"; scene 3's notes on the
 * allied ensigns, pendants and flags of command): no allied colours before
 * the Bucentaure's at about 12.02; the Fougueux's, the Santa Ana's and the
 * Monarca's with the first gun at 12.05; the rear and the centre before
 * the van, every allied ship's by 12.25; a flag officer's flag where one
 * flew and no pendant in her; the Royal Sovereign's studding sails until
 * the line at 12.20. `npm run test:unit`.
 *
 * The scene's modules use the bundler's paths, so they are bundled here
 * with esbuild and imported from memory (as expects-frames.test.ts).
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Flag {
  design: string;
  at: { kind: string; mast?: string };
  hoist: number;
  fly: number;
}

interface State {
  moment: {
    flags: Flag[];
    studding: unknown[];
    square: Record<string, { set: boolean; aback?: boolean }>;
  };
  extra: Flag[];
}

interface ShipAt {
  id: string;
  side: "allied" | "british";
  x: number;
  z: number;
  heading: number;
  knots: number;
  range: number;
  bearing: number;
}

interface Bundle {
  farStateAt: (id: string, minute: number) => State | null;
  coloursUpAt: (id: string) => number | null;
  farViewKey: (
    ship: ShipAt,
    minute: number,
    eye: [number, number, number],
    pxPerM: number,
  ) => string;
  line: readonly string[];
  beam: (id: string) => number;
}

async function load(): Promise<Bundle> {
  const entry = `
    import { coloursUpAt, farStateAt } from "@/scenes/04-expects/look/farMoments";
    import { farViewKey } from "@/scenes/04-expects/look/far";
    import { shipLook } from "@/scenes/03-fleets/look/catalog";
    import { ALLIED_LINE } from "@/scenes/03-fleets/look/roster";
    export const bundle = {
      farStateAt,
      coloursUpAt,
      farViewKey,
      line: ALLIED_LINE,
      beam: (id) => shipLook(id).type.form.beam,
    };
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

/** Minutes after 11.40 of a fleet time. */
const at = (h: number, m: number) => (h - 11) * 60 + m - 40;

/** Her colours as drawn: scene 3's designs on her moment and scene 4's own. */
function colours(s: State): Flag[] {
  return [
    ...s.moment.flags.filter(
      (f) => f.design !== "union-flag" && f.design !== "white-ensign",
    ),
    ...s.extra,
  ];
}

describe("scene 4's far ships at the chronology's minutes", async () => {
  const b = await load();

  test("no allied colours before the Bucentaure's, about 12.02", () => {
    for (const id of b.line) {
      const s = b.farStateAt(id, at(12, 1));
      assert.ok(s, `${id} has a drawing`);
      assert.equal(colours(s).length, 0, `${id} wears no colours at 12.01`);
    }
  });

  test("the Bucentaure hoists her ensign and Villeneuve's flag at the fore, and wears no pendant", () => {
    const s = b.farStateAt("bucentaure", at(12, 2));
    assert.ok(s);
    const c = colours(s);
    assert.ok(
      c.some((f) => f.design === "french-ensign" && f.at.kind === "gaffPeak"),
    );
    assert.ok(
      c.some(
        (f) =>
          f.design === "french-ensign" &&
          f.at.kind === "masthead" &&
          f.at.mast === "fore",
      ),
    );
    assert.ok(!c.some((f) => f.design === "french-pendant"));
  });

  test("the Fougueux, the Santa Ana and the Monarca fire and hoist their colours with the first gun, 12.05", () => {
    for (const id of ["fougueux", "santa-ana", "monarca"]) {
      const up = b.coloursUpAt(id);
      assert.ok(
        up !== null && up >= at(12, 5) && up <= at(12, 6),
        `${id}: ${up}`,
      );
    }
  });

  test("the rear and the centre before the van; every allied ship's colours by 12.25", () => {
    for (const id of b.line) {
      const up = b.coloursUpAt(id);
      assert.ok(
        up !== null && up >= at(12, 2) && up <= at(12, 25),
        `${id}: ${up}`,
      );
      assert.ok(
        colours(b.farStateAt(id, at(12, 25)) as State).length >= 2,
        `${id} at 12.25`,
      );
    }
    const van = ["neptuno", "scipion", "intrepide", "formidable"];
    const centre = ["redoutable", "neptune-fr", "santisima-trinidad", "heros"];
    const lastCentre = Math.max(
      ...centre.map((id) => b.coloursUpAt(id) as number),
    );
    for (const id of van)
      assert.ok((b.coloursUpAt(id) as number) > lastCentre, id);
  });

  test("Spanish ships wear the ensign of 1785 and French ships the tricolour, at the gaff's peak, about 2 : 3, the fly her beam", () => {
    for (const [id, design] of [
      ["santa-ana", "spanish-ensign"],
      ["san-justo", "spanish-ensign"],
      ["redoutable", "french-ensign"],
      ["intrepide", "french-ensign"],
    ] as const) {
      const e = colours(b.farStateAt(id, at(12, 30)) as State).find(
        (f) => f.at.kind === "gaffPeak",
      );
      assert.ok(e, `${id} has an ensign`);
      assert.equal(e.design, design, id);
      assert.ok(Math.abs(e.fly - b.beam(id)) < 1e-9, `${id}: fly ${e.fly}`);
      assert.ok(
        Math.abs(e.hoist / e.fly - 2 / 3) < 1e-9,
        `${id}: ${e.hoist} by ${e.fly}`,
      );
    }
  });

  test("the flag officers' flags at their mastheads, and no pendant in a flagship", () => {
    for (const [id, design, mast] of [
      ["santa-ana", "spanish-command", "fore"],
      ["santisima-trinidad", "spanish-command", "mizzen"],
      ["principe-de-asturias", "spanish-command", "fore"],
      ["formidable", "french-ensign", "mizzen"],
      ["algesiras", "french-ensign", "mizzen"],
    ] as const) {
      const c = colours(b.farStateAt(id, at(12, 30)) as State);
      assert.ok(
        c.some(
          (f) =>
            f.design === design &&
            f.at.kind === "masthead" &&
            f.at.mast === mast,
        ),
        `${id}: ${design} at the ${mast}`,
      );
      assert.ok(
        !c.some((f) => f.design.endsWith("pendant")),
        `${id} wears no pendant`,
      );
    }
    for (const id of ["fougueux", "san-justo"]) {
      const c = colours(b.farStateAt(id, at(12, 30)) as State);
      assert.ok(
        c.some(
          (f) =>
            f.design.endsWith("pendant") &&
            f.at.kind === "masthead" &&
            f.at.mast === "main",
        ),
        `${id}'s pendant at the main`,
      );
    }
  });

  test("the Royal Sovereign's studding sails until the line, 12.20; the Santa Ana's main and mizzen topsails aback", () => {
    const before = b.farStateAt("royal-sovereign", at(12, 19)) as State;
    const after = b.farStateAt("royal-sovereign", at(12, 21)) as State;
    assert.ok(before.moment.studding.length > 0);
    assert.equal(after.moment.studding.length, 0);
    const sa = (b.farStateAt("santa-ana", at(12, 10)) as State).moment.square;
    assert.equal(sa["main.topsail"]?.aback, true);
    assert.equal(sa["mizzen.mizzenTopsail"]?.aback, true);
  });

  test("a far ship's drawing holds while the eye moves a metre, and is made again when it moves a cable", () => {
    const ship: ShipAt = {
      id: "heros",
      side: "allied",
      x: 1500,
      z: -1200,
      heading: 355,
      knots: 0.3,
      range: 1921,
      bearing: 51,
    };
    const k = 0.7;
    const a = b.farViewKey(ship, at(12, 30), [0, 3, 0], k);
    assert.equal(b.farViewKey(ship, at(12, 30), [1, 3, 0], k), a);
    assert.notEqual(b.farViewKey(ship, at(12, 30), [185, 3, 0], k), a);
  });
});
