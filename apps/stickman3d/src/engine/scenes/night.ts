// Version nuit d'un plan : le dessin de jour est assombri et bleui (multiplication, limitée à ce qui est
// dessiné, les trous comme les fenêtres restent transparents), puis on ajoute des halos de lumière
// et les éléments allumés (abat-jour, écran, fenêtres), qui, eux, ne sont pas assombris.
import { Svg } from "../ink/ink";
import { Mode } from "./types";

export interface Glow {
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
  opacity: number;
}

export const finishLayer = (s: Svg, mode: Mode, o: { tint?: string; rainTint?: string; glows?: Glow[]; lit?: (l: Svg) => void } = {}): string => {
  if (mode === "day") return s.toString();
  if (mode === "rain") {
    // pluie : ciel couvert, couleurs grisées et un peu plus sombres (pas de lumières allumées)
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${s.w}" height="${s.h}" viewBox="0 0 ${s.w} ${s.h}"><defs>${s.defs.join("")}<g id="L">${s.parts.join("")}</g><mask id="Lm" mask-type="alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${s.w}" height="${s.h}"><use href="#L"/></mask></defs><use href="#L"/><g mask="url(#Lm)" style="mix-blend-mode:multiply"><rect width="${s.w}" height="${s.h}" fill="${o.rainTint ?? "#a9aec8"}"/></g></svg>`;
  }
  const lit = new Svg(s.w, s.h, s.k);
  o.lit?.(lit);
  const glows = o.glows ?? [];
  const grads = glows
    .map(
      (g, i) =>
        `<radialGradient id="glow${i}" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${g.color}" stop-opacity="${g.opacity}"/><stop offset="0.45" stop-color="${g.color}" stop-opacity="${g.opacity * 0.45}"/><stop offset="1" stop-color="${g.color}" stop-opacity="0"/></radialGradient>`,
    )
    .join("");
  const ells = glows.map((g, i) => `<ellipse cx="${g.x}" cy="${g.y}" rx="${g.rx}" ry="${g.ry}" fill="url(#glow${i})"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s.w}" height="${s.h}" viewBox="0 0 ${s.w} ${s.h}"><defs>${s.defs.join("")}${lit.defs.join("")}${grads}<g id="L">${s.parts.join("")}</g><mask id="Lm" mask-type="alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${s.w}" height="${s.h}"><use href="#L"/></mask></defs><use href="#L"/><g mask="url(#Lm)" style="mix-blend-mode:multiply"><rect width="${s.w}" height="${s.h}" fill="${o.tint ?? "#5d5a9e"}"/></g><g mask="url(#Lm)" style="mix-blend-mode:screen">${ells}</g>${lit.parts.join("")}</svg>`;
};
