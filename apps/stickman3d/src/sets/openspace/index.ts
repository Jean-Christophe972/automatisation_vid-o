// Décor 3 : bureau d'open space. Baie vitrée sur les tours, rangée de bureaux avec écrans et cloisons
// (collègues assis derrière, en figurants), coin café (machine sans marque, fontaine à eau), tableau blanc.
// Versions jour (néons, lumière du dehors) et soirée (étage vide, ville allumée).
import { ellipsePts, INK_FINE, P, rect, Svg } from "../../engine/ink/ink";
import { Rand } from "../../engine/ink/rng";
import { finishLayer } from "../../engine/scenes/night";
import { LayerSpec, mapper, Mode } from "../../engine/scenes/types";

const C = {
  sky: "#c3e0ee",
  frame: "#5d6378",
  frameLight: "#7d8399",
  lowWall: "#d9dce6",
  carpet: "#8f97b8",
  carpetLine: "#767ea3",
  ceiling: "#eef0f2",
  tile: "#d6d9df",
  panel: "#fbfbf4",
  desk: "#e7dcc6",
  deskEdge: "#c9b994",
  divider: "#7b8cc4",
  dividerDark: "#6474ab",
  monitor: "#2c2e38",
  metal: "#9aa0b2",
  dark: "#25242c",
  wood: "#c98d55",
  machine: "#b5584a",
  green: "#6b9a4b",
  greenDark: "#4d7a3c",
  shade: "#7a72bf",
};
const LW = 3.4;
const shade = (s: Svg, pts: P[], op = 0.45) => s.fill(pts, C.shade, op, ` style="mix-blend-mode:multiply"`);
const NIGHT = "#4f5296";
const MULL = [-4.2, -3.15, -2.1, -1.05, 0, 1.05, 2.1, 3.15, 4.2];

// ---------- ville : tours de bureaux ----------
const citySpec = { name: "city", texW: 2200, texH: 1950, placement: { kind: "vertical" as const, x0: -18, x1: 18, y0: -10, y1: 22, z: -40 }, order: 0 };
const city: LayerSpec = {
  ...citySpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(citySpec.texW, citySpec.texH, 0.8);
    const { X, Y, M } = mapper(citySpec);
    const r = new Rand("osCity");
    s.fill(rect(0, 0, citySpec.texW, citySpec.texH), C.sky);
    s.fill(rect(0, 0, citySpec.texW, Y(16)), "#b2d6e8");
    [[-8, 17, 6], [7, 18.5, 5]].forEach(([x, y, w], i) => {
      const pts: P[] = [];
      for (let k = 0; k <= 8; k++) {
        const a = Math.PI * (1 - k / 8);
        pts.push([X(x + Math.cos(a) * w * 0.5), Y(y + Math.sin(a) * 1.1 * (1 + r.range(-0.15, 0.1)))]);
      }
      pts.push([X(x + w * 0.45), Y(y - 0.2)], [X(x - w * 0.45), Y(y - 0.2)]);
      s.shape(pts, { seed: `cl${i}`, fill: "#f3e7c7", w: 2.2, smooth: true });
    });
    const lit: P[] = [];
    // tours de hauteurs variées, deux rangs (le plus loin plus pâle)
    const towers: Array<[number, number, number, string, number]> = [
      [-18, -13, 9, "#c9cdea", 0], [-13, -9.5, 13, "#b8bfe4", 0], [-9.5, -4.5, 7, "#d6cfe8", 0], [-4.5, -1, 15, "#c5cde9", 0], [-1, 4, 10, "#d9d2ec", 0], [4, 7.5, 16, "#bcc4e6", 0], [7.5, 12, 8, "#cfd2ea", 0], [12, 18, 12, "#c3c9e8", 0],
      [-16, -11, 4, "#8f9ad0", 1], [-8, -3, 5.5, "#9aa3d6", 1], [1, 6, 3.5, "#8f9ad0", 1], [9, 15, 6, "#9aa3d6", 1],
    ];
    towers.forEach(([x0, x1, h, col, front], i) => {
      const t = s.hand(rect(X(x0), Y(h), M(x1 - x0), Y(-10) - Y(h)), 1.5, `tw${i}`);
      s.shape(t, { seed: `tw${i}`, fill: col, w: front ? 2.6 : 2, lineOpacity: front ? 0.75 : 0.5 });
      s.clipped(t, () => shade(s, [[X(x0 + (x1 - x0) * 0.6), Y(h + 2)], [X(x1 + 1), Y(h + 2)], [X(x1 + 1), Y(-11)], [X(x0 + (x1 - x0) * 0.45), Y(-11)]], 0.25));
      // bandeaux de fenêtres (murs-rideaux)
      for (let fy = -9; fy < h - 0.6; fy += 1.1) {
        s.fill(rect(X(x0 + 0.3), Y(fy + 0.55), M(x1 - x0 - 0.6), M(0.45)), front ? "#6d7bbd" : "#a3b0dc", 0.8);
        for (let fx = x0 + 0.4; fx < x1 - 0.5; fx += 0.7) if (r.chance(0.3)) lit.push([fx, fy]);
      }
      if (!front && r.chance(0.5)) s.stroke([[X((x0 + x1) / 2), Y(h)], [X((x0 + x1) / 2), Y(h + 1.6)]], { w: 2, seed: `ant${i}`, color: INK_FINE, opacity: 0.6 });
    });
    return finishLayer(s, mode, {
      tint: "#363a80",
      lit: (l) => lit.forEach(([fx, fy], i) => l.fill(rect(X(fx), Y(fy + 0.55), M(0.5), M(0.45)), i % 3 ? "#ffd27a" : "#fff0b3", 0.95)),
    });
  },
};

// ---------- baie vitrée ----------
const winSpec = { name: "windows", texW: 3360, texH: 1160, placement: { kind: "vertical" as const, x0: -4.2, x1: 4.2, y0: 0, y1: 2.9, z: -10 }, order: 3 };
const windows: LayerSpec = {
  ...winSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(winSpec.texW, winSpec.texH, 1.6);
    const { X, Y, M } = mapper(winSpec);
    // allège basse et bandeau haut, montants : la vitre elle-même est transparente
    s.shape(rect(X(-4.25), Y(0.5), M(8.5), M(0.5)), { seed: "low", fill: C.lowWall, w: LW });
    s.shape(rect(X(-4.25), Y(2.95), M(8.5), M(0.3)), { seed: "top", fill: C.lowWall, w: LW });
    MULL.forEach((x, i) => s.shape(s.hand(rect(X(x - 0.04), Y(2.66), M(0.08), M(2.17)), 0.4, `m${i}`), { seed: `m${i}`, fill: C.frame, w: 2.6 }));
    s.shape(s.hand(rect(X(-4.25), Y(0.56), M(8.5), M(0.06)), 0.4, "sillF"), { seed: "sillF", fill: C.frameLight, w: 2.4 });
    s.shape(s.hand(rect(X(-4.25), Y(2.68), M(8.5), M(0.05)), 0.4, "headF"), { seed: "headF", fill: C.frameLight, w: 2.4 });
    // reflets obliques sur les vitres
    MULL.slice(0, -1).forEach((x, i) => {
      if (i % 2) return;
      s.fill([[X(x + 0.15), Y(2.6)], [X(x + 0.35), Y(2.6)], [X(x + 0.12), Y(0.65)], [X(x - 0.08), Y(0.65)]], "#ffffff", 0.16);
      s.fill([[X(x + 0.45), Y(2.6)], [X(x + 0.52), Y(2.6)], [X(x + 0.29), Y(0.65)], [X(x + 0.22), Y(0.65)]], "#ffffff", 0.12);
    });
    // radiateurs sous les fenêtres
    [-3.6, -1.5, 0.6, 2.7].forEach((x, i) => {
      const rd = s.hand(rect(X(x), Y(0.42), M(0.8), M(0.28)), 0.4, `rad${i}`);
      s.shape(rd, { seed: `rad${i}`, fill: "#eceef2", w: 2.2 });
      for (let k = 1; k < 8; k++) s.stroke([[X(x + k * 0.1), Y(0.4)], [X(x + k * 0.1), Y(0.16)]], { w: 1.3, seed: `rl${i}${k}`, color: INK_FINE, opacity: 0.5 });
    });
    return finishLayer(s, mode, { tint: NIGHT, glows: [{ x: X(-0.6), y: Y(1.1), rx: M(1.4), ry: M(0.8), color: "#8fb0ff", opacity: 0.4 }, { x: X(1.6), y: Y(1.1), rx: M(1.2), ry: M(0.7), color: "#8fb0ff", opacity: 0.35 }] });
  },
};

// ---------- rangée de bureaux (collègues assis derrière) ----------
const deskSpec = { name: "desks", texW: 2700, texH: 650, placement: { kind: "vertical" as const, x0: -3.0, x1: 3.0, y0: 0, y1: 1.45, z: -8.6 }, order: 4 };
const desks: LayerSpec = {
  ...deskSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(deskSpec.texW, deskSpec.texH, 1.65);
    const { X, Y, M } = mapper(deskSpec);
    const r = new Rand("osDesk");
    const xs = [-2.85, -1.45, -0.05, 1.35];
    const screens: P[][] = [];
    xs.forEach((x0, i) => {
      const x1 = x0 + 1.35;
      // cloison en tissu entre les postes
      const div = s.hand(rect(X(x0 - 0.03), Y(1.12), M(0.06), M(0.4)), 0.3, `dv${i}`);
      s.shape(div, { seed: `dv${i}`, fill: C.dividerDark, w: 2.2 });
      // écran (vu de dos) sur pied
      const mx = (x0 + x1) / 2 + r.range(-0.15, 0.15);
      s.stroke([[X(mx), Y(0.76)], [X(mx), Y(0.88)]], { w: 5, seed: `ms${i}`, color: C.metal });
      const mon = s.hand(rect(X(mx - 0.27), Y(1.2), M(0.54), M(0.34)), 0.4, `mon${i}`);
      s.shape(mon, { seed: `mon${i}`, fill: C.monitor, w: LW });
      s.clipped(mon, () => s.fill(rect(X(mx - 0.1), Y(1.12), M(0.2), M(0.16)), "#3a3d4a"));
      screens.push(mon);
      // plateau + voile de fond
      s.shape(s.hand(rect(X(x0), Y(0.78), M(x1 - x0 - 0.02), M(0.05)), 0.4, `top${i}`), { seed: `top${i}`, fill: C.desk, w: LW });
      const modesty = s.hand(rect(X(x0 + 0.04), Y(0.73), M(x1 - x0 - 0.1), M(0.55)), 0.5, `mod${i}`);
      s.shape(modesty, { seed: `mod${i}`, fill: C.deskEdge, w: LW * 0.9 });
      s.clipped(modesty, () => shade(s, rect(X(x1 - 0.4), Y(0.8), M(0.5), M(0.6)), 0.35));
      s.stroke([[X(x0 + 0.06), Y(0.15)], [X(x1 - 0.08), Y(0.15)]], { w: 2, seed: `kick${i}`, color: INK_FINE, opacity: 0.5 });
      // objets sur le bureau : tasse, papiers, petite plante
      if (i % 2 === 0) s.shape(s.hand(rect(X(x0 + 0.2), Y(0.92), M(0.08), M(0.1)), 0.3, `mug${i}`), { seed: `mug${i}`, fill: r.pick(["#f4ecdb", "#e9b94f", "#cc4431"]), w: 1.8 });
      s.shape([[X(x1 - 0.42), Y(0.84)], [X(x1 - 0.14), Y(0.84)], [X(x1 - 0.12), Y(0.81)], [X(x1 - 0.44), Y(0.81)]], { seed: `pap${i}`, fill: "#fbfaf5", w: 1.6 });
      if (i === 1 || i === 3) {
        s.shape(s.hand([[X(x1 - 0.32), Y(0.94)], [X(x1 - 0.2), Y(0.94)], [X(x1 - 0.22), Y(0.83)], [X(x1 - 0.3), Y(0.83)]], 0.3, `pot${i}`), { seed: `pot${i}`, fill: "#c65b3f", w: 1.8 });
        [[-0.26, 1.02, 0.05, -0.3], [-0.3, 0.98, 0.04, -1], [-0.22, 0.99, 0.04, 0.6]].forEach(([dx, y, rr, rot], k) => s.shape(ellipsePts(X(x1 + dx), Y(y), M(rr * 0.5), M(rr), 10, rot), { seed: `lf${i}${k}`, fill: k % 2 ? C.green : C.greenDark, w: 1.6, smooth: true }));
      }
    });
    return finishLayer(s, mode, {
      tint: NIGHT,
      glows: screens.map((mon) => ({ x: (mon[0][0] + mon[2][0]) / 2, y: mon[0][1] + 10, rx: M(0.5), ry: M(0.35), color: "#8fb0ff", opacity: 0.55 })),
    });
  },
};

// ---------- coin café ----------
const coffeeSpec = { name: "coffee", texW: 760, texH: 760, placement: { kind: "vertical" as const, x0: -2.25, x1: -0.55, y0: 0, y1: 1.7, z: -7.6 }, order: 5 };
const coffee: LayerSpec = {
  ...coffeeSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(coffeeSpec.texW, coffeeSpec.texH, 1.6);
    const { X, Y, M } = mapper(coffeeSpec);
    // meuble bas, plan de travail
    const cab = s.hand(rect(X(-2.2), Y(0.86), M(1.2), M(0.86)), 0.5, "cab");
    s.shape(cab, { seed: "cab", fill: "#d9dce6", w: LW });
    s.stroke([[X(-1.6), Y(0.82)], [X(-1.6), Y(0.04)]], { w: 2, seed: "cabMid", opacity: 0.8 });
    [-1.7, -1.5].forEach((x, i) => s.stroke([[X(x), Y(0.55)], [X(x), Y(0.42)]], { w: 3, seed: `hd${i}`, color: C.metal }));
    s.clipped(cab, () => shade(s, rect(X(-1.35), Y(0.9), M(0.4), M(0.9)), 0.4));
    s.shape(s.hand(rect(X(-2.24), Y(0.9), M(1.28), M(0.05)), 0.4, "worktop"), { seed: "worktop", fill: C.wood, w: LW });
    // machine à café (sans marque) : corps, bec, tasse, voyant
    const mach: P[] = [[X(-2.0), Y(1.42)], [X(-1.62), Y(1.42)], [X(-1.6), Y(0.92)], [X(-2.02), Y(0.92)]];
    s.shape(s.hand(mach, 0.4, "mach"), { seed: "mach", fill: C.machine, w: LW });
    s.shape(s.hand(rect(X(-1.96), Y(1.18), M(0.3), M(0.16)), 0.3, "nook"), { seed: "nook", fill: C.dark, w: 2 });
    s.stroke([[X(-1.81), Y(1.18)], [X(-1.81), Y(1.12)]], { w: 4, seed: "spout", color: C.metal });
    s.shape(s.hand(rect(X(-1.86), Y(1.08), M(0.09), M(0.08)), 0.3, "cup"), { seed: "cup", fill: "#fbfaf5", w: 1.8 });
    s.clipped(mach, () => shade(s, rect(X(-1.72), Y(1.45), M(0.15), M(0.6)), 0.4));
    const led = ellipsePts(X(-1.68), Y(1.34), M(0.012), M(0.012), 8);
    s.fill(led, "#6be07a");
    // mugs et boîte à sucre
    [[-1.45, "#e9b94f"], [-1.33, "#7b8cc4"], [-1.21, "#f4ecdb"]].forEach(([x, col], i) => {
      s.shape(s.hand(rect(X(x as number), Y(1.04), M(0.08), M(0.1)), 0.3, `mg${i}`), { seed: `mg${i}`, fill: col as string, w: 1.8 });
      s.stroke([[X((x as number) + 0.08), Y(1.01)], [X((x as number) + 0.11), Y(0.99)], [X((x as number) + 0.08), Y(0.96)]], { w: 1.8, seed: `mgh${i}` });
    });
    // fontaine à eau
    const jug = s.hand([[X(-0.93), Y(1.62)], [X(-0.67), Y(1.62)], [X(-0.64), Y(1.32)], [X(-0.96), Y(1.32)]], 0.4, "jug");
    s.shape(jug, { seed: "jug", fill: "#a6d8f0", w: LW * 0.9 });
    s.fill(rect(X(-0.92), Y(1.5), M(0.24), M(0.17)), "#8cc7e6", 0.8);
    s.fill([[X(-0.9), Y(1.6)], [X(-0.86), Y(1.6)], [X(-0.88), Y(1.36)], [X(-0.92), Y(1.36)]], "#ffffff", 0.5);
    const base = s.hand(rect(X(-0.97), Y(1.32), M(0.34), M(1.32)), 0.5, "coolerB");
    s.shape(base, { seed: "coolerB", fill: "#eceef2", w: LW });
    s.clipped(base, () => shade(s, rect(X(-0.75), Y(1.35), M(0.2), M(1.4)), 0.35));
    [[-0.88, "#5b8ee0"], [-0.74, "#e05b5b"]].forEach(([x, col], i) => s.shape(s.hand(rect(X(x as number), Y(1.05), M(0.05), M(0.06)), 0.2, `tap${i}`), { seed: `tap${i}`, fill: col as string, w: 1.6 }));
    s.shape(s.hand(rect(X(-0.92), Y(0.88), M(0.24), M(0.03)), 0.2, "drip"), { seed: "drip", fill: C.metal, w: 1.6 });
    return finishLayer(s, mode, { tint: NIGHT, lit: (l) => l.fill(led, "#6be07a"), glows: [{ x: X(-1.68), y: Y(1.34), rx: M(0.12), ry: M(0.12), color: "#6be07a", opacity: 0.8 }] });
  },
};

// ---------- tableau blanc sur pied ----------
const boardSpec = { name: "board", texW: 520, texH: 900, placement: { kind: "vertical" as const, x0: 1.45, x1: 2.65, y0: 0, y1: 2.0, z: -7.8 }, order: 5 };
const board: LayerSpec = {
  ...boardSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(boardSpec.texW, boardSpec.texH, 1.5);
    const { X: X0, Y, M } = mapper(boardSpec);
    const X = (m: number) => X0(m + 0.5);
    [[1.15, 1.08], [1.95, 2.02]].forEach(([a, b], i) => s.stroke([[X(a), Y(0.9)], [X(b), Y(0.0)]], { w: 4, seed: `bl${i}`, color: C.metal }));
    s.stroke([[X(1.12), Y(0.25)], [X(1.98), Y(0.25)]], { w: 3, seed: "bar", color: C.metal });
    const b = s.hand(rect(X(1.02), Y(1.75), M(1.06), M(0.88)), 0.5, "wb");
    s.shape(b, { seed: "wb", fill: "#fbfbf7", w: LW });
    s.shape(s.hand(rect(X(1.0), Y(1.79), M(1.1), M(0.05)), 0.3, "wbT"), { seed: "wbT", fill: C.frameLight, w: 2.2 });
    s.shape(s.hand(rect(X(1.0), Y(0.9), M(1.1), M(0.04)), 0.3, "wbB"), { seed: "wbB", fill: C.frameLight, w: 2.2 });
    // graphique à barres qui monte + flèche, schémas (aucun texte)
    [[1.12, 0.12, "#3a55bf"], [1.24, 0.2, "#3a55bf"], [1.36, 0.3, "#3a55bf"], [1.48, 0.42, "#cc4431"]].forEach(([x, h, col], i) => s.shape(s.hand(rect(X(x as number), Y(1.0 + (h as number)), M(0.08), M(h as number)), 0.3, `bar${i}`), { seed: `bar${i}`, fill: col as string, w: 1.8 }));
    s.stroke([[X(1.1), Y(1.12)], [X(1.3), Y(1.3)], [X(1.42), Y(1.25)], [X(1.6), Y(1.52)]], { w: 3, seed: "arrow", color: "#4d9a5b", smooth: false });
    s.stroke([[X(1.53), Y(1.53)], [X(1.6), Y(1.52)], [X(1.6), Y(1.45)]], { w: 3, seed: "arrowH", color: "#4d9a5b", smooth: false });
    s.outline(ellipsePts(X(1.82), Y(1.5), M(0.12), M(0.12), 16), { seed: "circ", w: 2.4, color: "#cc4431", smooth: true });
    for (let k = 0; k < 4; k++) s.stroke([[X(1.7), Y(1.24 - k * 0.07)], [X(1.98 - (k % 2) * 0.06), Y(1.24 - k * 0.07)]], { w: 1.8, seed: `sc${k}`, color: INK_FINE, opacity: 0.6 });
    s.shape(s.hand(rect(X(1.3), Y(0.93), M(0.1), M(0.02)), 0.2, "marker"), { seed: "marker", fill: "#3a55bf", w: 1.4 });
    return finishLayer(s, mode, { tint: NIGHT });
  },
};

// ---------- sol (moquette en dalles) ----------
const floorSpec = { name: "floor", texW: 2600, texH: 2800, placement: { kind: "ground" as const, x0: -4.2, x1: 4.2, z0: -10, z1: -1.4 }, order: 2 };
const floor: LayerSpec = {
  ...floorSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(floorSpec.texW, floorSpec.texH, 1.2);
    const { X, Y, M } = mapper(floorSpec);
    const r = new Rand("osFloor");
    s.fill(rect(0, 0, floorSpec.texW, floorSpec.texH), C.carpet);
    for (let x = -4.2; x <= 4.2; x += 0.5) s.stroke([[X(x), Y(-10)], [X(x), Y(-1.4)]], { w: 1.8, seed: `cx${x}`, color: C.carpetLine, opacity: 0.6, taper: [0.02, 0.02] });
    for (let z = -10; z <= -1.4; z += 0.5) s.stroke([[X(-4.2), Y(z)], [X(4.2), Y(z)]], { w: 1.6, seed: `cz${z}`, color: C.carpetLine, opacity: 0.5, taper: [0.02, 0.02] });
    // dalles alternées (sens du poil)
    for (let x = -4.2; x < 4.2; x += 0.5) for (let z = -10; z < -1.4; z += 0.5) if (r.chance(0.5)) s.fill(rect(X(x), Y(z), M(0.5), Y(z + 0.5) - Y(z)), "#98a0c0", 0.5);
    s.dots({ x: 0, y: 0, w: floorSpec.texW, h: floorSpec.texH }, { n: 1400, r: 2, color: "#6d759b", opacity: 0.4, seed: "fluff", stretchY: 2 });
    // ombres sous les meubles et reflets de la baie vitrée
    shade(s, [[X(-3.0), Y(-8.62)], [X(3.0), Y(-8.62)], [X(3.05), Y(-8.35)], [X(-2.95), Y(-8.35)]], 0.4);
    shade(s, [[X(-2.2), Y(-7.62)], [X(-0.6), Y(-7.62)], [X(-0.55), Y(-7.4)], [X(-2.15), Y(-7.4)]], 0.4);
    if (mode === "day") MULL.slice(0, -1).forEach((x, i) => s.fill([[X(x + 0.1), Y(-9.95)], [X(x + 0.95), Y(-9.95)], [X(x * 1.15 + 1.1), Y(-8.7)], [X(x * 1.15 + 0.15), Y(-8.7)]], "#ffffff", 0.12 + (i % 2) * 0.04));
    return finishLayer(s, mode, { tint: NIGHT, glows: [{ x: X(0), y: Y(-8.2), rx: M(2.5), ry: M(1.0), color: "#8fb0ff", opacity: 0.35 }, { x: X(0.4), y: Y(-5.6), rx: M(1.4), ry: M(1.2), color: "#fff3c8", opacity: 0.35 }] });
  },
};

// ---------- faux plafond et néons ----------
const ceilSpec = { name: "ceiling", texW: 1600, texH: 1600, placement: { kind: "ground" as const, x0: -4.2, x1: 4.2, z0: -10, z1: -1.4, y: 2.9 }, order: 1 };
const ceiling: LayerSpec = {
  ...ceilSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(ceilSpec.texW, ceilSpec.texH, 1.0);
    const { X, Y, M } = mapper(ceilSpec);
    s.fill(rect(0, 0, ceilSpec.texW, ceilSpec.texH), C.ceiling);
    for (let x = -4.2; x <= 4.2; x += 0.6) s.stroke([[X(x), Y(-10)], [X(x), Y(-1.4)]], { w: 1.8, seed: `tx${x.toFixed(1)}`, color: C.tile, opacity: 1 });
    for (let z = -10; z <= -1.4; z += 0.6) s.stroke([[X(-4.2), Y(z)], [X(4.2), Y(z)]], { w: 1.8, seed: `tz${z.toFixed(1)}`, color: C.tile, opacity: 1 });
    const panels: P[][] = [];
    [[-1.8, -8.2], [0.6, -8.2], [-1.8, -5.8], [0.6, -5.8], [-1.8, -3.4], [0.6, -3.4]].forEach(([x, z], i) => {
      const p = rect(X(x), Y(z), M(1.2), Y(z + 0.6) - Y(z));
      panels.push(p);
      s.shape(p, { seed: `pn${i}`, fill: C.panel, w: 2.4 });
      for (let k = 1; k < 4; k++) s.stroke([[X(x + k * 0.3), Y(z + 0.04)], [X(x + k * 0.3), Y(z + 0.56)]], { w: 1.4, seed: `pnl${i}${k}`, color: "#d6d9df" });
    });
    return finishLayer(s, mode, {
      tint: "#45488c",
      // la nuit, un seul néon reste allumé
      lit: (l) => l.shape(panels[3], { seed: "pnOn", fill: "#fff8dc", w: 2.4 }),
      glows: [{ x: X(1.2), y: Y(-5.5), rx: M(1.6), ry: M(1.4), color: "#fff3c8", opacity: 0.5 }],
    });
  },
};

// ---------- premier plan : plante flou à gauche ----------
const fgSpec = { name: "foreground", texW: 600, texH: 1100, placement: { kind: "vertical" as const, x0: -1.3, x1: -0.55, y0: 0, y1: 1.4, z: -3.4 }, order: 9 };
const foreground: LayerSpec = {
  ...fgSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(fgSpec.texW, fgSpec.texH, 0.9);
    const { X, Y, M } = mapper(fgSpec);
    s.blurred(1.8, () => {
      const pot: P[] = [[X(-1.25), Y(0.42)], [X(-0.85), Y(0.42)], [X(-0.9), Y(0)], [X(-1.2), Y(0)]];
      [[-1.12, 1.3, -0.15], [-1.0, 1.2, 0.1], [-0.92, 1.05, 0.3], [-1.18, 1.05, -0.35], [-1.05, 0.95, 0]].forEach(([x, top, lean], i) => {
        const leaf: P[] = [[X(x - 0.04), Y(0.4)], [X(x + 0.04), Y(0.4)], [X(x + lean * 0.4 + 0.025), Y(top)], [X(x + lean * 0.4), Y(top + 0.08)], [X(x + lean * 0.4 - 0.03), Y(top)]];
        s.shape(leaf, { seed: `snake${i}`, fill: i % 2 ? C.green : C.greenDark, w: 4, smooth: true });
        s.stroke([[X(x), Y(0.5)], [X(x + lean * 0.3), Y(top - 0.1)]], { w: 2.4, seed: `snl${i}`, color: "#d9e6a0", opacity: 0.7 });
      });
      s.shape(pot, { seed: "fgpot", fill: "#eceef2", w: 5 });
      s.clipped(pot, () => shade(s, rect(X(-1.0), Y(0.5), M(0.3), M(0.6)), 0.4));
    });
    return finishLayer(s, mode, { tint: "#3c3a72" });
  },
};

export const OPENSPACE: LayerSpec[] = [city, ceiling, floor, windows, desks, coffee, board, foreground];
