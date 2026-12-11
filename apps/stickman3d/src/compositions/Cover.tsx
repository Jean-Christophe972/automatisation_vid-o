import React from "react";
import { AbsoluteFill, CalculateMetadataFunction } from "remotion";
import { calculateScenarioMetadata, ScenarioProps, ScenarioVideo } from "./ScenarioVideo";
import { resolveTime } from "../scenario/plan";
import { TimeRef } from "../scenario/types";
import { CAPTION_YELLOW } from "../engine/captions/Captions";

/**
 * Couverture 1080x1920 (même charte pour toutes les vidéos, pour une grille de profil propre) :
 * une image forte d'une scène de l'histoire (visages dans la moitié haute), un bandeau « PARTIE N » en haut,
 * le titre en très gros dans la moitié basse. Tout le texte reste dans la zone centrale 3:4 (y 240-1680),
 * celle que garde la grille du profil TikTok.
 * props : { scene: scénario d'une scène, at: instant de la scène (s ou mot d'une réplique), title, part }
 */
export type CoverProps = { scene: ScenarioProps; at: TimeRef; title: string; part: number };

export const calculateCoverMetadata: CalculateMetadataFunction<CoverProps> = async (args) => {
  const scene = { ...args.props.scene, captions: { hide: true }, hook: false, endText: undefined, sfx: [], music: undefined } as ScenarioProps;
  const m = await calculateScenarioMetadata({ ...args, props: scene } as unknown as Parameters<typeof calculateScenarioMetadata>[0]);
  return { durationInFrames: 1, props: { ...args.props, scene: m.props as ScenarioProps } };
};

const INK = "#1b0e0a";
const FONT = "'Avenir Next', 'Futura', 'Arial Black', sans-serif";

export const Cover: React.FC<CoverProps> = ({ scene, at, title, part }) => {
  // « Et si demain… » sur une ligne, la suite en gros
  const m = title.match(/^(Et si demain…)\s*(.*)$/);
  const lead = m ? m[1] : "";
  // espace insécable avant « ? » et « ! » : jamais de ponctuation seule sur une ligne
  const main = (m ? m[2] : title).replace(/\s+([?!:;])/g, "\u00a0$1");
  const size = main.length > 34 ? 118 : main.length > 22 ? 132 : 150;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ScenarioVideo {...scene} _frame={Math.round(resolveTime(at, scene, scene._voices ?? {}) * 30)} />
      {/* voiles pour la lisibilité du texte */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,10,30,0.45) 0%, rgba(20,10,30,0) 22%, rgba(20,10,30,0) 44%, rgba(20,10,30,0.72) 62%, rgba(20,10,30,0.85) 100%)" }} />
      <div style={{ position: "absolute", bottom: 300, left: 60, right: 60, textAlign: "center", fontFamily: FONT, fontWeight: 900, textTransform: "uppercase" }}>
        {lead ? (
          <div style={{ fontSize: 84, color: "#ffffff", WebkitTextStroke: `13px ${INK}`, paintOrder: "stroke fill", textShadow: `0 8px 0 ${INK}`, letterSpacing: 1 }}>{lead}</div>
        ) : null}
        <div
          style={{
            marginTop: 14,
            fontSize: size,
            lineHeight: 1.02,
            letterSpacing: -1,
            color: CAPTION_YELLOW,
            WebkitTextStroke: `${Math.round(size * 0.15)}px ${INK}`,
            paintOrder: "stroke fill",
            textShadow: `0 11px 0 ${INK}`,
            transform: "rotate(-2deg)",
          }}
        >
          {main}
        </div>
      </div>
      <div style={{ position: "absolute", top: 260, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 96,
            letterSpacing: 4,
            color: "#ffffff",
            WebkitTextStroke: `12px ${INK}`,
            paintOrder: "stroke fill",
            background: "#e8412c",
            border: `10px solid ${INK}`,
            borderRadius: 34,
            padding: "6px 54px 12px",
            boxShadow: `0 14px 0 ${INK}`,
            transform: "rotate(-4deg)",
          }}
        >
          PARTIE {part}
        </div>
      </div>
    </AbsoluteFill>
  );
};
