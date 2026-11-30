import type { Pose } from "./skeleton";

// Bibliothèque de poses réutilisables (voir les conventions d'angles dans skeleton.ts).
export const POSES = {
  stand: { torso: 0, head: 0, armB: -6, foreB: 10, armF: 8, foreF: 12, legB: -5, shinB: 0, legF: 6, shinF: 0 },
  reach: { torso: 12, head: 10, armB: -18, foreB: 25, armF: 82, foreF: 6, legB: -12, shinB: 0, legF: 14, shinF: -4 },
  shock: { torso: -14, head: -10, armB: 96, foreB: 62, armF: 104, foreF: 58, legB: -14, shinB: 0, legF: 14, shinF: 0 },
  crouch: { torso: 18, head: -6, armB: -45, foreB: 15, armF: -35, foreF: 15, legB: 30, shinB: -62, legF: 42, shinF: -70 },
  jump: { torso: -4, head: -12, armB: 232, foreB: 0, armF: 70, foreF: 95, legB: 26, shinB: -70, legF: 48, shinF: -85 },
  joy: { torso: -6, head: -12, armB: 228, foreB: 0, armF: 64, foreF: 100, legB: -16, shinB: 0, legF: 16, shinF: 0 },
  think: { torso: 2, head: 12, armB: -8, foreB: 80, armF: 28, foreF: 125, legB: -5, shinB: 0, legF: 6, shinF: 0 },
  worried: { torso: 10, head: 16, armB: -10, foreB: 40, armF: 48, foreF: 88, legB: -8, shinB: 4, legF: 10, shinF: -8 },
  sad: { torso: 20, head: 24, armB: -16, foreB: 4, armF: -10, foreF: 4, legB: -4, shinB: 0, legF: 4, shinF: 0 },
  sit: { torso: -6, head: 0, armB: 30, foreB: 40, armF: 40, foreF: 45, legB: 82, shinB: -85, legF: 88, shinF: -88 },
  walkA: { torso: 6, head: 0, armB: 26, foreB: 20, armF: -24, foreF: 18, legB: -22, shinB: -18, legF: 26, shinF: -4 },
  walkB: { torso: 6, head: 0, armB: -24, foreB: 18, armF: 26, foreF: 20, legB: 26, shinB: -4, legF: -22, shinF: -18 },
} satisfies Record<string, Pose>;

export type PoseName = keyof typeof POSES;
