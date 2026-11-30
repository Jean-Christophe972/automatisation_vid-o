import type { Expression } from "./expressions";
import { MASCOT, type Placement, type Pose, type Proportions, solve, toWorld } from "./skeleton";
import { PaperSkin, StickSkin, WhiteboardSkin } from "./skins";
import type { Theme } from "../styles/theme";

type Props = {
  pose: Pose;
  expr: Expression;
  place: Placement;
  theme: Theme;
  frame: number;
  blink?: boolean;
  talk?: number;
  draw?: number;
  pr?: Proportions;
};

// Pose le personnage au sol (le pied le plus bas touche groundY) et choisit l'habillage du style.
export const Character: React.FC<Props> = ({ pose, expr, place, theme, frame, blink = false, talk, draw, pr = MASCOT }) => {
  const s = solve(pose, pr);
  const hip = toWorld(s, place, pr)(s.hip);
  const Skin = theme.id === "whiteboard" ? WhiteboardSkin : theme.id === "paper" ? PaperSkin : StickSkin;
  return (
    <g transform={`translate(${hip.x} ${hip.y}) scale(${place.scale * place.facing} ${place.scale})`}>
      <Skin s={s} pr={pr} expr={expr} theme={theme} frame={frame} blink={blink} talk={talk} draw={draw} />
    </g>
  );
};

// Ombre au sol, plus petite quand le personnage saute.
export const GroundShadow: React.FC<{ x: number; groundY: number; lift: number; scale: number; color?: string }> = ({
  x, groundY, lift, scale, color = "#00000033",
}) => {
  const k = Math.max(0.45, 1 - lift / 300);
  return <ellipse cx={x} cy={groundY + 4} rx={95 * scale * k} ry={14 * scale * k} fill={color} />;
};
