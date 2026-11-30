// Vérifie que les listes du code Remotion correspondent au schéma partagé packages/schemas/story_part.json.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const schema = JSON.parse(readFileSync(join(here, "../../../packages/schemas/story_part.json"), "utf8"));
const src = (f) => readFileSync(join(here, "../src", f), "utf8");
const keysOf = (text, start) => {
  const block = text.slice(text.indexOf(start));
  const body = block.slice(block.indexOf("{") + 1, block.indexOf("} satisfies"));
  return [...body.matchAll(/^\s{2}(\w+):/gm)].map((m) => m[1]);
};
const list = (text, name) => JSON.parse(text.match(new RegExp(`${name} = (\\[[^\\]]*\\])`))[1].replace(/'/g, '"'));

const errors = [];
const same = (label, a, b) => {
  const x = [...a].sort().join(","), y = [...b].sort().join(",");
  if (x !== y) errors.push(`${label} : code [${x}] ≠ schéma [${y}]`);
};
same("poses", list(src("story/types.ts"), "STORY_POSES"), schema.$defs.pose.enum);
same("décors", list(src("story/decors.tsx"), "DECORS"), schema.$defs.decor.enum);
same("expressions", keysOf(src("character/expressions.ts"), "export const EXPRESSIONS"), schema.$defs.expression.enum);
const poses = keysOf(src("character/poses.ts"), "export const POSES");
for (const p of schema.$defs.pose.enum) if (p !== "walk" && !poses.includes(p)) errors.push(`pose « ${p} » absente de poses.ts`);

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("schéma OK");
