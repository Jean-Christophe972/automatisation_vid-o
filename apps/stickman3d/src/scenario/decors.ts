import { Light } from "../engine/character/draw";
import { LayerSpec, Mode } from "../engine/scenes/types";
import { CHAMBRE } from "../sets/chambre";
import { OPENSPACE } from "../sets/openspace";
import { BANQUE } from "../sets/banque";
import { TABAC } from "../sets/tabac";
import { LUXE } from "../sets/luxe";
import { PENTHOUSE } from "../sets/penthouse";
import { VOITURE } from "../sets/voiture";
import { PLAGE } from "../sets/plage";
import { BOITE } from "../sets/boite";
import { CAFE } from "../sets/cafe";
import { SALON } from "../sets/salon";
import { STREET } from "../sets/street";

/** lumière d'un décor : reprise par le personnage (côté éclairé, teintes) et par son ombre au sol */
export interface DecorLight extends Light {
  /** direction de l'ombre portée au sol (x, z) */
  shadowDir: [number, number];
  shadowStrength: number;
}

/** figurant fixe d'un décor (collègues, clients…) : un personnage de la distribution, posé une fois pour toutes */
export interface Extra {
  cast: string;
  pose: string;
  expression: string;
  at: [number, number];
  y?: number;
}

export interface DecorInfo {
  layers: LayerSpec[];
  /** versions disponibles (jour, nuit) */
  modes: Mode[];
  light: Partial<Record<Mode, DecorLight>>;
  clear: Partial<Record<Mode, string>>;
  /** profondeur (z, m) par défaut du personnage */
  laneZ: number;
  /** points de placement nommés : [x, z] (m) */
  spots: Record<string, [number, number]>;
  /** positions x autorisées pour le personnage (m) */
  charX: [number, number];
  /** positions x autorisées pour la caméra : au-delà, on verrait le bord du décor */
  camX: [number, number];
  /** figurants fixes, par moment de la journée */
  extras?: Partial<Record<Mode, Extra[]>>;
  /** hauteur du sol sous le personnage (m) : lit, estrade… (0 par défaut) */
  floorAt?: (x: number, z: number) => number;
  /** plan large : hauteur de caméra et inclinaison (degrés, + = vers le haut) */
  wide?: { y: number; tilt: number; dist?: number };
  /** distances de caméra propres au décor (petits espaces : voiture) */
  framingDist?: Partial<Record<"wide" | "medium" | "close" | "face", number>>;
  /** décalage vertical de la visée et de la caméra (m) : personnage assis (voiture) */
  aimDy?: number;
}

/**
 * Place du personnage dans l'ordre d'affichage, d'après sa profondeur : devant les sols et les plans
 * situés derrière lui, derrière ceux qui sont devant (table basse devant le canapé, premier plan…).
 */
export const characterOrder = (layers: LayerSpec[], z: number): number => {
  let o = 0;
  for (const l of layers) {
    const p = l.placement;
    if (p.kind === "ground" || p.z < z) o = Math.max(o, l.order);
  }
  return o + 0.5;
};

export const DECORS: Record<string, DecorInfo> = {
  street: {
    layers: STREET,
    modes: ["day", "night", "rain"],
    light: {
      day: { from: "left", warm: "#ffe6c2", cool: "#c9c2ea", shadowDir: [0.14, 0.99], shadowStrength: 0.55 },
      // nuit : réverbère et vitrines allumées derrière, à gauche
      night: { from: "left", warm: "#ffc98a", cool: "#5d5aa6", ambient: "#aaa8dc", shadowDir: [0.3, 0.95], shadowStrength: 0.5 },
      // pluie : ciel couvert, lumière diffuse, ombres faibles
      rain: { from: "left", warm: "#e9ecf6", cool: "#a7abc8", ambient: "#d3d5e4", shadowDir: [0.1, 0.99], shadowStrength: 0.22 },
    },
    clear: { day: "#b6d8e4", night: "#1f2147", rain: "#9ea3bf" },
    laneZ: -6.2,
    spots: { horsChampGauche: [-2.1, -6.2], gauche: [-0.9, -6.2], centre: [0.2, -6.2], droite: [1.2, -6.2], horsChampDroite: [2.1, -6.2] },
    charX: [-2.6, 2.6],
    camX: [-1.0, 1.0],
  },
  salon: {
    layers: SALON,
    modes: ["day", "night"],
    light: {
      // jour : la fenêtre derrière, un peu à gauche ; ombres vers la caméra
      day: { from: "left", warm: "#ffe9c8", cool: "#cdc6ea", shadowDir: [0.22, 0.97], shadowStrength: 0.45 },
      // nuit : lampe sur pied à droite du canapé ; ombres vers la gauche, ambiance bleutée
      night: { from: "right", warm: "#ffc98a", cool: "#7f78c4", ambient: "#b3acdf", shadowDir: [-0.62, 0.78], shadowStrength: 0.6 },
    },
    clear: { day: "#e9dcc4", night: "#2c2846" },
    laneZ: -6.3,
    spots: { horsChampGauche: [-1.9, -6.3], gauche: [-0.85, -6.3], centre: [0.35, -5.9], droite: [1.45, -6.3], horsChampDroite: [2.1, -6.3], canape: [0.3, -7.75] },
    charX: [-2.2, 2.2],
    camX: [-0.7, 0.9],
    wide: { y: 1.45, tilt: -5 },
  },
  chambre: {
    layers: CHAMBRE,
    modes: ["day", "night"],
    light: {
      // matin : soleil bas par la fenêtre à droite, rayures des stores ; ombres vers la gauche
      day: { from: "right", warm: "#ffd09a", cool: "#c3bde8", shadowDir: [-0.5, 0.86], shadowStrength: 0.5 },
      // nuit : lune à travers les stores, écran du téléphone
      night: { from: "right", warm: "#b8c6ff", cool: "#5d5aa6", ambient: "#aaa6dc", shadowDir: [-0.5, 0.86], shadowStrength: 0.5 },
    },
    clear: { day: "#f3d9b8", night: "#232241" },
    laneZ: -6.2,
    spots: { horsChampGauche: [-1.9, -6.2], gauche: [-0.8, -6.2], centre: [0.3, -6.0], droite: [1.35, -6.2], horsChampDroite: [2.1, -6.2], lit: [-1.4, -7.65] },
    floorAt: (x, z) => (x > -2.15 && x < 0.15 && z < -7.4 && z > -7.95 ? 0.5 : 0),
    charX: [-2.2, 2.2],
    camX: [-0.7, 0.9],
    wide: { y: 1.45, tilt: -5 },
  },
  openspace: {
    layers: OPENSPACE,
    modes: ["day", "night"],
    light: {
      // jour : néons au plafond et grande baie vitrée derrière ; ombres courtes vers la caméra
      day: { from: "left", warm: "#fff3dc", cool: "#c4c8ea", shadowDir: [0.12, 0.99], shadowStrength: 0.4 },
      // soirée : étage vide, un néon et les écrans ; lumière froide
      night: { from: "right", warm: "#c4d4ff", cool: "#55559c", ambient: "#b0b2e2", shadowDir: [-0.35, 0.94], shadowStrength: 0.45 },
    },
    clear: { day: "#c3e0ee", night: "#1f2147" },
    laneZ: -6.3,
    spots: { horsChampGauche: [-2.1, -6.3], gauche: [-0.75, -6.4], machineCafe: [-1.35, -6.95], centre: [0.3, -6.1], droite: [1.35, -6.4], horsChampDroite: [2.2, -6.3] },
    extras: {
      day: [
        // deux collègues debout dans l'allée du fond (visibles entre le coin café, le héros et le tableau),
        // une collègue assise à son poste à droite
        { cast: "figurant1", pose: "regarderTelephone", expression: "neutre", at: [-0.42, -9.35] },
        { cast: "figurant3", pose: "telephoneOreille", expression: "sceptique", at: [1.28, -9.35] },
        { cast: "figurant2", pose: "assisFace", expression: "joie", at: [2.3, -9.15] },
      ],
    },
    charX: [-2.3, 2.3],
    camX: [-0.8, 0.9],
    wide: { y: 1.5, tilt: -4 },
  },
  banque: {
    layers: BANQUE,
    modes: ["day", "night"],
    light: {
      // jour : lumière froide des grandes fenêtres hors champ à gauche
      day: { from: "left", warm: "#eef3ff", cool: "#9fa6d8", shadowDir: [0.3, 0.95], shadowStrength: 0.45 },
      // soirée : banque fermée, seul le coffre luit (doré, à droite)
      night: { from: "right", warm: "#ffd88a", cool: "#4f4f98", ambient: "#a8acdc", shadowDir: [-0.45, 0.89], shadowStrength: 0.55 },
    },
    clear: { day: "#dde1e6", night: "#1f2147" },
    laneZ: -6.3,
    spots: { horsChampGauche: [-2.2, -6.4], file: [-1.9, -6.3], guichet: [-0.7, -7.25], centre: [0.3, -6.2], coffre: [1.4, -8.6], droite: [1.45, -6.5], horsChampDroite: [2.2, -6.4] },
    extras: {
      day: [
        { cast: "guichetier", pose: "attente", expression: "malice", at: [-0.75, -8.3] },
        { cast: "agent", pose: "brasCroises", expression: "sceptique", at: [2.45, -8.75] },
      ],
      night: [{ cast: "agent", pose: "brasCroises", expression: "fatigue", at: [2.45, -8.75] }],
    },
    charX: [-2.3, 2.3],
    camX: [-0.8, 0.9],
    wide: { y: 1.5, tilt: -3 },
  },
  tabac: {
    layers: TABAC,
    modes: ["day", "night"],
    light: {
      day: { from: "left", warm: "#ffe6c2", cool: "#c4c2e6", shadowDir: [0.2, 0.98], shadowStrength: 0.45 },
      // soir : l'enseigne rouge et l'écran des résultats éclairent
      night: { from: "left", warm: "#ff9a8a", cool: "#55559c", ambient: "#b0aee0", shadowDir: [0.35, 0.94], shadowStrength: 0.5 },
    },
    clear: { day: "#e3e0d8", night: "#1f2147" },
    laneZ: -6.3,
    spots: { horsChampGauche: [-2.1, -6.3], gauche: [-0.9, -6.4], comptoir: [-0.55, -7.25], centre: [0.3, -6.1], droite: [1.4, -6.5], horsChampDroite: [2.2, -6.3] },
    extras: { day: [{ cast: "patron", pose: "attente", expression: "malice", at: [-1.85, -8.35] }], night: [{ cast: "patron", pose: "attente", expression: "fatigue", at: [-1.85, -8.35] }] },
    charX: [-2.3, 2.3],
    camX: [-0.8, 0.9],
    wide: { y: 1.5, tilt: -7 },
  },
  luxe: {
    layers: LUXE,
    modes: ["day", "night"],
    light: {
      // jour : lumière dorée des niches et du lustre
      day: { from: "right", warm: "#ffdc9e", cool: "#c9bfe0", shadowDir: [-0.2, 0.98], shadowStrength: 0.4 },
      // soir : boutique fermée, seuls les spots dorés des niches et de la vitrine
      night: { from: "left", warm: "#ffc070", cool: "#4f4a8c", ambient: "#b3aad8", shadowDir: [0.3, 0.95], shadowStrength: 0.5 },
    },
    clear: { day: "#efe2c6", night: "#221f42" },
    laneZ: -6.3,
    spots: { horsChampGauche: [-2.2, -6.3], gauche: [-0.9, -6.4], vitrine: [-1.1, -7.15], centre: [0.2, -6.1], miroir: [0.0, -8.4], droite: [1.4, -6.5], horsChampDroite: [2.3, -6.3] },
    extras: { day: [{ cast: "figurant2", pose: "attente", expression: "sourireEnCoin", at: [-1.7, -8.25] }] },
    charX: [-2.4, 2.4],
    camX: [-0.8, 0.9],
    wide: { y: 1.5, tilt: -5 },
  },
  penthouse: {
    layers: PENTHOUSE,
    modes: ["day", "night"],
    light: {
      // jour : grand soleil par la baie vitrée, derrière ; ombres vers la caméra
      day: { from: "left", warm: "#fff1d6", cool: "#c4c8ea", shadowDir: [0.15, 0.99], shadowStrength: 0.45 },
      // nuit : lampe arc dorée à gauche, reflets bleus de la piscine
      night: { from: "left", warm: "#ffc98a", cool: "#4a5fa8", ambient: "#a9b0e0", shadowDir: [0.4, 0.92], shadowStrength: 0.5 },
    },
    clear: { day: "#bfe0ee", night: "#161a3e" },
    laneZ: -6.4,
    spots: { horsChampGauche: [-2.2, -6.4], gauche: [-0.9, -6.5], canape: [-1.55, -7.75], centre: [0.3, -6.1], baie: [1.6, -9.0], droite: [1.4, -6.5], horsChampDroite: [2.3, -6.4] },
    charX: [-2.5, 2.5],
    camX: [-0.9, 0.9],
    wide: { y: 1.5, tilt: -3 },
  },
  voiture: {
    layers: VOITURE,
    modes: ["day", "night"],
    light: {
      // jour : lumière du pare-brise, devant lui (à gauche) ; pas de sol visible, donc pas d'ombre portée
      day: { from: "left", warm: "#fff1d6", cool: "#b9bde0", shadowDir: [0.2, 0.98], shadowStrength: 0 },
      // nuit : lueur bleue du tableau de bord, réverbères qui passent
      night: { from: "left", warm: "#9fb8ff", cool: "#3f3f86", ambient: "#a9b0e0", shadowDir: [0.2, 0.98], shadowStrength: 0 },
    },
    clear: { day: "#bfe0ee", night: "#161a3e" },
    laneZ: -4.6,
    spots: { conducteur: [0.0, -4.6] },
    charX: [-1.0, 1.0],
    camX: [-0.5, 0.5],
    framingDist: { wide: 3.0, medium: 2.3, close: 1.8, face: 1.35 },
    aimDy: -0.32,
    wide: { y: 1.05, tilt: -5 },
  },
  plage: {
    layers: PLAGE,
    modes: ["day", "night"],
    light: {
      // jour : grand soleil en haut à gauche ; ombres franches vers la droite
      day: { from: "left", warm: "#fff0c8", cool: "#c4c4e6", shadowDir: [0.45, 0.89], shadowStrength: 0.55 },
      // « night » = coucher de soleil : contre-jour orangé, ambiance rose
      night: { from: "right", warm: "#ffb36b", cool: "#8a6aa8", ambient: "#efc6cc", shadowDir: [0.05, 1], shadowStrength: 0.5 },
    },
    clear: { day: "#9fd3ec", night: "#e7a58a" },
    laneZ: -6.3,
    spots: { horsChampGauche: [-2.2, -6.3], serviette: [-1.75, -6.6], gauche: [-0.9, -6.3], centre: [0.3, -6.1], parasol: [1.9, -7.4], droite: [1.4, -6.4], horsChampDroite: [2.3, -6.3] },
    charX: [-2.5, 2.5],
    camX: [-1.0, 1.0],
    wide: { y: 1.6, tilt: -3 },
  },
  boite: {
    layers: BOITE,
    modes: ["day", "night"],
    light: {
      // « day » : lumières de service, salle vide
      day: { from: "left", warm: "#f1ecf6", cool: "#9d97c4", ambient: "#d6d2e6", shadowDir: [0.1, 0.99], shadowStrength: 0.35 },
      // « night » : la fête, néons magenta à droite et cyan à gauche
      night: { from: "right", warm: "#ff8ad9", cool: "#3a3a9a", ambient: "#c9b4ee", shadowDir: [-0.4, 0.92], shadowStrength: 0.5 },
    },
    clear: { day: "#2a2540", night: "#140f28" },
    laneZ: -6.3,
    spots: { horsChampGauche: [-2.2, -6.3], gauche: [-0.9, -6.4], centre: [0.3, -6.1], droite: [1.4, -6.4], horsChampDroite: [2.3, -6.3] },
    extras: { night: [{ cast: "crush", pose: "danser", expression: "joie", at: [-1.35, -7.5] }] },
    charX: [-2.5, 2.5],
    camX: [-0.9, 0.9],
    wide: { y: 1.5, tilt: -2 },
  },
  cafe: {
    layers: CAFE,
    modes: ["day", "night"],
    light: {
      day: { from: "left", warm: "#ffe6c2", cool: "#c9c2ea", shadowDir: [0.25, 0.97], shadowStrength: 0.5 },
      // soir : guirlande et vitrines chaudes derrière
      night: { from: "left", warm: "#ffc98a", cool: "#55559c", ambient: "#b9b0de", shadowDir: [0.1, 0.99], shadowStrength: 0.45 },
    },
    clear: { day: "#b6d8e4", night: "#1f2147" },
    laneZ: -6.4,
    spots: { horsChampGauche: [-2.2, -6.4], gauche: [-1.1, -6.4], chaiseGauche: [-0.42, -7.45], centre: [0.3, -6.2], chaiseDroite: [1.02, -7.45], droite: [1.6, -6.4], horsChampDroite: [2.3, -6.4] },
    extras: {
      day: [{ cast: "figurant3", pose: "regarderTelephone", expression: "neutre", at: [-2.3, -9.0] }],
      night: [{ cast: "figurant3", pose: "regarderTelephone", expression: "fatigue", at: [-2.3, -9.0] }],
    },
    charX: [-2.5, 2.5],
    camX: [-0.8, 0.9],
    wide: { y: 1.5, tilt: -2 },
  },
};
