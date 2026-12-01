// Fabrique une vidéo à partir d'un scenario.json, en une commande :
//   node scripts/make.mjs scenarios/<id>.json [--frames 1.5,3.8,...]
// 1) génère les voix manquantes (ou dont le texte a changé) avec ElevenLabs ;
// 2) rend la composition « Scenario » → renders/stickman3d/<id>.mp4 ;
// 3) extrait 5 images clés → renders/stickman3d/<id>/ (à regarder avant de livrer).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "..");
const root = path.resolve(app, "../..");
const file = process.argv[2];
if (!file) { console.error("usage : node scripts/make.mjs scenarios/<id>.json"); process.exit(1); }
const scenarioPath = path.resolve(process.cwd(), file);
const sc = JSON.parse(readFileSync(scenarioPath, "utf8"));
const fi = process.argv.indexOf("--frames");
const times = fi > 0 ? process.argv[fi + 1].split(",").map(Number) : [0.1, 0.3, 0.5, 0.7, 0.92].map((k) => +(k * sc.duration).toFixed(2));

for (const v of sc.voices ?? []) {
  const json = path.join(app, "public/voice", `${v.id}.json`);
  const mp3 = path.join(app, "public/voice", `${v.id}.mp3`);
  const same = existsSync(json) && existsSync(mp3) && JSON.parse(readFileSync(json, "utf8")).text === v.text;
  if (!same) {
    console.log(`voix « ${v.id} » : génération…`);
    execFileSync(process.execPath, [path.join(here, "voice.mjs"), v.id, v.text, ...(v.voice ? ["--voice", v.voice] : [])], { stdio: "inherit" });
  }
}

const out = path.join(root, "renders/stickman3d", `${sc.id}.mp4`);
console.log(`rendu → ${path.relative(root, out)}`);
execFileSync("npx", ["remotion", "render", "src/index.ts", "Scenario", out, `--props=${scenarioPath}`, "--gl=angle", "--log=error"], { cwd: app, stdio: "inherit" });

const ffdir = [app, root].map((d) => path.join(d, "node_modules/@remotion/compositor-darwin-arm64")).find((d) => existsSync(path.join(d, "ffmpeg"))) ?? "";
const ffmpeg = ffdir ? path.join(ffdir, "ffmpeg") : "ffmpeg";
const frames = path.join(root, "renders/stickman3d", sc.id);
mkdirSync(frames, { recursive: true });
for (const t of times) {
  const png = path.join(frames, `t${t.toFixed(2)}.png`);
  execFileSync(ffmpeg, ["-loglevel", "error", "-y", "-ss", String(t), "-i", out, "-frames:v", "1", png], { env: { ...process.env, DYLD_LIBRARY_PATH: ffdir } });
}
console.log(`images clés → ${path.relative(root, frames)}/ (${times.join(" s, ")} s)`);
