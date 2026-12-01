// Lit le .env à la racine du repo (sans dépendance) et renvoie ses variables.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const loadEnv = () => {
  const env = {};
  try {
    for (const line of readFileSync(path.join(ROOT, ".env"), "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {}
  return { ...env, ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith("ELEVENLABS"))) };
};
