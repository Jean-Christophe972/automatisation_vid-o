// Décor 6 : magasin de luxe. Lumière dorée, niches éclairées avec sacs, grand miroir doré, vitrine de bijoux,
// sacs sur colonnes, mannequin en robe, marbre blanc incrusté d'or, lustre. Aucune marque ni monogramme réel.
import { ceilingLamp, ellipsePts, INK_FINE, layer, LW, P, rect, shade, tileFloor } from "../kit";

const C = { wall: "#efe2c6", wallDark: "#e0cfa9", gold: "#d9a842", goldDark: "#b0832c", goldLight: "#f3d98c", niche: "#f7ecd2", marble: "#f4f1ea", marbleB: "#e3ddd0", velvet: "#5a1f34", glass: "#d9eef7", dark: "#25242c" };
const BAGS = ["#8f2d3a", "#2a2630", "#e2a3a8", "#c98d55", "#3a55bf", "#f3ede2"];

const bag = (s: Parameters<typeof shade>[0], X: (m: number) => number, Y: (m: number) => number, x: number, y: number, w: number, col: string, key: string) => {
  const h = w * 0.75;
  s.stroke([[X(x - w * 0.28), Y(y + h)], [X(x - w * 0.2), Y(y + h * 1.45)], [X(x + w * 0.2), Y(y + h * 1.45)], [X(x + w * 0.28), Y(y + h)]], { w: 3, seed: `${key}h`, color: "#3a2418" });
  const b: P[] = [[X(x - w * 0.45), Y(y + h)], [X(x + w * 0.45), Y(y + h)], [X(x + w * 0.55), Y(y)], [X(x - w * 0.55), Y(y)]];
  s.shape(b, { seed: key, fill: col, w: 2.6 });
  s.clipped(b, () => shade(s, [[X(x + w * 0.1), Y(y + h + 0.1)], [X(x + w), Y(y + h + 0.1)], [X(x + w), Y(y - 0.1)], [X(x + w * 0.15), Y(y - 0.1)]], 0.35));
  s.fill(rect(X(x - w * 0.08), Y(y + h * 0.78), (X(x + w * 0.08) - X(x - w * 0.08)), (Y(y + h * 0.6) - Y(y + h * 0.78))), C.gold);
};

const wall = layer("wall", { kind: "vertical", x0: -3.8, x1: 3.8, y0: 0, y1: 3.2, z: -9.2 }, [3420, 1440], 3, 1.75, (s, { X, Y, M }) => {
  s.fill(rect(0, 0, 3420, 1440), C.wall);
  for (let x = -3.7; x < 3.8; x += 0.5) s.stroke([[X(x), Y(3.1)], [X(x), Y(0.2)]], { w: 1.4, seed: `pan${x.toFixed(1)}`, color: C.wallDark, opacity: 0.8 });
  s.shape(s.hand(rect(X(-3.82), Y(0.2), M(7.64), M(0.2)), 0.4, "skirt"), { seed: "skirt", fill: C.gold, w: LW * 0.8 });
  s.shape(s.hand(rect(X(-3.82), Y(3.2), M(7.64), M(0.16)), 0.4, "cornice"), { seed: "cornice", fill: C.goldLight, w: LW * 0.8 });
  // niches en arc avec sacs sur deux étagères, éclairées
  const niches = [-2.6, -1.3, 1.3, 2.6];
  niches.forEach((cx, i) => {
    const pts: P[] = [[X(cx - 0.45), Y(0.55)], [X(cx + 0.45), Y(0.55)], [X(cx + 0.45), Y(2.25)]];
    for (let k = 0; k <= 10; k++) {
      const a = (k / 10) * Math.PI;
      pts.push([X(cx + Math.cos(a) * 0.45), Y(2.25 + Math.sin(a) * 0.4)]);
    }
    pts.push([X(cx - 0.45), Y(2.25)]);
    s.shape(pts, { seed: `niche${i}`, fill: C.niche, w: LW });
    s.clipped(pts, () => shade(s, rect(X(cx + 0.1), Y(2.8), M(0.4), M(2.4)), 0.25));
    [0.65, 1.45].forEach((y, row) => {
      s.shape(s.hand(rect(X(cx - 0.45), Y(y + 0.03), M(0.9), M(0.04)), 0.3, `ns${i}${row}`), { seed: `ns${i}${row}`, fill: C.goldDark, w: 2 });
      bag(s, X, Y, cx + (row ? 0.12 : -0.08), y + 0.05, 0.34, BAGS[(i * 2 + row) % BAGS.length], `bg${i}${row}`);
    });
  });
  // grand miroir doré au centre
  const mir = ellipsePts(X(0), Y(1.75), M(0.62), M(0.95), 30);
  s.shape(ellipsePts(X(0), Y(1.75), M(0.7), M(1.03), 30), { seed: "mirF", fill: C.gold, w: LW, smooth: true });
  s.shape(mir, { seed: "mir", fill: "#dfe8ef", w: LW * 0.8, smooth: true });
  s.clipped(mir, () => {
    s.fill([[X(-0.35), Y(2.7)], [X(-0.15), Y(2.7)], [X(-0.55), Y(0.8)], [X(-0.75), Y(0.8)]], "#ffffff", 0.45);
    s.fill([[X(0.05), Y(2.7)], [X(0.12), Y(2.7)], [X(-0.28), Y(0.8)], [X(-0.35), Y(0.8)]], "#ffffff", 0.35);
  });
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    s.fill(ellipsePts(X(Math.cos(a) * 0.66), Y(1.75 + Math.sin(a) * 0.99), M(0.03), M(0.03), 8), C.goldLight);
  }
  return {
    tint: "#5a4f8f",
    glows: ({ X, Y, M }) => niches.map((cx) => ({ x: X(cx), y: Y(1.6), rx: M(0.7), ry: M(1.0), color: "#ffcf70", opacity: 0.85 })),
  };
});

const vitrine = layer("vitrine", { kind: "vertical", x0: -2.3, x1: -0.1, y0: 0, y1: 1.2, z: -7.7 }, [990, 540], 5, 1.6, (s, { X, Y, M }, mode, r) => {
  const base = s.hand(rect(X(-2.2), Y(0.62), M(2.0), M(0.62)), 0.5, "vb");
  s.shape(base, { seed: "vb", fill: C.dark, w: LW });
  s.stroke([[X(-2.2), Y(0.58)], [X(-0.2), Y(0.58)]], { w: 3, seed: "vbg", color: C.gold });
  s.clipped(base, () => shade(s, rect(X(-0.6), Y(0.7), M(0.5), M(0.8)), 0.4));
  const vel = rect(X(-2.15), Y(0.72), M(1.9), M(0.1));
  s.fill(vel, C.velvet);
  // bijoux : bagues, montres, collier
  for (let i = 0; i < 6; i++) {
    const x = -2.0 + i * 0.3;
    if (i % 2) s.outline(ellipsePts(X(x), Y(0.7), M(0.035), M(0.022), 12), { seed: `ring${i}`, w: 2.6, color: C.gold, smooth: true });
    else {
      s.shape(ellipsePts(X(x), Y(0.71), M(0.04), M(0.04), 12), { seed: `watch${i}`, fill: "#f3ede2", w: 2, smooth: true });
      s.stroke([[X(x), Y(0.75)], [X(x), Y(0.79)]], { w: 3, seed: `wb${i}`, color: C.goldDark });
    }
  }
  s.stroke([[X(-1.3), Y(0.79)], [X(-1.2), Y(0.73)], [X(-1.05), Y(0.72)], [X(-0.95), Y(0.79)]], { w: 2, seed: "neck", color: C.goldLight });
  // cloche de verre
  const gl: P[] = rect(X(-2.2), Y(1.12), M(2.0), M(0.5));
  s.fill(gl, C.glass, 0.25);
  s.outline(gl, { seed: "glO", w: 2.4, lineOpacity: 0.8 });
  s.fill([[X(-1.9), Y(1.12)], [X(-1.8), Y(1.12)], [X(-1.95), Y(0.62)], [X(-2.05), Y(0.62)]], "#ffffff", 0.4);
  void r;
  return { tint: "#4f4a8c", glows: ({ X, Y, M }) => [{ x: X(-1.2), y: Y(0.85), rx: M(1.2), ry: M(0.5), color: "#fff0b3", opacity: 0.7 }] };
});

const pedestals = layer("pedestals", { kind: "vertical", x0: 0.3, x1: 2.4, y0: 0, y1: 1.9, z: -7.4 }, [945, 855], 5, 1.6, (s, { X, Y, M }) => {
  // deux colonnes blanches avec sacs
  [0.6, 1.05].forEach((x, i) => {
    const col = s.hand(rect(X(x - 0.15), Y(0.95 - i * 0.2), M(0.3), M(0.95 - i * 0.2)), 0.4, `ped${i}`);
    s.shape(col, { seed: `ped${i}`, fill: C.marble, w: LW });
    s.clipped(col, () => shade(s, rect(X(x + 0.03), Y(1.2), M(0.2), M(1.3)), 0.35));
    s.stroke([[X(x - 0.15), Y(0.88 - i * 0.2)], [X(x + 0.15), Y(0.88 - i * 0.2)]], { w: 2.4, seed: `pg${i}`, color: C.gold });
    bag(s, X, Y, x, 0.95 - i * 0.2, 0.3, i ? "#e2a3a8" : "#8f2d3a", `pbag${i}`);
  });
  // mannequin en robe (sans tête), sur pied
  s.stroke([[X(1.85), Y(0.02)], [X(1.85), Y(0.6)]], { w: 4, seed: "mpole", color: C.goldDark });
  s.shape(ellipsePts(X(1.85), Y(0.02), M(0.18), M(0.03), 12), { seed: "mbase", fill: C.goldDark, w: 2 });
  const dress: P[] = [[X(1.73), Y(1.62)], [X(1.97), Y(1.62)], [X(2.0), Y(1.4)], [X(1.93), Y(1.25)], [X(2.15), Y(0.62)], [X(1.55), Y(0.62)], [X(1.77), Y(1.25)], [X(1.7), Y(1.4)]];
  s.shape(dress, { seed: "dress", fill: "#3a55bf", w: LW, smooth: true });
  s.clipped(dress, () => shade(s, rect(X(1.88), Y(1.7), M(0.3), M(1.2)), 0.4));
  s.stroke([[X(1.75), Y(1.25)], [X(1.95), Y(1.25)]], { w: 3, seed: "belt", color: C.gold });
  s.shape(ellipsePts(X(1.85), Y(1.68), M(0.06), M(0.06), 10), { seed: "neckF", fill: C.marbleB, w: 2, smooth: true });
});

const floor = layer("floor", { kind: "ground", x0: -3.8, x1: 3.8, z0: -9.2, z1: -1.4 }, [2600, 2700], 2, 1.2, (s, m) => {
  tileFloor(s, m, { x0: -3.8, x1: 3.8, z0: -9.2, z1: -1.4 }, 0.8, C.marble, C.marbleB);
  const { X, Y, M } = m;
  for (let x = -3.8; x <= 3.8; x += 0.8) s.stroke([[X(x), Y(-9.2)], [X(x), Y(-1.4)]], { w: 2.4, seed: `gl${x.toFixed(1)}`, color: C.gold, opacity: 0.7, taper: [0.02, 0.02] });
  s.dots({ x: 0, y: 0, w: 2600, h: 2700 }, { n: 300, r: 2, color: "#cfc6b5", opacity: 0.5, seed: "veins", stretchY: 3 });
  shade(s, [[X(-2.3), Y(-7.72)], [X(-0.1), Y(-7.72)], [X(-0.05), Y(-7.5)], [X(-2.25), Y(-7.5)]], 0.35);
  // reflets dorés des niches sur le marbre
  [-2.6, -1.3, 1.3, 2.6].forEach((x) => s.fill(rect(X(x - 0.3), Y(-9.1), M(0.6), Y(-7.9) - Y(-9.1)), "#ffd98a", 0.18));
  return { tint: "#4f4a8c", glows: ({ X, Y, M }) => [{ x: X(0), y: Y(-8.6), rx: M(3.4), ry: M(1.4), color: "#ffcf70", opacity: 0.35 }] };
});

const ceiling = layer("ceiling", { kind: "ground", x0: -3.8, x1: 3.8, z0: -9.2, z1: -1.4, y: 3.2 }, [1400, 1400], 1, 1.0, (s, m) => {
  const { X, Y, M } = m;
  s.fill(rect(0, 0, 1400, 1400), "#f4ecd8");
  // lustre à pampilles
  ceilingLamp(s, m, 0, -6.0, 0.55, C.goldLight, "chand");
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    s.shape(ellipsePts(X(Math.cos(a) * 0.45), Y(-6.0 + Math.sin(a) * 0.45), M(0.05), M(0.05), 8), { seed: `pam${k}`, fill: "#fbf6e6", w: 1.6, smooth: true });
  }
  s.outline(ellipsePts(X(0), Y(-6.0), M(0.3), M(0.3), 18), { seed: "chIn", w: 2, color: C.goldDark, smooth: true });
  [[-2.0, -8.0], [2.0, -8.0], [-2.0, -4.5], [2.0, -4.5]].forEach(([x, z], i) => s.fill(ellipsePts(X(x), Y(z), M(0.08), M(0.08), 10), "#fff3c8"));
  return { tint: "#463f84", glows: ({ X, Y, M }) => [{ x: X(0), y: Y(-6.0), rx: M(1.4), ry: M(1.4), color: "#ffd98a", opacity: 0.7 }] };
});

const foreground = layer("foreground", { kind: "vertical", x0: -1.5, x1: -0.6, y0: 0, y1: 1.2, z: -3.5 }, [700, 940], 9, 0.9, (s, { X, Y, M }) => {
  s.blurred(1.8, () => {
    s.stroke([[X(-1.05), Y(0.02)], [X(-1.05), Y(1.0)]], { w: 10, seed: "stan", color: C.goldDark });
    s.shape(ellipsePts(X(-1.05), Y(1.03), M(0.07), M(0.07), 12), { seed: "stanK", fill: C.gold, w: 5, smooth: true });
    s.shape(ellipsePts(X(-1.05), Y(0.02), M(0.22), M(0.04), 12), { seed: "stanB", fill: C.gold, w: 5 });
    const pts: P[] = [];
    for (let k = 0; k <= 10; k++) pts.push([X(-1.05 + k * 0.05), Y(0.95 - Math.sin((k / 10) * Math.PI) * 0.18)]);
    s.stroke(pts, { w: 12, seed: "rope", color: C.velvet });
  });
  void INK_FINE;
  return { tint: "#3c3a72" };
});

export const LUXE = [ceiling, floor, wall, vitrine, pedestals, foreground];
