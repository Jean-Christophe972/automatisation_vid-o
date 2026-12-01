import { ellipsePts, inPoly, P, rect, Svg } from "../../engine/ink/ink";
import { Rand } from "../../engine/ink/rng";
import { LayerSpec, mapper, Mode } from "../../engine/scenes/types";
import { finishLayer } from "../../engine/scenes/night";
import { PAL, SHADE_OPACITY } from "./palette";

const shadeFill = (s: Svg, pts: P[], op = SHADE_OPACITY) => s.fill(pts, PAL.shade, op, ` style="mix-blend-mode:multiply"`);

// Premier plan, tout près de la caméra (z = -3,5 m) : il encadre l'image et donne la parallaxe la plus forte.
// Légèrement flou (profondeur de champ).
const spec = {
  name: "foreground",
  texW: 2640,
  texH: 2700,
  placement: { kind: "vertical" as const, x0: -2.2, x1: 2.2, y0: 0, y1: 4.5, z: -4.2 },
  order: 6,
};

export const foregroundLayer: LayerSpec = {
  ...spec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(spec.texW, spec.texH, 0.95);
    const { X, Y, M } = mapper(spec);
    s.blurred(1.6, () => {
      // poteau de signalisation vert foncé, coupé par le bord gauche
      const px = -1.0;
      const pole = s.hand(rect(X(px - 0.04), Y(4.6), M(0.08), M(4.6)), 0.8, "pole");
      s.shape(pole, { seed: "pole", fill: "#2f5a45", w: 5 });
      s.clipped(pole, () => shadeFill(s, rect(X(px + 0.01), Y(4.7), M(0.1), M(4.8)), 0.5));
      // panneau rond
      const sign = ellipsePts(X(px), Y(3.25), M(0.17), M(0.17), 18);
      s.shape(sign, { seed: "sign", fill: PAL.cobalt, w: 5, smooth: true });
      s.raw(`<text x="${X(px)}" y="${Y(3.17)}" font-family="Futura, Avenir Next, DejaVu Sans, sans-serif" font-weight="700" font-size="${M(0.22)}" fill="#f6f0e2" text-anchor="middle">P</text>`);
      s.clipped(sign, () => shadeFill(s, [[X(px + 0.05), Y(3.6)], [X(px + 0.4), Y(3.6)], [X(px + 0.4), Y(2.9)], [X(px - 0.15), Y(2.9)]], 0.35));
      // reflet / étincelle
      s.stroke([[X(px - 0.1), Y(3.36)], [X(px - 0.04), Y(3.4)]], { w: 3, seed: "signsp", color: "#ffffff", opacity: 0.8 });

      // borne de trottoir (potelet) en bas à droite
      const bx = 0.93;
      const bol: P[] = [[X(bx - 0.06), Y(0.95)], [X(bx + 0.06), Y(0.95)], [X(bx + 0.065), Y(0)], [X(bx - 0.065), Y(0)]];
      s.shape(s.hand(bol, 0.6, "bollard"), { seed: "bollard", fill: "#5a4038", w: 4.5 });
      s.clipped(bol, () => shadeFill(s, rect(X(bx + 0.01), Y(1), M(0.1), M(1)), 0.5));
      s.shape(ellipsePts(X(bx), Y(0.98), M(0.075), M(0.05), 10), { seed: "bollardTop", fill: "#6e5047", w: 4, smooth: true });
      s.shape(s.hand(rect(X(bx - 0.075), Y(0.78), M(0.15), M(0.06)), 0.5, "bollardRing"), { seed: "bollardRing", fill: PAL.gold, w: 3.5 });
      s.stroke([[X(bx - 0.05), Y(0.9)], [X(bx - 0.04), Y(0.4)]], { w: 3, seed: "bollardHi", color: "#ffffff", opacity: 0.35 });
      // branche feuillue qui pend du haut, à droite
      const br = new Rand("fgleaves");
      // la branche vient du bord du plan (hors champ au repos) : jamais de feuillage qui flotte
      s.stroke([[X(2.25), Y(4.55)], [X(1.8), Y(4.25)], [X(1.25), Y(4.1)], [X(0.85), Y(4.0)], [X(0.5), Y(3.86)]], { w: 9, seed: "fgbranch", color: "#5d3f33" });
      s.stroke([[X(1.5), Y(4.18)], [X(1.3), Y(3.75)], [X(1.15), Y(3.6)]], { w: 6, seed: "fgtwig", color: "#5d3f33" });
      const clumps: Array<[number, number, number]> = [
        [1.35, 3.95, 0.3],
        [0.95, 3.78, 0.25],
        [0.62, 3.9, 0.22],
        [1.2, 3.62, 0.2],
        [0.85, 4.15, 0.28],
        [1.75, 4.05, 0.32],
        [2.05, 4.35, 0.3],
        [1.6, 3.7, 0.22],
      ];
      clumps.forEach(([cx, cy, rr], i) => {
        const pts: P[] = [];
        for (let j = 0; j < 10; j++) {
          const a = (j / 10) * Math.PI * 2;
          const rad = rr * br.range(0.78, 1.1);
          pts.push([X(cx + Math.cos(a) * rad), Y(cy + Math.sin(a) * rad * 0.85)]);
        }
        s.shape(pts, { seed: `fgc${i}`, fill: i % 2 ? PAL.green : "#77a852", w: 4.5, smooth: true, cut: 2 });
        s.clipped(pts, () => shadeFill(s, [[X(cx - rr * 0.1), Y(cy + rr)], [X(cx + rr * 1.2), Y(cy + rr)], [X(cx + rr * 1.2), Y(cy - rr)], [X(cx - rr * 0.5), Y(cy - rr)]], 0.4));
        s.ticks({ x: X(cx - rr), y: Y(cy + rr), w: M(rr * 2), h: M(rr * 2) }, { n: 22, len: 14, angle: -40, spread: 40, color: PAL.greenDark, opacity: 0.9, w: 3, seed: `fgl${i}`, inside: inPoly(pts) });
      });
    });
    return finishLayer(s, mode, { tint: "#3c3a72", rainTint: "#9a9fb9" });
  },
};
