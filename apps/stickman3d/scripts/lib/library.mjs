// Charge la bibliothèque du moteur côté Node : regroupe scripts/lib/library.ts avec esbuild (si le code a changé)
// puis renvoie { catalog, validateScenario }. Une seule source de vérité : le code du moteur.
import { build } from "esbuild";
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "../..");
const out = path.join(app, "scripts/.build/library.mjs");

const newest = (dir) => {
  let t = 0;
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    t = Math.max(t, f.isDirectory() ? newest(p) : statSync(p).mtimeMs);
  }
  return t;
};

export const loadLibrary = async () => {
  const stale = !existsSync(out) || statSync(out).mtimeMs < Math.max(newest(path.join(app, "src")), statSync(path.join(here, "library.ts")).mtimeMs);
  if (stale) await build({ entryPoints: [path.join(here, "library.ts")], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "warning" });
  return import(pathToFileURL(out).href + `?t=${statSync(out).mtimeMs}`);
};
