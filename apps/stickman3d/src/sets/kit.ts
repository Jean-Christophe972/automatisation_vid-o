// Kit commun des décors d'intérieur : mur avec ouverture, sols, plafond, cadre de fenêtre, premier plan flou.
// Même trait encré, même ombre bleu-violet que les autres décors.
import { ellipsePts, INK_FINE, P, rect, Svg } from "../engine/ink/ink";
import { Rand } from "../engine/ink/rng";
import { Glow, finishLayer } from "../engine/scenes/night";
import { LayerSpec, mapper, Mode, Placement } from "../engine/scenes/types";

export const SHADE = "#7a72bf";
export const LW = 3.5;
export const shade = (s: Svg, pts: P[], op = 0.45) => s.fill(pts, SHADE, op, ` style="mix-blend-mode:multiply"`);
export const NIGHT = "#4f5296";

export interface Box2 {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

type M = ReturnType<typeof mapper>;

/** plan générique : fournit le Svg, le mapper et la finition jour/nuit/pluie */
export const layer = (
  name: string,
  placement: Placement,
  tex: [number, number],
  order: number,
  k: number,
  body: (s: Svg, m: M, mode: Mode, r: Rand) => { tint?: string; rainTint?: string; glows?: (m: M) => Glow[]; lit?: (l: Svg, m: M) => void } | void,
  scroll?: LayerSpec["scroll"],
): LayerSpec => ({
  name,
  texW: tex[0],
  texH: tex[1],
  placement,
  order,
  scroll,
  draw: (mode: Mode = "day") => {
    const spec = { texW: tex[0], texH: tex[1], placement };
    const s = new Svg(tex[0], tex[1], k);
    const m = mapper(spec);
    const o = body(s, m, mode, new Rand(name)) ?? {};
    return finishLayer(s, mode, { tint: o.tint ?? NIGHT, rainTint: o.rainTint, glows: o.glows?.(m), lit: o.lit ? (l) => o.lit!(l, m) : undefined });
  },
});

/** remplit le plan d'une couleur, en laissant un trou (fenêtre) transparent */
export const wallWithHole = (s: Svg, m: M, b: Box2, color: string, hole?: Box2) => {
  const { X, Y, M } = m;
  if (!hole) return s.fill(rect(X(b.x0), Y(b.y1), M(b.x1 - b.x0), M(b.y1 - b.y0)), color);
  [
    rect(X(b.x0), Y(b.y1), X(hole.x0) - X(b.x0) + 2, M(b.y1 - b.y0)),
    rect(X(hole.x1) - 2, Y(b.y1), X(b.x1) - X(hole.x1) + 2, M(b.y1 - b.y0)),
    rect(X(hole.x0), Y(b.y1), M(hole.x1 - hole.x0), Y(hole.y1) - Y(b.y1) + 2),
    rect(X(hole.x0), Y(hole.y0) - 2, M(hole.x1 - hole.x0), Y(b.y0) - Y(hole.y0) + 2),
  ].forEach((p) => s.fill(p, color));
};

/** cadre de fenêtre (montants, croisillon, appui) autour d'une ouverture */
export const windowFrame = (s: Svg, m: M, w: Box2, color = "#f6f3ec", cross = true, key = "win") => {
  const { X, Y, M } = m;
  const fr = 0.06;
  const f = (x: number, y: number, ww: number, h: number, k: string) => s.shape(s.hand(rect(X(x), Y(y + h), M(ww), M(h)), 0.5, k), { seed: k, fill: color, w: LW * 0.85 });
  f(w.x0 - fr, w.y0 - fr, w.x1 - w.x0 + 2 * fr, fr, `${key}B`);
  f(w.x0 - fr, w.y1, w.x1 - w.x0 + 2 * fr, fr, `${key}T`);
  f(w.x0 - fr, w.y0, fr, w.y1 - w.y0, `${key}L`);
  f(w.x1, w.y0, fr, w.y1 - w.y0, `${key}R`);
  if (cross) {
    f((w.x0 + w.x1) / 2 - 0.025, w.y0, 0.05, w.y1 - w.y0, `${key}M`);
    f(w.x0, (w.y0 + w.y1) / 2 - 0.02, w.x1 - w.x0, 0.04, `${key}H`);
  }
};

/** sol en carreaux (damier ou uni avec joints) */
export const tileFloor = (s: Svg, m: M, b: { x0: number; x1: number; z0: number; z1: number }, sq: number, a: string, bcol?: string) => {
  const { X, Y, M } = m;
  for (let x = b.x0, i = 0; x < b.x1; x += sq, i++)
    for (let z = b.z0, j = 0; z < b.z1; z += sq, j++) s.fill(rect(X(x), Y(z), M(sq), Y(z + sq) - Y(z)), bcol && (i + j) % 2 ? bcol : a);
  for (let x = b.x0; x <= b.x1; x += sq) s.stroke([[X(x), Y(b.z0)], [X(x), Y(b.z1)]], { w: 1.6, seed: `gx${x.toFixed(2)}`, color: INK_FINE, opacity: 0.35, taper: [0.02, 0.02] });
  for (let z = b.z0; z <= b.z1; z += sq) s.stroke([[X(b.x0), Y(z)], [X(b.x1), Y(z)]], { w: 1.4, seed: `gz${z.toFixed(2)}`, color: INK_FINE, opacity: 0.3, taper: [0.02, 0.02] });
};

/** parquet : lames le long de la profondeur */
export const woodFloor = (s: Svg, m: M, b: { x0: number; x1: number; z0: number; z1: number }, col: string, line: string, r: Rand) => {
  const { X, Y } = m;
  s.fill(rect(X(b.x0), Y(b.z0), X(b.x1) - X(b.x0), Y(b.z1) - Y(b.z0)), col);
  for (let x = b.x0; x < b.x1; x += 0.18) {
    s.stroke([[X(x), Y(b.z0)], [X(x), Y(b.z1)]], { w: 2.2, seed: `wl${x.toFixed(2)}`, color: line, opacity: 0.5, taper: [0.02, 0.02] });
    for (let z = b.z0 + r.range(0, 1.2); z < b.z1; z += r.range(0.9, 1.4)) s.stroke([[X(x), Y(z)], [X(x + 0.18), Y(z)]], { w: 1.8, seed: `wj${x.toFixed(2)}${z.toFixed(2)}`, color: line, opacity: 0.4 });
  }
};

/** plante d'intérieur floue (premier plan) */
export const blurPlant = (s: Svg, m: M, x: number, pot: string, green = "#6b9a4b", dark = "#4d7a3c") => {
  const { X, Y, M } = m;
  s.blurred(1.8, () => {
    [[0, 1.25, -0.15], [0.12, 1.15, 0.1], [0.2, 1.0, 0.3], [-0.08, 1.0, -0.35], [0.06, 0.92, 0]].forEach(([dx, top, lean], i) => {
      const xx = x + dx;
      s.shape([[X(xx - 0.04), Y(0.4)], [X(xx + 0.04), Y(0.4)], [X(xx + lean * 0.4 + 0.025), Y(top)], [X(xx + lean * 0.4), Y(top + 0.08)], [X(xx + lean * 0.4 - 0.03), Y(top)]], { seed: `bp${i}`, fill: i % 2 ? green : dark, w: 4, smooth: true });
    });
    const p: P[] = [[X(x - 0.2), Y(0.42)], [X(x + 0.25), Y(0.42)], [X(x + 0.2), Y(0)], [X(x - 0.15), Y(0)]];
    s.shape(p, { seed: "bpot", fill: pot, w: 5 });
    s.clipped(p, () => shade(s, rect(X(x + 0.05), Y(0.5), M(0.3), M(0.6)), 0.4));
  });
};

/** lustre / suspension ronde (plafond vu de dessous) */
export const ceilingLamp = (s: Svg, m: M, x: number, z: number, r = 0.3, fill = "#f6f1df", key = "cl") => {
  const { X, Y, M } = m;
  s.shape(ellipsePts(X(x), Y(z), M(r), M(r), 18), { seed: key, fill, w: 2.6, smooth: true });
};

export { ellipsePts, INK_FINE, rect };
export type { P };
