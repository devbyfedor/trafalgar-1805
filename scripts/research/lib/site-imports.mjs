// Lets a research script in Node import the site's own modules: resolves
// "@/..." to src/ and extensionless relative imports to their .ts or .tsx
// file, as the bundler does. Node strips the types itself.
//
// node --import ./scripts/research/lib/site-imports.mjs <script.ts>
import { register } from "node:module";

register("./site-imports-hooks.mjs", import.meta.url);
