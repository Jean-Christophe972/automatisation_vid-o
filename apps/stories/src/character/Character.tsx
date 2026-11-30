import type { Expression } from "./expressions";
import { MASCOT, type Placement, type Pose, type Proportions, solve, toWorld } from "./skeleton";
import { StickSkin } from "./skins";
import type { Theme } from "../styles/theme";

type Props = {
  pose: Pose;
  expr: Expression;
  place: Placement;
  theme: Theme;
  frame: number;
  blink?: boolean;
  talk?: number;
  pr?: Proportions;
  variant?: "hero" | "other";
};

// Pose le personnage au sol (le pied le plus bas touche groundY).
export const Character: React.FC<Props> = ({ pose, expr, place, theme, frame, blink = false, talk, pr = MASCOT, variant = "hero" }) => {
  const s = solve(pose, pr);
  const hip = toWorld(s, place, pr)(s.hip);
  return (
    <g transform={`translate(${hip.x} ${hip.y}) scale(${place.scale * place.facing} ${place.scale})`}>
      <StickSkin s={s} pr={pr} expr={expr} theme={theme} frame={frame} blink={blink} talk={talk} variant={variant} />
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
