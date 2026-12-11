import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { VoiceWord } from "../character/anim";
import { CAPTION_YELLOW } from "./Captions";

/**
 * Phrase d'accroche en très gros : TOUTE la phrase est visible dès la première image (lisible sans le son),
 * le mot prononcé passe en jaune et grossit un peu. Léger zoom avant continu : rien n'est figé.
 * `start` / `end` : images de début de la réplique et de disparition du texte.
 */
export const HookTitle: React.FC<{ words: VoiceWord[]; start: number; end: number }> = ({ words, start, end }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame >= end) return null;
  const t = (frame - start) / fps;
  const chars = words.reduce((a, w) => a + w.w.length + 1, 0);
  // taille adaptée à la longueur de la phrase (5 lignes au plus)
  const size = chars > 80 ? 96 : chars > 55 ? 108 : 124;
  const zoom = interpolate(frame, [start, end], [1.04, 1.1]);
  const fade = interpolate(frame, [end - 5, end], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute",
        left: 50,
        right: 50,
        top: 1010,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "0 34px",
        transform: `scale(${zoom})`,
        opacity: fade,
      }}
    >
      {words.map((w, i) => {
        const current = t >= w.t0 - 0.02 && (t < (words[i + 1]?.t0 ?? w.t1 + 0.3) - 0.02);
        const said = t >= w.t0;
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              fontFamily: "'Avenir Next', 'Futura', 'Arial Black', sans-serif",
              fontWeight: 900,
              fontSize: size,
              lineHeight: 1.08,
              letterSpacing: -1,
              textTransform: "uppercase",
              color: current ? CAPTION_YELLOW : said ? "#ffffff" : "#f4ead8",
              WebkitTextStroke: `${Math.round(size * 0.16)}px #1b0e0a`,
              paintOrder: "stroke fill",
              textShadow: "0 9px 0 rgba(27,14,10,0.9), 0 0 28px rgba(27,14,10,0.55)",
              transform: `scale(${current ? 1.1 : 1}) rotate(${current ? -2 : 0}deg)`,
            }}
          >
            {w.w}
          </span>
        );
      })}
    </div>
  );
};
