// Distribution : le héros et les personnages secondaires (même squelette, même trait).
// Différenciés par coiffure, couleur de peau, tenue et silhouette. Utilisables dans scenario.json par leur nom.
import { Outfit } from "./draw";
import { GLASSES, OUTFIT_BASE } from "./presets";
import {
  BALDING, BEANIE, BUN, CARDIGAN, CURLY, EARRINGS, GOLD_CHAIN, HOODIE, LONG_HAIR, MESSY_HAIR, MOUSTACHE,
  NAME_BADGE, OFFICER_CAP, PONYTAIL, SIDE_PART, SLICKED, SUIT, SUNGLASSES, UNIFORM, VEST,
} from "./wardrobe";

/** teintes de peau (le héros garde sa tête blanche de stickman) */
export const SKIN = { claire: "#f2d3b8", rosee: "#efc6ab", doree: "#d9a57d", mate: "#c08a62", brune: "#8e5b3c", foncee: "#5f3b27" };

export const CAST = {
  heros: OUTFIT_BASE,
  crush: {
    ...OUTFIT_BASE, name: "crush", skin: SKIN.claire, top: "shirt", sweat: "#e79aa0", sweatDark: "#cf7f87",
    pants: "#3f4f82", shoes: "#f1ece2", sole: "#cfc6b8", lashes: true, shape: { height: 0.95, width: 0.86 },
    accessories: [...LONG_HAIR("#6e3b25"), EARRINGS()],
  },
  ami: {
    ...OUTFIT_BASE, name: "meilleur ami", skin: SKIN.brune, sweat: "#d99a37", sweatDark: "#bd8128",
    pants: "#4a4f5e", shoes: "#ece6db", sole: "#c7bfb2", shape: { height: 0.98, width: 1.06 },
    accessories: [...CURLY("#22170f"), ...HOODIE("#d99a37")],
  },
  patron: {
    ...OUTFIT_BASE, name: "patron", skin: SKIN.rosee, top: "shirt", sweat: "#3c4354", sweatDark: "#2e3442",
    pants: "#3c4354", shoes: "#221d1c", sole: "#4a403c", shape: { height: 1.03, width: 1.16, belly: 1 },
    accessories: [BALDING("#8f8a86"), MOUSTACHE("#8f8a86"), SUIT("#2e3442", "#fbfaf5", "#a33a3a")],
  },
  parent: {
    ...OUTFIT_BASE, name: "parent", skin: SKIN.doree, sweat: "#a07cab", sweatDark: "#86668f", top: "shirt",
    pants: "#5b4b45", shoes: "#3a2c28", sole: "#d9cbb8", lashes: true, shape: { height: 0.95, width: 0.95 },
    accessories: [...BUN("#5a3d2e"), CARDIGAN(), GLASSES],
  },
  guichetier: {
    ...OUTFIT_BASE, name: "guichetier", skin: SKIN.mate, top: "shirt", sweat: "#eef0f3", sweatDark: "#d3d8e0",
    pants: "#2f3240", shoes: "#221d1c", sole: "#4a403c", shape: { height: 1.0, width: 0.98 },
    accessories: [SIDE_PART("#1f1a17"), VEST("#5b6e5d"), NAME_BADGE],
  },
  riche: {
    ...OUTFIT_BASE, name: "riche arrogant", skin: SKIN.claire, top: "shirt", sweat: "#efe6d2", sweatDark: "#d8ccb2",
    pants: "#efe6d2", shoes: "#7a3e1f", sole: "#3a2418", shape: { height: 1.06, width: 0.95 },
    accessories: [SLICKED("#c9a35c"), SUIT("#d8ccb2", "#7a4ea3", null), GOLD_CHAIN, SUNGLASSES],
  },
  agent: {
    ...OUTFIT_BASE, name: "agent", skin: SKIN.foncee, top: "shirt", sweat: "#2f4068", sweatDark: "#24324f",
    pants: "#24304d", shoes: "#18181d", sole: "#2c2c33", shape: { height: 1.05, width: 1.12 },
    accessories: [OFFICER_CAP("#26355c"), UNIFORM("#24324f")],
  },
  figurant1: {
    ...OUTFIT_BASE, name: "figurant 1", skin: SKIN.doree, sweat: "#8a8f99", sweatDark: "#72767f",
    pants: "#3d3f48", shape: { height: 1.0, width: 1.0 }, accessories: [MESSY_HAIR("#3a2a20"), ...HOODIE("#8a8f99")],
  },
  figurant2: {
    ...OUTFIT_BASE, name: "figurant 2", skin: SKIN.rosee, sweat: "#6d8a6a", sweatDark: "#58735a",
    pants: "#4b3f3a", lashes: true, shape: { height: 0.96, width: 0.9 }, accessories: [...PONYTAIL("#c98b4a")],
  },
  figurant3: {
    ...OUTFIT_BASE, name: "figurant 3", skin: SKIN.foncee, top: "shirt", sweat: "#b5584a", sweatDark: "#954538",
    pants: "#2f3a4a", shape: { height: 1.02, width: 1.04 }, accessories: [BEANIE("#3f5f7a", "#30495e")],
  },
} satisfies Record<string, Outfit>;

export type CastName = keyof typeof CAST;
