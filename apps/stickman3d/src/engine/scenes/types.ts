// Un décor = 4 à 6 plans dessinés en SVG, posés dans une vraie scène 3D (unités : mètres).
// Caméra de référence : œil à 1,6 m, regard vers -z. Plan vertical = face caméra ; plan « sol » = horizontal.

export type Placement =
  | { kind: "vertical"; x0: number; x1: number; y0: number; y1: number; z: number }
  | { kind: "ground"; x0: number; x1: number; z0: number; z1: number; y?: number };

/** moment de la journée : chaque plan se dessine en version jour ou nuit */
export type Mode = "day" | "night" | "rain";

export interface LayerSpec {
  name: string;
  texW: number;
  texH: number;
  placement: Placement;
  /** ordre de dessin (du plus lointain au plus proche) */
  order: number;
  draw: (mode?: Mode) => string;
  /** plan qui défile le long de x (m/s), motif qui se répète tous les « period » mètres */
  scroll?: { speed: number; period: number };
}

/** Convertit des mètres du plan en pixels de texture. */
export const mapper = (spec: { texW: number; texH: number; placement: Placement }) => {
  const p = spec.placement;
  if (p.kind === "vertical") {
    const sx = spec.texW / (p.x1 - p.x0);
    const sy = spec.texH / (p.y1 - p.y0);
    return {
      X: (m: number) => (m - p.x0) * sx,
      Y: (m: number) => spec.texH - (m - p.y0) * sy,
      M: (m: number) => m * sx,
    };
  }
  // sol vu de dessus : x vers la droite, z vers le bas de la texture (z1 = bord proche, en bas)
  const sx = spec.texW / (p.x1 - p.x0);
  const sz = spec.texH / (p.z1 - p.z0);
  return {
    X: (m: number) => (m - p.x0) * sx,
    Y: (z: number) => (z - p.z0) * sz,
    M: (m: number) => m * sx,
  };
};
