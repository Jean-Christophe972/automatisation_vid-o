import type { StoryPartProps } from "./types";

// Exemple pour le Studio (sans voix). L'orchestrateur fournit les vraies données via --props.
export const SAMPLE: StoryPartProps = {
  part: 1,
  parts_total: 2,
  title: "Le loto infini",
  hook: "Et si demain, tu gagnais au loto tous les jours ?",
  audio: "none",
  duration_s: 12,
  shots: [
    { start: 0, end: 3, text: "Et si demain, tu gagnais au loto tous les jours ?", decor: "bedroom", pose: "stand", expression: "curious" },
    { start: 3, end: 6, text: "Le premier matin, ton téléphone affiche un million.", decor: "bedroom", pose: "shock", expression: "shocked", bubble: "QUOI ?!" },
    { start: 6, end: 9, text: "Tu cours à la banque en pyjama.", decor: "street", pose: "walk", expression: "euphoric" },
    { start: 9, end: 12, text: "Le banquier te regarde bizarrement.", decor: "bank", pose: "worried", expression: "worried", camera: "close", other: { expression: "angry" } },
  ],
  words: [
    { text: "Et", start: 0.1, end: 0.3 }, { text: "si", start: 0.3, end: 0.5 }, { text: "demain,", start: 0.5, end: 1.0 },
    { text: "tu", start: 1.0, end: 1.2 }, { text: "gagnais", start: 1.2, end: 1.7 }, { text: "au", start: 1.7, end: 1.9 },
    { text: "loto", start: 1.9, end: 2.3 }, { text: "tous", start: 2.3, end: 2.5 }, { text: "les", start: 2.5, end: 2.7 },
    { text: "jours", start: 2.7, end: 3.0 }, { text: "?", start: 3.0, end: 3.1 },
  ],
};
