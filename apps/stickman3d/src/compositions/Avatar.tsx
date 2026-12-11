import React, { useMemo } from "react";
import { AbsoluteFill, Img } from "remotion";
import { characterSvg } from "../engine/character/draw";
import { EXPRESSIONS, OUTFITS, POSES } from "../engine/character/presets";
import { Expression } from "../engine/character/rig";

/**
 * Photo de profil 1080x1080 : le héros en buste, fond uni contrasté, lisible même en tout petit (rond).
 * props : { bg: couleur de fond, expression, head: inclinaison de la tête (°), symbol?: « ? » ou « ! » au-dessus de la tête }
 */
export type AvatarProps = { bg: string; expression: string; head?: number; symbol?: string };

const uri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const INK = "#1b0e0a";

export const Avatar: React.FC<AvatarProps> = ({ bg, expression, head = 0, symbol }) => {
  const box = { x0: -52, x1: 52, y0: 66, y1: 178 };
  const { svg, w, h } = useMemo(
    () =>
      characterSvg({
        pose: { ...POSES.debout, head },
        expr: (EXPRESSIONS as Record<string, Expression>)[expression],
        outfit: OUTFITS.base,
        S: 9.6,
        box,
        seed: `avatar-${expression}`,
      }),
    [expression, head],
  );
  return (
    <AbsoluteFill style={{ backgroundColor: bg, alignItems: "center", justifyContent: "flex-end", overflow: "hidden" }}>
      {/* halo clair derrière la tête : détache la silhouette du fond */}
      <div style={{ position: "absolute", width: 860, height: 860, borderRadius: "50%", top: 60, background: "radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 68%)" }} />
      <Img src={uri(svg)} style={{ width: w, height: h, marginBottom: -20 }} />
      {symbol ? (
        <div
          style={{
            position: "absolute",
            top: 40,
            right: 170,
            fontFamily: "'Avenir Next', 'Futura', 'Arial Black', sans-serif",
            fontWeight: 900,
            fontSize: 260,
            color: "#ffffff",
            WebkitTextStroke: `26px ${INK}`,
            paintOrder: "stroke fill",
            transform: "rotate(12deg)",
          }}
        >
          {symbol}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
