import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { THEME as T } from "../styles/theme";

// Comparatif des niveaux d'animation à partir des mêmes illustrations IA :
// - niveau 2 (2,5D) : décor vide + personnage détouré animé par Remotion (rebond, saut, tremblement…),
//   profondeur (le décor bouge moins que le personnage) et effets (étincelles, traits de vitesse, zzz) ;
// - niveau 3 : un clip vidéo animé par IA par plan.
export type LevelShot = {
  image: string; // illustration complète (repli)
  plate?: string; // décor sans personnage (niveau 2)
  cutout?: string; // personnages détourés, fond transparent (niveau 2)
  video?: string; // clip animé par IA (niveau 3)
  motion?: "idle" | "amazed" | "jump" | "shake" | "tired" | "walk" | "talk";
  fx?: "none" | "sparkles" | "speed" | "zzz" | "confetti";
};

export type LevelReelProps = {
  shots: LevelShot[];
  seconds_per_shot: number;
  hook: string;
  label: string;
  captions: string[];
};

const FADE = 8;
const cover = { position: "absolute" as const, inset: 0, width: "100%", height: "100%", objectFit: "cover" as const };

export const Fx: React.FC<{ kind?: LevelShot["fx"]; f: number }> = ({ kind, f }) => {
  if (!kind || kind === "none") return null;
  const items = Array.from({ length: 14 }, (_, i) => i);
  if (kind === "speed") {
    return (
      <svg viewBox="0 0 1080 1920" style={cover}>
        {items.map((i) => {
          const a = (i / 14) * Math.PI * 2;
          const r = 520 + ((f * 18 + i * 37) % 260);
          return <line key={i} x1={540 + Math.cos(a) * r} y1={960 + Math.sin(a) * r} x2={540 + Math.cos(a) * (r + 160)}
            y2={960 + Math.sin(a) * (r + 160)} stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" opacity={0.75} />;
        })}
      </svg>
    );
  }
  if (kind === "zzz") {
    return (
      <svg viewBox="0 0 1080 1920" style={cover}>
        {[0, 1, 2].map((i) => {
          const t = ((f + i * 20) % 60) / 60;
          return <text key={i} x={640 + t * 120 + i * 30} y={760 - t * 260} fontSize={70 + i * 20} fontFamily={T.hookFont}
            fill="#FFFFFF" stroke={T.ink} strokeWidth={8} paintOrder="stroke" opacity={1 - t}>Z</text>;
        })}
      </svg>
    );
  }
  const colors = kind === "confetti" ? ["#FFC928", "#5CC46E", "#FF7A1A", "#8FD3FF"] : ["#FFF6B0", "#FFFFFF", "#FFC928"];
  return (
    <svg viewBox="0 0 1080 1920" style={cover}>
      {items.map((i) => {
        const x = (i * 157) % 1080;
        const speed = 6 + (i % 5) * 3;
        const y = kind === "confetti" ? ((f * speed + i * 140) % 2100) - 100 : 600 + ((i * 97) % 700) - ((f * 4 + i * 30) % 300);
        const s = kind === "confetti" ? 18 : 10 + 14 * Math.abs(Math.sin(f / 6 + i));
        return kind === "confetti"
          ? <rect key={i} x={x} y={y} width={s} height={s * 1.6} fill={colors[i % colors.length]} transform={`rotate(${f * 8 + i * 40} ${x} ${y})`} />
          : <path key={i} d={`M ${x} ${y - s} Q ${x} ${y} ${x + s} ${y} Q ${x} ${y} ${x} ${y + s} Q ${x} ${y} ${x - s} ${y} Q ${x} ${y} ${x} ${y - s} Z`} fill={colors[i % 3]} />;
      })}
    </svg>
  );
};

// Mouvement du personnage détouré (niveau 2), en plus du mouvement de caméra commun.
export const charMotion = (m: LevelShot["motion"], f: number) => {
  switch (m) {
    case "idle":
      return `translate(0px, ${Math.sin(f / 14) * 5}px) scale(${1 + Math.sin(f / 14) * 0.006})`;
    case "walk":
      return `translate(${Math.sin(f / 8) * 14}px, ${-Math.abs(Math.sin(f / 4)) * 14}px) rotate(${Math.sin(f / 8) * 1.2}deg)`;
    case "talk":
      return `translate(0px, ${Math.sin(f / 5) * 4}px) rotate(${Math.sin(f / 9) * 1.4}deg)`;
    case "jump": {
      const ph = (f % 22) / 22;
      const y = -Math.sin(ph * Math.PI) * 70;
      const squash = ph < 0.08 || ph > 0.92 ? 0.94 : 1.02;
      return `translate(0px, ${y}px) scale(${2 - squash}, ${squash})`;
    }
    case "shake":
      return `translate(${Math.sin(f * 2.3) * 9}px, ${Math.cos(f * 1.7) * 5}px) scale(${1 - Math.min(1, f / 10) * 0.05})`;
    case "tired":
      return `translate(0px, ${Math.sin(f / 12) * 6}px) rotate(${Math.sin(f / 18) * 1.5}deg)`;
    default: {
      const pop = interpolate(f, [0, 6, 14], [0.96, 1.05, 1], { extrapolateRight: "clamp" });
      return `translate(0px, ${Math.sin(f / 9) * 8}px) scale(${pop})`;
    }
  }
};

export const Shot: React.FC<{ s: LevelShot; i: number; len: number }> = ({ s, i, len }) => {
  const f = useCurrentFrame();
  const k = Easing.inOut(Easing.sin)(Math.min(1, f / len));
  const opacity = interpolate(f, [0, FADE], [0, 1], { extrapolateRight: "clamp" });
  const dir = i % 2 ? -1 : 1;
  if (s.video) {
    return (
      <AbsoluteFill style={{ opacity, backgroundColor: "#000" }}>
        <OffthreadVideo src={staticFile(s.video)} muted style={{ ...cover, transform: `scale(${1.04 + 0.04 * k})` }} />
      </AbsoluteFill>
    );
  }
  // Profondeur : le décor bouge peu, le personnage davantage.
  const bg = `translate(${dir * 18 * k}px, ${-10 * k}px) scale(${1.06 + 0.04 * k})`;
  const fg = `translate(${dir * 46 * k}px, ${-18 * k}px) scale(${1.08 + 0.06 * k})`;
  return (
    <AbsoluteFill style={{ opacity, overflow: "hidden", backgroundColor: "#000" }}>
      <Img src={staticFile(s.plate ?? s.image)} style={{ ...cover, transform: bg }} />
      {s.cutout && (
        <AbsoluteFill style={{ transform: fg }}>
          <AbsoluteFill style={{ transform: charMotion(s.motion, f), transformOrigin: "50% 85%" }}>
            <Img src={staticFile(s.cutout)} style={{ ...cover, filter: "drop-shadow(0 18px 16px rgba(0,0,0,0.35))" }} />
          </AbsoluteFill>
        </AbsoluteFill>
      )}
      <Fx kind={s.fx} f={f} />
    </AbsoluteFill>
  );
};

const stroke = { WebkitTextStroke: `12px ${T.ink}`, paintOrder: "stroke fill" as const };

export const LevelReel: React.FC<LevelReelProps> = ({ shots, seconds_per_shot, hook, label, captions }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = Math.round(seconds_per_shot * fps);
  const idx = Math.min(shots.length - 1, Math.floor(frame / len));
  const hookOut = interpolate(frame, [len - 10, len], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {shots.map((s, i) => (
        <Sequence key={i} from={i * len - (i ? FADE : 0)} durationInFrames={len + FADE}>
          <Shot s={s} i={i} len={len + FADE} />
        </Sequence>
      ))}
      {hookOut > 0 && (
        <div style={{ position: "absolute", top: 300, left: 60, right: 60, textAlign: "center", opacity: hookOut,
          fontFamily: T.hookFont, fontSize: 84, lineHeight: 1.1, color: "#FFFFFF", ...stroke }}>{hook}</div>
      )}
      {captions[idx] && frame >= len - 4 && (
        <div style={{ position: "absolute", top: 1420, left: 70, right: 70, textAlign: "center", fontFamily: T.font,
          fontWeight: 800, fontSize: 66, lineHeight: 1.15, color: "#FFFFFF", ...stroke }}>{captions[idx]}</div>
      )}
      <div style={{ position: "absolute", top: 210, left: 0, right: 0, textAlign: "center" }}>
        <span style={{ background: T.ink, color: "#fff", fontFamily: T.hookFont, fontSize: 38, padding: "10px 28px", borderRadius: 40 }}>{label}</span>
      </div>
    </AbsoluteFill>
  );
};
