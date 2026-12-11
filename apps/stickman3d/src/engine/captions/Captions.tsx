import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { VoiceWord } from "../character/anim";

export const CAPTION_YELLOW = "#ffe21a";

/** découpe en groupes courts : coupure sur les pauses et la ponctuation, ~16 caractères max */
export const chunkWords = (words: VoiceWord[], maxChars = 16): VoiceWord[][] => {
  const out: VoiceWord[][] = [];
  let cur: VoiceWord[] = [];
  words.forEach((w, i) => {
    const len = cur.reduce((a, x) => a + x.w.length + 1, 0);
    if (cur.length && len + w.w.length > maxChars) {
      out.push(cur);
      cur = [];
    }
    cur.push(w);
    const next = words[i + 1];
    if (/[…,.?!]$/.test(w.w) || (next && next.t0 - w.t1 > 0.28)) {
      out.push(cur);
      cur = [];
    }
  });
  if (cur.length) out.push(cur);
  return out;
};

/**
 * Sous-titres mot par mot : chaque mot apparaît quand il est prononcé (petit « pop » en ressort),
 * le mot en cours est jaune, les mots déjà dits restent blancs.
 * `start` : image où commence la réplique ; `end` : image où la réplique suivante commence (la ligne s'efface alors,
 * pour que deux répliques enchaînées ne se superposent pas).
 */
export const Captions: React.FC<{ words: VoiceWord[]; start: number; y: number; end?: number }> = ({ words, start, y, end }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (end !== undefined && frame >= end) return null;
  const t = (frame - start) / fps;
  const chunks = chunkWords(words);
  const idx = chunks.findIndex((c, i) => t >= c[0].t0 - 0.05 && (i === chunks.length - 1 ? t <= c[c.length - 1].t1 + 0.6 : t < chunks[i + 1][0].t0 - 0.05));
  if (idx < 0) return null;
  const chunk = chunks[idx];
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: y, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 44px" }}>
      {chunk.map((w, i) => {
        const appear = start + Math.round(w.t0 * fps);
        if (frame < appear) return <span key={i} style={{ visibility: "hidden", fontSize: 96 }}>{w.w}</span>;
        const pop = spring({ frame: frame - appear, fps, config: { damping: 11, stiffness: 260, mass: 0.6 } });
        const current = t >= w.t0 && (t < w.t1 + 0.08 || i === chunk.length - 1);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              fontFamily: "'Avenir Next', 'Futura', 'Arial Black', sans-serif",
              fontWeight: 900,
              fontSize: 96,
              lineHeight: 1.12,
              letterSpacing: -1,
              textTransform: "uppercase",
              color: current ? CAPTION_YELLOW : "#ffffff",
              WebkitTextStroke: "14px #1b0e0a",
              paintOrder: "stroke fill",
              textShadow: "0 7px 0 rgba(27,14,10,0.85)",
              transform: `scale(${0.6 + 0.4 * pop + (current ? 0.06 : 0)}) translateY(${(1 - pop) * 18}px)`,
            }}
          >
            {w.w}
          </span>
        );
      })}
    </div>
  );
};
