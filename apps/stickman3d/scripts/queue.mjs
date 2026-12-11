// File d'histoires « Et si demain… » : stories/queue/ (à rendre) → stories/done/ (rendues).
// Un fichier par histoire, prêt à rendre (format décrit dans stories/README.md). Aucune clé Anthropic nécessaire.
//
//   node scripts/queue.mjs check [fichier…]   vérifie (sans dépense) et complète les champs mécaniques ; défaut : toute la file
//   node scripts/queue.mjs next               chemin de la prochaine histoire à rendre (vide si la file est épuisée)
//   node scripts/queue.mjs make [fichier]     voix + rendu + assemblage des 2 parties (défaut : la prochaine)
//   node scripts/queue.mjs mark <id>          note l'histoire comme rendue (fichier d'état, voir QUEUE_STATE)
//   node scripts/queue.mjs export <id>        dossier « prêt à poster » renders/a_poster/NNN-<id>/ : vidéos (et variantes d accroche), couvertures, légendes
//   node scripts/queue.mjs archive            déplace vers stories/done/ les histoires notées comme rendues (en local, avant un commit)
//
// Source des histoires (variable STORY_SOURCE) :
//   queue (défaut) : on lit stories/queue/, écrites à l'avance ; aucun appel à un LLM.
//   api            : « next » fait d'abord écrire une histoire par l'API Claude (scripts/gen_story.mjs, clé ANTHROPIC_API_KEY),
//                    qui la dépose dans la file ; la suite de la chaîne est identique.
// QUEUE_STATE : fichier des histoires déjà rendues (défaut renders/stickman3d/queue_state.json ; sur Railway, un volume).
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv, ROOT } from "./env.mjs";
import { checkStory, normalize } from "./lib/check.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "..");
const QUEUE = path.join(ROOT, "stories/queue");
const DONE = path.join(ROOT, "stories/done");
const env = loadEnv();
const setting = (k, d) => process.env[k] || env[k] || d;
const SOURCE = setting("STORY_SOURCE", "queue").toLowerCase();
const STATE = path.resolve(ROOT, setting("QUEUE_STATE", "renders/stickman3d/queue_state.json"));

const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const queued = () => (existsSync(QUEUE) ? readdirSync(QUEUE).filter((f) => f.endsWith(".json")).sort().map((f) => path.join(QUEUE, f)) : []);
const state = () => (existsSync(STATE) ? read(STATE) : { rendered: [] });
const rendered = () => new Set(state().rendered.map((r) => r.id));

/** le vérificateur travaille sur { partie1: {scenes}, partie2: {scenes} } */
const asParts = (s) => ({ partie1: s.parts?.["1"], partie2: s.parts?.["2"], ...(s.hooks ? { hooks: s.hooks } : {}) });

/** contrôles propres au fichier de file (en plus des règles de l'histoire et du moteur) */
const checkFile = (s, file) => {
  const errors = [];
  const base = path.basename(file, ".json");
  if (!/^[a-z0-9-]+$/.test(s.id ?? "")) errors.push(`id « ${s.id} » : minuscules, chiffres et tirets seulement.`);
  if (!base.endsWith(s.id)) errors.push(`le nom du fichier (${base}) doit finir par l'id (${s.id}).`);
  if (!/^Et si demain/.test(s.title ?? "")) errors.push("title doit commencer par « Et si demain ».");
  if (!s.caption?.includes("?")) errors.push("caption : texte de publication avec une question au public.");
  if (!s.histoire?.partie1 || !s.histoire?.partie2) errors.push("histoire.partie1 et histoire.partie2 : le texte oral complet de chaque partie.");
  if (s.music && !existsSync(path.join(app, "public", s.music.src))) errors.push(`musique introuvable : public/${s.music.src}`);
  return errors;
};

const check = async (files) => {
  const { loadLibrary } = await import("./lib/library.mjs");
  const lib = await loadLibrary();
  let bad = 0;
  const ids = new Map();
  for (const f of queued()) ids.set(read(f).id, f);
  for (const file of files) {
    const s = read(file);
    if (ids.has(s.id) && ids.get(s.id) !== file) console.log(`  (id « ${s.id} » déjà pris par ${path.basename(ids.get(s.id))})`);
    const parts = normalize(asParts(s), s.id.replace(/-/g, "_"));
    const r = checkStory(parts, lib);
    const errors = [...checkFile(s, file), ...r.errors];
    // champs mécaniques complétés (voix, ids préfixés, durée auto) : le fichier devient prêt à rendre
    s.parts = { 1: parts.partie1, 2: parts.partie2 };
    if (parts.hooks) s.hooks = parts.hooks;
    writeFileSync(file, `${JSON.stringify(s, null, 1)}\n`);
    const est = Object.entries(r.estimate).map(([k, v]) => `${k.replace("partie", "partie ").replace("_hook", " hook ")} ~${v.toFixed(0)} s`).join(", ");
    console.log(`${errors.length ? "✗" : "✓"} ${path.basename(file)} (${est})`);
    errors.forEach((e) => console.log(`   - ${e}`));
    if (errors.length) bad++;
  }
  return bad;
};

const next = () => {
  if (SOURCE === "api") {
    // écrit une nouvelle histoire dans la file (payant : API Claude), puis la renvoie
    execFileSync(process.execPath, [path.join(here, "gen_story.mjs")], { stdio: ["ignore", process.stderr, "inherit"], cwd: app });
  } else if (SOURCE !== "queue") throw new Error(`STORY_SOURCE inconnu : « ${SOURCE} » (queue ou api)`);
  const done = rendered();
  return queued().find((f) => !done.has(read(f).id)) ?? null;
};

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "check") {
  const files = rest.length ? rest.map((f) => path.resolve(process.cwd(), f)) : queued();
  const bad = await check(files);
  console.log(bad ? `${bad} histoire(s) à corriger.` : `${files.length} histoire(s) prête(s).`);
  process.exit(bad ? 1 : 0);
} else if (cmd === "next") {
  console.log(next() ?? "");
} else if (cmd === "make") {
  const file = rest[0] ? path.resolve(process.cwd(), rest[0]) : next();
  if (!file) {
    console.error("File vide : rien à rendre.");
    process.exit(3);
  }
  if (await check([file])) process.exit(1);
  execFileSync(process.execPath, [path.join(here, "make_story.mjs"), file], { stdio: "inherit", cwd: app });
  // variantes d'accroche : la partie 1 par défaut est l'accroche A ; B, C… ne re-rendent que leur 1re scène
  const s = read(file);
  if (s.hooks) {
    const out = path.join(ROOT, "renders/stickman3d");
    copyFileSync(path.join(out, `${s.id}_partie1.mp4`), path.join(out, `${s.id}_partie1_hookA.mp4`));
    for (const key of Object.keys(s.hooks)) execFileSync(process.execPath, [path.join(here, "make_story.mjs"), file, "--hook", key], { stdio: "inherit", cwd: app });
  }
} else if (cmd === "mark") {
  const st = state();
  if (!st.rendered.some((r) => r.id === rest[0])) st.rendered.push({ id: rest[0], at: new Date().toISOString() });
  mkdirSync(path.dirname(STATE), { recursive: true });
  writeFileSync(STATE, JSON.stringify(st, null, 1));
  console.log(`« ${rest[0]} » notée comme rendue (${path.relative(ROOT, STATE)}).`);
} else if (cmd === "export") {
  // dossier « prêt à poster » (publication manuelle en attendant l'API TikTok) : les 2 vidéos + leur légende
  const file = queued().find((f) => read(f).id === rest[0]) ?? [...(existsSync(DONE) ? readdirSync(DONE) : [])].map((f) => path.join(DONE, f)).find((f) => read(f).id === rest[0]);
  if (!file) throw new Error(`histoire « ${rest[0]} » introuvable dans stories/queue/ ni stories/done/`);
  const s = read(file);
  const out = path.join(ROOT, "renders/a_poster", path.basename(file, ".json"));
  mkdirSync(out, { recursive: true });
  const tags = (s.caption.match(/#[\p{L}\p{N}_]+/gu) ?? []).join(" ");
  const text = s.caption.replace(/#[\p{L}\p{N}_]+/gu, "").trim();
  const legende = {
    1: `${s.title} (partie 1/2)\nLa suite dans la partie 2, sur mon profil 👉\n\n${tags} #partie1`,
    2: `${s.title} (partie 2/2)\n${text}\n\n${tags} #partie2`,
  };
  for (const n of [1, 2]) {
    const mp4 = path.join(ROOT, "renders/stickman3d", `${s.id}_partie${n}.mp4`);
    if (!existsSync(mp4)) throw new Error(`vidéo absente : ${path.relative(ROOT, mp4)} (lancer « queue.mjs make » d'abord)`);
    copyFileSync(mp4, path.join(out, `partie${n}.mp4`));
    writeFileSync(path.join(out, `legende_partie${n}.txt`), `${legende[n]}\n`);
    // couverture : scène choisie (champ « cover ») ou, par défaut, la 1re scène avec un zoom sec, au moment du zoom
    const scenes = s.parts[n].scenes;
    const pick = s.cover?.[n] ?? (() => {
      const sc = (n === 1 ? scenes : scenes.slice(1)).find((x) => (x.effects ?? []).some((e) => e.type === "punch")) ?? scenes[0];
      const punch = (sc.effects ?? []).find((e) => e.type === "punch");
      return { scene: sc.id, at: punch ? (typeof punch.at === "number" ? punch.at + 0.5 : { ...punch.at, offset: (punch.at.offset ?? 0) + 0.5 }) : 1 };
    })();
    const scene = scenes.find((x) => x.id === pick.scene) ?? scenes[0];
    const props = path.join(ROOT, "renders/stickman3d", s.id, `cover${n}.props.json`);
    writeFileSync(props, JSON.stringify({ scene, at: pick.at, title: s.title, part: n }));
    execFileSync("npx", ["remotion", "still", "src/index.ts", "Cover", path.join(out, `partie${n}_couverture.png`), `--props=${props}`, "--gl=angle", "--log=error"], { cwd: app, stdio: "inherit" });
  }
  // variantes d'accroche de la partie 1 (test A/B/C)
  for (const key of ["A", ...Object.keys(s.hooks ?? {})]) {
    const mp4 = path.join(ROOT, "renders/stickman3d", `${s.id}_partie1_hook${key}.mp4`);
    if (s.hooks && existsSync(mp4)) copyFileSync(mp4, path.join(out, `partie1_hook${key}.mp4`));
  }
  // avec un test d'accroches, partie1.mp4 ferait doublon avec partie1_hookA.mp4
  if (s.hooks && existsSync(path.join(out, "partie1_hookA.mp4"))) rmSync(path.join(out, "partie1.mp4"), { force: true });
  console.log(`prêt à poster : ${path.relative(ROOT, out)}/ (vidéos, couvertures, légendes)`);
} else if (cmd === "archive") {
  const done = rendered();
  mkdirSync(DONE, { recursive: true });
  for (const f of queued())
    if (done.has(read(f).id)) {
      renameSync(f, path.join(DONE, path.basename(f)));
      console.log(`→ stories/done/${path.basename(f)}`);
    }
} else {
  console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).join("\n"));
  process.exit(cmd ? 1 : 0);
}
