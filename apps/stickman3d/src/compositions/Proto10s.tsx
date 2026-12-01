import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import voiceData from "../../public/voice/proto.json";
import { Captions } from "../engine/captions/Captions";
import { CameraRig } from "../engine/camera/CameraRig";
import { blinkAt, cleanWords, lerpPose, mouthAt, speak, VoiceData } from "../engine/character/anim";
import { Character3D } from "../engine/character/Character3D";
import { EXPRESSIONS, mixExpr, OUTFITS, POSES, walkPose } from "../engine/character/presets";
import { Expression, Pose } from "../engine/character/rig";
import { FinishPass } from "../engine/finish/FinishPass";
import { SetView } from "../engine/scenes/SetView";
import { STREET } from "../sets/street";

const VOICE = voiceData as VoiceData;
const WORDS = cleanWords(VOICE.words);

// ---- minutage (secondes) ----
const WALK_END = 2.8;
const DECEL = 0.9;
const TURN = [2.95, 3.45];
const SURPRISE = 3.62;
const POINT = 4.5;
const VOICE_START = 4.85;
const BLINKS = [1.3, 3.05, 6.4, 8.55];

// ---- marche : la phase du cycle suit la distance parcourue → pieds verrouillés au sol ----
const X0 = -2.1;
const X1 = 0.18;
const DIST_PER_CYCLE = 0.5; // pas de 30 cm, appui 60 % du cycle
const Z = -6.2;
const v = (X1 - X0) / (WALK_END - DECEL + DECEL / 2);
const dist = (t: number) => {
  const t1 = WALK_END - DECEL;
  if (t <= t1) return v * Math.max(0, t);
  const u = Math.min(1, (t - t1) / DECEL);
  return v * t1 + v * DECEL * (u - (u * u) / 2);
};
const STOP_PHASE = 0.55; // les deux pieds au sol : arrière sur la pointe, avant sur le talon
const PHASE0 = STOP_PHASE - ((X1 - X0) / DIST_PER_CYCLE) % 1;
const phaseAt = (t: number) => dist(t) / DIST_PER_CYCLE + PHASE0;

const ease = (t: number, a: number, b: number, e = Easing.inOut(Easing.cubic)) => interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });

// poses-clés
const endWalk = walkPose(STOP_PHASE);
const stopped: Pose = {
  ...endWalk,
  pelvis: [0, 59.5],
  torso: 2,
  head: -2,
  squash: 0,
  armA: { target: [-1.5, -42.5], bend: -1, hand: "relaxed" },
  armB: { target: [1.5, -42.5], bend: -1, hand: "relaxed" },
  legA: { ...endWalk.legA, target: [endWalk.legA.target[0], 6], foot: 0 },
  legB: { ...endWalk.legB, target: [endWalk.legB.target[0], 6], foot: 0 },
};
const facing: Pose = { ...stopped, turn: 0.04, torso: 0, head: 3, armA: { target: [-3, -42.3], bend: -1, hand: "relaxed" }, armB: { target: [3, -42.3], bend: 1, hand: "relaxed" } };
const surprised: Pose = {
  turn: 0.02,
  pelvis: [0, 61],
  torso: -4,
  head: -6,
  armA: { target: [-15, -29], bend: -1, hand: "open" },
  armB: { target: [15, -29], bend: 1, hand: "open" },
  legA: { target: [-9.5, 6], bend: -1 },
  legB: { target: [9.5, 6], bend: 1 },
};

const POINT_AT_VIEWER: Pose = {
  ...POSES.pointe,
  armB: { target: [31, 3], bend: -1, scale: 0.9, hand: "point", handScale: 1.45, handAngle: -6, thumb: -1 },
};

const poseAt = (t: number, fps: number, frame: number): Pose => {
  if (t < WALK_END) return walkPose(phaseAt(t));
  let p = lerpPose(endWalk, stopped, ease(t, WALK_END, WALK_END + 0.3, Easing.out(Easing.cubic)));
  p = lerpPose(p, facing, ease(t, TURN[0], TURN[1]));
  // surprise : anticipation (on se tasse), puis saut léger en s'étirant, retombée amortie
  if (t >= SURPRISE - 0.12) {
    const k = ease(t, SURPRISE - 0.02, SURPRISE + 0.16, Easing.out(Easing.back(1.6)));
    p = lerpPose(p, surprised, k);
    const anticip = -0.07 * ease(t, SURPRISE - 0.12, SURPRISE - 0.02) * (1 - ease(t, SURPRISE - 0.02, SURPRISE + 0.05));
    const stretch = 0.08 * (1 - spring({ frame: frame - Math.round((SURPRISE + 0.02) * fps), fps, config: { damping: 8, stiffness: 180 } }));
    const hop = Math.max(0, Math.sin(((t - SURPRISE) / 0.3) * Math.PI)) * (t > SURPRISE && t < SURPRISE + 0.3 ? 7 : 0);
    p = {
      ...p,
      squash: anticip + (t > SURPRISE ? stretch : 0),
      pelvis: [p.pelvis[0], p.pelvis[1] + hop],
      legA: { ...p.legA, target: [p.legA.target[0], p.legA.target[1] + hop] },
      legB: { ...p.legB, target: [p.legB.target[0], p.legB.target[1] + hop] },
    };
  }
  // pointe du doigt vers le spectateur, en ressort
  if (t >= POINT) {
    const k = spring({ frame: frame - Math.round(POINT * fps), fps, config: { damping: 11, stiffness: 120, mass: 0.9 } });
    p = lerpPose(p, POINT_AT_VIEWER, Math.min(1, k));
    if (k > 1) {
      const over = k - 1; // dépassement du ressort : le bras va un peu plus loin
      p = { ...p, armB: { ...p.armB, target: [p.armB.target[0] + over * 10, p.armB.target[1] - over * 4] } };
    }
    // petit coup de doigt sur « touches »
    const jabT = VOICE_START + (WORDS.find((w) => w.w.startsWith("touches"))?.t0 ?? 2.75);
    const jab = t > jabT ? Math.sin(Math.min(1, (t - jabT) / 0.28) * Math.PI) * 4 : 0;
    // respiration
    const br = Math.sin(t * 2.4);
    p = {
      ...p,
      pelvis: [p.pelvis[0], p.pelvis[1] + br * 0.5],
      torso: p.torso + br * 0.6,
      armB: { ...p.armB, target: [p.armB.target[0] + jab * 0.5, p.armB.target[1] + jab * 0.3], handScale: (p.armB.handScale ?? 1) * (1 + jab * 0.05) },
    };
  }
  return p;
};

const exprAt = (t: number, frame: number, fps: number): Expression => {
  let e: Expression = { ...EXPRESSIONS.neutre, look: [0.35, 0] };
  e = mixExpr(e, EXPRESSIONS.neutre, ease(t, TURN[0] - 0.1, TURN[1] - 0.1));
  if (t >= SURPRISE) e = mixExpr(e, EXPRESSIONS.surprise, ease(t, SURPRISE, SURPRISE + 0.1));
  if (t >= POINT) e = mixExpr(e, EXPRESSIONS.malice, ease(t, POINT, POINT + 0.25));
  if (t >= VOICE_START) e = speak(e, mouthAt(VOICE, t - VOICE_START));
  const b = blinkAt(t, BLINKS);
  if (b < 1 && e.eyeMode === "open") e = b < 0.12 ? { ...e, eyeMode: "closed" } : { ...e, eyeOpen: e.eyeOpen * b };
  return e;
};

/** Prototype 10 s : entrée en marchant, arrêt, demi-tour, surprise, pointe du doigt et réplique. */
export const Proto10s: React.FC<{ finish: boolean }> = ({ finish }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const x = t < WALK_END ? X0 + dist(t) : X1;
  const pose = poseAt(t, fps, frame);
  const expr = exprAt(t, frame, fps);

  // caméra : dolly lent vers le personnage, la visée descend du ciel vers lui
  const k = interpolate(frame, [0, durationInFrames - 1], [0, 1], { easing: Easing.inOut(Easing.sin) });
  const tilt = (5 * Math.PI) / 180;
  const camPos: [number, number, number] = [interpolate(k, [0, 1], [-0.15, 0.12]), interpolate(k, [0, 1], [1.6, 1.32]), interpolate(k, [0, 1], [0, -2.1])];
  const camTarget: [number, number, number] = [interpolate(k, [0, 1], [0, X1]), interpolate(k, [0, 1], [1.6 + Math.tan(tilt) * 10, 0.92]), interpolate(k, [0, 1], [-10, Z])];

  return (
    <AbsoluteFill style={{ backgroundColor: "#b6d8e4" }}>
      <ThreeCanvas width={width} height={height} flat linear gl={{ antialias: true, preserveDrawingBuffer: true }} onCreated={({ gl }) => gl.setClearColor("#b6d8e4")}>
        <CameraRig pose={{ position: camPos, target: camTarget, fov: 46 }} />
        <SetView layers={STREET} />
        <Character3D at={[x, Z]} pose={pose} expr={expr} outfit={OUTFITS.base} seed={`b${Math.floor(frame / 4)}`} />
        {finish ? <FinishPass /> : null}
      </ThreeCanvas>
      <Sequence from={Math.round(VOICE_START * fps)}>
        <Audio src={staticFile("voice/proto.mp3")} />
      </Sequence>
      <Captions words={WORDS} start={Math.round(VOICE_START * fps)} y={300} />
    </AbsoluteFill>
  );
};
