// Miroir TypeScript de packages/schemas/story_part.json (la référence).
// scripts/check-schema.mjs vérifie que les listes ci-dessous restent identiques au schéma.
import type { ExpressionName } from "../character/expressions";

export const STORY_POSES = ["stand", "walk", "reach", "shock", "crouch", "jump", "joy", "think", "worried", "sad", "sit"] as const;
export type StoryPose = (typeof STORY_POSES)[number];

export type Shot = {
  start: number;
  end: number;
  text: string;
  decor: string;
  pose: StoryPose;
  expression: ExpressionName;
  bubble?: string;
  camera?: "wide" | "close";
  other?: { expression: ExpressionName; pose?: StoryPose };
};

export type Word = { text: string; start: number; end: number };

export type StoryPartProps = {
  part: number;
  parts_total: number;
  title: string;
  hook: string;
  audio: string;
  duration_s: number;
  shots: Shot[];
  words: Word[];
};
