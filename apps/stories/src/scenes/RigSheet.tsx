import { AbsoluteFill } from "remotion";
import { Character } from "../character/Character";
import { EXPRESSIONS, type ExpressionName } from "../character/expressions";
import { POSES, type PoseName } from "../character/poses";
import { solve, toWorld } from "../character/skeleton";
import { SvgDefs } from "../styles/SvgDefs";
import { THEMES, type StyleId } from "../styles/theme";

// Planche de validation du personnage : toutes les poses et toutes les expressions.
export const RigSheet: React.FC<{ style: StyleId }> = ({ style }) => {
  const theme = THEMES[style];
  const poses = Object.keys(POSES) as PoseName[];
  const exprs = Object.keys(EXPRESSIONS) as ExpressionName[];
  const bg = theme.id === "whiteboard" ? "#FFFFFF" : theme.wall;
  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <SvgDefs />
        <text x={540} y={90} textAnchor="middle" fontSize={56} fontFamily={theme.hookFont} fill={theme.ink}>
          {theme.label} — poses
        </text>
        {poses.map((p, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const x = 150 + col * 260;
          const ground = 440 + row * 360;
          return (
            <g key={p}>
              <line x1={x - 110} y1={ground} x2={x + 110} y2={ground} stroke={theme.ink} strokeOpacity={0.3} strokeWidth={4} />
              <Character pose={POSES[p]} expr={EXPRESSIONS.neutral} place={{ x, groundY: ground, lift: 0, scale: 0.56, facing: 1 }}
                theme={theme} frame={20} />
              <text x={x} y={ground + 42} textAnchor="middle" fontSize={32} fontFamily={theme.font} fontWeight={700} fill={theme.ink}>{p}</text>
            </g>
          );
        })}
        <text x={540} y={1300} textAnchor="middle" fontSize={56} fontFamily={theme.hookFont} fill={theme.ink}>expressions</text>
        {exprs.map((e, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const x = 150 + col * 260;
          const top = 1340 + row * 290;
          // Gros plan sur la tête : on centre une fenêtre (viewBox) sur la position de la tête.
          const place = { x: 0, groundY: 1000, lift: 0, scale: 1, facing: 1 as const };
          const sk = solve(POSES.stand);
          const h = toWorld(sk, place)(sk.head);
          return (
            <g key={e}>
              <svg x={x - 115} y={top} width={230} height={230} viewBox={`${h.x - 130} ${h.y - 125} 270 270`}>
                <Character pose={POSES.stand} expr={EXPRESSIONS[e]} place={place} theme={theme} frame={20} />
              </svg>
              <text x={x} y={top + 262} textAnchor="middle" fontSize={30} fontFamily={theme.font} fontWeight={700} fill={theme.ink}>{e}</text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
