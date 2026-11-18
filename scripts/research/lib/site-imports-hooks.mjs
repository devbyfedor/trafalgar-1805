// The resolve hook behind site-imports.mjs.
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC = path.resolve(import.meta.dirname, "..", "..", "..", "src");

function file(p) {
  for (const c of [p, `${p}.ts`, `${p}.tsx`, path.join(p, "index.ts")]) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  return null;
}

export async function resolve(specifier, context, next) {
  let f = null;
  if (specifier.startsWith("@/")) f = file(path.join(SRC, specifier.slice(2)));
  else if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    context.parentURL?.startsWith("file:")
  ) {
    f = file(
      path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier),
    );
  }
  return f
    ? { url: pathToFileURL(f).href, shortCircuit: true }
    : next(specifier, context);
}
