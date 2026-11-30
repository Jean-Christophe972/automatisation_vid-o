import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { exprAt, isBlinking, livePose, type ExprKey, type PoseKey } from "../character/animate";
import { Character, GroundShadow } from "../character/Character";
import { POSES } from "../character/poses";
import { MASCOT, solve, toWorld, type Placement } from "../character/skeleton";
import { SvgDefs } from "../styles/SvgDefs";
import { THEMES, type StyleId, type Theme } from "../styles/theme";
import { COUNTER, GROUND_Y, Kitchen } from "./Kitchen";
import { Bubble, Flash, MoneyBurst, Mug, Sparkles, Toast } from "./props";

// Scène test de 10 s : « Et si demain… tout ce que tu touches devenait de l'argent ? »
// Même animation dans les 3 styles, pour comparer uniquement le rendu.

const SCALE = 1.5;
const X0 = 400;
const X1 = 530;
const TOUCH1 = 76;
const TOUCH2 = 264;

const POSE_KEYS: PoseKey[] = [
  { f: 0, pose: "stand" },
  { f: 38, pose: "stand" },
  { f: 62, pose: "reach" },
  { f: TOUCH1, pose: "reach" },
  { f: 84, pose: "shock" },
  { f: 132, pose: "shock" },
  { f: 146, pose: "crouch" },
  { f: 154, pose: "jump" },
  { f: 170, pose: "joy" },
  { f: 184, pose: "crouch" },
  { f: 194, pose: "joy" },
  { f: 228, pose: "joy" },
  { f: 236, pose: "walkA" },
  { f: 242, pose: "walkB" },
  { f: 250, pose: "stand" },
  { f: 258, pose: "reach" },
  { f: TOUCH2, pose: "reach" },
  { f: 280, pose: "worried" },
];

const EXPR_KEYS: ExprKey[] = [
  { f: 0, expr: "neutral" },
  { f: 44, expr: "curious" },
  { f: TOUCH1 + 1, expr: "shocked" },
  { f: 140, expr: "euphoric" },
  { f: 232, expr: "happy" },
  { f: TOUCH2 + 1, expr: "shocked" },
  { f: 274, expr: "worried" },
];

const placementAt = (f: number): Placement => ({
  x: interpolate(f, [232, 250], [X0, X1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
  groundY: GROUND_Y,
  lift: f >= 150 && f <= 184 ? 190 * Math.sin((Math.PI * (f - 150)) / 34) : 0,
  scale: SCALE,
  facing: 1,
});

// Position de la main tendue (pose « reach ») : les objets sont posés exactement là où il touche.
const handAt = (x: number) => {
  const s = solve(POSES.reach, MASCOT);
  return toWorld(s, { x, groundY: GROUND_Y, lift: 0, scale: SCALE, facing: 1 }, MASCOT)(s.handF);
};

const Hook: React.FC<{ theme: Theme; f: number; fps: number }> = ({ theme, f, fps }) => {
  const k = spring({ frame: f, fps, config: { damping: 11, stiffness: 180 } });
  const out = interpolate(f, [68, 82], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (out <= 0) return null;
  const white = theme.id === "stick";
  const textStyle = white
    ? { fill: "#FFFFFF", stroke: theme.ink, strokeWidth: 14, paintOrder: "stroke" as const, strokeLinejoin: "round" as const }
    : { fill: theme.ink };
  return (
    <g opacity={out} transform={`translate(540 380) scale(${0.6 + 0.4 * k}) translate(-540 -380)`}>
      {theme.id === "paper" && (
        <g filter="url(#paperShadow)">
          <rect x={90} y={200} width={900} height={350} rx={8} fill={theme.bubble} filter="url(#paperTex)" transform="rotate(-1.5 540 375)" />
        </g>
      )}
      <text x={540} y={330} textAnchor="middle" fontSize={128} fontFamily={theme.hookFont} {...textStyle}>Et si demain…</text>
      <text x={540} y={430} textAnchor="middle" fontSize={62} fontFamily={theme.font} fontWeight={800} {...textStyle} strokeWidth={white ? 10 : 0}>
        tout ce que tu touches
      </text>
      <text x={540} y={505} textAnchor="middle" fontSize={62} fontFamily={theme.font} fontWeight={800} {...textStyle} strokeWidth={white ? 10 : 0}>
        devenait de l&apos;argent ?
      </text>
    </g>
  );
};

export const SceneTest: React.FC<{ style: StyleId }> = ({ style }) => {
  const theme = THEMES[style];
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Papier découpé : animation « sur les 2 ».
  const f = theme.stepped ? Math.floor(frame / 2) * 2 : frame;

  const place = placementAt(f);
  const pose = livePose(POSE_KEYS, f);
  const expr = exprAt(EXPR_KEYS, f);
  const talk = f >= 156 && f <= 205 ? 0.3 + 0.7 * Math.abs(Math.sin(f / 2.6)) : 0;
  const draw = theme.id === "whiteboard" ? interpolate(frame, [0, 16], [0, 1], { extrapolateRight: "clamp" }) : 1;

  const h1 = handAt(X0);
  const h2 = handAt(X1);
  const mugX = h1.x + 8;
  const toastX = h2.x + 6;
  const gold = interpolate(f, [TOUCH2, TOUCH2 + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const punch = (t0: number) =>
    interpolate(f, [t0, t0 + 5, t0 + 30], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const zoom = 1 + 0.06 * punch(TOUCH1) + 0.05 * punch(TOUCH2);
  const shakeX = (punch(TOUCH1) + punch(TOUCH2)) * Math.sin(frame * 2.1) * 8;

  const b1 = spring({ frame: f - 152, fps, config: { damping: 9 } }) * interpolate(f, [226, 234], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const b2 = spring({ frame: f - 274, fps, config: { damping: 10 } });
  const headPos = toWorld(solve(pose), place)(solve(pose).head);

  return (
    <AbsoluteFill style={{ backgroundColor: theme.wall }}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <SvgDefs seed={Math.floor(frame / 8)} />
        <g transform={`translate(${540 + shakeX} 1150) scale(${zoom}) translate(-540 -1150)`}>
          <Kitchen theme={theme} frame={f} draw={draw} />
          {f < TOUCH1 && <Mug x={mugX} base={COUNTER.top} theme={theme} frame={f} />}
          <Toast x={toastX} base={COUNTER.top} theme={theme} gold={gold} />
          <MoneyBurst x={mugX} y={COUNTER.top - 50} t={f - TOUCH1} floor={GROUND_Y + 20} theme={theme} />
          <GroundShadow x={place.x + 15} groundY={GROUND_Y} lift={place.lift} scale={SCALE}
            color={theme.id === "whiteboard" ? "#00000018" : "#00000030"} />
          <Character pose={pose} expr={expr} place={place} theme={theme} frame={f}
            blink={isBlinking(f)} talk={talk} draw={draw} />
          <Flash x={mugX} y={COUNTER.top - 50} t={f - TOUCH1} theme={theme} />
          <Flash x={toastX} y={COUNTER.top - 60} t={f - TOUCH2} theme={theme} />
          <Sparkles x={toastX} y={COUNTER.top - 70} t={f - TOUCH2 - 4} theme={theme} />
        </g>
        <Bubble x={470} y={470} w={560} h={150} tx={headPos.x + 90} ty={headPos.y - 120} text="JE SUIS RICHE !" theme={theme} scale={b1} />
        <Bubble x={230} y={520} w={760} h={140} tx={headPos.x + 60} ty={headPos.y - 130} text="Même mon petit-déj ?!" theme={theme} scale={b2} fontSize={62} />
        <Hook theme={theme} f={frame} fps={fps} />
      </svg>
    </AbsoluteFill>
  );
};
