// Génère une réplique avec ElevenLabs (avec horodatage par caractère) :
//   node scripts/voice.mjs <id> "<texte>" [--profile normal|hook] [--voice ID] [--model ID] [--stability 0.3] [--style 0.6] [--speed 1.05] [--dir sous-dossier]
// Réglages : config/voice.json (profils « normal » et « hook ») ; les options --stability/--style/--speed les surchargent.
// → public/voice/<id>.mp3 et public/voice/<id>.json (mots + caractères avec leurs temps).
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./env.mjs";
import { voiceConfig, voiceSettings } from "./lib/voiceconfig.mjs";

const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : def;
};
const [id, text] = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--")));
if (!id || !text) { console.error('usage : node scripts/voice.mjs <id> "<texte>"'); process.exit(1); }
const env = loadEnv();
if (!env.ELEVENLABS_API_KEY) { console.error("ELEVENLABS_API_KEY absente du .env"); process.exit(1); }
// voix par défaut du compte A : « Hugo – Punchy French Creator » (bibliothèque ElevenLabs), choisie le 01/12
// parmi 5 essais ; modèle multilingue v2 (plus expressif que Flash). Surchargeable par .env ou --voice / --model.
export const DEFAULT_VOICE = "3Tp5mYhT9wrfnry9pzvV";
const voice = opt("voice", env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE);
const model = opt("model", env.ELEVENLABS_MODEL || voiceConfig().model);
const profile = opt("profile", "normal");
const settings = voiceSettings(profile);
for (const k of ["stability", "style", "speed"]) if (opt(k) !== undefined) settings[k] = Number(opt(k));
const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, {
  method: "POST",
  headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "content-type": "application/json" },
  body: JSON.stringify({ text, model_id: model, language_code: "fr", voice_settings: settings }),
});
if (!r.ok) { console.error("Erreur ElevenLabs", r.status, (await r.text()).slice(0, 300)); process.exit(1); }
const data = await r.json();
const a = data.alignment;
const chars = a.characters.map((c, i) => ({ c, t0: a.character_start_times_seconds[i], t1: a.character_end_times_seconds[i] }));
// regroupe les caractères en mots (la ponctuation reste collée au mot)
const words = [];
let cur = null;
for (const ch of chars) {
  if (/\s/.test(ch.c)) { if (cur) words.push(cur); cur = null; continue; }
  if (!cur) cur = { w: "", t0: ch.t0, t1: ch.t1 };
  cur.w += ch.c;
  cur.t1 = ch.t1;
}
if (cur) words.push(cur);
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../public/voice", opt("dir", ""));
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, `${id}.mp3`), Buffer.from(data.audio_base64, "base64"));
const duration = chars.length ? chars[chars.length - 1].t1 : 0;
writeFileSync(path.join(out, `${id}.json`), JSON.stringify({ text, voice, model, profile, settings, duration, words, chars }, null, 1));
console.log(`ok : ${words.length} mots, ${duration.toFixed(2)} s`);
console.log(words.map((w) => `${w.w}@${w.t0.toFixed(2)}`).join(" "));
