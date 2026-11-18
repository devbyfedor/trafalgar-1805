import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  buildShips,
  type Facts,
  type Research,
  renderModule,
} from "./lib/ships.ts";
import { SHIP_NOTES } from "./ship-notes.ts";

/**
 * `npm run data:ships`: writes scene 3's ships' data,
 * src/scenes/03-fleets/ships.data.ts, from session 45's research and the
 * cards' notes (lib/ships.ts says how), and formats it with Biome. Run it
 * again after changing docs/research/order-of-battle.json, its facts file
 * or ship-notes.ts; tests/unit/ships.test.ts fails while the module is
 * behind them.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const RESEARCH = path.join(ROOT, "docs", "research", "order-of-battle.json");
const FACTS = path.join(ROOT, "docs", "research", "order-of-battle-facts.json");
const OUT = path.join(ROOT, "src", "scenes", "03-fleets", "ships.data.ts");
const BIOME = path.join(
  ROOT,
  "node_modules",
  "@biomejs",
  "biome",
  "bin",
  "biome",
);

const research = JSON.parse(await readFile(RESEARCH, "utf8")) as Research;
const facts = JSON.parse(await readFile(FACTS, "utf8")) as Facts;
const { ships, sources } = buildShips(research, facts, SHIP_NOTES);
await writeFile(OUT, renderModule(ships, sources));

const formatted = spawnSync(
  process.execPath,
  [BIOME, "format", "--write", OUT],
  {
    cwd: ROOT,
    stdio: "inherit",
  },
);
if (formatted.status !== 0) process.exit(formatted.status ?? 1);

const line = ships.filter((s) => s.kind === "ship-of-the-line");
console.log(
  `ships.data.ts: ${ships.length} ships (${line.length} of the line), ` +
    `${ships.reduce((n, s) => n + s.doubts.length, 0)} lines of doubt, ` +
    `${Object.keys(sources).length} sources`,
);
