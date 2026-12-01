import { LayerSpec } from "../engine/scenes/types";
import { STREET } from "../sets/street";

export interface DecorInfo {
  layers: LayerSpec[];
  /** profondeur (z, m) où marche le personnage */
  laneZ: number;
  /** positions x autorisées pour le personnage (m) */
  charX: [number, number];
  /** positions x autorisées pour la caméra : au-delà, on verrait le bord du décor */
  camX: [number, number];
  clear: string;
}

export const DECORS: Record<string, DecorInfo> = {
  street: { layers: STREET, laneZ: -6.2, charX: [-2.6, 2.6], camX: [-1.0, 1.0], clear: "#b6d8e4" },
};
