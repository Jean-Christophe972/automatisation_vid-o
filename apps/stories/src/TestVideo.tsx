import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// Vidéo test de l'étape 1 : vérifie que le rendu 1080x1920 / 30 fps fonctionne.
export const TestVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const titleScale = spring({ frame, fps, config: { damping: 12 } });
  const subtitleOpacity = interpolate(frame, [25, 45], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const subtitleY = interpolate(frame, [25, 45], [40, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const progress = frame / (durationInFrames - 1);

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #FFF6E5 0%, #FFD9A8 100%)",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: "'Helvetica Neue', Arial, sans-serif",
      }}
    >
      <div
        style={{
          fontSize: 130,
          fontWeight: 900,
          color: "#1E1E1E",
          textAlign: "center",
          lineHeight: 1.05,
          transform: `scale(${titleScale})`,
        }}
      >
        Et si
        <br />
        demain…
      </div>
      <div
        style={{
          marginTop: 60,
          fontSize: 52,
          color: "#5A4632",
          opacity: subtitleOpacity,
          transform: `translateY(${subtitleY}px)`,
        }}
      >
        Vidéo test · 1080×1920 · 30 fps
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 160,
          left: 120,
          right: 120,
          height: 16,
          borderRadius: 8,
          background: "rgba(30,30,30,0.15)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: "100%",
            background: "#E8573A",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
