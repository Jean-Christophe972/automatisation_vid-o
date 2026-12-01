import { ellipsePts, P, Svg } from "../../engine/ink/ink";
import { Rand } from "../../engine/ink/rng";
import { LayerSpec, mapper, Mode } from "../../engine/scenes/types";
import { finishLayer } from "../../engine/scenes/night";
import { PAL } from "./palette";

const spec = {
  name: "sky",
  texW: 1800,
  texH: 1800,
  placement: { kind: "vertical" as const, x0: -55, x1: 55, y0: 10, y1: 120, z: -150 },
  order: 0,
};

/** Nuage à fond plat (comme dans la référence) : dôme bosselé + base droite + ombre dessous. */
const cloud = (s: Svg, cx: number, cy: number, w: number, h: number, seed: string) => {
  const r = new Rand(seed);
  const top: P[] = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = Math.PI * (1 - t);
    const bump = 1 + (i > 0 && i < n ? r.range(-0.12, 0.1) : 0);
    top.push([cx + Math.cos(a) * w * 0.5, cy - Math.sin(a) * h * bump]);
  }
  const base: P[] = [
    [cx + w * 0.5, cy],
    [cx + w * 0.42, cy + h * 0.16],
    [cx - w * 0.44, cy + h * 0.16],
    [cx - w * 0.5, cy],
  ];
  const body = [...top, ...base];
  s.shape(body, { seed, fill: PAL.cloud, w: 2.6, smooth: true, cut: 0.5 });
  // ventre ombré en bleu-lilas, bord dur
  s.clipped(body, () => {
    s.fill(
      [
        [cx - w * 0.6, cy - h * 0.05],
        [cx + w * 0.6, cy - h * 0.18],
        [cx + w * 0.6, cy + h * 0.4],
        [cx - w * 0.6, cy + h * 0.4],
      ],
      PAL.cloudShade,
    );
  });
  s.stroke(
    [
      [cx - w * 0.38, cy - h * 0.02],
      [cx + w * 0.1, cy - h * 0.12],
    ],
    { w: 1.6, seed: `${seed}-l`, color: "#4d140a", opacity: 0.45 },
  );
};

export const skyLayer: LayerSpec = {
  ...spec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(spec.texW, spec.texH, 1.0);
    const { X, Y, M } = mapper(spec);
    s.fill([[0, 0], [spec.texW, 0], [spec.texW, spec.texH], [0, spec.texH]], PAL.sky);
    // bande haute légèrement plus soutenue (aplats, pas de dégradé)
    s.fill(s.jitter([[0, 0], [spec.texW, 0], [spec.texW, Y(84)], [0, Y(80)]], 1.5, "skyband"), PAL.skyHigh);
    // soleil pâle avec halo doux (en haut à gauche, d'où vient la lumière)
    const sx = X(-21);
    const sy = Y(67);
    s.defs.push(`<radialGradient id="halo"><stop offset="0" stop-color="#fdf6dc" stop-opacity="0.75"/><stop offset="0.45" stop-color="#fbf1d2" stop-opacity="0.3"/><stop offset="1" stop-color="#fbf1d2" stop-opacity="0"/></radialGradient>`);
    // pas de soleil la nuit ni sous la pluie (ciel couvert)
    if (mode === "day") {
      s.raw(`<circle cx="${sx}" cy="${sy}" r="${M(5.2) * 3.4}" fill="url(#halo)"/>`);
      s.shape(ellipsePts(sx, sy, M(5.2), M(5.2), 16), { seed: "sun", fill: PAL.sun, w: 2.4, smooth: true });
    }
    // nuages
    cloud(s, X(-4), Y(74), M(26), M(5.5), "c1");
    cloud(s, X(22), Y(58), M(20), M(4.2), "c2");
    cloud(s, X(-30), Y(51), M(18), M(3.6), "c3");
    cloud(s, X(30), Y(80), M(24), M(5), "c4");
    cloud(s, X(8), Y(46), M(14), M(2.8), "c5");
    return finishLayer(s, mode, { tint: "#3b3f86", rainTint: "#9ea3bf", lit: (l) => {
        l.shape(ellipsePts(X(18), Y(92), M(4.5), M(4.5), 24), { seed: "moon", fill: "#fff3cf", w: 2.2, smooth: true });
        l.dots({ x: 0, y: 0, w: spec.texW, h: Y(70) }, { n: 90, r: 2.4, color: "#fff7dd", opacity: 0.9, seed: "stars" });
      } });
  },
};
