import React, { useMemo } from "react";
import { AbsoluteFill, Img } from "remotion";
import { P, Svg } from "../engine/ink/ink";
import { characterSvg, DrawOpts, Outfit } from "../engine/character/draw";
import { EXPRESSIONS, mixExpr, OUTFITS, POSES, walkPose } from "../engine/character/presets";
import { speak } from "../engine/character/anim";
import { Expression, Pose, V } from "../engine/character/rig";
import { CAST } from "../engine/character/cast";
import { WEAR } from "../engine/character/wear";

const uri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const FONT = "Avenir Next, Futura, sans-serif";

/** tabouret encré (planche seulement : dans les histoires, l'assise vient du décor) */
const stool: DrawOpts["under"] = (s: Svg, T: (v: V) => P) => {
  const seat: V[] = [[-17, 46], [17, 46], [16, 40.5], [-16, 40.5]];
  const legs: V[][] = [[[-14, 41], [-11, 41], [-12, 0], [-15.5, 0]], [[11, 41], [14, 41], [15.5, 0], [12, 0]], [[-2, 41], [1, 41], [1.5, 2], [-2, 2]]];
  legs.forEach((l, i) => s.shape(l.map(T), { seed: `stl${i}`, fill: "#9a6a48", w: 4 }));
  s.shape(seat.map(T), { seed: "seat", fill: "#b98458", w: 4.4 });
};

const Fig: React.FC<{ pose: Pose; expr: Expression; outfit?: Outfit; S: number; box: { x0: number; x1: number; y0: number; y1: number }; label: string; w: number; h: number; under?: DrawOpts["under"] }> = ({ pose, expr, outfit = OUTFITS.base, S, box, label, w, h, under }) => {
  const img = useMemo(() => characterSvg({ pose, expr, outfit, S, box, seed: label, under }), [pose, expr, outfit, S, box, label, under]);
  return (
    <div style={{ width: w, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ width: w, height: h, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
        <Img src={uri(img.svg)} style={{ maxWidth: w, maxHeight: h, width: img.w, height: img.h, objectFit: "contain" }} />
      </div>
      <div style={{ fontFamily: FONT, fontSize: 25, fontWeight: 600, color: "#4a3a30", marginTop: 4, textAlign: "center" }}>{label}</div>
    </div>
  );
};

const Sheet: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #f6efde 0%, #ece0c6 100%)", padding: "30px 24px" }}>
    <div style={{ fontFamily: FONT, fontSize: 42, fontWeight: 700, color: "#3a2a22", margin: "0 0 14px 30px" }}>{title}</div>
    {children}
  </AbsoluteFill>
);

const Grid: React.FC<{ cols: number; children: React.ReactNode; title?: string }> = ({ cols, children, title }) => (
  <div style={{ marginBottom: 18 }}>
    {title ? <div style={{ fontFamily: FONT, fontSize: 24, letterSpacing: 4, textTransform: "uppercase", color: "#9a7f66", margin: "0 0 4px 30px" }}>{title}</div> : null}
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, justifyItems: "center", rowGap: 14 }}>{children}</div>
  </div>
);

const FULL = { x0: -62, x1: 62, y0: -3, y1: 172 };
const N = EXPRESSIONS.neutre;

const POSE_LIST: Array<[string, Pose, Expression, Partial<{ box: typeof FULL; under: DrawOpts["under"] }>?]> = [
  ["Debout", POSES.debout, N],
  ["Marche", walkPose(0.02), N],
  ["Pointe du doigt", POSES.pointe, EXPRESSIONS.malice],
  ["Bras croisés", POSES.brasCroises, EXPRESSIONS.colere],
  ["Assis", POSES.assis, N, { under: stool }],
  ["Allongé", POSES.allonge, EXPRESSIONS.fatigue, { box: { x0: -82, x1: 98, y0: -3, y1: 70 } }],
  ["Courir", POSES.courir, EXPRESSIONS.peur],
  ["Saut de joie", POSES.sautJoie, EXPRESSIONS.joie, { box: { x0: -62, x1: 62, y0: -3, y1: 200 } }],
  ["Danser", POSES.danser, EXPRESSIONS.joie],
  ["Tomber à genoux", POSES.tomberGenoux, EXPRESSIONS.pleurs],
  ["Mains sur la tête", POSES.panique, EXPRESSIONS.peur],
  ["Haussement d'épaules", POSES.haussement, EXPRESSIONS.sceptique],
  ["Réflexion", POSES.reflexion, EXPRESSIONS.sceptique],
  ["Téléphone à l'oreille", POSES.telephoneOreille, N],
  ["Regarder son téléphone", POSES.regarderTelephone, { ...N, look: [0, -0.8] }],
  ["Compter des billets", POSES.compterBillets, EXPRESSIONS.sourireEnCoin],
  ["Applaudir", POSES.applaudir, EXPRESSIONS.joie],
  ["Pouce levé", POSES.pouce, EXPRESSIONS.sourireEnCoin],
  ["Signe de la main", POSES.signeMain, EXPRESSIONS.joie],
  ["Se cacher le visage", POSES.cacherVisage, EXPRESSIONS.gene],
  ["Effondré de fatigue", POSES.effondre, EXPRESSIONS.fatigue, { box: { x0: -50, x1: 90, y0: -3, y1: 120 } }],
  ["Victoire", POSES.victoire, EXPRESSIONS.fierte],
];

export const PosesSheet: React.FC = () => (
  <Sheet title="Bibliothèque · poses (22)">
    <Grid cols={6}>
      {POSE_LIST.map(([label, pose, expr, o]) => (
        <Fig key={label} label={label} pose={pose} expr={expr} S={2.6} box={o?.box ?? FULL} under={o?.under} w={300} h={430} />
      ))}
    </Grid>
  </Sheet>
);

const BUST = { x0: -46, x1: 46, y0: 70, y1: 178 };
const FRONT: Pose = { ...POSES.attente, head: 3 };
const EXPR_LIST: Array<[string, Expression, Pose?]> = [
  ["Neutre", N],
  ["Joie", EXPRESSIONS.joie],
  ["Surprise", EXPRESSIONS.surprise],
  ["Colère", EXPRESSIONS.colere],
  ["Malice", EXPRESSIONS.malice],
  ["Sourire en coin", EXPRESSIONS.sourireEnCoin],
  ["Sceptique", EXPRESSIONS.sceptique, { ...FRONT, head: -6 }],
  ["Triste", EXPRESSIONS.triste, { ...FRONT, head: 6 }],
  ["Pleurs", EXPRESSIONS.pleurs],
  ["Peur", EXPRESSIONS.peur, { ...FRONT, shrug: 3 }],
  ["Dégoût", EXPRESSIONS.degout, { ...FRONT, head: -5 }],
  ["Amoureux", EXPRESSIONS.amoureux, { ...FRONT, head: 7 }],
  ["Choc extrême", EXPRESSIONS.chocExtreme],
  ["Fatigue", EXPRESSIONS.fatigue, { ...FRONT, head: 9 }],
  ["Gêne", EXPRESSIONS.gene, { ...FRONT, head: -7 }],
  ["Fierté", EXPRESSIONS.fierte, { ...FRONT, head: -6 }],
  ["Larmes de joie", EXPRESSIONS.larmesDeJoie],
];

const MIX_LIST: Array<[string, Expression]> = [
  ["Triste + joie (50 %)", mixExpr(EXPRESSIONS.triste, EXPRESSIONS.joie, 0.5)],
  ["Peur qui parle « a »", speak(EXPRESSIONS.peur, { open: 0.85, round: 0, wide: 0.6 })],
  ["Amoureux qui parle « o »", speak(EXPRESSIONS.amoureux, { open: 0.6, round: 1, wide: 0 })],
  ["Sceptique qui parle « é »", speak(EXPRESSIONS.sceptique, { open: 0.55, round: 0, wide: 1 })],
  ["Gêne + sourire en coin", mixExpr(EXPRESSIONS.gene, EXPRESSIONS.sourireEnCoin, 0.5)],
  ["Colère + pleurs", mixExpr(EXPRESSIONS.colere, EXPRESSIONS.pleurs, 0.5)],
];

export const ExpressionsSheet: React.FC = () => (
  <Sheet title="Bibliothèque · expressions (17) et mélanges">
    <Grid cols={6}>
      {EXPR_LIST.map(([label, expr, pose]) => (
        <Fig key={label} label={label} pose={pose ?? FRONT} expr={expr} S={3.1} box={BUST} w={300} h={340} />
      ))}
    </Grid>
    <Grid cols={6} title="Mélanges et synchro des lèvres">
      {MIX_LIST.map(([label, expr]) => (
        <Fig key={label} label={label} pose={FRONT} expr={expr} S={3.1} box={BUST} w={300} h={340} />
      ))}
    </Grid>
  </Sheet>
);

const CAST_LIST: Array<[string, Outfit, Pose, Expression]> = [
  ["Héros", CAST.heros, POSES.debout, N],
  ["La crush", CAST.crush, POSES.signeMain, EXPRESSIONS.joie],
  ["Le meilleur ami", CAST.ami, POSES.pouce, EXPRESSIONS.sourireEnCoin],
  ["Le patron", CAST.patron, POSES.brasCroises, EXPRESSIONS.colere],
  ["Le parent", CAST.parent, POSES.haussement, EXPRESSIONS.triste],
  ["Le guichetier", CAST.guichetier, POSES.attente, { ...EXPRESSIONS.malice, look: [0, 0] }],
  ["Le riche arrogant", CAST.riche, POSES.pointe, EXPRESSIONS.fierte],
  ["L'agent de sécurité", CAST.agent, POSES.brasCroises, EXPRESSIONS.sceptique],
  ["Figurant 1", CAST.figurant1, POSES.regarderTelephone, { ...N, look: [0, -0.8] }],
  ["Figurant 2", CAST.figurant2, POSES.telephoneOreille, EXPRESSIONS.joie],
  ["Figurant 3", CAST.figurant3, POSES.debout, EXPRESSIONS.sceptique],
];

export const CastSheet: React.FC = () => (
  <Sheet title="Personnages secondaires · même squelette, même trait">
    <Grid cols={6}>
      {CAST_LIST.map(([label, outfit, pose, expr]) => (
        <Fig key={label} label={label} outfit={outfit} pose={pose} expr={expr} S={2.55} box={{ x0: -62, x1: 62, y0: -3, y1: 188 }} w={300} h={500} />
      ))}
    </Grid>
  </Sheet>
);

// ---------- accessoires ----------
const withHand = (pose: Pose, arm: Pose["armB"]): Pose => ({ ...pose, armB: arm });
const SHOW = (hand: HandShapeName, handAngle = 0): Pose => withHand(POSES.debout, { target: [16, -15], bend: -1, hand, handAngle, thumb: 1 });
const UPRIGHT = (hand: HandShapeName): Pose => withHand(POSES.debout, { target: [13, -19], bend: -1, hand, handAngle: 40 });
const HANG = (hand: HandShapeName): Pose => withHand(POSES.debout, { target: [6, -41], bend: 1, hand });
type HandShapeName = NonNullable<Pose["armB"]["hand"]>;

const ACC_LIST: Array<[string, Pose, Expression, Outfit?]> = [
  ["Téléphone", POSES.regarderTelephone, { ...N, look: [0, -0.8] }],
  ["Liasse de billets", POSES.compterBillets, EXPRESSIONS.sourireEnCoin],
  ["Carte bancaire", SHOW("card", 10), EXPRESSIONS.malice],
  ["Ticket de loto", SHOW("ticket", 10), EXPRESSIONS.surprise],
  ["Clés de voiture", HANG("keys"), EXPRESSIONS.fierte],
  ["Verre (champagne)", UPRIGHT("glass"), EXPRESSIONS.joie],
  ["Café", UPRIGHT("coffee"), EXPRESSIONS.fatigue],
  ["Valise", HANG("suitcase"), N],
  ["Sac de luxe", HANG("bag"), EXPRESSIONS.fierte],
  ["Lunettes de soleil", POSES.pouce, EXPRESSIONS.sourireEnCoin, WEAR.lunettesSoleil(OUTFITS.base)],
  ["Casquette", POSES.debout, EXPRESSIONS.joie, WEAR.casquette(OUTFITS.base)],
  ["Couronne", POSES.victoire, EXPRESSIONS.fierte, WEAR.couronne(OUTFITS.base)],
  ["Costume", POSES.debout, EXPRESSIONS.malice, WEAR.costume(OUTFITS.base)],
  ["Cravate", POSES.debout, N, WEAR.cravate(OUTFITS.base)],
];

export const AccessoriesSheet: React.FC = () => (
  <Sheet title="Accessoires (14) · tenus en main ou portés">
    <Grid cols={7}>
      {ACC_LIST.map(([label, pose, expr, outfit]) => (
        <Fig key={label} label={label} pose={pose} expr={expr} outfit={outfit} S={2.25} box={{ x0: -55, x1: 60, y0: -3, y1: 186 }} w={262} h={440} />
      ))}
    </Grid>
  </Sheet>
);
