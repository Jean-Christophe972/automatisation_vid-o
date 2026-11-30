import { Easing } from "remotion";
import { EXPRESSIONS, type Expression, type ExpressionName } from "./expressions";
import { POSES, type PoseName } from "./poses";
import { JOINTS, type Pose } from "./skeleton";

export type PoseKey = { f: number; pose: PoseName | Pose; ease?: (t: number) => number };
export type ExprKey = { f: number; expr: ExpressionName | Expression };

const ease = Easing.inOut(Easing.cubic);
const resolvePose = (p: PoseName | Pose): Pose => (typeof p === "string" ? POSES[p] : p);

// Pose au temps f : interpolation articulation par articulation entre deux clés.
export const poseAt = (keys: PoseKey[], f: number): Pose => {
  if (f <= keys[0].f) return resolvePose(keys[0].pose);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (f <= b.f) {
      const t = (b.ease ?? ease)((f - a.f) / Math.max(1, b.f - a.f));
      const pa = resolvePose(a.pose);
      const pb = resolvePose(b.pose);
      const out = {} as Pose;
      for (const j of JOINTS) out[j] = pa[j] + (pb[j] - pa[j]) * t;
      return out;
    }
  }
  return resolvePose(keys[keys.length - 1].pose);
};

// Pose vivante : respiration et léger retard des avant-bras et des tibias (follow-through).
export const livePose = (keys: PoseKey[], f: number, lag = 3): Pose => {
  const now = poseAt(keys, f);
  const late = poseAt(keys, f - lag);
  const breath = Math.sin(f / 18);
  return {
    ...now,
    torso: now.torso + breath * 1.2,
    head: now.head - breath * 1.5,
    foreB: late.foreB + breath * 2,
    foreF: late.foreF - breath * 2,
    armB: now.armB + breath * 1.5,
    armF: now.armF - breath * 1.5,
  };
};

export const exprAt = (keys: ExprKey[], f: number): Expression => {
  let cur = keys[0].expr;
  for (const k of keys) if (k.f <= f) cur = k.expr;
  return typeof cur === "string" ? EXPRESSIONS[cur] : cur;
};

// Clignement automatique (4 images toutes les ~3 s, décalage pour éviter la régularité).
export const isBlinking = (f: number, seed = 0) => {
  const period = 95;
  const t = (f + seed * 37) % period;
  return t < 4 || (Math.floor((f + seed * 37) / period) % 3 === 1 && t >= 12 && t < 16);
};

// Générateur pseudo-aléatoire déterministe (les rendus doivent être reproductibles).
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
