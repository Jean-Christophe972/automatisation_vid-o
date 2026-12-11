// Vérification d'une histoire AVANT la voix et le rendu (aucun crédit dépensé) :
// - complète les champs mécaniques (voix ElevenLabs selon le personnage, profil de voix, ids préfixés, durée auto,
//   effets sonores de l'accroche) ;
// - simule les voix (débit mesuré, corrigé par la vitesse du profil de config/voice.json) pour résoudre les mots et les durées ;
// - passe chaque scène dans le validateur du moteur, puis vérifie les règles de structure de l'histoire.
// Renvoie { errors, estimate } ; les erreurs sont en français, adressées à l'auteur.
import { voiceSettings } from "./voiceconfig.mjs";

// voix ElevenLabs validées, par personnage (les personnages sans voix ne parlent pas)
export const VOICE_OF = {
  heros: "3Tp5mYhT9wrfnry9pzvV", // Hugo (aussi le narrateur)
  ami: "mvhJVdVoTWVUtL4keT7W", // Simon
  guichetier: "R89ZQJowZAEgiPNyC3dQ", // Jeunot
  agent: "R89ZQJowZAEgiPNyC3dQ",
  patron: "TTtB1x9U8PF0Vgf20IAP", // Adrien
  riche: "TTtB1x9U8PF0Vgf20IAP",
};
export const NARRATOR = "3Tp5mYhT9wrfnry9pzvV";
export const FORBIDDEN = { decors: ["voiture"], poses: ["conduire"] };
// débit mesuré sur l'histoire loto (17,4 caractères/s à la vitesse 1,05), proportionnel à la vitesse du profil
const cps = (profile) => (17.4 * (voiceSettings(profile).speed ?? 1)) / 1.05;
// cible 45-60 s réelles par partie ; l'estimation est ~3 % au-dessus du réel (mesuré sur loto)
export const PART_MIN = 46;
export const PART_MAX = 59;
export const END_TEXT = "Partie 2 sur mon compte →";
// effets sonores de l'accroche (public/sfx/, générés une fois par scripts/sfx.mjs)
export const HOOK_SFX = { whoosh: { src: "sfx/whoosh.mp3", volume: 0.35 }, impact: { src: "sfx/impact.mp3", volume: 0.45 } };

/** voix simulée : mots découpés sur les espaces (comme scripts/voice.mjs), temps proportionnels aux caractères */
const fakeVoice = (text, profile) => {
  const c = cps(profile);
  const words = [];
  let pos = 0;
  for (const m of text.matchAll(/\S+/g)) {
    words.push({ w: m[0], t0: m.index / c, t1: (m.index + m[0].length) / c });
    pos = m.index + m[0].length;
  }
  return { text, duration: pos / c + 0.15, words, chars: [] };
};

/** champs mécaniques d'une scène, déterministes : jamais laissés à l'auteur */
const normalizeScene = (sc, slug) => {
  const pref = (id) => (id.startsWith(`${slug}_`) ? id : `${slug}_${id}`);
  sc.duration = "auto";
  if (sc.tail === undefined) sc.tail = 0.4;
  const outfitOf = (who) => (who === undefined || who === "main" ? "heros" : (sc.others ?? []).find((o) => o.id === who)?.outfit);
  (sc.voices ?? []).forEach((v, k) => {
    v.id = pref(v.id);
    if (v.after) v.after = pref(v.after);
    if (v.at === undefined) v.at = 0.15;
    const voice = v.who === "narrateur" ? NARRATOR : VOICE_OF[outfitOf(v.who)];
    if (voice) v.voice = voice;
    else delete v.voice;
    if (sc.hook && k === 0) v.profile = "hook";
    else delete v.profile;
  });
  const fix = (x) => {
    if (x && typeof x.at === "object" && x.at.voice) x.at.voice = pref(x.at.voice);
  };
  [...(sc.actions ?? []), ...(sc.camera ?? []), ...(sc.effects ?? []), ...(sc.sfx ?? [])].forEach(fix);
  // accroche : whoosh à la première image, impact sur le mot choc (le premier « punch »)
  if (sc.hook) {
    const punch = (sc.effects ?? []).find((e) => e.type === "punch");
    sc.sfx = [{ at: 0, ...HOOK_SFX.whoosh }, ...(punch ? [{ at: punch.at, ...HOOK_SFX.impact }] : [])];
  }
};

/** story = { partie1: {scenes}, partie2: {scenes}, hooks?: { B: scene, C: scene } } */
export const normalize = (story, slug) => {
  for (const part of ["partie1", "partie2"]) for (const sc of story[part]?.scenes ?? []) normalizeScene(sc, slug);
  for (const sc of Object.values(story.hooks ?? {})) {
    sc.hook = true;
    normalizeScene(sc, slug);
  }
  return story;
};

/** l'accroche : phrase choc dès 0,15 s, sous-titrée comme le reste, mouvement de caméra dès la 1re image, zoom sec sur le mot choc */
const checkHook = (sc, where, lines, voices, lib, errors) => {
  const first = lines[0];
  if (!first || first.at > 0.2) errors.push(`${where} : accroche : la première réplique doit démarrer à 0,15 s au plus tard.`);
  const dur = first ? voices[first.id]?.duration ?? 0 : 0;
  if (first && dur > 5.5) errors.push(`${where} : accroche : la phrase choc dure ~${dur.toFixed(1)} s ; viser 3 à 5 s (une seule phrase, directe).`);
  const T = (ref) => {
    try {
      return lib.resolveTime(ref, { ...sc, voices: lines }, voices);
    } catch {
      return null;
    }
  };
  const cams = (sc.camera ?? []).map((c) => ({ ...c, t: T(c.at) })).filter((c) => c.t !== null).sort((a, b) => a.t - b.t);
  const second = cams[1];
  const moving = second && second.ease !== "cut" && second.t <= 2.5 && (second.framing !== cams[0].framing || (second.offsetX ?? 0) !== (cams[0].offsetX ?? 0));
  if (!moving) errors.push(`${where} : accroche : la caméra doit bouger dès la première image (2e plan en "smooth" ou "fast", cadrage différent, avant 2,5 s).`);
  const punch = (sc.effects ?? []).find((e) => e.type === "punch");
  if (!punch || (T(punch.at) ?? 99) > (first?.at ?? 0) + dur) errors.push(`${where} : accroche : un effet "punch" sur le mot choc de la phrase d'accroche (l'impact sonore s'y cale).`);
};

/** vérifie une scène dans le moteur (voix simulées) ; renvoie sa durée estimée */
const checkScene = (sc, where, lib, errors, voiceIds) => {
  if (FORBIDDEN.decors.includes(sc.decor)) errors.push(`${where} : le décor « ${sc.decor} » est mis de côté, ne pas l'utiliser.`);
  const poses = [sc.character?.pose, ...(sc.others ?? []).map((o) => o.pose), ...(sc.actions ?? []).map((a) => a.pose)];
  if (poses.some((p) => FORBIDDEN.poses.includes(p))) errors.push(`${where} : la pose « conduire » n'est pas utilisable (pas de voiture).`);
  if (!sc.voices?.length) errors.push(`${where} : au moins une réplique (voices).`);
  const voices = {};
  const lines = (sc.voices ?? []).map((v) => ({ ...v }));
  for (const v of lines) {
    if (voiceIds.has(v.id)) errors.push(`${where} : id de réplique « ${v.id} » en double dans l'histoire.`);
    voiceIds.add(v.id);
    if (typeof v.text !== "string" || !v.text.trim()) {
      errors.push(`${where} : réplique « ${v.id} » sans texte.`);
      continue;
    }
    if (v.who !== "narrateur" && !v.voice) {
      const o = (sc.others ?? []).find((x) => x.id === v.who);
      errors.push(`${where} : « ${v.who} »${o ? ` (${o.outfit})` : ""} n'a pas de voix. Personnages qui peuvent parler : narrateur, main (le héros), et les others dont l'outfit est ${Object.keys(VOICE_OF).filter((c) => c !== "heros").join(", ")}.`);
    }
    voices[v.id] = fakeVoice(v.text, v.profile ?? "normal");
  }
  for (const v of lines)
    if (v.after) {
      const prev = lines.find((p) => p.id === v.after);
      if (!prev) errors.push(`${where} : after « ${v.after} » ne correspond à aucune réplique de la scène.`);
      else v.at = prev.at + voices[prev.id].duration + (v.gap ?? 0.3);
    }
  const duration = Math.max(1, ...lines.map((v) => v.at + (voices[v.id]?.duration ?? 0))) + (sc.tail ?? 0.4);
  try {
    const r = lib.validateScenario({ ...sc, voices: lines, duration }, voices);
    r.errors.forEach((e) => errors.push(`${where} : ${e}`));
    r.warnings.filter((w) => !w.includes("regénérer")).forEach((w) => errors.push(`${where} : ${w}`));
  } catch (e) {
    errors.push(`${where} : scénario illisible par le moteur (${e.message}).`);
  }
  if (sc.hook) checkHook(sc, where, lines, voices, lib, errors);
  // rythme : un nouveau plan (coupe ou mouvement) au moins toutes les 3 s
  const ts = (sc.camera ?? []).map((c) => { try { return lib.resolveTime(c.at, { ...sc, voices: lines }, voices); } catch { return null; } }).filter((t) => t !== null).sort((a, b) => a - b);
  [...ts, duration].forEach((t, i) => {
    if (i > 0 && t - ts[i - 1] > 3) errors.push(`${where} : rythme : ${(t - ts[i - 1]).toFixed(1)} s sans nouveau plan à partir de ${ts[i - 1].toFixed(1)} s (max 3 s).`);
  });
  return duration;
};

export const checkStory = (story, lib) => {
  const errors = [];
  const est = {};
  const seen = new Set();
  const voiceIds = new Set();
  const range = (label, t) => {
    if (t < PART_MIN || t > PART_MAX)
      errors.push(`${label} : durée estimée ${t.toFixed(1)} s ; viser ${PART_MIN}-${PART_MAX} s (le texte parlé fait la durée : ~18 caractères par seconde). ${t < PART_MIN ? "Ajouter des répliques." : "Couper des passages lents."}`);
  };
  for (const part of ["partie1", "partie2"]) {
    const scenes = story[part]?.scenes;
    if (!Array.isArray(scenes) || !scenes.length) {
      errors.push(`${part} : « scenes » doit être une liste non vide.`);
      continue;
    }
    let total = 0;
    let firstDur = 0;
    scenes.forEach((sc, k) => {
      const where = `${part} / scène ${sc.id ?? k}`;
      if (seen.has(sc.id)) errors.push(`${where} : id de scène en double.`);
      seen.add(sc.id);
      const duration = checkScene(sc, where, lib, errors, voiceIds);
      if (k === 0) firstDur = duration;
      total += duration;
      if (part === "partie1" && k === 0 && !sc.hook) errors.push(`${where} : la partie 1 s'ouvre sur une scène d'accroche ("hook": true).`);
      if ((part === "partie2" || k > 0) && sc.hook) errors.push(`${where} : "hook" seulement sur la première scène de la partie 1.`);
      if (part === "partie1" && k === scenes.length - 1 && sc.endText !== END_TEXT) errors.push(`${where} : dernière scène de la partie 1 : endText doit valoir « ${END_TEXT} » (cliffhanger).`);
      if (part === "partie1" && k < scenes.length - 1 && sc.endText) errors.push(`${where} : endText seulement sur la dernière scène de la partie 1.`);
      if (part === "partie2" && k === 0 && duration > 6) errors.push(`${where} : le rappel de la partie 1 doit tenir en 5 s environ (estimé ${duration.toFixed(1)} s) : une seule réplique courte.`);
      if (part === "partie2" && k === scenes.length - 1 && !(sc.voices ?? []).some((v) => v.text?.includes("?")))
        errors.push(`${where} : la partie 2 doit finir par une question au public (« Toi, tu aurais fait quoi ? »).`);
    });
    est[part] = total;
    range(part, total);
    // variantes d'accroche : même partie 1, seule la première scène change
    if (part === "partie1")
      for (const [key, sc] of Object.entries(story.hooks ?? {})) {
        const where = `partie1 / accroche ${key} (${sc.id})`;
        if (seen.has(sc.id)) errors.push(`${where} : id de scène en double.`);
        seen.add(sc.id);
        const d = checkScene(sc, where, lib, errors, voiceIds);
        est[`partie1_hook${key}`] = total - firstDur + d;
        range(`partie1 avec l'accroche ${key}`, est[`partie1_hook${key}`]);
      }
  }
  return { errors, estimate: est };
};
