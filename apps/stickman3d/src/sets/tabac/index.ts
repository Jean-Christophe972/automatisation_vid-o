// Décor 5 : bureau de tabac. Enseigne losange rouge, étagères de boîtes sans marque, écran des résultats
// (boules colorées), comptoir vitré plein de tickets à gratter, terminal de jeu, présentoir à magazines.
import { ceilingLamp, ellipsePts, INK_FINE, layer, LW, P, rect, shade, tileFloor, blurPlant } from "../kit";

const C = { wall: "#3f6b5c", wallDark: "#33594c", wood: "#a8693f", woodDark: "#7d4b2c", woodLight: "#c98d55", red: "#cc3b33", glass: "#bfe0ee", floor: "#d8d4cc", floorB: "#bdb7ad", screen: "#1e2340", dark: "#25242c" };
const BOX = ["#e9b94f", "#7b8cc4", "#f3ede2", "#cc4431", "#6b9a4b", "#e79aa0", "#3a55bf"];

const wall = layer("wall", { kind: "vertical", x0: -3.6, x1: 3.6, y0: 0, y1: 2.9, z: -8.8 }, [3240, 1305], 3, 1.7, (s, { X, Y, M }, mode, r) => {
  s.fill(rect(0, 0, 3240, 1305), C.wall);
  s.ticks({ x: 0, y: 0, w: 3240, h: 1305 }, { n: 500, len: 9, angle: 90, spread: 30, w: 1.4, opacity: 0.25, seed: "wt" });
  s.shape(s.hand(rect(X(-3.62), Y(0.15), M(7.24), M(0.15)), 0.4, "skirt"), { seed: "skirt", fill: C.woodDark, w: LW * 0.8 });
  // étagères derrière le comptoir : boîtes et paquets sans marque (aplats + bandeau)
  const sx0 = -2.5;
  const sx1 = 0.0;
  s.shape(s.hand(rect(X(sx0), Y(2.2), M(sx1 - sx0), M(1.2)), 0.6, "shelfBack"), { seed: "shelfBack", fill: C.woodDark, w: LW });
  [1.05, 1.42, 1.79].forEach((y, row) => {
    let x = sx0 + 0.06;
    while (x < sx1 - 0.14) {
      const w = r.range(0.1, 0.16);
      const h = r.range(0.22, 0.3);
      const col = r.pick(BOX);
      const b: P[] = rect(X(x), Y(y + h), M(w), M(h));
      s.shape(b, { seed: `bx${row}${x.toFixed(2)}`, fill: col, w: 1.8, cut: 0.2 });
      s.fill(rect(X(x), Y(y + h * 0.62), M(w), M(h * 0.18)), "#f8f3e8", 0.85);
      x += w + 0.015;
    }
    s.shape(s.hand(rect(X(sx0), Y(y + 0.02), M(sx1 - sx0), M(0.04)), 0.3, `sh${row}`), { seed: `sh${row}`, fill: C.woodLight, w: 2.2 });
  });
  // enseigne losange rouge (« carotte »), sans texte
  const car: P[] = [[X(-1.25), Y(2.78)], [X(-0.98), Y(2.58)], [X(-1.25), Y(2.38)], [X(-1.52), Y(2.58)]];
  s.shape(car, { seed: "carotte", fill: C.red, w: LW });
  s.outline([[X(-1.25), Y(2.72)], [X(-1.04), Y(2.58)], [X(-1.25), Y(2.44)], [X(-1.46), Y(2.58)]], { seed: "carIn", w: 2, color: "#f3ede2" });
  // écran des résultats : boules colorées
  const scr = s.hand(rect(X(0.25), Y(2.45), M(0.95), M(0.55)), 0.5, "scr");
  s.shape(scr, { seed: "scr", fill: C.dark, w: LW });
  const view = rect(X(0.3), Y(2.4), M(0.85), M(0.45));
  s.fill(view, C.screen);
  ["#e5404f", "#e9b94f", "#4d9a5b", "#3a55bf", "#e79aa0", "#f3ede2"].forEach((col, i) => {
    const bx = 0.38 + i * 0.13;
    s.shape(ellipsePts(X(bx), Y(2.17), M(0.05), M(0.05), 14), { seed: `ball${i}`, fill: col, w: 1.8, smooth: true });
    s.fill(ellipsePts(X(bx - 0.015), Y(2.185), M(0.015), M(0.015), 8), "#ffffff", 0.85);
  });
  s.fill(rect(X(0.38), Y(2.32), M(0.7), M(0.05)), "#e9b94f", 0.9);
  // affiches de jeux (trèfle, étoiles), sans texte
  const pos = s.hand(rect(X(1.45), Y(2.35), M(0.55), M(0.75)), 0.5, "pos1");
  s.shape(pos, { seed: "pos1", fill: "#4d9a5b", w: LW * 0.8 });
  [[0, 0.09], [0.09, 0], [0, -0.09], [-0.09, 0]].forEach(([dx, dy], i) => s.shape(ellipsePts(X(1.72 + dx), Y(2.0 + dy), M(0.08), M(0.08), 14), { seed: `clov${i}`, fill: "#9bd07a", w: 1.8, smooth: true }));
  s.stroke([[X(1.72), Y(1.92)], [X(1.78), Y(1.7)]], { w: 4, seed: "stemC", color: "#2f6b3a" });
  const pos2 = s.hand(rect(X(-3.2), Y(2.3), M(0.55), M(0.7)), 0.5, "pos2");
  s.shape(pos2, { seed: "pos2", fill: "#3a55bf", w: LW * 0.8 });
  for (let i = 0; i < 5; i++) {
    const cx = -3.05 + (i % 3) * 0.17;
    const cy = 2.1 - Math.floor(i / 3) * 0.25;
    const z = 0.06;
    s.shape([[X(cx), Y(cy + z)], [X(cx + z * 0.3), Y(cy + z * 0.3)], [X(cx + z), Y(cy)], [X(cx + z * 0.3), Y(cy - z * 0.3)], [X(cx), Y(cy - z)], [X(cx - z * 0.3), Y(cy - z * 0.3)], [X(cx - z), Y(cy)], [X(cx - z * 0.3), Y(cy + z * 0.3)]], { seed: `st${i}`, fill: "#e9b94f", w: 1.8 });
  }
  return {
    glows: ({ X, Y, M }) => [
      { x: X(-1.25), y: Y(2.58), rx: M(0.7), ry: M(0.6), color: "#ff6b5a", opacity: 0.8 },
      { x: X(0.72), y: Y(2.17), rx: M(0.9), ry: M(0.6), color: "#8fb0ff", opacity: 0.5 },
    ],
    lit: (l, { X, Y }) => {
      l.shape(car, { seed: "carOn", fill: "#ff5a4a", w: LW });
      l.fill(view, "#2a3466", 0.6);
    },
  };
});

const counter = layer("counter", { kind: "vertical", x0: -2.7, x1: 1.1, y0: 0, y1: 1.4, z: -7.8 }, [1710, 630], 5, 1.65, (s, { X, Y, M }, mode, r) => {
  const front = s.hand(rect(X(-2.6), Y(0.92), M(3.6), M(0.92)), 0.6, "front");
  s.shape(front, { seed: "front", fill: C.wood, w: LW });
  for (let x = -2.5; x < 1.0; x += 0.18) s.stroke([[X(x), Y(0.86)], [X(x), Y(0.06)]], { w: 1.6, seed: `pl${x.toFixed(2)}`, color: C.woodDark, opacity: 0.6 });
  s.clipped(front, () => shade(s, rect(X(0.6), Y(1), M(0.5), M(1.1)), 0.4));
  // vitrine de tickets à gratter (dessus vitré)
  const disp = s.hand(rect(X(-2.6), Y(1.06), M(2.1), M(0.16)), 0.4, "disp");
  s.shape(disp, { seed: "disp", fill: "#f3ede2", w: LW * 0.9 });
  for (let i = 0; i < 14; i++) {
    const x = -2.55 + i * 0.145;
    s.shape([[X(x), Y(1.0)], [X(x + 0.12), Y(1.0)], [X(x + 0.13), Y(0.93)], [X(x + 0.01), Y(0.93)]], { seed: `tk${i}`, fill: r.pick(["#e9b94f", "#e5404f", "#4d9a5b", "#7b8cc4", "#e79aa0"]), w: 1.4 });
    s.fill(rect(X(x + 0.03), Y(0.985), M(0.06), M(0.025)), "#c9ced9");
  }
  s.fill(rect(X(-2.6), Y(1.06), M(2.1), M(0.16)), "#bfe0ee", 0.22);
  s.fill([[X(-2.3), Y(1.06)], [X(-2.2), Y(1.06)], [X(-2.25), Y(0.9)], [X(-2.35), Y(0.9)]], "#ffffff", 0.35);
  s.shape(s.hand(rect(X(-0.5), Y(0.98), M(1.55), M(0.06)), 0.4, "top"), { seed: "top", fill: C.woodLight, w: LW });
  // terminal de jeu, bocal de bonbons, monnaie
  const term = s.hand(rect(X(-0.25), Y(1.28), M(0.32), M(0.3)), 0.4, "term");
  s.shape(term, { seed: "term", fill: "#e9e6df", w: LW * 0.9 });
  s.fill(rect(X(-0.2), Y(1.24), M(0.22), M(0.12)), "#3a4766");
  s.fill(rect(X(-0.2), Y(1.08), M(0.22), M(0.03)), C.dark);
  const jar = ellipsePts(X(0.55), Y(1.13), M(0.11), M(0.12), 18);
  s.shape(jar, { seed: "jar", fill: "#d9eef7", w: LW * 0.8, smooth: true });
  s.clipped(jar, () => {
    for (let i = 0; i < 10; i++) s.fill(ellipsePts(X(0.47 + (i % 4) * 0.05), Y(1.05 + Math.floor(i / 4) * 0.05), M(0.022), M(0.022), 8), r.pick(["#e5404f", "#e9b94f", "#4d9a5b", "#e79aa0"]));
  });
  s.shape(s.hand(rect(X(0.48), Y(1.27), M(0.14), M(0.03)), 0.2, "lid"), { seed: "lid", fill: "#e5404f", w: 1.8 });
  return { glows: ({ X, Y, M }) => [{ x: X(-0.1), y: Y(1.2), rx: M(0.4), ry: M(0.3), color: "#8fb0ff", opacity: 0.6 }] };
});

const rack = layer("rack", { kind: "vertical", x0: 1.2, x1: 2.6, y0: 0, y1: 1.7, z: -7.6 }, [630, 765], 5, 1.6, (s, { X, Y, M }, mode, r) => {
  const frame = s.hand(rect(X(1.3), Y(1.6), M(1.15), M(1.6)), 0.5, "rf");
  s.shape(frame, { seed: "rf", fill: C.woodDark, w: LW });
  [0.15, 0.6, 1.05].forEach((y, row) => {
    for (let i = 0; i < 4; i++) {
      const x = 1.36 + i * 0.27;
      const mag = s.hand(rect(X(x), Y(y + 0.38), M(0.23), M(0.36)), 0.4, `mg${row}${i}`);
      s.shape(mag, { seed: `mg${row}${i}`, fill: r.pick(["#f3ede2", "#e79aa0", "#7b8cc4", "#e9b94f", "#cc4431"]), w: 1.8 });
      s.fill(rect(X(x + 0.02), Y(y + 0.36), M(0.19), M(0.06)), r.pick(["#cc4431", "#3a55bf", "#25242c"]));
      s.shape(ellipsePts(X(x + 0.12), Y(y + 0.17), M(0.06), M(0.07), 12), { seed: `mf${row}${i}`, fill: r.pick(["#f2d3b8", "#8e5b3c", "#d9a57d"]), w: 1.4, smooth: true });
      for (let k = 0; k < 2; k++) s.stroke([[X(x + 0.03), Y(y + 0.27 - k * 0.04)], [X(x + 0.19), Y(y + 0.27 - k * 0.04)]], { w: 1.2, seed: `ml${row}${i}${k}`, color: INK_FINE, opacity: 0.6 });
    }
    s.shape(s.hand(rect(X(1.32), Y(y + 0.03), M(1.11), M(0.04)), 0.3, `rs${row}`), { seed: `rs${row}`, fill: C.woodLight, w: 2 });
  });
  s.clipped(frame, () => shade(s, rect(X(2.1), Y(1.7), M(0.5), M(1.8)), 0.35));
});

const floor = layer("floor", { kind: "ground", x0: -3.6, x1: 3.6, z0: -8.8, z1: -1.4 }, [2600, 2700], 2, 1.2, (s, m, mode) => {
  tileFloor(s, m, { x0: -3.6, x1: 3.6, z0: -8.8, z1: -1.4 }, 0.45, C.floor, C.floorB);
  const { X, Y } = m;
  shade(s, [[X(-2.7), Y(-7.82)], [X(1.1), Y(-7.82)], [X(1.2), Y(-7.55)], [X(-2.6), Y(-7.55)]], 0.4);
  shade(s, [[X(1.3), Y(-7.62)], [X(2.45), Y(-7.62)], [X(2.5), Y(-7.4)], [X(1.35), Y(-7.4)]], 0.4);
  return { glows: ({ X, Y, M }) => [{ x: X(-1.25), y: Y(-8.3), rx: M(1.6), ry: M(1.2), color: "#ff6b5a", opacity: 0.4 }] };
});

const ceiling = layer("ceiling", { kind: "ground", x0: -3.6, x1: 3.6, z0: -8.8, z1: -1.4, y: 2.9 }, [1400, 1400], 1, 1.0, (s, m) => {
  const { X, Y, M } = m;
  s.fill(rect(0, 0, 1400, 1400), "#ece9e1");
  [[-1.0, -6.5], [0.8, -6.5]].forEach(([x, z], i) => {
    s.shape(rect(X(x - 0.6), Y(z), M(1.2), Y(z + 0.3) - Y(z)), { seed: `neon${i}`, fill: "#fbfbf4", w: 2.4 });
  });
  ceilingLamp(s, m, 0, -4.0, 0.25);
  return { tint: "#45488c" };
});

const foreground = layer("foreground", { kind: "vertical", x0: -1.5, x1: -0.6, y0: 0, y1: 1.4, z: -3.4 }, [700, 1090], 9, 0.9, (s, m) => {
  blurPlant(s, m, -1.1, "#c65b3f");
  return { tint: "#3c3a72" };
});

export const TABAC = [ceiling, floor, wall, counter, rack, foreground];
