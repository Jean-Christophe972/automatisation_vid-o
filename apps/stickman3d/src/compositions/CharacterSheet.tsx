import React, { useMemo } from "react";
import { AbsoluteFill, Img } from "remotion";
import { characterSvg } from "../engine/character/draw";
import { EXPRESSIONS, OUTFITS, POSES, walkPose } from "../engine/character/presets";
import { Expression, Pose } from "../engine/character/rig";
import { Outfit } from "../engine/character/draw";

const uri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const Fig: React.FC<{ pose: Pose; expr: Expression; outfit?: Outfit; S: number; box: { x0: number; x1: number; y0: number; y1: number }; label: string; seed: string }> = ({ pose, expr, outfit = OUTFITS.base, S, box, label, seed }) => {
  const { svg, w, h } = useMemo(() => characterSvg({ pose, expr, outfit, S, box, seed }), [pose, expr, outfit, S, box, seed]);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 470, overflow: "visible" }}>
      <Img src={uri(svg)} style={{ width: w, height: h }} />
      <div style={{ fontFamily: "Avenir Next, Futura, sans-serif", fontSize: 30, fontWeight: 600, color: "#4a3a30", marginTop: 6 }}>{label}</div>
    </div>
  );
};

const Row: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div style={{ marginBottom: 26 }}>
    <div style={{ fontFamily: "Avenir Next, Futura, sans-serif", fontSize: 26, letterSpacing: 4, textTransform: "uppercase", color: "#9a7f66", margin: "0 0 6px 40px" }}>{title}</div>
    <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>{children}</div>
  </div>
);

/** Planche du personnage universel : expressions, poses, calques de tenue. */
export const CharacterSheet: React.FC = () => {
  const bust = { x0: -44, x1: 44, y0: 74, y1: 172 };
  const full = { x0: -50, x1: 72, y0: -3, y1: 170 };
  const front = POSES.debout;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #f6efde 0%, #ece0c6 100%)", padding: "34px 20px" }}>
      <div style={{ fontFamily: "Avenir Next, Futura, sans-serif", fontSize: 44, fontWeight: 700, color: "#3a2a22", margin: "0 0 18px 40px" }}>
        Personnage universel · planche 1
      </div>
      <Row title="Expressions">
        <Fig pose={front} expr={EXPRESSIONS.neutre} S={4.9} box={bust} label="Neutre" seed="e1" />
        <Fig pose={front} expr={EXPRESSIONS.joie} S={4.9} box={bust} label="Joie" seed="e2" />
        <Fig pose={{ ...front, head: -3 }} expr={EXPRESSIONS.surprise} S={4.9} box={bust} label="Surprise" seed="e3" />
        <Fig pose={{ ...front, head: 4 }} expr={EXPRESSIONS.colere} S={4.9} box={bust} label="Colère" seed="e4" />
      </Row>
      <Row title="Poses">
        <Fig pose={POSES.debout} expr={EXPRESSIONS.neutre} S={3.75} box={full} label="Debout" seed="p1" />
        <Fig pose={walkPose(0.02)} expr={EXPRESSIONS.neutre} S={3.75} box={full} label="Marche" seed="p2" />
        <Fig pose={POSES.pointe} expr={EXPRESSIONS.malice} S={3.75} box={full} label="Pointe du doigt" seed="p3" />
        <Fig pose={POSES.brasCroises} expr={EXPRESSIONS.colere} S={3.75} box={full} label="Bras croisés" seed="p4" />
      </Row>
      <Row title="Calques de tenue (exemples)">
        <Fig pose={POSES.debout} expr={EXPRESSIONS.neutre} outfit={OUTFITS.base} S={2.75} box={full} label="Par défaut" seed="o1" />
        <Fig pose={POSES.debout} expr={EXPRESSIONS.joie} outfit={OUTFITS.casquette} S={2.75} box={full} label="+ casquette" seed="o2" />
        <Fig pose={POSES.debout} expr={EXPRESSIONS.neutre} outfit={OUTFITS.lunettes} S={2.75} box={full} label="+ lunettes, sweat gris" seed="o3" />
        <Fig pose={POSES.debout} expr={EXPRESSIONS.neutre} outfit={OUTFITS.bureau} S={2.75} box={full} label="Chemise + cravate" seed="o4" />
      </Row>
    </AbsoluteFill>
  );
};
