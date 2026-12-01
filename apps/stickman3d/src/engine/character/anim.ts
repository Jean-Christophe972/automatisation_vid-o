// Outils d'animation : mélange de poses, synchro labiale à partir des temps de la voix, clignements.
import { ArmSpec, Expression, LegSpec, Pose, V } from "./rig";

const n = (a: number, b: number, t: number) => a + (b - a) * t;
const v = (a: V, b: V, t: number): V => [n(a[0], b[0], t), n(a[1], b[1], t)];
const len = (p: V) => Math.hypot(p[0], p[1]);

/**
 * Le sens de pliure ne s'interpole pas : on garde celui du membre le plus plié
 * (celui du membre tendu ne se voit pas), ce qui évite que le coude « saute ».
 */
const pickBend = <T extends { target: V; bend: 1 | -1 }>(a: T, b: T, full: number) =>
  len(a.target) / full < len(b.target) / full ? a.bend : b.bend;

const lerpArm = (a: ArmSpec, b: ArmSpec, t: number): ArmSpec => ({
  target: v(a.target, b.target, t),
  bend: pickBend(a, b, 43),
  scale: n(a.scale ?? 1, b.scale ?? 1, t),
  hand: t < 0.5 ? a.hand : b.hand,
  handAngle: a.handAngle !== undefined && b.handAngle !== undefined ? n(a.handAngle, b.handAngle, t) : t < 0.5 ? a.handAngle : b.handAngle,
  handScale: n(a.handScale ?? 1, b.handScale ?? 1, t),
  thumb: t < 0.5 ? a.thumb : b.thumb,
  front: t < 0.5 ? a.front : b.front,
});

const lerpLeg = (a: LegSpec, b: LegSpec, t: number, pa: V, pb: V): LegSpec => {
  // les pieds se repèrent par rapport au bassin : distance hanche→cheville pour choisir la pliure
  const da = len([a.target[0] - pa[0], a.target[1] - pa[1]]);
  const db = len([b.target[0] - pb[0], b.target[1] - pb[1]]);
  return { target: v(a.target, b.target, t), bend: da < db ? a.bend : b.bend, foot: n(a.foot ?? 0, b.foot ?? 0, t), scale: n(a.scale ?? 1, b.scale ?? 1, t) };
};

export const lerpPose = (a: Pose, b: Pose, t: number): Pose => {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    turn: n(a.turn, b.turn, t),
    pelvis: v(a.pelvis, b.pelvis, t),
    torso: n(a.torso, b.torso, t),
    head: n(a.head, b.head, t),
    headLift: n(a.headLift ?? 0, b.headLift ?? 0, t),
    armA: lerpArm(a.armA, b.armA, t),
    armB: lerpArm(a.armB, b.armB, t),
    legA: lerpLeg(a.legA, b.legA, t, a.pelvis, b.pelvis),
    legB: lerpLeg(a.legB, b.legB, t, a.pelvis, b.pelvis),
    squash: n(a.squash ?? 0, b.squash ?? 0, t),
    hipTilt: n(a.hipTilt ?? 0, b.hipTilt ?? 0, t),
    shoulderTilt: n(a.shoulderTilt ?? 0, b.shoulderTilt ?? 0, t),
    tuckB: t < 0.5 ? a.tuckB : b.tuckB,
  };
};

// ---------- voix ----------

export interface VoiceChar {
  c: string;
  t0: number;
  t1: number;
}
export interface VoiceWord {
  w: string;
  t0: number;
  t1: number;
}
export interface VoiceData {
  text: string;
  duration: number;
  words: VoiceWord[];
  chars: VoiceChar[];
}

/** colle la ponctuation isolée (« ? », « ! » avec espace insécable à la française) au mot précédent */
export const cleanWords = (words: VoiceWord[]): VoiceWord[] => {
  const out: VoiceWord[] = [];
  for (const w of words) {
    if (/^[?!:;…»«.,]+$/.test(w.w) && out.length) {
      out[out.length - 1] = { ...out[out.length - 1], w: `${out[out.length - 1].w} ${w.w}`.replace(" ", " "), t1: w.t1 };
    } else out.push(w);
  }
  return out;
};

interface Viseme {
  open: number;
  round: number;
  wide: number;
}

/** forme de bouche par lettre (français simplifié) */
const visemeOf = (c: string, next: string): Viseme => {
  const l = c.toLowerCase();
  if ("aàâ".includes(l)) return { open: 0.85, round: 0, wide: 0.6 };
  if (l === "o" && next === "u") return { open: 0.45, round: 1, wide: 0 };
  if ("oôœ".includes(l)) return { open: 0.6, round: 1, wide: 0 };
  if ("uùû".includes(l)) return { open: 0.3, round: 1, wide: 0 };
  if ("éèêë".includes(l)) return { open: 0.55, round: 0, wide: 1 };
  if (l === "e") return { open: 0.38, round: 0.3, wide: 0.3 };
  if ("iîïy".includes(l)) return { open: 0.3, round: 0, wide: 1 };
  if ("mbp".includes(l)) return { open: 0, round: 0, wide: 0.2 };
  if ("fv".includes(l)) return { open: 0.12, round: 0, wide: 0.4 };
  if (/[a-zç']/i.test(l)) return { open: 0.25, round: 0, wide: 0.4 };
  return { open: 0, round: 0, wide: 0 };
};

/** bouche à l'instant t (secondes depuis le début de la réplique), lissée pour éviter le claquement */
export const mouthAt = (data: VoiceData, t: number): Viseme => {
  const sample = (tt: number): Viseme => {
    const i = data.chars.findIndex((ch) => tt >= ch.t0 && tt < ch.t1);
    if (i < 0) return { open: 0, round: 0, wide: 0 };
    return visemeOf(data.chars[i].c, data.chars[i + 1]?.c ?? "");
  };
  const ks: Array<[number, number]> = [[-0.05, 0.2], [-0.02, 0.3], [0.01, 0.3], [0.04, 0.2]];
  const acc = { open: 0, round: 0, wide: 0 };
  for (const [dt, w] of ks) {
    const s = sample(t + dt);
    acc.open += s.open * w;
    acc.round += s.round * w;
    acc.wide += s.wide * w;
  }
  return acc;
};

/** applique la bouche parlée par-dessus une expression (garde les yeux et sourcils) */
export const speak = (e: Expression, m: Viseme): Expression => {
  if (m.open < 0.02 && m.round < 0.02) return e;
  return {
    ...e,
    open: Math.max(e.open, m.open * 0.95),
    round: m.round > 0.5 && m.open > 0.1 ? 1 : 0,
    width: m.round > 0.5 ? 4 + m.open * 1.5 : e.width * (0.75 + 0.35 * m.wide),
    smile: e.smile * (1 - m.open * 0.5),
    teeth: m.open > 0.3 && m.round < 0.5 ? "top" : "none",
    tongue: m.open > 0.45,
  };
};

/** clignement : renvoie un facteur d'ouverture des paupières (1 = ouvert) */
export const blinkAt = (t: number, times: number[]): number => {
  for (const b of times) {
    const d = (t - b) / 0.075;
    if (d > -1 && d < 2) return d < 0 ? 1 + d : d < 1 ? 0.02 : 0.02 + (d - 1) * 0.98;
  }
  return 1;
};
