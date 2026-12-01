import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { isBlinking } from "../character/animate";
import { Character, GroundShadow } from "../character/Character";
import { EXPRESSIONS } from "../character/expressions";
import { POSES } from "../character/poses";
import { JOINTS, MASCOT, solve, toWorld, type Placement, type Pose } from "../character/skeleton";
import { Bubble } from "../scenes/props";
import { THEME as T } from "../styles/theme";
import { Decor, GROUND } from "./decors";
import type { Shot, StoryPartProps, StoryPose, Word } from "./types";

// Une partie d'histoire complète : décors, mascotte animée plan par plan, bulles, voix,
// sous-titres mot à mot, accroche, bandeau « PARTIE n » et carton de fin.

const SCALE = 1.5;
const BLEND = 9; // images de transition entre deux poses
const ease = Easing.inOut(Easing.cubic);

const lerpPose = (a: Pose, b: Pose, t: number): Pose => {
  const out = {} as Pose;
  for (const j of JOINTS) out[j] = a[j] + (b[j] - a[j]) * t;
  return out;
};

// Pose « vivante » d'un plan à l'instant local lf (en images depuis le début du plan).
const shotPose = (pose: StoryPose, lf: number): { pose: Pose; lift: number; dx: number } => {
  switch (pose) {
    case "walk": {
      const ph = (lf % 16) / 16;
      const t = 0.5 - 0.5 * Math.cos(ph * 2 * Math.PI);
      return { pose: lerpPose(POSES.walkA, POSES.walkB, t), lift: Math.abs(Math.sin(ph * 2 * Math.PI)) * 8, dx: 0 };
    }
    case "jump": {
      // Petits sauts répétés : impulsion accroupie puis envol.
      const ph = lf % 30;
      if (ph < 6) return { pose: lerpPose(POSES.joy, POSES.crouch, ease(ph / 6)), lift: 0, dx: 0 };
      const k = (ph - 6) / 24;
      return { pose: lerpPose(POSES.crouch, POSES.jump, ease(Math.min(1, k * 3))), lift: 170 * Math.sin(Math.PI * k), dx: 0 };
    }
    case "joy":
      return { pose: POSES.joy, lift: Math.abs(Math.sin((lf / 14) * Math.PI)) * 22, dx: 0 };
    default:
      return { pose: POSES[pose] ?? POSES.stand, lift: 0, dx: 0 };
  }
};

const breathe = (p: Pose, f: number): Pose => {
  const b = Math.sin(f / 18);
  return { ...p, torso: p.torso + b * 1.2, head: p.head - b * 1.5, armB: p.armB + b * 1.5, armF: p.armF - b * 1.5 };
};

const shotIndexAt = (shots: Shot[], t: number) => {
  let i = 0;
  for (let k = 0; k < shots.length; k++) if (shots[k].start <= t) i = k;
  return i;
};

// Découpe les mots en groupes courts (une ligne), coupés après la ponctuation forte.
const chunk = (words: Word[], maxChars = 22): Word[][] => {
  const out: Word[][] = [];
  let cur: Word[] = [];
  for (const w of words) {
    const len = [...cur, w].map((x) => x.text).join(" ").length;
    if (cur.length && (len > maxChars || /[.!?…]$/.test(cur[cur.length - 1].text))) {
      out.push(cur);
      cur = [];
    }
    cur.push(w);
  }
  if (cur.length) out.push(cur);
  return out;
};

export const wrap = (text: string, maxChars: number): string[] => {
  const lines: string[] = [];
  let cur = "";
  for (const w of text.split(/\s+/)) {
    if (cur && (cur + " " + w).length > maxChars) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? `${cur} ${w}` : w;
  }
  return cur ? [...lines, cur] : lines;
};

export const stroke = { stroke: T.ink, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };

export const Subtitles: React.FC<{ words: Word[]; t: number }> = ({ words, t }) => {
  const groups = chunk(words);
  const g = groups.find((c) => c[0].start <= t && t < c[c.length - 1].end + 0.2);
  if (!g) return null;
  return (
    <text x={540} y={1545} textAnchor="middle" fontSize={74} fontFamily={T.font} fontWeight={800} {...stroke} strokeWidth={16}>
      {g.map((w, i) => (
        <tspan key={i} fill={w.start <= t && t < w.end ? T.gold : "#FFFFFF"}>
          {(i ? " " : "") + w.text}
        </tspan>
      ))}
    </text>
  );
};

export const Pill: React.FC<{ y: number; text: string; bg: string; fg: string; size?: number }> = ({ y, text, bg, fg, size = 44 }) => {
  const w = text.length * size * 0.62 + 70;
  return (
    <g>
      <rect x={540 - w / 2} y={y - size} width={w} height={size * 1.55} rx={size * 0.77} fill={bg} stroke={T.ink} strokeWidth={6} />
      <text x={540} y={y + size * 0.3} textAnchor="middle" fontSize={size} fontFamily={T.hookFont} fill={fg}>{text}</text>
    </g>
  );
};

export const StoryPart: React.FC<StoryPartProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const { shots } = props;
  const i = shotIndexAt(shots, t);
  const shot = shots[i];
  const s0 = Math.round(shot.start * fps);
  const lf = frame - s0;

  // Pose : on part de la pose de fin du plan précédent si le décor ne change pas (sinon coupe franche).
  const cur = shotPose(shot.pose, lf);
  let pose = cur.pose;
  const prev = shots[i - 1];
  if (prev && prev.decor === shot.decor && lf < BLEND) {
    const prevEnd = shotPose(prev.pose, Math.round((shot.start - prev.start) * fps)).pose;
    pose = lerpPose(prevEnd, cur.pose, ease(lf / BLEND));
  }
  pose = breathe(pose, frame);

  const hasOther = Boolean(shot.other);
  const place: Placement = { x: hasOther ? 330 : 400, groundY: GROUND, lift: cur.lift, scale: SCALE, facing: 1 };
  const otherPlace: Placement = { x: 780, groundY: GROUND, lift: 0, scale: SCALE, facing: -1 };
  const sk = solve(pose, MASCOT);
  const head = toWorld(sk, place, MASCOT)(sk.head);

  // Caméra : léger zoom continu ; plan rapproché = cadrage sur la tête.
  const k = interpolate(lf, [0, (shot.end - shot.start) * fps], [0, 1], { extrapolateRight: "clamp" });
  const zoom = shot.camera === "close" ? (hasOther ? 1.22 : 1.42) + 0.04 * k : 1 + 0.05 * k;
  // Le point visé (tête en gros plan, centre sinon) est amené en (540, screenY) à l'écran.
  const close = shot.camera === "close";
  // Gros plan à deux : on cadre entre les deux têtes, un peu moins serré.
  const focusX = close ? (hasOther ? 560 : head.x + 40) : 540;
  const focusY = close ? head.y + 60 : 1150;
  const screenY = close ? 1000 : 1150;

  const onScreen = (x: number, y: number) => ({ x: 540 + (x - focusX) * zoom, y: screenY + (y - focusY) * zoom });
  const headS = onScreen(head.x, head.y - MASCOT.headR * SCALE * 0.6);
  const bubbleScale = shot.bubble ? spring({ frame: lf - 4, fps, config: { damping: 10 } }) : 0;
  const talk = shot.bubble && lf > 4 && lf < 40 ? 0.3 + 0.7 * Math.abs(Math.sin(lf / 2.6)) : 0;
  const bw = shot.bubble ? Math.min(940, 130 + shot.bubble.length * 36) : 0;
  const bx = Math.max(70, Math.min(1010 - bw, headS.x - bw * 0.25));

  const total = props.duration_s;
  const hookOut = interpolate(t, [2.4, 2.8], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const hookIn = spring({ frame, fps, config: { damping: 12, stiffness: 200 } });
  const endIn = spring({ frame: frame - Math.round((total - 3.2) * fps), fps, config: { damping: 11 } });

  return (
    <AbsoluteFill style={{ backgroundColor: T.wall }}>
      {props.audio && props.audio !== "none" && <Audio src={staticFile(props.audio)} />}
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <g transform={`translate(540 ${screenY}) scale(${zoom}) translate(${-focusX} ${-focusY})`}>
          <Decor name={shot.decor} />
          <GroundShadow x={place.x + 15} groundY={GROUND} lift={place.lift} scale={SCALE} color="#00000030" />
          {shot.other && (
            <>
              <GroundShadow x={otherPlace.x - 15} groundY={GROUND} lift={0} scale={SCALE} color="#00000030" />
              <Character pose={breathe(POSES[shot.other.pose && shot.other.pose !== "walk" ? shot.other.pose : "stand"], frame + 40)}
                expr={EXPRESSIONS[shot.other.expression] ?? EXPRESSIONS.neutral} place={otherPlace} theme={T}
                frame={frame} blink={isBlinking(frame, 3)} variant="other" />
            </>
          )}
          <Character pose={pose} expr={EXPRESSIONS[shot.expression] ?? EXPRESSIONS.neutral} place={place} theme={T}
            frame={frame} blink={isBlinking(frame)} talk={talk} />
        </g>
        {shot.bubble && (
          <Bubble x={bx} y={Math.max(330, headS.y - 300)} w={bw} h={140} tx={headS.x + 50} ty={headS.y - 30}
            text={shot.bubble} theme={T} scale={bubbleScale} fontSize={64} />
        )}
        <Pill y={262} text={`PARTIE ${props.part}`} bg={T.ink} fg="#FFFFFF" size={40} />
        {props.part === 1 && hookOut > 0 && (
          <g opacity={hookOut} transform={`translate(540 520) scale(${0.7 + 0.3 * hookIn}) translate(-540 -520)`}>
            {wrap(props.hook, props.hook.length > 40 ? 24 : 20).slice(0, 3).map((line, n) => (
              <text key={n} x={540} y={400 + n * (props.hook.length > 40 ? 84 : 100)} textAnchor="middle"
                fontSize={props.hook.length > 40 ? 76 : 88} fontFamily={T.hookFont}
                fill="#FFFFFF" {...stroke} strokeWidth={16}>{line}</text>
            ))}
          </g>
        )}
        {t > total - 3.2 && (
          <g transform={`translate(540 470) scale(${endIn}) translate(-540 -470)`}>
            {props.part < props.parts_total ? (
              <>
                <Pill y={420} text="LA SUITE DANS" bg={T.gold} fg={T.ink} size={54} />
                <Pill y={525} text={`LA PARTIE ${props.part + 1} →`} bg={T.gold} fg={T.ink} size={54} />
              </>
            ) : (
              <Pill y={440} text="DIS-LE EN COMMENTAIRE !" bg={T.gold} fg={T.ink} size={52} />
            )}
          </g>
        )}
        <Subtitles words={props.words} t={t} />
      </svg>
    </AbsoluteFill>
  );
};
