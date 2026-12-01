import { ellipsePts, INK_FINE, P, rect, Svg } from "../../engine/ink/ink";
import { Rand } from "../../engine/ink/rng";
import { LayerSpec, mapper, Mode } from "../../engine/scenes/types";
import { finishLayer } from "../../engine/scenes/night";
import { PAL, SHADE_OPACITY } from "./palette";

const shadeFill = (s: Svg, pts: P[], op = SHADE_OPACITY) => s.fill(pts, PAL.shade, op, ` style="mix-blend-mode:multiply"`);

// Sol vu de dessus. Bord du haut de la texture = loin (z0), bas = proche (z1).
// La diagonale d'ombre de l'immeuble hors champ continue sur la chaussée (mêmes angles que sur les façades).

const roadSpec = {
  name: "road",
  texW: 3000,
  texH: 2200,
  placement: { kind: "ground" as const, x0: -16, x1: 16, z0: -30, z1: -8 },
  order: 3,
};

export const roadLayer: LayerSpec = {
  ...roadSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(roadSpec.texW, roadSpec.texH, 1.3);
    const { X, Y, M } = mapper(roadSpec);
    const r = new Rand("road");
    // trottoir d'en face (z -30 → -27)
    s.fill(rect(0, 0, roadSpec.texW, Y(-27)), PAL.sidewalk);
    for (let x = -16; x < 16; x += 1.2) s.stroke([[X(x), Y(-30)], [X(x + r.range(-0.05, 0.05)), Y(-27.2)]], { w: 2, seed: `fs${x.toFixed(1)}`, color: INK_FINE, opacity: 0.45 });
    s.stroke([[X(-16), Y(-28.6)], [X(16), Y(-28.6)]], { w: 1.8, seed: "fsl", color: INK_FINE, opacity: 0.4 });
    // bordure
    s.shape(s.hand(rect(X(-16.2), Y(-27.2), M(32.4), M(0.25)), 1, "curbFar"), { seed: "curbFar", fill: PAL.curb, w: 3 });
    // caniveau
    s.fill(rect(0, Y(-26.95), roadSpec.texW, M(0.35)), "#a3a2bb");
    // chaussée
    s.fill(rect(0, Y(-26.6), roadSpec.texW, Y(-8.3) - Y(-26.6)), PAL.asphalt);
    s.ticks({ x: 0, y: Y(-26.6), w: roadSpec.texW, h: Y(-8.3) - Y(-26.6) }, { n: 1300, len: 26, angle: 90, spread: 10, w: 2.6, opacity: 0.5, seed: "asph" });
    s.dots({ x: 0, y: Y(-26.6), w: roadSpec.texW, h: Y(-8.3) - Y(-26.6) }, { n: 900, r: 3.2, color: "#5f6185", opacity: 0.55, seed: "asphd", stretchY: 3 });
    // rapiéçages de bitume
    [[-9, -20, 2.6, 1.6], [6, -13, 3.2, 1.4]].forEach(([x, z, w, h], i) => {
      const patch = s.hand(rect(X(x), Y(z), M(w), Y(z + h) - Y(z)), 2, `patch${i}`);
      s.shape(patch, { seed: `patch${i}`, fill: "#868aa8", w: 2, lineOpacity: 0.5 });
    });
    // bande de pavés le long du caniveau d'en face
    for (let row = 0; row < 3; row++) {
      const z = -26.6 + row * 0.32;
      for (let x = -16 + (row % 2) * 0.17; x < 16; x += 0.34) {
        const pv = s.hand(rect(X(x), Y(z + 0.03), M(0.3), Y(z + 0.29) - Y(z + 0.03)), 1.2, `pv${row}${x.toFixed(2)}`);
        s.shape(pv, { seed: `pv${row}${x.toFixed(2)}`, fill: r.pick(["#9c98b4", "#a8a3bd", "#928eaa"]), w: 1.8, lineOpacity: 0.7, gaps: 0.3 });
      }
    }
    // flaque qui reflète le ciel
    const puddle = [[-1.6, -15.6], [0.6, -15.9], [1.5, -15.2], [0.9, -14.5], [-0.9, -14.4], [-2.1, -14.9]].map(([x, z]) => [X(x), Y(z)] as P);
    s.shape(puddle, { seed: "puddle", fill: PAL.sky, w: 2.4, smooth: true, cut: 1.2 });
    s.clipped(puddle, () => s.fill([[X(-1.2), Y(-16)], [X(-0.6), Y(-16)], [X(-1.2), Y(-14.3)], [X(-1.8), Y(-14.3)]], "#ffffff", 0.6));
    // taches d'huile
    [[3.6, -21, 0.7], [-7.5, -16.5, 0.9], [-3.2, -23.5, 0.6]].forEach(([x, z, rr], i) =>
      s.shape(ellipsePts(X(x), Y(z), M(rr), M(rr * 0.6), 12), { seed: `oil${i}`, fill: "#7a7c9c", noLine: true, smooth: true, cut: 3 }),
    );
    // flèche peinte au sol
    const ax = -3.5;
    const arrow: P[] = [[X(ax - 0.12), Y(-12.2)], [X(ax + 0.12), Y(-12.2)], [X(ax + 0.12), Y(-14.6)], [X(ax + 0.4), Y(-14.6)], [X(ax), Y(-15.8)], [X(ax - 0.4), Y(-14.6)], [X(ax - 0.12), Y(-14.6)]];
    s.shape(s.hand(arrow, 1.5, "arrow"), { seed: "arrow", fill: "#efe8d4", w: 1.8, lineOpacity: 0.5 });
    s.ticks({ x: X(ax - 0.4), y: Y(-15.8), w: M(0.8), h: Y(-12.2) - Y(-15.8) }, { n: 30, len: 6, color: "#8d90ad", opacity: 0.8, w: 2, seed: "arrowt" });
    // fissures
    s.crack([X(3), Y(-17)], { len: 120, angle: 20, seed: "rc1", w: 2.4 });
    s.crack([X(-6), Y(-10)], { len: 90, angle: -160, seed: "rc2", w: 2.4 });
    // ligne médiane en tirets
    for (let x = -16; x < 16; x += 3) {
      const dash = s.hand(rect(X(x), Y(-17.6), M(1.7), Y(-17.25) - Y(-17.6)), 1.2, `mid${x}`);
      s.shape(dash, { seed: `mid${x}`, fill: "#f2ecd9", w: 1.8, lineOpacity: 0.5 });
    }
    // passage piéton (bandes blanches usées)
    for (let i = 0; i < 6; i++) {
      const x = 1.6 + i * 0.95;
      const band = s.hand(rect(X(x), Y(-26.2), M(0.55), Y(-8.8) - Y(-26.2)), 2, `zebra${i}`);
      s.shape(band, { seed: `zebra${i}`, fill: "#efe8d4", w: 2, lineOpacity: 0.55, cut: 1.5 });
      s.ticks({ x: X(x), y: Y(-26.2), w: M(0.55), h: Y(-8.8) - Y(-26.2) }, { n: 40, len: 6, color: "#8d90ad", opacity: 0.8, w: 2, seed: `zw${i}` });
    }
    // plaque d'égout
    const mh = ellipsePts(X(-4), Y(-14), M(0.45), M(0.45), 16);
    s.shape(mh, { seed: "manhole", fill: "#6c6f92", w: 3, smooth: true });
    for (let k = -2; k <= 2; k++) s.stroke([[X(-4.35), Y(-14 + k * 0.14)], [X(-3.65), Y(-14 + k * 0.14)]], { w: 1.6, seed: `mhl${k}`, opacity: 0.6 });
    // caniveau proche + bordure de notre trottoir
    s.fill(rect(0, Y(-8.65), roadSpec.texW, M(0.35)), "#a3a2bb");
    for (let x = -16; x < 16; x += 2.2) s.stroke([[X(x), Y(-8.62)], [X(x + 1.2), Y(-8.6)]], { w: 1.4, seed: `gut${x.toFixed(1)}`, color: INK_FINE, opacity: 0.4 });
    s.stroke([[X(-16), Y(-26.6)], [X(16), Y(-26.6)]], { w: 3, seed: "edgeFar", taper: [0.01, 0.01] });
    s.stroke([[X(-16), Y(-8.65)], [X(16), Y(-8.65)]], { w: 3, seed: "edgeNear", taper: [0.01, 0.01] });
    // ombre portée de l'immeuble hors champ à gauche : grande diagonale, bord dur
    shadeFill(s, [[X(-16), Y(-30)], [X(-4.4), Y(-30)], [X(-1.25), Y(-8)], [X(-16), Y(-8)]], 0.5);
    // ombres des façades sur le trottoir d'en face
    shadeFill(s, rect(X(-16), Y(-30), M(32), M(0.9)), 0.35);
    return finishLayer(s, mode, { tint: "#4c4f92", rainTint: "#9da2bd", glows: [{ x: X(-1.3), y: Y(-27.5), rx: M(3), ry: M(2.4), color: "#ffcc7a", opacity: 0.6 }] });
  },
};

const walkSpec = {
  name: "sidewalk",
  texW: 3600,
  texH: 1800,
  placement: { kind: "ground" as const, x0: -6, x1: 6, z0: -8.4, z1: -2.4 },
  order: 4,
};

export const sidewalkLayer: LayerSpec = {
  ...walkSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(walkSpec.texW, walkSpec.texH, 1.1);
    const { X, Y, M } = mapper(walkSpec);
    const r = new Rand("walk");
    s.fill(rect(0, 0, walkSpec.texW, walkSpec.texH), PAL.sidewalk);
    // bordure de granit
    const curb = s.hand(rect(X(-6.2), Y(-8.4), M(12.4), Y(-8.05) - Y(-8.4)), 1, "curb");
    s.shape(curb, { seed: "curb", fill: PAL.curb, w: 3.2 });
    for (let x = -6; x < 6; x += 0.9 + r.range(-0.1, 0.2)) s.stroke([[X(x), Y(-8.38)], [X(x + 0.02), Y(-8.07)]], { w: 2, seed: `cj${x.toFixed(2)}`, opacity: 0.7 });
    // dalles (rangées décalées, joints cassés à la main)
    const rowH = 0.75;
    let row = 0;
    for (let z = -8.05; z < -2.4; z += rowH, row++) {
      s.stroke([[X(-6), Y(z)], [X(6), Y(z + r.range(-0.015, 0.015))]], { w: 2.2, seed: `jr${row}`, color: INK_FINE, opacity: 0.7, taper: [0.01, 0.01], wobble: 0.6 });
      const off = row % 2 ? 0.55 : 0;
      for (let x = -6 + off; x < 6; x += 1.1) {
        if (r.chance(0.1)) continue;
        s.stroke([[X(x), Y(z)], [X(x + r.range(-0.02, 0.02)), Y(z + rowH)]], { w: 2, seed: `jc${row}${x.toFixed(2)}`, color: INK_FINE, opacity: 0.65, taper: [0.05, 0.05] });
        // dalle légèrement plus sombre de temps en temps
        if (r.chance(0.12)) s.fill(s.hand(rect(X(x + 0.03), Y(z + 0.03), M(1.04), Y(z + rowH - 0.03) - Y(z + 0.03)), 0.6, `sl${row}${x}`), "#cdbb9d", 0.9);
      }
    }
    // texture : petits traits et points, quelques fissures, feuilles mortes, chewing-gums
    s.ticks({ x: 0, y: 0, w: walkSpec.texW, h: walkSpec.texH }, { n: 900, len: 16, angle: 90, spread: 12, w: 2, opacity: 0.45, seed: "wt" });
    s.dots({ x: 0, y: 0, w: walkSpec.texW, h: walkSpec.texH }, { n: 320, r: 2.6, opacity: 0.4, seed: "wd", stretchY: 2.2 });
    s.dots({ x: 0, y: 0, w: walkSpec.texW, h: walkSpec.texH }, { n: 40, r: 5, color: "#b5a99a", opacity: 0.9, seed: "gum", stretchY: 2 });
    s.crack([X(-2.2), Y(-5.3)], { len: 70, angle: 30, seed: "wc1" });
    s.crack([X(3.4), Y(-3.6)], { len: 55, angle: 170, seed: "wc2" });
    for (let i = 0; i < 9; i++) {
      const lx = r.range(-5.5, 5.5);
      const lz = r.range(-7.8, -2.8);
      const leaf = ellipsePts(X(lx), Y(lz), M(0.07), M(0.16), 8, r.range(-0.4, 0.4));
      s.shape(leaf, { seed: `leaf${i}`, fill: r.pick([PAL.gold, PAL.terracotta, "#d98b3a"]), w: 1.8, smooth: true });
    }
    // grille d'arbre (fonte) côté droit
    const gx = 4.2;
    const gz = -6.6;
    s.shape(ellipsePts(X(gx), Y(gz), M(0.75), M(0.75), 18), { seed: "grate", fill: "#55597a", w: 3, smooth: true });
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      s.stroke([[X(gx + Math.cos(a) * 0.25), Y(gz + Math.sin(a) * 0.25)], [X(gx + Math.cos(a) * 0.7), Y(gz + Math.sin(a) * 0.7)]], { w: 2, seed: `gr${k}`, color: "#2b2d44" });
    }
    s.shape(ellipsePts(X(gx), Y(gz), M(0.22), M(0.22), 10), { seed: "gratec", fill: "#6e5444", w: 2.4, smooth: true });
    // grande diagonale d'ombre (même immeuble hors champ)
    shadeFill(s, [[X(-6), Y(-8.4)], [X(-1.2), Y(-8.4)], [X(-0.35), Y(-2.4)], [X(-6), Y(-2.4)]], 0.5);
    return finishLayer(s, mode, { tint: "#4c4f92", rainTint: "#9da2bd", glows: [{ x: X(-1.3), y: Y(-27.5), rx: M(3), ry: M(2.4), color: "#ffcc7a", opacity: 0.6 }] });
  },
};
