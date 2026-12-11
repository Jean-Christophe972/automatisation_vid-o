// Génère un effet sonore une seule fois (API « sound generation » d'ElevenLabs) → public/sfx/<nom>.mp3
//   node scripts/sfx.mjs <nom> "<description en anglais>" [--duree 1.2]
// Bibliothèque actuelle : whoosh (entrée de l'accroche), impact (mot choc).
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./env.mjs";

const [name, text] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const i = process.argv.indexOf("--duree");
const duration = i > 0 ? Number(process.argv[i + 1]) : undefined;
const env = loadEnv();
const r = await fetch("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128", {
  method: "POST",
  headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "content-type": "application/json" },
  body: JSON.stringify({ text, duration_seconds: duration, prompt_influence: 0.6 }),
});
if (!r.ok) {
  console.error("Erreur ElevenLabs", r.status, (await r.text()).slice(0, 300));
  process.exit(1);
}
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../public/sfx");
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, `${name}.mp3`), Buffer.from(await r.arrayBuffer()));
console.log(`public/sfx/${name}.mp3`);
