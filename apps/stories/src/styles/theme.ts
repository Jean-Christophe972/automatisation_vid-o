import { loadFont as loadBaloo } from "@remotion/google-fonts/Baloo2";
import { loadFont as loadChewy } from "@remotion/google-fonts/Chewy";
import { loadFont as loadLuckiest } from "@remotion/google-fonts/LuckiestGuy";
import { loadFont as loadMarker } from "@remotion/google-fonts/PermanentMarker";
import { loadFont as loadPatrick } from "@remotion/google-fonts/PatrickHand";

const baloo = loadBaloo("normal", { weights: ["700", "800"], subsets: ["latin"] }).fontFamily;
const luckiest = loadLuckiest("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;
const marker = loadMarker("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;
const patrick = loadPatrick("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;
const chewy = loadChewy("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;

export type StyleId = "stick" | "whiteboard" | "paper";

export type Theme = {
  id: StyleId;
  label: string;
  ink: string;
  inkW: number;
  limb: string;
  shirt: string;
  headFill: string;
  cap: string;
  capDark: string;
  wall: string;
  wallDark: string;
  floor: string;
  floorDark: string;
  counter: string;
  counterDark: string;
  sky: string;
  money: string;
  moneyDark: string;
  gold: string;
  goldDark: string;
  toast: string;
  bubble: string;
  font: string;
  hookFont: string;
  // Animation « sur les 2 » (une pose toutes les 2 images), typique du papier découpé.
  stepped: boolean;
};

export const THEMES: Record<StyleId, Theme> = {
  stick: {
    id: "stick",
    label: "Stick Figure Story",
    ink: "#1A1A1A",
    inkW: 7,
    limb: "#1A1A1A",
    shirt: "#262626",
    headFill: "#FFFFFF",
    cap: "#FF7A1A",
    capDark: "#D95A00",
    wall: "#FFD36E",
    wallDark: "#F2B84B",
    floor: "#E58E4A",
    floorDark: "#C9733A",
    counter: "#4FB3BF",
    counterDark: "#358C97",
    sky: "#8FD3FF",
    money: "#5CC46E",
    moneyDark: "#2F8A40",
    gold: "#FFC928",
    goldDark: "#C98F00",
    toast: "#D9964A",
    bubble: "#FFFFFF",
    font: baloo,
    hookFont: luckiest,
    stepped: false,
  },
  whiteboard: {
    id: "whiteboard",
    label: "Whiteboard Explainer",
    ink: "#1C1C1C",
    inkW: 6,
    limb: "#1C1C1C",
    shirt: "#1C1C1C",
    headFill: "#FFFFFF",
    cap: "#FF7A1A",
    capDark: "#E0600A",
    wall: "#FFFFFF",
    wallDark: "#E9E9E9",
    floor: "#FFFFFF",
    floorDark: "#1C1C1C",
    counter: "#FFFFFF",
    counterDark: "#1C1C1C",
    sky: "#6EC3FF",
    money: "#3FAE55",
    moneyDark: "#1C1C1C",
    gold: "#FFC21A",
    goldDark: "#1C1C1C",
    toast: "#C98B45",
    bubble: "#FFFFFF",
    font: patrick,
    hookFont: marker,
    stepped: false,
  },
  paper: {
    id: "paper",
    label: "Paper Cut-out",
    ink: "#2B2420",
    inkW: 4,
    limb: "#2A2A30",
    shirt: "#2F2F36",
    headFill: "#FBF6EA",
    cap: "#F26B1D",
    capDark: "#C4500F",
    wall: "#9FD8CB",
    wallDark: "#7FC2B3",
    floor: "#E9B872",
    floorDark: "#CF9A55",
    counter: "#E8576B",
    counterDark: "#C23F53",
    sky: "#BDE6FF",
    money: "#7BC96F",
    moneyDark: "#3E8A35",
    gold: "#F7C736",
    goldDark: "#B88A12",
    toast: "#D69A55",
    bubble: "#FFFDF7",
    font: chewy,
    hookFont: chewy,
    stepped: true,
  },
};
