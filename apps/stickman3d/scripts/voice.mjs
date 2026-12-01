// Génère une réplique avec ElevenLabs (avec horodatage par caractère) :
//   node scripts/voice.mjs <id> "<texte>"
// → public/voice/<id>.mp3 et public/voice/<id>.json (mots + caractères avec leurs temps).
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./env.mjs";

const [id, text] = process.argv.slice(2);
if (!id || !text) { console.error('usage : node scripts/voice.mjs <id> "<texte>"'); process.exit(1); }
const env = loadEnv();
if (!env.ELEVENLABS_API_KEY) { console.error("ELEVENLABS_API_KEY absente du .env"); process.exit(1); }
// voix par défaut : « Liam » (voix standard ElevenLabs, jeune, masculine) ; à remplacer via ELEVENLABS_VOICE_ID
const voice = env.ELEVENLABS_VOICE_ID || "TX3LPaxmHKxFdv7VOQHJ";
const model = env.ELEVENLABS_MODEL || "eleven_flash_v2_5";
const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, {
  method: "POST",
  headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "content-type": "application/json" },
  body: JSON.stringify({ text, model_id: model, language_code: "fr", voice_settings: { stability: 0.4, similarity_boost: 0.8, style: 0.35, speed: 1.0 } }),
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
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../public/voice");
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, `${id}.mp3`), Buffer.from(data.audio_base64, "base64"));
const duration = chars.length ? chars[chars.length - 1].t1 : 0;
writeFileSync(path.join(out, `${id}.json`), JSON.stringify({ text, voice, model, duration, words, chars }, null, 1));
console.log(`ok : ${words.length} mots, ${duration.toFixed(2)} s`);
console.log(words.map((w) => `${w.w}@${w.t0.toFixed(2)}`).join(" "));
