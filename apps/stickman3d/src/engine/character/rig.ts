// Rig 2D articulé du personnage universel. Unités : centimètres, repère local du personnage
// (origine au sol entre les pieds, y vers le haut). Le dessin convertit ensuite en pixels.

export type V = [number, number];

export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: V, k: number): V => [a[0] * k, a[1] * k];
export const len = (a: V) => Math.hypot(a[0], a[1]);
export const lerpV = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** rotation antihoraire (y vers le haut), angle en radians */
export const rot = (v: V, a: number): V => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const DEG = Math.PI / 180;

/** Proportions (cm). Grosse tête : ~37 % de la hauteur totale. */
export const BODY = {
  headRx: 31,
  headRy: 29.5,
  torso: 39,
  shoulderHalf: 15.5,
  hipHalf: 7,
  upperArm: 22,
  foreArm: 21,
  thigh: 28,
  shin: 27,
  ankle: 6,
  sleeve: [9.6, 8.2] as [number, number],
  leg: [10.6, 9] as [number, number],
};

export type HandShape = "relaxed" | "open" | "fist" | "point" | "pointViewer" | "hidden" | "thumbUp" | "phone" | "bills"
  // objets tenus (bibliothèque étape 2)
  | "card" | "ticket" | "keys" | "glass" | "coffee" | "suitcase" | "bag";

export interface ArmSpec {
  /** position du poignet, relative à l'épaule, dans le repère du torse (cm) */
  target: V;
  /** +1 : coude tourné vers la droite de l'écran (sens antihoraire depuis l'axe épaule→poignet) */
  bend: 1 | -1;
  /** raccourci (bras qui vient vers la caméra) */
  scale?: number;
  hand?: HandShape;
  /** angle absolu de la main en degrés (0 = vers la droite) ; sinon dans le prolongement de l'avant-bras */
  handAngle?: number;
  handScale?: number;
  /** côté du pouce (+1 / -1) dans le repère de la main */
  thumb?: 1 | -1;
  /** forcer devant / derrière le torse */
  front?: boolean;
  /** bras dessiné par-dessus la tête (mains sur le visage, téléphone à l'oreille) */
  overHead?: boolean;
}

export interface LegSpec {
  /** position de la cheville (cm, repère du personnage) */
  target: V;
  bend: 1 | -1;
  /** inclinaison du pied en degrés (positif : pointe relevée) */
  foot?: number;
  /** raccourci de la cuisse (assis face caméra : cuisse vers nous) */
  scale?: number;
}

export interface Pose {
  /** -1 profil gauche … 0 face … +1 profil droit */
  turn: number;
  pelvis: V;
  /** inclinaison du torse en degrés (positif : le haut part vers la droite) */
  torso: number;
  /** inclinaison de la tête en degrés, relative au torse */
  head: number;
  headLift?: number;
  armA: ArmSpec;
  armB: ArmSpec;
  legA: LegSpec;
  legB: LegSpec;
  /** écrasement / étirement global (0 = neutre ; +0,1 = étiré) */
  squash?: number;
  /** déhanché : bascule de la ligne des hanches (degrés, positif : hanche droite de l'écran plus haute) */
  hipTilt?: number;
  /** bascule de la ligne des épaules (degrés), en général opposée aux hanches */
  shoulderTilt?: number;
  /** redessiner le haut du bras A par-dessus le bras B (bras croisés : main B cachée dessous) */
  tuckB?: boolean;
  /** épaules remontées (cm) : haussement d'épaules, peur */
  shrug?: number;
}

export type EyeMode = "open" | "happy" | "closed" | "heart";

export interface Expression {
  eyeMode: EyeMode;
  /** ouverture des paupières (0 fermé … 1 grand ouvert, >1 écarquillé) */
  eyeOpen: number;
  eyeScale: number;
  pupil: number;
  look: V;
  /** paupière supérieure inclinée (degrés, positif : coin intérieur abaissé = colère) */
  lid: number;
  /** paupière inférieure remontée (0…1) */
  lowerLid: number;
  browY: number;
  /** positif : coin intérieur relevé (surprise, tristesse) ; négatif : froncé (colère) */
  browTilt: number;
  browArch: number;
  smile: number;
  open: number;
  /** demi-largeur de la bouche (cm) */
  width: number;
  round: number;
  teeth: "none" | "top" | "both";
  tongue: boolean;
  blush: number;
  mark: "none" | "anger" | "surprise" | "heart" | "zzz";
  /** coin droit de la bouche relevé (+) ou gauche (-) : sourire en coin, dégoût */
  smirk?: number;
  /** un sourcil levé (scepticisme) */
  browAsym?: number;
  /** bouche tremblante (peur, gêne) */
  wavy?: number;
  /** larmes (0…1) : coulées si yeux ouverts, gouttes qui jaillissent si yeux plissés de joie */
  tears?: number;
  /** goutte de sueur (gêne, peur) */
  sweat?: number;
  /** cernes (fatigue) */
  bags?: number;
  /** mâchoire qui tombe (choc extrême) */
  jaw?: number;
  /** traits bleus sur le front (effroi) */
  gloom?: number;
}

export interface Solved {
  pose: Pose;
  turn: number;
  cosT: number;
  sinT: number;
  facing: 1 | -1;
  pelvis: V;
  up: V;
  right: V;
  neck: V;
  /** largeur apparente des épaules (rotation) */
  wf: number;
  head: { c: V; up: V; right: V; angle: number };
  arms: { A: Limb; B: Limb };
  legs: { A: Limb; B: Limb };
}

export interface Limb {
  root: V;
  mid: V;
  end: V;
  bendAngle: number;
  /** le membre est-il du côté proche de la caméra */
  near: boolean;
}

/** IK à deux segments : renvoie le coude/genou et l'extrémité atteignable. */
export const ik2 = (root: V, target: V, l1: number, l2: number, bend: number): { mid: V; end: V; angle: number } => {
  const d = sub(target, root);
  const L = len(d);
  const Lc = clamp(L, Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.999);
  const dir: V = L > 1e-6 ? mul(d, 1 / L) : [0, -1];
  const end = add(root, mul(dir, Lc));
  const a = Math.acos(clamp((l1 * l1 + Lc * Lc - l2 * l2) / (2 * l1 * Lc), -1, 1)) * bend;
  const mid = add(root, mul(rot(dir, a), l1));
  // angle de pliure (0 = droit)
  const v1 = sub(mid, root);
  const v2 = sub(end, mid);
  const bendAngle = Math.acos(clamp((v1[0] * v2[0] + v1[1] * v2[1]) / (len(v1) * len(v2) || 1), -1, 1));
  return { mid, end, angle: bendAngle };
};

/** shape.width : carrure (1 = héros) */
export const solve = (pose: Pose, shape: { width?: number } = {}): Solved => {
  const bw = shape.width ?? 1;
  const turn = clamp(pose.turn, -1, 1);
  const cosT = Math.cos((turn * Math.PI) / 2);
  const sinT = Math.sin((turn * Math.PI) / 2);
  const facing: 1 | -1 = turn >= 0 ? 1 : -1;
  const th = pose.torso * DEG;
  const up: V = [Math.sin(th), Math.cos(th)];
  const right: V = [Math.cos(th), -Math.sin(th)];
  const P = pose.pelvis;
  const neck = add(P, mul(up, BODY.torso));
  const wf = 0.42 + 0.58 * cosT;
  const shift = -sinT * 2.5;
  const sTilt = Math.sin((pose.shoulderTilt ?? 0) * DEG);
  const shrug = pose.shrug ?? 0;
  const hTilt = Math.sin((pose.hipTilt ?? 0) * DEG);
  const shoulder = (side: -1 | 1): V => add(add(neck, mul(up, -6 + shrug + side * sTilt * BODY.shoulderHalf * wf)), mul(right, side * (BODY.shoulderHalf * bw - 1.5) * wf + shift));
  const hip = (side: -1 | 1): V => add(P, add(mul(right, side * BODY.hipHalf * bw * (0.5 + 0.5 * cosT) + shift * 0.6), mul(up, side * hTilt * BODY.hipHalf * 1.6)));

  const hth = th + pose.head * DEG;
  const hup: V = [Math.sin(hth), Math.cos(hth)];
  const hright: V = [Math.cos(hth), -Math.sin(hth)];
  const hc = add(neck, mul(hup, BODY.headRy - 1 + (pose.headLift ?? 0)));

  // côté proche de la caméra : B (droite écran en vue de face) quand il regarde vers la droite
  const nearB = turn > 0.15;
  const nearA = turn < -0.15;

  const arm = (side: -1 | 1, spec: ArmSpec, near: boolean): Limb => {
    const root = shoulder(side);
    const target = add(root, add(mul(right, spec.target[0]), mul(up, spec.target[1])));
    const sc = spec.scale ?? 1;
    const r = ik2(root, target, BODY.upperArm * sc, BODY.foreArm * sc, spec.bend);
    return { root, mid: r.mid, end: r.end, bendAngle: r.angle, near };
  };
  const leg = (side: -1 | 1, spec: LegSpec, near: boolean): Limb => {
    const root = hip(side);
    const r = ik2(root, spec.target, BODY.thigh * (spec.scale ?? 1), BODY.shin, spec.bend);
    return { root, mid: r.mid, end: r.end, bendAngle: r.angle, near };
  };

  return {
    pose,
    turn,
    cosT,
    sinT,
    facing,
    pelvis: P,
    up,
    right,
    neck,
    wf,
    head: { c: hc, up: hup, right: hright, angle: hth },
    arms: { A: arm(-1, pose.armA, nearA), B: arm(1, pose.armB, nearB) },
    legs: { A: leg(-1, pose.legA, nearA), B: leg(1, pose.legB, nearB) },
  };
};

// ---------- miroir ----------
const mx = (v: V): V => [-v[0], v[1]];
const mirrorArm = (a: ArmSpec): ArmSpec => ({
  ...a,
  target: mx(a.target),
  bend: (-a.bend) as 1 | -1,
  handAngle: a.handAngle === undefined ? undefined : 180 - a.handAngle,
  thumb: a.thumb === undefined ? undefined : ((-a.thumb) as 1 | -1),
});
const mirrorLeg = (l: LegSpec): LegSpec => ({ ...l, target: mx(l.target), bend: (-l.bend) as 1 | -1 });
/** pose inversée gauche/droite */
export const mirrorPose = (p: Pose): Pose => ({
  ...p,
  turn: -p.turn,
  pelvis: mx(p.pelvis),
  torso: -p.torso,
  head: -p.head,
  hipTilt: -(p.hipTilt ?? 0),
  shoulderTilt: -(p.shoulderTilt ?? 0),
  armA: mirrorArm(p.armB),
  armB: mirrorArm(p.armA),
  legA: mirrorLeg(p.legB),
  legB: mirrorLeg(p.legA),
  tuckB: false,
});

