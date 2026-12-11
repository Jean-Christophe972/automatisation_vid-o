// Fabrique une histoire complète à partir de ses scènes (un scenario.json par scène) :
//   node scripts/make_story.mjs stories/<id>/story.json [--only p1_03,p2_01] [--part 1]
// story.json : { "id": "loto", "parts": { "1": ["p1_01.json", …], "2": [ … ] } } (chemins relatifs au dossier)
//   ou, pour une histoire générée : { "parts": { "1": "partie1.json", "2": "partie2.json" } } où chaque fichier vaut { "scenes": [scenario, …] }
//   ou un fichier de la file stories/queue/ : { "id", "parts": { "1": { "scenes": [ … ] }, "2": { … } } }
// Pour chaque scène : voix manquantes (ElevenLabs), rendu compressé, une image clé au milieu.
// Puis chaque partie est assemblée → renders/stickman3d/<id>_partie<N>.mp4
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { voiceSettings } from "./lib/voiceconfig.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "..");
const root = path.resolve(app, "../..");
const storyPath = path.resolve(process.cwd(), process.argv[2]);
const story = JSON.parse(readFileSync(storyPath, "utf8"));
const dir = path.dirname(storyPath);
const arg = (n) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : null;
};
let only = arg("only")?.split(",") ?? null;
let onlyPart = arg("part");
// --hook B : variante d'accroche (fichier de la file, champ « hooks ») ; seule la 1re scène de la partie 1 change,
// les autres scènes déjà rendues sont réutilisées → renders/stickman3d/<id>_partie1_hookB.mp4
const hookKey = arg("hook");
if (hookKey) {
  const alt = story.hooks?.[hookKey];
  if (!alt) throw new Error(`accroche « ${hookKey} » absente du champ « hooks » de l'histoire`);
  story.parts["1"].scenes[0] = alt;
  only = [alt.id];
  onlyPart = "1";
}
const out = path.join(root, "renders/stickman3d", story.id);
mkdirSync(path.join(out, "frames"), { recursive: true });
const ffdir = [app, root].map((d) => path.join(d, "node_modules/@remotion/compositor-darwin-arm64")).find((d) => existsSync(path.join(d, "ffmpeg")));
const ff = (args) => execFileSync(path.join(ffdir, "ffmpeg"), ["-loglevel", "error", "-y", ...args], { env: { ...process.env, DYLD_LIBRARY_PATH: ffdir } });

const probe = (f) => parseFloat(execFileSync(path.join(ffdir, "ffprobe"), ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { env: { ...process.env, DYLD_LIBRARY_PATH: ffdir } }).toString());

for (const [part, spec] of Object.entries(story.parts)) {
  if (onlyPart && onlyPart !== part) continue;
  // une scène = un objet scenario (lu depuis son fichier, ou directement dans le fichier de la partie)
  const scenes =
    typeof spec === "string"
      ? JSON.parse(readFileSync(path.join(dir, spec), "utf8")).scenes
      : Array.isArray(spec)
        ? spec.map((rel) => JSON.parse(readFileSync(path.join(dir, rel), "utf8")))
        : spec.scenes; // fichier de la file (stories/queue/) : scènes directement dans l'histoire
  const files = [];
  // la musique continue d'une scène à l'autre : chaque scène reprend là où la précédente s'est arrêtée
  let musicAt = 0;
  for (const [k, sc] of scenes.entries()) {
    const mp4 = path.join(out, `${sc.id}.mp4`);
    files.push(mp4);
    const props = path.join(out, `${sc.id}.props.json`);
    writeFileSync(props, JSON.stringify(story.music ? { ...sc, music: { ...story.music, start: musicAt, fadeIn: k === 0, fadeOut: k === scenes.length - 1 } } : sc));
    if (only && !only.includes(sc.id) && existsSync(mp4)) {
      musicAt += probe(mp4);
      continue;
    }
    for (const v of sc.voices ?? []) {
      const json = path.join(app, "public/voice", `${v.id}.json`);
      // régénérée si le texte ou les réglages du profil (config/voice.json) ont changé
      const old = existsSync(json) ? JSON.parse(readFileSync(json, "utf8")) : null;
      const same = old && old.text === v.text && JSON.stringify(old.settings) === JSON.stringify(voiceSettings(v.profile ?? "normal"));
      if (!same) execFileSync(process.execPath, [path.join(here, "voice.mjs"), v.id, v.text, "--profile", v.profile ?? "normal", ...(v.voice ? ["--voice", v.voice] : [])], { stdio: "inherit" });
    }
    console.log(`scène ${sc.id} → rendu`);
    execFileSync("npx", ["remotion", "render", "src/index.ts", "Scenario", mp4, `--props=${props}`, "--gl=angle", "--crf=26", "--log=error"], { cwd: app, stdio: "inherit" });
    // image clé au milieu de la scène
    const dur = probe(mp4);
    musicAt += dur;
    ff(["-ss", String(dur * 0.55), "-i", mp4, "-frames:v", "1", "-q:v", "4", path.join(out, "frames", `${sc.id}.jpg`)]);
  }
  const list = path.join(out, `partie${part}.txt`);
  writeFileSync(list, files.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join("\n"));
  const final = path.join(root, "renders/stickman3d", `${story.id}_partie${part}${hookKey ? `_hook${hookKey}` : ""}.mp4`);
  ff(["-f", "concat", "-safe", "0", "-i", list, "-c", "copy", final]);
  const total = execFileSync(path.join(ffdir, "ffprobe"), ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", final], { env: { ...process.env, DYLD_LIBRARY_PATH: ffdir } }).toString().trim();
  console.log(`partie ${part} → ${path.relative(root, final)} (${parseFloat(total).toFixed(1)} s)`);
}
