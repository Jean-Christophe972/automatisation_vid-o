// Expressions : yeux, sourcils et bouche interchangeables.
export type Eyes = "open" | "wide" | "happy" | "closed";
export type Brows = "flat" | "raised" | "worried" | "angry" | "none";
export type Mouth = "smile" | "grin" | "open" | "o" | "frown" | "wavy" | "flat";

export type Expression = {
  eyes: Eyes;
  brows: Brows;
  mouth: Mouth;
  // Direction du regard, de -1 à 1 (x vers l'avant, y vers le bas).
  look?: { x: number; y: number };
  blush?: boolean;
  sweat?: boolean;
};

export const EXPRESSIONS = {
  neutral: { eyes: "open", brows: "flat", mouth: "smile", look: { x: 0, y: 0 } },
  curious: { eyes: "open", brows: "raised", mouth: "flat", look: { x: 1, y: 0.4 } },
  happy: { eyes: "open", brows: "raised", mouth: "grin", look: { x: 0.3, y: 0 } },
  euphoric: { eyes: "happy", brows: "raised", mouth: "grin", blush: true },
  shocked: { eyes: "wide", brows: "raised", mouth: "o", look: { x: 0.6, y: 0.3 } },
  worried: { eyes: "open", brows: "worried", mouth: "wavy", look: { x: 0.8, y: 0.6 }, sweat: true },
  sad: { eyes: "open", brows: "worried", mouth: "frown", look: { x: 0, y: 0.7 } },
  angry: { eyes: "open", brows: "angry", mouth: "frown", look: { x: 0.4, y: 0 } },
} satisfies Record<string, Expression>;

export type ExpressionName = keyof typeof EXPRESSIONS;
