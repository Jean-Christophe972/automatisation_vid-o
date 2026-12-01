import { INK_FINE, P, rect, Svg } from "../../engine/ink/ink";
import { Rand } from "../../engine/ink/rng";
import { LayerSpec, mapper, Mode } from "../../engine/scenes/types";
import { finishLayer } from "../../engine/scenes/night";
import { PAL } from "./palette";

const spec = {
  name: "skyline",
  texW: 2500,
  texH: 2000,
  placement: { kind: "vertical" as const, x0: -25, x1: 25, y0: 0, y1: 40, z: -60 },
  order: 1,
};

// Ville lointaine : silhouettes bleutées (perspective atmosphérique), trait fin et plus clair.
const FAR = { wall: "#bcbfe6", wallLit: "#cfcfee", roof: "#9aa1d4", line: INK_FINE };

export const skylineLayer: LayerSpec = {
  ...spec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(spec.texW, spec.texH, 1.33);
    const { X, Y, M } = mapper(spec);
    const lw = 2.2;
    const lo = 0.55;
    const r = new Rand("skyline");

    // masse d'arbres au loin (bosses), derrière les immeubles
    const trees: P[] = [];
    for (let x = -25; x <= 25; x += 1.6) trees.push([X(x), Y(15.5 + r.range(-1.2, 1.4))]);
    trees.push([X(25), Y(0)], [X(-25), Y(0)]);
    s.shape(trees, { seed: "farTrees", fill: "#a3b3d6", w: lw, smooth: true, lineOpacity: lo, cut: 1.2 });

    // immeubles lointains
    const blocks: Array<[number, number, number, "mansard" | "flat" | "gable"]> = [
      [-25, -18.5, 19.5, "mansard"],
      [-18.5, -13, 22.5, "flat"],
      [-13, -7.5, 18.5, "gable"],
      [-7.5, -1.5, 21, "mansard"],
      [3.5, 9, 20, "flat"],
      [9, 15, 20.5, "mansard"],
      [15, 20.5, 19, "gable"],
      [20.5, 25, 21.5, "flat"],
    ];
    blocks.forEach(([x0, x1, h, roof], i) => {
      const seed = `blk${i}`;
      const wall = s.hand(rect(X(x0), Y(h), M(x1 - x0), Y(0) - Y(h)), 1.5, seed);
      s.shape(wall, { seed, fill: FAR.wall, w: lw, lineOpacity: lo, gaps: 0.2 });
      // face éclairée à gauche / ombre à droite (deux tons, bord dur en diagonale)
      s.clipped(wall, () =>
        s.fill([[X(x0 + (x1 - x0) * 0.55), Y(h + 2)], [X(x1 + 1), Y(h + 2)], [X(x1 + 1), Y(0)], [X(x0 + (x1 - x0) * 0.2), Y(0)]], PAL.shade, 0.25),
      );
      // rangées de fenêtres : petits rectangles sombres, légèrement irréguliers
      for (let fy = 3; fy < h - 2; fy += 2.6) {
        for (let fx = x0 + 0.8; fx < x1 - 0.8; fx += 1.4) {
          if (r.chance(0.08)) continue;
          s.shape(s.hand(rect(X(fx), Y(fy + 1.4), M(0.6), M(1.4)), 0.8, `${seed}w${fx}${fy}`), {
            seed: `${seed}w${fx}-${fy}`,
            fill: "#8189c6",
            noLine: true,
            cut: 0.4,
          });
        }
      }
      if (roof === "mansard") {
        const rf: P[] = [[X(x0 - 0.1), Y(h)], [X(x1 + 0.1), Y(h)], [X(x1 - 0.8), Y(h + 2.6)], [X(x0 + 0.8), Y(h + 2.6)]];
        s.shape(s.hand(rf, 1.2, `${seed}r`), { seed: `${seed}r`, fill: FAR.roof, w: lw, lineOpacity: lo });
        // cheminées
        for (let c = 0; c < 2; c++) {
          const cx = x0 + 1.2 + c * (x1 - x0 - 3);
          s.shape(s.hand(rect(X(cx), Y(h + 3.8), M(0.9), M(1.4)), 1, `${seed}c${c}`), { seed: `${seed}c${c}`, fill: FAR.wallLit, w: lw * 0.9, lineOpacity: lo });
        }
      } else if (roof === "gable") {
        const rf: P[] = [[X(x0 - 0.2), Y(h)], [X(x1 + 0.2), Y(h)], [X((x0 + x1) / 2), Y(h + 3.4)]];
        s.shape(s.hand(rf, 1.2, `${seed}r`), { seed: `${seed}r`, fill: "#b08ca8", w: lw, lineOpacity: lo });
      } else {
        s.shape(s.hand(rect(X(x0 - 0.15), Y(h + 0.5), M(x1 - x0 + 0.3), M(0.5)), 0.8, `${seed}k`), { seed: `${seed}k`, fill: FAR.wallLit, w: lw * 0.8, lineOpacity: lo });
        // antenne
        const ax = X(x0 + (x1 - x0) * 0.7);
        s.stroke([[ax, Y(h + 0.5)], [ax, Y(h + 2.6)]], { w: 1.6, seed: `${seed}a`, color: FAR.line, opacity: lo });
        s.stroke([[ax - M(0.7), Y(h + 2.1)], [ax + M(0.7), Y(h + 2.2)]], { w: 1.4, seed: `${seed}a2`, color: FAR.line, opacity: lo });
      }
    });

    // clocher d'église avec flèche, dans la trouée centrale
    const tx0 = -1.5;
    const tx1 = 3.5;
    const tower = s.hand(rect(X(tx0 + 0.9), Y(27), M(tx1 - tx0 - 1.8), Y(0) - Y(27)), 1.2, "tower");
    s.shape(tower, { seed: "tower", fill: FAR.wallLit, w: lw, lineOpacity: lo });
    s.clipped(tower, () => s.fill(rect(X(1.3), Y(28), M(3), M(28)), PAL.shade, 0.25));
    // abat-sons
    [0, 1].forEach((i) => {
      const ax = X(tx0 + 1.5 + i * 1.6);
      const arch: P[] = [[ax, Y(22)], [ax, Y(24.2)], [ax + M(0.45), Y(24.8)], [ax + M(0.9), Y(24.2)], [ax + M(0.9), Y(22)]];
      s.shape(arch, { seed: `arch${i}`, fill: "#7d84c0", w: 1.8, lineOpacity: lo });
      for (let k = 0; k < 4; k++) s.stroke([[ax + M(0.1), Y(22.4 + k * 0.45)], [ax + M(0.8), Y(22.5 + k * 0.45)]], { w: 1.2, seed: `sl${i}${k}`, color: FAR.line, opacity: 0.4 });
    });
    const spire: P[] = [[X(tx0 + 0.6), Y(27)], [X(tx1 - 0.6), Y(27)], [X(1.0), Y(36.5)]];
    s.shape(s.hand(spire, 1, "spire"), { seed: "spire", fill: FAR.roof, w: lw, lineOpacity: lo });
    s.clipped(spire, () => s.fill([[X(1.0), Y(37)], [X(4), Y(37)], [X(4), Y(26)], [X(1.0), Y(26)]], PAL.shade, 0.3));
    s.stroke([[X(1.0), Y(36.5)], [X(1.0), Y(38.6)]], { w: 1.8, seed: "cross", color: FAR.line, opacity: 0.7 });
    s.stroke([[X(0.55), Y(37.9)], [X(1.45), Y(37.95)]], { w: 1.6, seed: "cross2", color: FAR.line, opacity: 0.7 });

    // oiseaux immobiles au loin (les vivants seront animés à part)
    return finishLayer(s, mode, { tint: "#41448c", rainTint: "#a3a8c2" });
  },
};
