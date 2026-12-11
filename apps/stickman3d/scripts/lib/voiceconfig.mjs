// Réglages de voix ElevenLabs lus dans config/voice.json (profils « normal » et « hook »).
import { readFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "../env.mjs";

export const voiceConfig = () => JSON.parse(readFileSync(path.join(ROOT, "config/voice.json"), "utf8"));
export const PROFILES = () => Object.keys(voiceConfig().profiles);
/** voice_settings du profil demandé (défaut : normal) */
export const voiceSettings = (profile = "normal") => {
  const p = voiceConfig().profiles[profile];
  if (!p) throw new Error(`profil de voix inconnu : « ${profile} » (config/voice.json : ${PROFILES().join(", ")})`);
  return { ...p };
};
