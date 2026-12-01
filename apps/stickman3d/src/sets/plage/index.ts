// Décor 9 : plage. Ciel et soleil, mer stylisée en bandes jusqu'à l'horizon, voilier au loin, sable, serviettes,
// palmier, parasol rayé, transats, feuilles de palmier floues au premier plan. « night » = coucher de soleil.
import { ellipsePts, INK_FINE, layer, LW, P, rect, shade } from "../kit";

const C = { sky: "#9fd3ec", skyHigh: "#86c3e2", sea: "#3aa6c9", seaLight: "#6cc4dd", seaDark: "#2a86ad", foam: "#f3f6f7", sand: "#efd49c", sandDark: "#d9b77a", palm: "#6b9a4b", palmDark: "#4d7a3c", trunk: "#a8723f", red: "#e5404f", white: "#fbfaf5", yellow: "#e9b94f", blue: "#3a55bf" };
const SUNSET = "#c98a96";

const sky = layer("sky", { kind: "vertical", x0: -60, x1: 60, y0: -5, y1: 45, z: -80 }, [2400, 1000], 0, 0.6, (s, { X, Y, M }, mode) => {
  if (mode === "night") {
    // coucher de soleil : bandes violet → rose → orange vers l'horizon
    [["#7d6fb0", 45, 26], ["#c98ab8", 26, 14], ["#f2a3a0", 14, 7], ["#ffc48a", 7, -5]].forEach(([col, a, b]) => s.fill(rect(0, Y(a as number), 2400, Y(b as number) - Y(a as number)), col as string));
  } else {
    s.fill(rect(0, 0, 2400, 1000), C.sky);
    s.fill(rect(0, 0, 2400, Y(28)), C.skyHigh);
  }
  if (mode === "day") s.shape(ellipsePts(X(-18), Y(30), M(3.5), M(3.5), 24), { seed: "sun", fill: "#fff3c4", w: 2, smooth: true });
  [[8, 24, 14], [-28, 20, 10]].forEach(([x, y, w], i) => {
    const pts: P[] = [];
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI * (1 - k / 8);
      pts.push([X(x + Math.cos(a) * w * 0.5), Y(y + Math.sin(a) * 2)]);
    }
    pts.push([X(x + w * 0.45), Y(y - 0.3)], [X(x - w * 0.45), Y(y - 0.3)]);
    s.shape(pts, { seed: `cl${i}`, fill: "#f3e7c7", w: 2, smooth: true });
  });
  // voilier au loin
  s.shape([[X(14), Y(1.2)], [X(17), Y(1.2)], [X(16.5), Y(0.4)], [X(14.5), Y(0.4)]], { seed: "hull", fill: C.white, w: 2 });
  s.shape([[X(15.4), Y(1.3)], [X(15.4), Y(5.5)], [X(17.4), Y(1.4)]], { seed: "sail", fill: C.white, w: 2 });
  return {
    tint: "#f6dcd2",
    glows: ({ X, Y, M }) => [{ x: X(0), y: Y(3), rx: M(40), ry: M(10), color: "#ffb36b", opacity: 0.9 }],
    lit: (l, { X, Y, M }) => l.shape(ellipsePts(X(0), Y(3.5), M(4.2), M(4.2), 24), { seed: "sunset", fill: "#ffcf6a", w: 2, smooth: true }),
  };
});

const sea = layer("sea", { kind: "ground", x0: -40, x1: 40, z0: -70, z1: -11.5 }, [2400, 2000], 1, 0.9, (s, { X, Y, M }, mode, r) => {
  s.fill(rect(0, 0, 2400, 2000), C.sea);
  s.fill(rect(0, 0, 2400, Y(-50)), C.seaDark);
  // vagues stylisées : petits traits clairs alignés, plus serrés au loin
  for (let i = 0; i < 520; i++) {
    const x = r.range(-40, 40);
    const z = r.range(-70, -12.5);
    const l = 0.6 + (z + 70) * 0.02;
    s.stroke([[X(x - l), Y(z)], [X(x), Y(z - 0.12)], [X(x + l), Y(z)]], { w: 2, seed: `wv${i}`, color: C.seaLight, opacity: 0.8 });
  }
  // écume au bord
  const foam: P[] = [];
  for (let x = -40; x <= 40; x += 0.8) foam.push([X(x), Y(-12.1 + Math.sin(x * 1.3) * 0.15)]);
  s.stroke(foam, { w: 6, seed: "foam", color: C.foam, smooth: true });
  s.fill([...foam, [X(40), Y(-11.5)], [X(-40), Y(-11.5)]], "#a9e0ea", 0.6);
  return {
    tint: SUNSET,
    glows: ({ X, Y, M }) => [{ x: X(0), y: Y(-50), rx: M(6), ry: M(25), color: "#ffcf6a", opacity: 0.8 }],
  };
});

const sand = layer("sand", { kind: "ground", x0: -12, x1: 12, z0: -11.8, z1: -1.4 }, [2400, 2000], 2, 1.2, (s, { X, Y, M }, mode, r) => {
  s.fill(rect(0, 0, 2400, 2000), C.sand);
  s.dots({ x: 0, y: 0, w: 2400, h: 2000 }, { n: 1600, r: 2, color: C.sandDark, opacity: 0.6, seed: "grains", stretchY: 2 });
  s.ticks({ x: 0, y: 0, w: 2400, h: 2000 }, { n: 400, len: 22, angle: 0, spread: 10, w: 1.6, opacity: 0.25, seed: "ripples" });
  s.fill(rect(0, 0, 2400, Y(-11)), "#d8c08c", 0.7);
  // serviettes rayées
  [[-2.2, -7.4, "#e5404f"], [1.6, -6.8, "#3a55bf"]].forEach(([x, z, col], i) => {
    const tw = rect(X(x as number), Y(z as number), M(0.9), Y((z as number) + 1.8) - Y(z as number));
    s.shape(tw, { seed: `tw${i}`, fill: col as string, w: LW });
    s.clipped(tw, () => {
      for (let k = 0; k < 4; k++) s.fill(rect(X((x as number) + 0.1 + k * 0.22), Y(z as number), M(0.09), Y((z as number) + 1.8) - Y(z as number)), C.white, 0.9);
    });
  });
  // coquillages, seau
  for (let i = 0; i < 10; i++) s.shape(ellipsePts(X(r.range(-4, 4)), Y(r.range(-10, -3)), M(0.06), M(0.04), 8), { seed: `sh${i}`, fill: "#f4d7c8", w: 1.4, smooth: true });
  // ombre du parasol
  shade(s, ellipsePts(X(1.9), Y(-8.0), M(1.0), M(0.45), 20), 0.4);
  return { tint: SUNSET };
});

const props = layer("props", { kind: "vertical", x0: 0.4, x1: 3.6, y0: 0, y1: 2.6, z: -8.4 }, [1440, 1170], 4, 1.6, (s, { X, Y, M }) => {
  // parasol rayé
  s.stroke([[X(1.9), Y(0)], [X(2.0), Y(2.15)]], { w: 5, seed: "pole", color: "#f3ede2" });
  const top: P[] = [[X(0.9), Y(1.95)], [X(2.0), Y(2.45)], [X(3.1), Y(1.95)]];
  const can: P[] = [...top, [X(2.85), Y(1.88)], [X(2.6), Y(1.95)], [X(2.3), Y(1.88)], [X(2.0), Y(1.95)], [X(1.7), Y(1.88)], [X(1.4), Y(1.95)], [X(1.15), Y(1.88)]];
  s.shape(can, { seed: "canopy", fill: C.white, w: LW });
  s.clipped(can, () => {
    [[0.9, 1.35], [1.75, 2.2], [2.6, 3.1]].forEach(([a, b], i) => s.fill([[X(2.0), Y(2.45)], [X(a), Y(1.85)], [X(b), Y(1.85)]], C.red));
    shade(s, [[X(2.0), Y(2.5)], [X(3.2), Y(2.5)], [X(3.2), Y(1.8)], [X(2.2), Y(1.8)]], 0.3);
  });
  // deux transats en toile rayée
  [[0.75, 0], [2.4, 1]].forEach(([x, i]) => {
    s.stroke([[X(x), Y(0)], [X(x + 0.2), Y(0.35)], [X(x + 0.9), Y(0.35)], [X(x + 1.0), Y(0)]], { w: 3.4, seed: `lf${i}`, color: "#c98d55", smooth: false });
    const cloth: P[] = [[X(x + 0.15), Y(0.38)], [X(x + 0.7), Y(0.38)], [X(x + 0.95), Y(0.85)], [X(x + 0.82), Y(0.9)], [X(x + 0.6), Y(0.45)], [X(x + 0.15), Y(0.45)]];
    s.shape(cloth, { seed: `lc${i}`, fill: i ? C.yellow : C.blue, w: 2.6 });
  });
  // glacière
  s.shape(s.hand(rect(X(3.15), Y(0.34), M(0.36), M(0.34)), 0.3, "cooler"), { seed: "cooler", fill: C.blue, w: 2.4 });
  s.shape(s.hand(rect(X(3.13), Y(0.38), M(0.4), M(0.06)), 0.3, "coolerL"), { seed: "coolerL", fill: C.white, w: 2 });
  return { tint: SUNSET };
});

const palm = layer("palm", { kind: "vertical", x0: -4, x1: -0.6, y0: 0, y1: 5.5, z: -9.6 }, [1020, 1650], 4, 1.5, (s, { X, Y, M }) => {
  const trunk: P[] = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12;
    trunk.push([X(-2.2 - Math.sin(t * 1.4) * 0.9), Y(t * 4.6)]);
  }
  // tronc épais (forme pleine, effilée vers le haut)
  const left = trunk.map(([x, y], k) => [x - M(0.17 - k * 0.006), y] as P);
  const right = trunk.map(([x, y], k) => [x + M(0.17 - k * 0.006), y] as P).reverse();
  s.shape([...left, ...right], { seed: "trunk", fill: C.trunk, w: LW, smooth: true });
  s.clipped([...left, ...right], () => shade(s, trunk.map(([x, y]) => [x + M(0.04), y] as P).concat(trunk.map(([x, y]) => [x + M(0.4), y] as P).reverse()), 0.4));
  for (let k = 1; k < 12; k++) s.stroke([[trunk[k][0] - 10, trunk[k][1]], [trunk[k][0] + 10, trunk[k][1] - 4]], { w: 2, seed: `ring${k}`, color: "#7a4f2a", opacity: 0.8 });
  const top = trunk[12];
  for (let i = 0; i < 7; i++) {
    const a = -0.2 + (i / 6) * Math.PI * 1.2 - Math.PI * 0.1;
    const len = M(1.4);
    const tip: P = [top[0] + Math.cos(a) * len, top[1] - Math.sin(a) * len * 0.6 + len * 0.25];
    const mid: P = [top[0] + Math.cos(a) * len * 0.5, top[1] - Math.sin(a) * len * 0.55];
    const leaf: P[] = [top, [mid[0], mid[1] - 18], tip, [mid[0], mid[1] + 18]];
    s.shape(leaf, { seed: `fr${i}`, fill: i % 2 ? C.palm : C.palmDark, w: 2.8, smooth: true });
    s.stroke([top, mid, tip], { w: 2, seed: `frv${i}`, color: "#3c5f2f", opacity: 0.8 });
  }
  [[-0.1, -0.1], [0.1, -0.12], [0, -0.22]].forEach(([dx, dy], i) => s.shape(ellipsePts(top[0] + M(dx), top[1] - M(dy), M(0.11), M(0.11), 12), { seed: `coco${i}`, fill: "#7a4f2a", w: 2, smooth: true }));
  return { tint: SUNSET };
});

const foreground = layer("foreground", { kind: "vertical", x0: 0.4, x1: 1.6, y0: 1.2, y1: 3.4, z: -3.6 }, [800, 1460], 9, 0.9, (s, { X, Y, M }) => {
  s.blurred(2, () => {
    for (let i = 0; i < 5; i++) {
      const base: P = [X(1.7), Y(3.3 - i * 0.12)];
      const tip: P = [X(0.5 + i * 0.12), Y(2.2 - i * 0.18)];
      s.shape([base, [X(1.1 + i * 0.05), Y(3.0 - i * 0.14)], tip, [X(1.2 + i * 0.06), Y(2.65 - i * 0.16)]], { seed: `fg${i}`, fill: i % 2 ? C.palm : "#77a852", w: 4, smooth: true });
    }
  });
  void INK_FINE;
  return { tint: SUNSET };
});

export const PLAGE = [sky, sea, sand, palm, props, foreground];
