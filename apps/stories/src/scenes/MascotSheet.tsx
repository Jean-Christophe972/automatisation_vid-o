import { AbsoluteFill } from "remotion";
import { Character } from "../character/Character";
import { EXPRESSIONS } from "../character/expressions";
import { POSES } from "../character/poses";
import { THEME } from "../styles/theme";

// Fiche personnage de la mascotte (fond blanc, 3 poses) : image de référence pour les modèles d'images IA.
export const MascotSheet: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#FFFFFF" }}>
    <svg viewBox="0 0 1536 1024" width={1536} height={1024}>
      {([
        ["stand", "happy", 270],
        ["joy", "euphoric", 768],
        ["shock", "shocked", 1266],
      ] as const).map(([pose, expr, x]) => (
        <Character key={pose} pose={POSES[pose]} expr={EXPRESSIONS[expr]}
          place={{ x, groundY: 960, lift: 0, scale: 1.55, facing: 1 }} theme={THEME} frame={20} />
      ))}
    </svg>
  </AbsoluteFill>
);
