import type { Theme } from "../styles/theme";

// Décor provisoire « coin cuisine », dessiné en vecteurs.
// La vraie bibliothèque de décors (générés une fois par IA) arrive à l'étape 3.
export const GROUND_Y = 1450;
export const COUNTER = { x: 610, top: 1100, w: 470 };

export const Kitchen: React.FC<{ theme: Theme }> = ({ theme }) => {
  const ol = { stroke: theme.ink, strokeWidth: 6 };
  const c = COUNTER;
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1920} fill={theme.wall} />
      {/* Frise murale */}
      <rect x={0} y={1000} width={1080} height={22} fill={theme.wallDark} />
      {/* Fenêtre */}
      <g>
        <g>
          <rect x={600} y={600} width={380} height={300} rx={18} fill={theme.sky} {...ol} />
          <circle cx={900} cy={680} r={42} fill="#FFF3A6" />
          <path d="M 640 860 Q 700 800 760 860 Q 820 790 900 860 L 960 860 L 960 880 L 620 880 Z" fill="#7CCB6B" />
          <line x1={790} y1={600} x2={790} y2={900} {...ol} stroke={theme.ink} strokeWidth={14} />
          <line x1={600} y1={750} x2={980} y2={750} {...ol} stroke={theme.ink} strokeWidth={14} />
        </g>
      </g>
      {/* Horloge */}
      <g>
        <g>
          <circle cx={150} cy={650} r={62} fill="#FFFFFF" {...ol} />
          <line x1={150} y1={650} x2={150} y2={608} stroke={theme.ink} strokeWidth={7} strokeLinecap="round" />
          <line x1={150} y1={650} x2={182} y2={664} stroke={theme.ink} strokeWidth={7} strokeLinecap="round" />
        </g>
      </g>
      {/* Sol */}
      <rect x={0} y={GROUND_Y} width={1080} height={1920 - GROUND_Y} fill={theme.floor} />
      {[0, 1, 2, 3, 4].map((i) => (
        <line key={i} x1={i * 270 - 60} y1={1920} x2={i * 230 + 40} y2={GROUND_Y} stroke={theme.floorDark} strokeWidth={5} />
      ))}
      <line x1={0} y1={GROUND_Y} x2={1080} y2={GROUND_Y} stroke={theme.ink} strokeWidth={7} />
      {/* Plan de travail */}
      <g>
        <g>
          <rect x={c.x} y={c.top + 30} width={c.w + 20} height={GROUND_Y - c.top - 30} fill={theme.counter} {...ol} />
          <rect x={c.x - 20} y={c.top} width={c.w + 40} height={34} rx={10} fill={theme.counterDark} {...ol} />
          <rect x={c.x + 30} y={c.top + 70} width={190} height={250} rx={12} fill={theme.counter} {...ol} />
          <rect x={c.x + 250} y={c.top + 70} width={190} height={250} rx={12} fill={theme.counter} {...ol} />
          <circle cx={c.x + 195} cy={c.top + 195} r={11} fill={theme.counterDark} />
          <circle cx={c.x + 275} cy={c.top + 195} r={11} fill={theme.counterDark} />
        </g>
      </g>
    </g>
  );
};
