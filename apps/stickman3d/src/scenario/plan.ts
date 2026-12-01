// Moteur de minutage : transforme un scenario.json en pose, expression, position et caméra à chaque instant.
import { Easing, interpolate, spring } from "remotion";
import { CameraPose } from "../engine/camera/CameraRig";
import { blinkAt, cleanWords, lerpPose, mouthAt, speak, VoiceData, VoiceWord } from "../engine/character/anim";
import { Outfit } from "../engine/character/draw";
import { EXPRESSIONS, mixExpr, OUTFITS, POSES, walkPose } from "../engine/character/presets";
import { CAST } from "../engine/character/cast";
import { WEAR } from "../engine/character/wear";
import { ArmSpec, Expression, HandShape, LegSpec, Pose, V } from "../engine/character/rig";
import { DECORS, DecorInfo, DecorLight } from "./decors";
import { Action, CameraKey, Effect, Facing, Framing, Scenario, TimeRef } from "./types";

export const FPS = 30;
const DIST_PER_CYCLE = 0.5; // pas de 30 cm, appui 60 % du cycle
const STOP_PHASE = 0.55; // les deux pieds au sol
const TURN_SIDE = 0.72;

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const ease = (t: number, a: number, b: number, e = Easing.inOut(Easing.cubic)) =>
  b <= a ? (t >= a ? 1 : 0) : interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });
const springK = (t: number, t0: number, cfg = { damping: 11, stiffness: 120, mass: 0.9 }) =>
  t < t0 ? 0 : spring({ frame: (t - t0) * FPS, fps: FPS, config: cfg });
const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");

// ---------- poses ----------

const mx = (v: V): V => [-v[0], v[1]];
const mirrorArm = (a: ArmSpec): ArmSpec => ({
  ...a,
  target: mx(a.target),
  bend: (-a.bend) as 1 | -1,
  handAngle: a.handAngle === undefined ? undefined : 180 - a.handAngle,
  thumb: a.thumb === undefined ? undefined : ((-a.thumb) as 1 | -1),
});
const mirrorLeg = (l: LegSpec): LegSpec => ({ ...l, target: mx(l.target), bend: (-l.bend) as 1 | -1 });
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

/** interpolation sans borne (dépassement des ressorts) : seules les cibles des bras et le buste dépassent */
const overshoot = (a: Pose, b: Pose, k: number): Pose => {
  if (k <= 1) return lerpPose(a, b, k);
  const o = k - 1;
  const ext = (x: V, y: V): V => [y[0] + (y[0] - x[0]) * o, y[1] + (y[1] - x[1]) * o];
  return { ...b, armA: { ...b.armA, target: ext(a.armA.target, b.armA.target) }, armB: { ...b.armB, target: ext(a.armB.target, b.armB.target) }, torso: b.torso + (b.torso - a.torso) * o };
};

const named = (name: string, mirror = false): Pose => {
  const p = (POSES as Record<string, Pose>)[name];
  return mirror ? mirrorPose(p) : p;
};

const withFacing = (p: Pose, f: Facing): Pose => {
  if (f === "camera") return { ...POSES.attente, legA: p.legA, legB: p.legB };
  return { ...p, turn: (f === "right" ? 1 : -1) * TURN_SIDE };
};

// ---------- plan résolu ----------

interface WalkPlan {
  t0: number;
  t1: number;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  D: number;
  dir: 1 | -1;
  v: number;
  ta: number;
  td: number;
  phase0: number;
}

type RAction = Action & { t: number; start: number; walk?: WalkPlan };

/** un personnage animé : le principal (« main ») ou un autre (dialogues) */
export interface ActorDef {
  id: string;
  outfit: string;
  x?: number;
  spot?: string;
  pose?: string;
  expression?: string;
  facing?: Facing;
}

export interface ActorPlan {
  def: ActorDef;
  start: [number, number];
  actions: RAction[];
  blinks: number[];
}

export interface Resolved {
  sc: Scenario;
  decor: DecorInfo;
  mode: "day" | "night";
  light: DecorLight;
  actors: ActorPlan[];
  voices: Array<{ id: string; at: number; data: VoiceData; words: VoiceWord[]; volume: number; who: string }>;
  camera: Array<CameraKey & { t: number }>;
  effects: Array<Effect & { t: number }>;
}

/** tous les personnages : le principal puis les autres */
export const actorDefs = (sc: Scenario): ActorDef[] => [
  { id: "main", outfit: sc.outfit ?? "base", ...sc.character },
  ...(sc.others ?? []),
];

/** position de départ d'un personnage : point nommé du décor ou x sur la voie par défaut */
export const startOf = (def: { x?: number; spot?: string }, decor: DecorInfo): [number, number] =>
  def.spot ? decor.spots[def.spot] : [def.x ?? 0, decor.laneZ];

export const resolveTime = (ref: TimeRef, sc: Scenario, voices: Record<string, VoiceData>): number => {
  if (typeof ref === "number") return ref;
  const target = norm(ref.word);
  const lines = ref.voice ? sc.voices.filter((v) => v.id === ref.voice) : sc.voices;
  for (const line of lines) {
    const data = voices[line.id];
    if (!data) continue;
    const hits = cleanWords(data.words).filter((w) => norm(w.w) === target);
    const hit = hits[(ref.nth ?? 1) - 1];
    if (hit) return line.at + hit.t0 + (ref.offset ?? 0);
  }
  throw new Error(`mot « ${ref.word} » introuvable dans les répliques${ref.voice ? ` (${ref.voice})` : ""}`);
};

const walkDist = (w: WalkPlan, tau: number) => {
  const T = w.t1 - w.t0;
  const t = clamp(tau, 0, T);
  if (t < w.ta) return (w.v * t * t) / (2 * w.ta);
  if (t < T - w.td) return w.v * (t - w.ta / 2);
  const u = (t - (T - w.td)) / w.td;
  return w.v * (T - w.td - w.ta / 2) + w.v * w.td * (u - (u * u) / 2);
};

/** temps d'avance d'une action (elle commence à agir un peu avant son temps : anticipation) */
const lead = (a: Action) => (a.do === "react" ? 0.15 : 0);

export const resolveScenario = (sc: Scenario, voiceData: Record<string, VoiceData>): Resolved => {
  const decor = DECORS[sc.decor];
  const T = (r: TimeRef) => resolveTime(r, sc, voiceData);
  const all: RAction[] = sc.actions
    .map((a) => ({ ...a, t: T(a.at) }))
    .map((a) => ({ ...a, start: a.t - lead(a) }))
    .sort((a, b) => a.start - b.start);
  const actors = actorDefs(sc).map((def, ai): ActorPlan => {
    const actions = all.filter((a) => (a.who ?? "main") === def.id);
    // position de départ et trajets de marche, dans l'ordre
    const start = startOf(def, decor);
    let [x, z] = start;
    for (const a of actions) {
      if (a.do !== "walk") continue;
      const [tx, tz] = typeof a.to === "string" ? decor.spots[a.to] : [a.to, z];
      const D = Math.max(0.01, Math.hypot(tx - x, tz - z));
      const v = a.speed ?? 0.95;
      const ta = Math.min(0.35, D / v / 3);
      const td = Math.min(0.9, D / v / 2);
      const dur = D / v + ta / 2 + td / 2;
      a.walk = { t0: a.t, t1: a.t + dur, x0: x, x1: tx, z0: z, z1: tz, D, dir: tx >= x ? 1 : -1, v, ta, td, phase0: STOP_PHASE - ((D / DIST_PER_CYCLE) % 1) };
      x = tx;
      z = tz;
    }
    // clignements automatiques toutes les ~3 s (pas pendant une réaction), décalés d'un personnage à l'autre
    const blinks: number[] = [];
    const reacts = actions.filter((a) => a.do === "react").map((a) => a.t);
    let b = 1.2 + ai * 0.9;
    let i = ai * 7;
    while (b < sc.duration - 0.3) {
      if (!reacts.some((r) => Math.abs(r - b) < 0.45)) blinks.push(b);
      b += 2.6 + ((Math.sin(++i * 12.9898) * 43758.5453) % 1 + 1) % 1;
    }
    actions.filter((a) => a.do === "blink").forEach((a) => blinks.push(a.t));
    return { def, start, actions, blinks: blinks.sort((p, q) => p - q) };
  });
  const voices = sc.voices.map((v) => ({ id: v.id, at: v.at, data: voiceData[v.id], words: cleanWords(voiceData[v.id].words), volume: v.volume ?? 1, who: v.who ?? "main" }));
  const mode = sc.time ?? "day";
  return {
    sc,
    decor,
    mode,
    light: (decor.light[mode] ?? decor.light.day)!,
    actors,
    voices,
    camera: sc.camera.map((c) => ({ ...c, t: T(c.at) })).sort((a, b) => a.t - b.t),
    effects: (sc.effects ?? []).map((e) => ({ ...e, t: T(e.at) })),
  };
};

// ---------- personnage à l'instant t ----------

export interface CharState {
  id: string;
  x: number;
  z: number;
  pose: Pose;
  expr: Expression;
  outfit: Outfit;
}

export const characterAt = (R: Resolved, t: number, id = "main"): CharState => {
  const A = R.actors.find((a) => a.def.id === id) ?? R.actors[0];
  const c = A.def;
  const startFacing: Facing = c.facing ?? "camera";
  let p: Pose = named(c.pose ?? "debout");
  if (startFacing !== "camera") p = withFacing(p, startFacing);
  let [x, z] = A.start;
  let walking = false;
  let outfitName = c.outfit;
  const holds: { left?: string | null; right?: string | null } = {};
  let wears: string[] = [];

  for (const a of A.actions) {
    if (a.start > t) break;
    switch (a.do) {
      case "walk": {
        const w = a.walk!;
        if (t < w.t1) {
          const d = walkDist(w, t - w.t0);
          x = w.x0 + ((w.x1 - w.x0) * d) / w.D;
          z = w.z0 + ((w.z1 - w.z0) * d) / w.D;
          p = lerpPose(p, walkPose(d / DIST_PER_CYCLE + w.phase0, w.dir), ease(t, w.t0, w.t0 + 0.25));
          walking = true;
        } else {
          x = w.x1;
          z = w.z1;
          const end = walkPose(STOP_PHASE, w.dir);
          const stopped: Pose = {
            ...end,
            pelvis: [0, 59.5],
            torso: 2 * w.dir,
            head: -2 * w.dir,
            squash: 0,
            armA: { target: [-1.5, -42.5], bend: -1, hand: "relaxed" },
            armB: { target: [1.5, -42.5], bend: -1, hand: "relaxed" },
            legA: { ...end.legA, target: [end.legA.target[0], 6], foot: 0 },
            legB: { ...end.legB, target: [end.legB.target[0], 6], foot: 0 },
          };
          p = lerpPose(end, stopped, ease(t, w.t1, w.t1 + 0.3, Easing.out(Easing.cubic)));
          walking = false;
        }
        break;
      }
      case "turn":
        p = lerpPose(p, withFacing(p, a.to), ease(t, a.t, a.t + (a.dur ?? 0.5)));
        break;
      case "pose": {
        const target = named(a.pose, a.mirror);
        const k = a.spring ? springK(t, a.t) : ease(t, a.t, a.t + (a.dur ?? 0.4), Easing.out(Easing.back(1.4)));
        p = a.spring ? overshoot(p, target, k) : lerpPose(p, target, Math.min(1, k));
        break;
      }
      case "react": {
        const ta = a.t;
        if (a.kind === "surprise" || a.kind === "jump") {
          const big = a.kind === "jump";
          const anticip = (big ? -0.1 : -0.07) * ease(t, ta - 0.14, ta - 0.02) * (1 - ease(t, ta - 0.02, ta + 0.05));
          const stretch = t > ta ? (big ? 0.1 : 0.08) * (1 - springK(t, ta + 0.02, { damping: 8, stiffness: 180, mass: 1 })) : 0;
          const air = big ? 0.5 : 0.3;
          const hop = t > ta && t < ta + air ? Math.sin(((t - ta) / air) * Math.PI) * (big ? 24 : 7) : 0;
          p = {
            ...p,
            squash: (p.squash ?? 0) + anticip + stretch,
            pelvis: [p.pelvis[0], p.pelvis[1] + hop],
            legA: { ...p.legA, target: [p.legA.target[0], p.legA.target[1] + hop] },
            legB: { ...p.legB, target: [p.legB.target[0], p.legB.target[1] + hop] },
          };
        } else {
          const k = t < ta ? 0 : Math.exp(-(t - ta) * 5) * Math.min(1, (t - ta) / 0.06);
          p = { ...p, torso: p.torso - 9 * k * Math.sign(p.turn || 1), pelvis: [p.pelvis[0] - 4 * k, p.pelvis[1] - 1.5 * k], squash: (p.squash ?? 0) - 0.04 * k };
        }
        break;
      }
      case "jab": {
        const j = t > a.t ? Math.sin(Math.min(1, (t - a.t) / 0.28) * Math.PI) : 0;
        const arm = p.armB.hand === "point" ? "armB" : p.armA.hand === "point" ? "armA" : "armB";
        const s = arm === "armB" ? 1 : -1;
        p = { ...p, [arm]: { ...p[arm], target: [p[arm].target[0] + s * j * 2.5, p[arm].target[1] + j * 1.2], handScale: (p[arm].handScale ?? 1) * (1 + j * 0.12) } };
        break;
      }
      case "outfit":
        outfitName = a.outfit;
        break;
      case "hold":
        holds[a.hand] = a.item;
        break;
      case "wear":
        wears = a.item === null ? [] : [...wears.filter((w) => w !== a.item), a.item];
        break;
      default:
        break;
    }
  }
  // objets tenus : remplacent la main du côté demandé (left = bras A, à gauche de l'écran)
  if (holds.left !== undefined) p = { ...p, armA: { ...p.armA, hand: (holds.left ?? "relaxed") as HandShape } };
  if (holds.right !== undefined) p = { ...p, armB: { ...p.armB, hand: (holds.right ?? "relaxed") as HandShape } };
  if (!walking) {
    const br = Math.sin(t * 2.4 + (id === "main" ? 0 : 1.7));
    p = { ...p, pelvis: [p.pelvis[0], p.pelvis[1] + br * 0.5], torso: p.torso + br * 0.6 };
  }

  // ----- expression -----
  let e: Expression = (EXPRESSIONS as Record<string, Expression>)[c.expression ?? "neutre"];
  for (const a of A.actions) {
    if (a.start > t) break;
    if (a.do === "expression") e = mixExpr(e, (EXPRESSIONS as Record<string, Expression>)[a.expression], ease(t, a.t, a.t + (a.dur ?? 0.15)));
  }
  // regard : devant lui quand il est de trois quarts, vers nous de face ; « look » explicite par-dessus
  e = { ...e, look: [clamp(e.look[0] + p.turn * 0.45, -1, 1), e.look[1]] };
  for (const a of A.actions) {
    if (a.start > t) break;
    if (a.do === "look") {
      const k = ease(t, a.t, a.t + (a.dur ?? 0.2));
      e = { ...e, look: [e.look[0] + (a.look[0] - e.look[0]) * k, e.look[1] + (a.look[1] - e.look[1]) * k] };
    }
  }
  for (const v of R.voices) {
    if (v.who === id && t >= v.at && t <= v.at + v.data.duration + 0.1) e = speak(e, mouthAt(v.data, t - v.at));
  }
  const b = blinkAt(t, A.blinks);
  if (b < 1 && e.eyeMode === "open") e = b < 0.12 ? { ...e, eyeMode: "closed" } : { ...e, eyeOpen: e.eyeOpen * b };

  const base = ({ ...CAST, ...OUTFITS } as Record<string, Outfit>)[outfitName];
  return { id, x, z, pose: p, expr: e, outfit: wears.reduce((o, w) => WEAR[w]?.(o) ?? o, base) };
};

// ---------- caméra ----------

const FRAMING: Record<Framing, { dist: number; y: number; aim: number; follow: number }> = {
  wide: { dist: 6.2, y: 1.6, aim: Number.NaN, follow: 0.25 },
  medium: { dist: 4.1, y: 1.32, aim: 0.92, follow: 0.6 },
  close: { dist: 2.9, y: 1.4, aim: 1.12, follow: 0.8 },
  face: { dist: 1.9, y: 1.45, aim: 1.3, follow: 0.9 },
};

const framePose = (R: Resolved, key: CameraKey, charX: number, charZ: number): CameraPose => {
  const f = FRAMING[key.framing];
  const z = charZ;
  const cx = clamp(charX * f.follow + (key.offsetX ?? 0), R.decor.camX[0], R.decor.camX[1]);
  if (key.framing === "wide") {
    // plan d'ensemble : visée parallèle (pas de rotation), légère contre-plongée vers les toits
    const w = R.decor.wide ?? { y: f.y, tilt: 5 };
    const zc = R.decor.laneZ + f.dist;
    return { position: [cx, w.y, zc], target: [cx, w.y + Math.tan((w.tilt * Math.PI) / 180) * 10, zc - 10], fov: 46 };
  }
  return { position: [cx, f.y, z + f.dist], target: [clamp(charX, R.decor.charX[0], R.decor.charX[1]), f.aim, z], fov: 46 };
};

const lerp3 = (a: [number, number, number], b: [number, number, number], u: number): [number, number, number] => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

export const cameraAt = (R: Resolved, t: number, posOf: (who: string) => [number, number]): CameraPose => {
  const keys = R.camera;
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].t <= t) i++;
  const k0 = keys[i];
  const k1 = keys[i + 1];
  const aim = (k: CameraKey): [number, number] => {
    const a = posOf(k.who ?? "main");
    if (!k.with) return a;
    const b = posOf(k.with);
    return [(a[0] + b[0]) / 2, Math.max(a[1], b[1])];
  };
  let pose = framePose(R, k0, ...aim(k0));
  if (k1 && k1.ease !== "cut") {
    const e = k1.ease === "fast" ? Easing.inOut(Easing.cubic) : Easing.inOut(Easing.sin);
    const u = ease(t, k0.t, k1.t, e);
    const p1 = framePose(R, k1, ...aim(k1));
    pose = { position: lerp3(pose.position, p1.position, u), target: lerp3(pose.target, p1.target, u), fov: pose.fov + (p1.fov - pose.fov) * u };
  }
  // effets de caméra
  for (const fx of R.effects) {
    if (t < fx.t) continue;
    if (fx.type === "punch") {
      const dur = fx.dur ?? 1.0;
      const env = springK(t, fx.t, { damping: 15, stiffness: 260, mass: 0.6 }) * (1 - ease(t, fx.t + dur, fx.t + dur + 0.4));
      pose = { ...pose, fov: pose.fov * (1 - (fx.amount ?? 0.18) * env) };
    } else if (fx.type === "shake") {
      const dur = fx.dur ?? 0.4;
      if (t < fx.t + dur) {
        const a = (fx.amount ?? 0.035) * (1 - (t - fx.t) / dur);
        const s = t * 47;
        const off: [number, number, number] = [Math.sin(s * 1.3) * a, Math.sin(s * 1.7 + 1) * a, 0];
        pose = { ...pose, position: lerp3(pose.position, [pose.position[0] + off[0], pose.position[1] + off[1], pose.position[2]], 1), roll: Math.sin(s) * a * 30 };
      }
    }
  }
  return pose;
};

export const flashAt = (R: Resolved, t: number): number => {
  let o = 0;
  for (const fx of R.effects) {
    if (fx.type !== "flash" || t < fx.t) continue;
    const d = (t - fx.t) / (fx.dur ?? 0.25);
    if (d < 1) o = Math.max(o, (fx.amount ?? 0.85) * (1 - d) * (1 - d));
  }
  return o;
};
