import { AbsoluteFill, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { THEME as T } from "../styles/theme";

// Aperçu « images IA animées » : chaque image est animée par la caméra (zoom, panoramique, léger
// basculement), avec fondu enchaîné, accroche et légende. Sert au comparatif des modèles d'images.
export type ImageReelProps = {
  images: string[]; // fichiers dans le dossier public passé à Remotion
  seconds_per_image: number;
  hook: string;
  label: string; // nom du modèle, affiché en bas
  captions: string[]; // une légende par image
};

const FADE = 8;
const MOVES = [
  { z: [1.08, 1.22], x: [0, -40], y: [0, -30], r: [0, 0.6] },
  { z: [1.22, 1.08], x: [-30, 30], y: [-20, 10], r: [0.4, -0.4] },
  { z: [1.1, 1.25], x: [30, 0], y: [20, -20], r: [-0.5, 0.3] },
  { z: [1.25, 1.12], x: [0, 30], y: [-30, 0], r: [0.2, -0.5] },
];

const Shot: React.FC<{ src: string; i: number; len: number }> = ({ src, i, len }) => {
  const f = useCurrentFrame();
  const m = MOVES[i % MOVES.length];
  const k = Easing.inOut(Easing.sin)(Math.min(1, f / len));
  const lerp = (a: number[]) => a[0] + (a[1] - a[0]) * k;
  const opacity = interpolate(f, [0, FADE], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity, overflow: "hidden", backgroundColor: "#000" }}>
      <Img src={staticFile(src)} style={{
        width: "100%", height: "100%", objectFit: "cover",
        transform: `translate(${lerp(m.x)}px, ${lerp(m.y)}px) scale(${lerp(m.z)}) rotate(${lerp(m.r)}deg)`,
      }} />
    </AbsoluteFill>
  );
};

const stroke = { WebkitTextStroke: `12px ${T.ink}`, paintOrder: "stroke fill" as const };

export const ImageReel: React.FC<ImageReelProps> = ({ images, seconds_per_image, hook, label, captions }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = Math.round(seconds_per_image * fps);
  const hookOut = interpolate(frame, [len - 10, len], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const idx = Math.min(images.length - 1, Math.floor(frame / len));
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {images.map((src, i) => (
        <Sequence key={src} from={i * len - (i ? FADE : 0)} durationInFrames={len + FADE}>
          <Shot src={src} i={i} len={len + FADE} />
        </Sequence>
      ))}
      {hookOut > 0 && (
        <div style={{ position: "absolute", top: 300, left: 60, right: 60, textAlign: "center", opacity: hookOut,
          fontFamily: T.hookFont, fontSize: 84, lineHeight: 1.1, color: "#FFFFFF", ...stroke }}>
          {hook}
        </div>
      )}
      {captions[idx] && frame >= len - 4 && (
        <div style={{ position: "absolute", top: 1420, left: 70, right: 70, textAlign: "center",
          fontFamily: T.font, fontWeight: 800, fontSize: 66, lineHeight: 1.15, color: "#FFFFFF", ...stroke }}>
          {captions[idx]}
        </div>
      )}
      <div style={{ position: "absolute", top: 210, left: 0, right: 0, textAlign: "center" }}>
        <span style={{ background: T.ink, color: "#fff", fontFamily: T.hookFont, fontSize: 38, padding: "10px 28px", borderRadius: 40 }}>
          {label}
        </span>
      </div>
    </AbsoluteFill>
  );
};
