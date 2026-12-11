// Vérification d'une histoire AVANT la voix et le rendu (aucun crédit dépensé) :
// - complète les champs mécaniques (voix ElevenLabs selon le personnage, ids préfixés, durée auto) ;
// - simule les voix (débit mesuré sur l'histoire loto : 17,4 caractères/s) pour résoudre les mots et les durées ;
// - passe chaque scène dans le validateur du moteur, puis vérifie les règles de structure de l'histoire.
// Renvoie { story, errors, estimate } ; les erreurs sont en français, adressées à l'auteur (le LLM).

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
const CPS = 17.4;
export const PART_MIN = 65; // estimation ~3 % au-dessus du réel (mesuré sur loto) : 65 estimées ≈ 63 réelles > 61
export const PART_MAX = 85;

/** voix simulée : mots découpés sur les espaces (comme scripts/voice.mjs), temps proportionnels aux caractères */
const fakeVoice = (text) => {
  const words = [];
  let pos = 0;
  for (const m of text.matchAll(/\S+/g)) {
    const t0 = m.index / CPS;
    words.push({ w: m[0], t0, t1: (m.index + m[0].length) / CPS });
    pos = m.index + m[0].length;
  }
  return { text, duration: pos / CPS + 0.15, words, chars: [] };
};

/** champs mécaniques, déterministes : jamais laissés au LLM */
export const normalize = (story, slug) => {
  const pref = (id) => (id.startsWith(`${slug}_`) ? id : `${slug}_${id}`);
  for (const part of ["partie1", "partie2"])
    for (const sc of story[part]?.scenes ?? []) {
      sc.duration = "auto";
      if (sc.tail === undefined) sc.tail = 0.8;
      const outfitOf = (who) => (who === undefined || who === "main" ? "heros" : (sc.others ?? []).find((o) => o.id === who)?.outfit);
      for (const v of sc.voices ?? []) {
        v.id = pref(v.id);
        if (v.after) v.after = pref(v.after);
        if (v.at === undefined) v.at = 0.15;
        const voice = v.who === "narrateur" ? NARRATOR : VOICE_OF[outfitOf(v.who)];
        if (voice) v.voice = voice;
        else delete v.voice;
      }
      const fix = (x) => {
        if (x && typeof x.at === "object" && x.at.voice) x.at.voice = pref(x.at.voice);
      };
      [...(sc.actions ?? []), ...(sc.camera ?? []), ...(sc.effects ?? [])].forEach(fix);
    }
  return story;
};

export const checkStory = (story, lib) => {
  const errors = [];
  const est = {};
  const seen = new Set();
  const voiceIds = new Set();
  for (const part of ["partie1", "partie2"]) {
    const scenes = story[part]?.scenes;
    if (!Array.isArray(scenes) || !scenes.length) {
      errors.push(`${part} : « scenes » doit être une liste non vide.`);
      continue;
    }
    let total = 0;
    scenes.forEach((sc, k) => {
      const where = `${part} / scène ${sc.id ?? k}`;
      if (seen.has(sc.id)) errors.push(`${where} : id de scène en double.`);
      seen.add(sc.id);
      if (FORBIDDEN.decors.includes(sc.decor)) errors.push(`${where} : le décor « ${sc.decor} » est mis de côté, ne pas l'utiliser.`);
      const poses = [sc.character?.pose, ...(sc.others ?? []).map((o) => o.pose), ...(sc.actions ?? []).map((a) => a.pose)];
      if (poses.some((p) => FORBIDDEN.poses.includes(p))) errors.push(`${where} : la pose « conduire » n'est pas utilisable (pas de voiture).`);
      if (!sc.voices?.length) errors.push(`${where} : au moins une réplique (voices).`);
      // voix simulées, enchaînement « after », durée auto : même calcul que le moteur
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
        voices[v.id] = fakeVoice(v.text);
      }
      for (const v of lines)
        if (v.after) {
          const prev = lines.find((p) => p.id === v.after);
          if (!prev) errors.push(`${where} : after « ${v.after} » ne correspond à aucune réplique de la scène.`);
          else v.at = prev.at + voices[prev.id].duration + (v.gap ?? 0.3);
        }
      const duration = Math.max(1, ...lines.map((v) => v.at + (voices[v.id]?.duration ?? 0))) + (sc.tail ?? 0.7);
      total += duration;
      try {
        const r = lib.validateScenario({ ...sc, voices: lines, duration }, voices);
        r.errors.forEach((e) => errors.push(`${where} : ${e}`));
        r.warnings.filter((w) => !w.includes("regénérer")).forEach((w) => errors.push(`${where} : ${w}`));
      } catch (e) {
        errors.push(`${where} : scénario illisible par le moteur (${e.message}).`);
      }
      if (part === "partie1" && k === 0) {
        const first = sc.voices?.[0];
        if (!/^et si demain/i.test(first?.text ?? "") || (first?.at ?? 0) > 0.3) errors.push(`${where} : la partie 1 doit s'ouvrir sur « Et si demain… » dès la première réplique (at ≤ 0,3 s).`);
      }
      if (part === "partie1" && k === scenes.length - 1 && sc.endText !== "Partie 2 →") errors.push(`${where} : dernière scène de la partie 1 : endText doit valoir « Partie 2 → » (cliffhanger).`);
      if (part === "partie1" && k < scenes.length - 1 && sc.endText) errors.push(`${where} : endText seulement sur la dernière scène de la partie 1.`);
      if (part === "partie2" && k === 0 && duration > 6.5) errors.push(`${where} : le rappel de la partie 1 doit tenir en 5 s environ (estimé ${duration.toFixed(1)} s) : une seule réplique courte.`);
      if (part === "partie2" && k === scenes.length - 1 && !(sc.voices ?? []).some((v) => v.text?.includes("?")))
        errors.push(`${where} : la partie 2 doit finir par une question au public (« Toi, tu aurais fait quoi ? »).`);
    });
    est[part] = total;
    if (total < PART_MIN || total > PART_MAX)
      errors.push(`${part} : durée estimée ${total.toFixed(1)} s ; viser ${PART_MIN}-${PART_MAX} s (le texte parlé fait la durée : ~17 caractères par seconde). ${total < PART_MIN ? "Ajouter des répliques ou une scène." : "Raccourcir des répliques ou retirer une scène."}`);
  }
  return { errors, estimate: est };
};
