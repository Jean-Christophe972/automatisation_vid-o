// Vérification stricte d'un scenario.json avant le rendu : messages clairs, en français.
import { VoiceData } from "../engine/character/anim";
import { EXPRESSIONS, OUTFITS, POSES } from "../engine/character/presets";
import { DECORS } from "./decors";
import { HOLD_ITEMS, WEAR } from "../engine/character/wear";
import { CAST } from "../engine/character/cast";
import { resolveTime } from "./plan";
import { Scenario, TimeRef } from "./types";

const FACINGS = ["camera", "left", "right"];
const FRAMINGS = ["wide", "medium", "close", "face"];
const ACTIONS = ["walk", "turn", "pose", "expression", "react", "jab", "blink", "look", "outfit", "hold", "wear"];
const EFFECTS = ["punch", "shake", "flash", "money", "confetti", "sparks", "thought", "speedlines", "symbol"];

export const validateScenario = (sc: Scenario, voices: Record<string, VoiceData>): { errors: string[]; warnings: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const list = (o: object) => Object.keys(o).join(", ");
  const known = (kind: string, name: string | undefined, dict: object, where: string) => {
    if (name !== undefined && !(name in dict)) errors.push(`${where} : ${kind} « ${name} » inconnu(e). Disponibles : ${list(dict)}.`);
  };

  if (!sc.id || !/^[a-z0-9_-]+$/i.test(sc.id)) errors.push("id : obligatoire, lettres/chiffres/tirets uniquement.");
  if (!(sc.decor in DECORS)) errors.push(`decor « ${sc.decor} » inconnu. Disponibles : ${list(DECORS)}.`);
  if (!(sc.duration > 0 && sc.duration <= 180)) errors.push("duration : entre 0 et 180 s.");
  known("tenue", sc.outfit, { ...CAST, ...OUTFITS }, "outfit");
  known("pose", sc.character?.pose, POSES, "character.pose");
  known("expression", sc.character?.expression, EXPRESSIONS, "character.expression");
  if (sc.character?.facing && !FACINGS.includes(sc.character.facing)) errors.push(`character.facing : ${FACINGS.join(" | ")}.`);
  const decor = DECORS[sc.decor];

  const time = (ref: TimeRef, where: string): number | null => {
    try {
      const t = resolveTime(ref, sc, voices);
      if (t < -0.2 || t > sc.duration) errors.push(`${where} : temps ${t.toFixed(2)} s hors de la vidéo (0 à ${sc.duration} s).`);
      return t;
    } catch (e) {
      errors.push(`${where} : ${(e as Error).message}.`);
      return null;
    }
  };

  (sc.voices ?? []).forEach((v, i) => {
    const where = `voices[${i}] (${v.id})`;
    const d = voices[v.id];
    if (!d) return errors.push(`${where} : fichier public/voice/${v.id}.json absent (lancer scripts/voice.mjs).`);
    if (d.text !== v.text) warnings.push(`${where} : le texte du scénario diffère de la voix générée ; regénérer la voix.`);
    if (v.at + d.duration > sc.duration + 0.05) errors.push(`${where} : la réplique finit à ${(v.at + d.duration).toFixed(2)} s, après la fin de la vidéo.`);
  });

  if (decor && sc.time && !decor.modes.includes(sc.time)) errors.push(`time « ${sc.time} » : le décor ${sc.decor} n'existe qu'en ${decor.modes.join(", ")}.`);
  if (decor && sc.character.spot !== undefined && !(sc.character.spot in decor.spots))
    errors.push(`character.spot « ${sc.character.spot} » inconnu. Points du décor : ${list(decor.spots)}.`);
  if (decor && sc.character.spot === undefined && sc.character.x === undefined) errors.push("character : donner x ou spot.");
  if (decor && sc.character.x !== undefined && (sc.character.x < decor.charX[0] || sc.character.x > decor.charX[1]))
    errors.push(`character.x : ${sc.character.x} hors du décor (${decor.charX[0]} à ${decor.charX[1]}).`);

  const ids = ["main", ...(sc.others ?? []).map((o) => o.id)];
  (sc.others ?? []).forEach((o, i) => {
    const where = `others[${i}] (${o.id})`;
    if (!o.id || o.id === "main") errors.push(`${where} : id obligatoire et différent de « main ».`);
    known("personnage", o.outfit, { ...CAST, ...OUTFITS }, where);
    known("pose", o.pose, POSES, where);
    known("expression", o.expression, EXPRESSIONS, where);
    if (decor && o.spot !== undefined && !(o.spot in decor.spots)) errors.push(`${where} : point « ${o.spot} » inconnu. Points du décor : ${list(decor.spots)}.`);
  });
  const who = (w: string | undefined, where: string) => {
    if (w !== undefined && !ids.includes(w)) errors.push(`${where} : who « ${w} » inconnu. Personnages : ${ids.join(", ")}.`);
  };
  (sc.voices ?? []).forEach((v, i) => (v.who === "narrateur" ? null : who(v.who, `voices[${i}]`)));
  (sc.camera ?? []).forEach((c, i) => {
    who(c.who, `camera[${i}]`);
    who(c.with, `camera[${i}].with`);
  });
  (sc.effects ?? []).forEach((e, i) => who(e.who, `effects[${i}]`));
  (sc.actions ?? []).forEach((a, i) => {
    const where = `actions[${i}] (${a.do})`;
    who(a.who, where);
    if (a.do === "hold" && a.item !== null && !(HOLD_ITEMS as readonly string[]).includes(a.item)) errors.push(`${where} : objet « ${a.item} » inconnu. Objets : ${HOLD_ITEMS.join(", ")}.`);
    if (a.do === "hold" && !["left", "right"].includes(a.hand)) errors.push(`${where} : hand = left | right.`);
    if (a.do === "wear" && a.item !== null && !(a.item in WEAR)) errors.push(`${where} : accessoire « ${a.item} » inconnu. Accessoires : ${list(WEAR)}.`);
    if (!ACTIONS.includes(a.do)) return errors.push(`${where} : action inconnue. Disponibles : ${ACTIONS.join(", ")}.`);
    time(a.at, where);
    if (a.do === "pose") known("pose", a.pose, POSES, where);
    if (a.do === "expression") known("expression", a.expression, EXPRESSIONS, where);
    if (a.do === "outfit") known("tenue", a.outfit, { ...CAST, ...OUTFITS }, where);
    if (a.do === "turn" && !FACINGS.includes(a.to)) errors.push(`${where} : to = ${FACINGS.join(" | ")}.`);
    if (a.do === "walk" && decor && typeof a.to === "string" && !(a.to in decor.spots)) errors.push(`${where} : point « ${a.to} » inconnu. Points du décor : ${list(decor.spots)}.`);
    if (a.do === "walk" && decor && typeof a.to === "number" && (a.to < decor.charX[0] || a.to > decor.charX[1])) errors.push(`${where} : to = ${a.to} hors du décor (${decor.charX[0]} à ${decor.charX[1]}).`);
    if (a.do === "react" && !["surprise", "jump", "flinch"].includes(a.kind)) errors.push(`${where} : kind = surprise | jump | flinch.`);
  });

  const cams = (sc.camera ?? []).map((c, i) => ({ c, t: time(c.at, `camera[${i}]`) }));
  if (!cams.length) errors.push("camera : au moins un plan, à 0 s.");
  cams.forEach(({ c }, i) => {
    if (!FRAMINGS.includes(c.framing)) errors.push(`camera[${i}] : framing = ${FRAMINGS.join(" | ")}.`);
  });
  const sorted = cams.filter((x) => x.t !== null).sort((a, b) => a.t! - b.t!);
  if (sorted.length && sorted[0].t! > 0.01) errors.push("camera : le premier plan doit commencer à 0 s.");
  // plan fixe trop long : deux clés successives identiques espacées de plus de 4 s, ou dernière clé trop tôt
  sorted.forEach((x, i) => {
    const next = sorted[i + 1];
    const end = next ? next.t! : sc.duration;
    const moving = next && (next.c.framing !== x.c.framing || (next.c.offsetX ?? 0) !== (x.c.offsetX ?? 0)) && next.c.ease !== "cut";
    if (end - x.t! > 4 && !moving) warnings.push(`camera : plan fixe de ${(end - x.t!).toFixed(1)} s à partir de ${x.t!.toFixed(1)} s (max 4 s).`);
  });
  (sc.effects ?? []).forEach((e, i) => {
    if (!EFFECTS.includes(e.type)) errors.push(`effects[${i}] : type = ${EFFECTS.join(" | ")}.`);
    time(e.at, `effects[${i}]`);
  });
  (sc.sfx ?? []).forEach((s, i) => {
    if (!/^sfx\/[\w-]+\.(mp3|wav|m4a)$/.test(s.src ?? "")) errors.push(`sfx[${i}] : src = un fichier de public/sfx/ (ex. sfx/whoosh.mp3).`);
    time(s.at, `sfx[${i}]`);
  });
  if (sc.hook && !(sc.voices ?? []).length) errors.push("hook : la scène d'accroche doit avoir une réplique.");
  return { errors, warnings };
};
