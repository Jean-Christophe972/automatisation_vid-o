// Squelette du personnage : cinématique directe (chaque articulation suit sa parente).
// Repère local : la hanche est en (0, 0), y vers le bas, le personnage regarde vers la droite (+x).
// Conventions d'angles (degrés) :
// - torso : inclinaison du buste, positif = penché vers l'avant ;
// - head : inclinaison de la tête par rapport au buste, positif = vers l'avant ;
// - armB/armF (bras arrière/avant) : 0 = le long du buste, 90 = tendu devant, 180 = levé ;
// - foreB/foreF : pli du coude, positif = l'avant-bras remonte vers l'avant ;
// - legB/legF : 0 = jambe verticale, positif = cuisse vers l'avant ;
// - shinB/shinF : pli du genou, négatif = le tibia part vers l'arrière.

export const JOINTS = [
  "torso",
  "head",
  "armB",
  "foreB",
  "armF",
  "foreF",
  "legB",
  "shinB",
  "legF",
  "shinF",
] as const;

export type Joint = (typeof JOINTS)[number];
export type Pose = Record<Joint, number>;

export type Proportions = {
  torso: number;
  shoulderDrop: number;
  neck: number;
  headR: number;
  upperArm: number;
  foreArm: number;
  thigh: number;
  shin: number;
  foot: number;
  limbW: number;
};

// Mascotte du compte (style C validé le 26/11) : grosse tête ronde, membres fins.
export const MASCOT: Proportions = {
  torso: 128,
  shoulderDrop: 20,
  neck: 6,
  headR: 92,
  upperArm: 78,
  foreArm: 72,
  thigh: 86,
  shin: 86,
  foot: 34,
  limbW: 17,
};

export type Pt = { x: number; y: number };

export type Skeleton = {
  hip: Pt;
  neck: Pt;
  shoulder: Pt;
  head: Pt;
  headAngle: number;
  torsoAngle: number;
  elbowB: Pt;
  handB: Pt;
  elbowF: Pt;
  handF: Pt;
  kneeB: Pt;
  ankleB: Pt;
  toeB: Pt;
  kneeF: Pt;
  ankleF: Pt;
  toeF: Pt;
};

const rad = (d: number) => (d * Math.PI) / 180;
// Direction d'un segment « qui pend » tourné de g degrés vers l'avant.
const hang = (g: number): Pt => ({ x: Math.sin(rad(g)), y: Math.cos(rad(g)) });
const along = (a: Pt, d: Pt, l: number): Pt => ({ x: a.x + d.x * l, y: a.y + d.y * l });

export const solve = (p: Pose, pr: Proportions = MASCOT): Skeleton => {
  const hip = { x: 0, y: 0 };
  const T = p.torso;
  const up = { x: Math.sin(rad(T)), y: -Math.cos(rad(T)) };
  const neck = along(hip, up, pr.torso);
  const shoulder = along(hip, up, pr.torso - pr.shoulderDrop);
  const headAngle = T + p.head;
  const headUp = { x: Math.sin(rad(headAngle)), y: -Math.cos(rad(headAngle)) };
  const head = along(neck, headUp, pr.neck + pr.headR * 0.9);

  // Les bras sont attachés au buste : quand il penche en avant, un bras « le long du corps » part en arrière.
  const gB = p.armB - T;
  const gF = p.armF - T;
  const elbowB = along(shoulder, hang(gB), pr.upperArm);
  const handB = along(elbowB, hang(gB + p.foreB), pr.foreArm);
  const elbowF = along(shoulder, hang(gF), pr.upperArm);
  const handF = along(elbowF, hang(gF + p.foreF), pr.foreArm);

  const leg = (thighG: number, shinRel: number) => {
    const knee = along(hip, hang(thighG), pr.thigh);
    const g = thighG + shinRel;
    const ankle = along(knee, hang(g), pr.shin);
    const toe = along(ankle, { x: Math.cos(rad(g)), y: -Math.sin(rad(g)) }, pr.foot);
    return { knee, ankle, toe };
  };
  const lb = leg(p.legB, p.shinB);
  const lf = leg(p.legF, p.shinF);

  return {
    hip,
    neck,
    shoulder,
    head,
    headAngle,
    torsoAngle: T,
    elbowB,
    handB,
    elbowF,
    handF,
    kneeB: lb.knee,
    ankleB: lb.ankle,
    toeB: lb.toe,
    kneeF: lf.knee,
    ankleF: lf.ankle,
    toeF: lf.toe,
  };
};

// Point le plus bas des pieds, pour poser le personnage au sol quelle que soit la pose.
export const lowestFoot = (s: Skeleton): number =>
  Math.max(s.ankleB.y, s.ankleF.y, s.toeB.y, s.toeF.y);

export type Placement = { x: number; groundY: number; lift: number; scale: number; facing: 1 | -1 };

// Position monde d'un point du squelette, une fois le personnage posé au sol.
export const toWorld = (s: Skeleton, pl: Placement, pr: Proportions = MASCOT) => {
  const hipY = pl.groundY - (lowestFoot(s) + pr.limbW / 2) * pl.scale - pl.lift;
  return (p: Pt): Pt => ({ x: pl.x + p.x * pl.scale * pl.facing, y: hipY + p.y * pl.scale });
};
