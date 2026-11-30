/**
 * Are scene 2's stills the same to the pixel as the committed ones?
 *
 *   node scripts/dev/stills-same.mjs [--ref HEAD] [--dir public/stills/scene-02] [--against <dir>]
 *
 * Decodes each of the stills of one beat per beat (`one still per beat`,
 * tests/e2e/stills.spec.ts) in the working tree and the same file as `git
 * show <ref>:<dir>/<file>` has it (or, with `--against`, the same file in
 * another folder: a base run's copy), and prints for each how many pixels
 * differ in any channel, the largest difference of a channel, and where the
 * first lies. Exits 1 if any pixel differs or a file is missing.
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback;
};
const ref = opt("--ref", "HEAD");
const dir = opt("--dir", "public/stills/scene-02");
const against = opt("--against", null);
/** Scene 2's stills of one beat per beat (not Boulogne's view from the sea, the other test's). */
const FILES = opt(
  "--files",
  "transition,boulogne,chase,finisterre,cadiz,night",
).split(",");

const decode = async (buffer) => {
  const { data, info } = await sharp(buffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
};

let bad = 0;
for (const name of FILES) {
  const file = `${dir}/${name}.webp`;
  if (!existsSync(file)) {
    console.log(`${name}: missing in the working tree`);
    bad++;
    continue;
  }
  let theirs;
  try {
    theirs = against
      ? readFileSync(path.join(against, `${name}.webp`))
      : execFileSync("git", ["show", `${ref}:${file}`], {
          maxBuffer: 64 << 20,
        });
  } catch {
    console.log(`${name}: missing in ${against ?? ref}`);
    bad++;
    continue;
  }
  const mine = readFileSync(file);
  const a = await decode(mine);
  const b = await decode(theirs);
  if (a.width !== b.width || a.height !== b.height) {
    console.log(
      `${name}: sizes differ, ${a.width}x${a.height} against ${b.width}x${b.height}`,
    );
    bad++;
    continue;
  }
  let differ = 0;
  let most = 0;
  let first = "";
  for (let o = 0; o < a.data.length; o += 4) {
    let d = 0;
    for (let c = 0; c < 4; c++)
      d = Math.max(d, Math.abs(a.data[o + c] - b.data[o + c]));
    if (d === 0) continue;
    if (!first) {
      const p = o / 4;
      first = ` first at ${p % a.width},${Math.floor(p / a.width)}`;
    }
    differ++;
    most = Math.max(most, d);
  }
  const bytes = mine.equals(theirs) ? "bytes equal" : "bytes differ";
  console.log(
    `${name}: ${differ} of ${a.width * a.height} pixels differ (largest ${most})${first}; ${bytes}`,
  );
  if (differ > 0) bad++;
}
console.log(
  bad === 0
    ? `all ${FILES.length} the same to the pixel as ${against ?? ref}`
    : `${bad} of ${FILES.length} not the same`,
);
process.exit(bad === 0 ? 0 : 1);
