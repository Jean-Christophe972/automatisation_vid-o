import { loadEnv } from "./env.mjs";
const env = loadEnv();
const r = await fetch("https://api.elevenlabs.io/v1/voices", { headers: { "xi-api-key": env.ELEVENLABS_API_KEY } });
if (!r.ok) { console.error("Erreur", r.status, (await r.text()).slice(0, 200)); process.exit(1); }
const { voices } = await r.json();
for (const v of voices) console.log([v.voice_id, v.name, v.category, JSON.stringify(v.labels ?? {})].join(" | "));
