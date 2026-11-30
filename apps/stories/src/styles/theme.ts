import { loadFont as loadBaloo } from "@remotion/google-fonts/Baloo2";
import { loadFont as loadLuckiest } from "@remotion/google-fonts/LuckiestGuy";

const baloo = loadBaloo("normal", { weights: ["700", "800"], subsets: ["latin"] }).fontFamily;
const luckiest = loadLuckiest("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;

export type Theme = {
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
};

// Style verrouillé le 30/11 : A · Stick Figure Story (cartoon coloré, contours nets).
export const THEME: Theme = {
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
};
