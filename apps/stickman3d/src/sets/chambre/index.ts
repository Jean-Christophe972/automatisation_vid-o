// Décor 2 : chambre. Lit vu de côté contre le mur (on peut s'y coucher, sous la couette), table de nuit
// avec réveil et téléphone posé, bureau sous la fenêtre à stores, lumière du matin en rayures.
// Plans : ville au lever du soleil, plafond, sol, mur, lit + table de nuit, bureau, chaise, couette, premier plan.
import { ellipsePts, INK_FINE, P, rect, Svg } from "../../engine/ink/ink";
import { Rand } from "../../engine/ink/rng";
import { finishLayer } from "../../engine/scenes/night";
import { LayerSpec, mapper, Mode } from "../../engine/scenes/types";

const C = {
  wall: "#bccae5",
  wallDark: "#a9b8d8",
  skirting: "#f1ece2",
  wood: "#c98d55",
  woodDark: "#93603a",
  woodLight: "#ddae78",
  sheet: "#f4efe4",
  duvet: "#e8b04f",
  duvetDark: "#c98f32",
  duvetPattern: "#f3d48c",
  pillow: "#f7f2e8",
  floor: "#d2a06a",
  floorLine: "#9b6a3e",
  rug: "#7b8cc4",
  rugLight: "#a7b3e0",
  ceiling: "#f1ede6",
  frame: "#f6f3ec",
  metal: "#3b3a44",
  dark: "#25242c",
  red: "#cc4431",
  green: "#6b9a4b",
  greenDark: "#4d7a3c",
  morning: "#ffd9a0",
  shade: "#7a72bf",
};
const LW = 3.6;
const shade = (s: Svg, pts: P[], op = 0.45) => s.fill(pts, C.shade, op, ` style="mix-blend-mode:multiply"`);
const NIGHT = "#55559a";
const WIN = { x0: 0.95, x1: 2.05, y0: 1.0, y1: 2.2 };

// ---------- dehors : lever du soleil ----------
const outSpec = { name: "outside", texW: 2080, texH: 1440, placement: { kind: "vertical" as const, x0: -10, x1: 16, y0: -5, y1: 13, z: -24 }, order: 0 };
const outside: LayerSpec = {
  ...outSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(outSpec.texW, outSpec.texH, 0.85);
    const { X, Y, M } = mapper(outSpec);
    const r = new Rand("chOut");
    // ciel du matin en bandes (pêche en bas, bleu pâle en haut)
    [["#bcd6ea", 13, 7], ["#d7dbe6", 7, 4.2], ["#f6d6bd", 4.2, 2.2], ["#ffc99c", 2.2, -5]].forEach(([col, a, b]) => s.fill(rect(0, Y(a as number), outSpec.texW, Y(b as number) - Y(a as number)), col as string));
    s.shape(ellipsePts(X(5.5), Y(2.6), M(1.6), M(1.6), 24), { seed: "sun", fill: "#fff0c4", w: 2.2, smooth: true });
    // toits et cheminées en silhouettes lavande (on est en hauteur)
    const roofs: P[] = [[X(-10), Y(-5)]];
    let x = -10;
    while (x < 16) {
      const w = r.range(1.6, 3.2);
      const h = r.range(-0.5, 2.0);
      roofs.push([X(x), Y(h)], [X(x + w * 0.5), Y(h + r.range(0.4, 1.2))], [X(x + w), Y(h)]);
      if (r.chance(0.6)) roofs.push([X(x + w * 0.7), Y(h + 0.2)], [X(x + w * 0.7), Y(h + 1.4)], [X(x + w * 0.82), Y(h + 1.4)], [X(x + w * 0.82), Y(h + 0.1)]);
      x += w;
    }
    roofs.push([X(16), Y(-5)]);
    s.shape(roofs, { seed: "roofs", fill: "#a99fcf", w: 2.4, lineOpacity: 0.7 });
    s.shape([[X(-10), Y(-5)], [X(-10), Y(-1.8)], [X(-4), Y(-1.2)], [X(3), Y(-2)], [X(9), Y(-1.1)], [X(16), Y(-1.6)], [X(16), Y(-5)]], { seed: "roofs2", fill: "#8f86bd", w: 2.4, lineOpacity: 0.7 });
    const lit: P[] = [];
    for (let i = 0; i < 26; i++) lit.push([r.range(-9, 15), r.range(-4.5, -1.6)]);
    return finishLayer(s, mode, {
      tint: "#3a3c82",
      lit: (l) => {
        lit.forEach(([lx, ly], i) => l.fill(rect(X(lx), Y(ly + 0.5), M(0.35), M(0.5)), i % 3 ? "#ffd27a" : "#ffe9a8"));
        l.shape(ellipsePts(X(2.5), Y(9.5), M(0.9), M(0.9), 20), { seed: "moon", fill: "#fff3cf", w: 2.2, smooth: true });
        l.dots({ x: 0, y: 0, w: outSpec.texW, h: Y(4) }, { n: 70, r: 2.2, color: "#fff7dd", opacity: 0.9, seed: "stars" });
      },
    });
  },
};

// ---------- mur ----------
const wallSpec = { name: "wall", texW: 3240, texH: 1238, placement: { kind: "vertical" as const, x0: -3.6, x1: 3.6, y0: 0, y1: 2.75, z: -8.4 }, order: 3 };
const wall: LayerSpec = {
  ...wallSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(wallSpec.texW, wallSpec.texH, 1.7);
    const { X, Y, M } = mapper(wallSpec);
    [rect(X(-3.6), Y(2.75), X(WIN.x0) - X(-3.6) + 2, M(2.75)), rect(X(WIN.x1) - 2, Y(2.75), X(3.6) - X(WIN.x1) + 2, M(2.75)), rect(X(WIN.x0), Y(2.75), M(WIN.x1 - WIN.x0), Y(WIN.y1) - Y(2.75) + 2), rect(X(WIN.x0), Y(WIN.y0) - 2, M(WIN.x1 - WIN.x0), Y(0) - Y(WIN.y0) + 2)].forEach((p) => s.fill(p, C.wall));
    const notWin = (pt: P) => !(pt[0] > X(WIN.x0) && pt[0] < X(WIN.x1) && pt[1] > Y(WIN.y1) && pt[1] < Y(WIN.y0));
    s.dots({ x: 0, y: 0, w: wallSpec.texW, h: Y(0.14) }, { n: 520, r: 2.4, color: "#a3b2d6", opacity: 0.7, seed: "wallDots", inside: notWin });
    s.ticks({ x: 0, y: 0, w: wallSpec.texW, h: wallSpec.texH }, { n: 500, len: 9, angle: 90, spread: 30, w: 1.4, opacity: 0.22, seed: "wallT", inside: notWin });
    s.shape(s.hand(rect(X(-3.62), Y(0.13), M(7.24), M(0.13)), 0.6, "skirt"), { seed: "skirt", fill: C.skirting, w: LW * 0.8 });
    s.shape(s.hand(rect(X(-3.62), Y(2.75), M(7.24), M(0.1)), 0.6, "crown"), { seed: "crown", fill: C.skirting, w: LW * 0.8 });
    // fenêtre et store vénitien à moitié descendu (les lamelles laissent voir dehors)
    const fr = 0.06;
    const frame = (x: number, y: number, w: number, h: number, k: string) => s.shape(s.hand(rect(X(x), Y(y + h), M(w), M(h)), 0.5, k), { seed: k, fill: C.frame, w: LW * 0.85 });
    frame(WIN.x0 - fr, WIN.y0 - fr, WIN.x1 - WIN.x0 + 2 * fr, fr, "frB");
    frame(WIN.x0 - fr, WIN.y1, WIN.x1 - WIN.x0 + 2 * fr, fr, "frT");
    frame(WIN.x0 - fr, WIN.y0, fr, WIN.y1 - WIN.y0, "frL");
    frame(WIN.x1, WIN.y0, fr, WIN.y1 - WIN.y0, "frR");
    frame((WIN.x0 + WIN.x1) / 2 - 0.025, WIN.y0, 0.05, WIN.y1 - WIN.y0, "frM");
    s.shape(s.hand(rect(X(WIN.x0 - 0.12), Y(WIN.y0 - 0.06), M(WIN.x1 - WIN.x0 + 0.24), M(0.06)), 0.5, "sill"), { seed: "sill", fill: C.frame, w: LW * 0.85 });
    s.shape(s.hand(rect(X(WIN.x0 - 0.04), Y(WIN.y1 + 0.12), M(WIN.x1 - WIN.x0 + 0.08), M(0.12)), 0.4, "blindBox"), { seed: "blindBox", fill: "#e9e6df", w: LW * 0.8 });
    for (let y = WIN.y1 - 0.02; y > 1.55; y -= 0.065) {
      const sl = s.hand([[X(WIN.x0 + 0.01), Y(y)], [X(WIN.x1 - 0.01), Y(y)], [X(WIN.x1 - 0.01), Y(y - 0.035)], [X(WIN.x0 + 0.01), Y(y - 0.035)]], 0.3, `sl${y.toFixed(2)}`);
      s.shape(sl, { seed: `sl${y.toFixed(2)}`, fill: "#efece5", w: 1.8 });
    }
    s.stroke([[X(WIN.x1 - 0.12), Y(WIN.y1 + 0.02)], [X(WIN.x1 - 0.12), Y(1.3)]], { w: 1.6, seed: "cord", color: "#8a8478" });
    // affiche au-dessus du lit (fusée et planète, sans texte)
    const pos = s.hand(rect(X(-1.75), Y(2.0), M(0.62), M(0.78)), 0.5, "poster");
    s.shape(pos, { seed: "poster", fill: "#2f3a6e", w: LW * 0.8 });
    s.clipped(pos, () => {
      s.dots({ x: X(-1.75), y: Y(2.0), w: M(0.62), h: M(0.78) }, { n: 30, r: 2.4, color: "#fff7dd", opacity: 0.9, seed: "pstars" });
      s.shape(ellipsePts(X(-1.27), Y(1.84), M(0.11), M(0.11), 16), { seed: "planet", fill: "#e9b94f", w: 2.2, smooth: true });
      s.stroke([[X(-1.42), Y(1.8)], [X(-1.12), Y(1.88)]], { w: 3, seed: "ring", color: "#cc4431" });
      s.shape([[X(-1.6), Y(1.32)], [X(-1.52), Y(1.32)], [X(-1.4), Y(1.62)], [X(-1.47), Y(1.75)], [X(-1.56), Y(1.6)]], { seed: "rocket", fill: "#f3ede2", w: 2.2 });
    });
    // tableau de liège avec notes et punaises, à côté de la fenêtre
    const cork = s.hand(rect(X(0.15), Y(1.75), M(0.6), M(0.45)), 0.5, "cork");
    s.shape(cork, { seed: "cork", fill: "#c99a64", w: LW * 0.8 });
    s.dots({ x: X(0.15), y: Y(1.75), w: M(0.6), h: M(0.45) }, { n: 60, r: 1.6, color: "#9b6a3e", opacity: 0.6, seed: "corkD" });
    [[0.2, 1.68, 0.16, 0.14, "#f6e27a", -0.08], [0.42, 1.7, 0.14, 0.16, "#ffffff", 0.06], [0.58, 1.55, 0.13, 0.12, "#f3a6a0", -0.04], [0.26, 1.48, 0.15, 0.13, "#a6d8f0", 0.05]].forEach(([x, y, w, h, col, a], i) => {
      const n = x as number;
      const pts: P[] = [[X(n), Y(y as number)], [X(n + (w as number)), Y((y as number) + (a as number) * 0.3)], [X(n + (w as number)), Y((y as number) - (h as number))], [X(n), Y((y as number) - (h as number) + (a as number) * 0.3)]];
      s.shape(pts, { seed: `note${i}`, fill: col as string, w: 1.8 });
      for (let k = 0; k < 3; k++) s.stroke([[X(n + 0.02), Y((y as number) - 0.04 - k * 0.03)], [X(n + (w as number) - 0.03), Y((y as number) - 0.04 - k * 0.03)]], { w: 1.2, seed: `nl${i}${k}`, color: INK_FINE, opacity: 0.5 });
      s.fill(ellipsePts(X(n + (w as number) / 2), Y((y as number) - 0.015), M(0.012), M(0.012), 8), C.red);
    });
    // interrupteur et prise
    s.shape(s.hand(rect(X(0.95), Y(0.36), M(0.08), M(0.08)), 0.3, "plug"), { seed: "plug", fill: C.frame, w: 1.8 });
    // lumière du matin à travers les lamelles : rayures obliques sur le mur
    const stripes: P[][] = [];
    for (let i = 0; i < 6; i++) {
      const y0 = 1.95 - i * 0.12;
      stripes.push([[X(-0.15), Y(y0 - 0.55)], [X(0.9), Y(y0)], [X(0.9), Y(y0 - 0.06)], [X(-0.15), Y(y0 - 0.61)]]);
    }
    if (mode === "day") stripes.forEach((st) => s.fill(st, C.morning, 0.42));
    return finishLayer(s, mode, {
      tint: NIGHT,
      glows: [{ x: X(0.55), y: Y(0.75), rx: M(0.6), ry: M(0.45), color: "#8fb0ff", opacity: 0.45 }],
      lit: (l) => stripes.forEach((st) => l.fill(st, "#a9bcff", 0.18)),
    });
  },
};

// ---------- lit et table de nuit ----------
const bedSpec = { name: "bed", texW: 1510, texH: 590, placement: { kind: "vertical" as const, x0: -2.4, x1: 0.95, y0: 0, y1: 1.3, z: -7.9 }, order: 4 };
const bed: LayerSpec = {
  ...bedSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(bedSpec.texW, bedSpec.texH, 1.6);
    const { X, Y, M } = mapper(bedSpec);
    // tête de lit arrondie, pied de lit
    const head: P[] = [[X(-2.3), Y(0)], [X(-2.3), Y(0.92)], [X(-2.22), Y(1.06)], [X(-2.12), Y(0.92)], [X(-2.12), Y(0)]];
    s.shape(head, { seed: "head", fill: C.wood, w: LW, smooth: false });
    s.shape(s.hand(rect(X(0.08), Y(0.68), M(0.13), M(0.68)), 0.5, "foot"), { seed: "foot", fill: C.wood, w: LW });
    // cadre, matelas, drap
    s.shape(s.hand(rect(X(-2.15), Y(0.36), M(2.25), M(0.24)), 0.6, "frame"), { seed: "frame", fill: C.woodLight, w: LW });
    shade(s, rect(X(-2.15), Y(0.2), M(2.25), M(0.08)), 0.35);
    s.shape(s.hand(rect(X(-2.12), Y(0.53), M(2.2), M(0.18)), 0.6, "mat"), { seed: "mat", fill: C.sheet, w: LW * 0.9 });
    // oreiller
    const pil = ellipsePts(X(-1.88), Y(0.64), M(0.26), M(0.11), 16);
    s.shape(pil, { seed: "pil", fill: C.pillow, w: LW * 0.9, smooth: true });
    s.clipped(pil, () => shade(s, rect(X(-1.9), Y(0.58), M(0.3), M(0.1)), 0.3));
    // table de nuit, réveil, téléphone posé, verre d'eau
    const ns = s.hand(rect(X(0.35), Y(0.56), M(0.52), M(0.56)), 0.6, "ns");
    s.shape(ns, { seed: "ns", fill: C.wood, w: LW });
    s.shape(s.hand(rect(X(0.4), Y(0.48), M(0.42), M(0.18)), 0.4, "drawer"), { seed: "drawer", fill: C.woodLight, w: 2.4 });
    s.fill(ellipsePts(X(0.61), Y(0.39), M(0.02), M(0.02), 8), C.metal);
    s.clipped(ns, () => shade(s, rect(X(0.7), Y(0.6), M(0.2), M(0.6)), 0.4));
    const clock = ellipsePts(X(0.5), Y(0.66), M(0.07), M(0.07), 18);
    [-1, 1].forEach((sd) => s.shape(ellipsePts(X(0.5 + sd * 0.055), Y(0.735), M(0.03), M(0.022), 10), { seed: `bell${sd}`, fill: C.red, w: 1.8, smooth: true }));
    s.shape(clock, { seed: "clock", fill: C.red, w: 2.6, smooth: true });
    s.shape(ellipsePts(X(0.5), Y(0.66), M(0.052), M(0.052), 16), { seed: "clockF", fill: "#fbf6ea", w: 1.6, smooth: true });
    s.stroke([[X(0.5), Y(0.66)], [X(0.5), Y(0.7)]], { w: 1.8, seed: "hand1" });
    s.stroke([[X(0.5), Y(0.66)], [X(0.528), Y(0.66)]], { w: 1.8, seed: "hand2" });
    [-1, 1].forEach((sd) => s.stroke([[X(0.5 + sd * 0.04), Y(0.6)], [X(0.5 + sd * 0.055), Y(0.57)]], { w: 2, seed: `cf${sd}` }));
    const phone: P[] = [[X(0.63), Y(0.585)], [X(0.8), Y(0.585)], [X(0.82), Y(0.565)], [X(0.61), Y(0.565)]];
    s.shape(phone, { seed: "phone", fill: C.dark, w: 2 });
    s.shape(s.hand(rect(X(0.76), Y(0.7), M(0.06), M(0.13)), 0.3, "glass"), { seed: "glass", fill: "#d9eef7", w: 1.8 });
    s.fill(rect(X(0.765), Y(0.63), M(0.05), M(0.055)), "#a6d8f0", 0.8);
    // chaussons au pied du lit (côté mur)
    [0, 1].forEach((k) => s.shape(ellipsePts(X(-0.25 + k * 0.17), Y(0.03), M(0.07), M(0.03), 12), { seed: `slip${k}`, fill: "#cc4431", w: 2, smooth: true }));
    return finishLayer(s, mode, {
      tint: NIGHT,
      glows: [{ x: X(0.72), y: Y(0.62), rx: M(0.5), ry: M(0.35), color: "#8fb0ff", opacity: 0.6 }],
      lit: (l) => {
        // la nuit, l'écran du téléphone posé est allumé
        l.fill(phone, "#a9c6ff");
        l.outline(phone, { seed: "phoneO", w: 2 });
      },
    });
  },
};

// ---------- bureau ----------
const deskSpec = { name: "desk", texW: 800, texH: 560, placement: { kind: "vertical" as const, x0: 0.95, x1: 2.55, y0: 0, y1: 1.12, z: -8.15 }, order: 4 };
const desk: LayerSpec = {
  ...deskSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(deskSpec.texW, deskSpec.texH, 1.6);
    const { X, Y, M } = mapper(deskSpec);
    [1.1, 2.35].forEach((x, i) => s.shape(s.hand(rect(X(x), Y(0.72), M(0.06), M(0.72)), 0.4, `dl${i}`), { seed: `dl${i}`, fill: C.woodDark, w: 2.6 }));
    s.shape(s.hand(rect(X(1.05), Y(0.76), M(1.4), M(0.05)), 0.5, "dtop"), { seed: "dtop", fill: C.wood, w: LW });
    s.shape(s.hand(rect(X(1.85), Y(0.71), M(0.52), M(0.36)), 0.5, "drawers"), { seed: "drawers", fill: C.woodLight, w: 2.6 });
    s.stroke([[X(1.86), Y(0.53)], [X(2.36), Y(0.53)]], { w: 2, seed: "drl", opacity: 0.8 });
    // ordinateur portable ouvert (écran vers nous, aucun logo)
    const scr = s.hand([[X(1.25), Y(1.07)], [X(1.68), Y(1.07)], [X(1.66), Y(0.8)], [X(1.27), Y(0.8)]], 0.4, "lap");
    s.shape(scr, { seed: "lap", fill: C.dark, w: 2.6 });
    const screen = rect(X(1.29), Y(1.04), M(0.35), M(0.21));
    s.fill(screen, "#6f86d6");
    s.fill([[X(1.29), Y(0.83)], [X(1.64), Y(0.83)], [X(1.64), Y(0.9)], [X(1.45), Y(0.96)], [X(1.29), Y(0.9)]], "#8fc47a");
    s.shape(s.hand(rect(X(1.22), Y(0.81), M(0.49), M(0.025)), 0.3, "lapBase"), { seed: "lapBase", fill: "#9aa0b6", w: 2 });
    // pot à crayons, pile de livres, plante
    s.shape(s.hand(rect(X(1.78), Y(0.92), M(0.09), M(0.11)), 0.3, "cup"), { seed: "cup", fill: "#e9b94f", w: 2 });
    [[1.79, 1.0, "#cc4431"], [1.82, 1.02, "#3a55bf"], [1.85, 0.99, "#6b9a4b"]].forEach(([x, y, col], i) => s.stroke([[X(x as number), Y(0.92)], [X((x as number) + 0.01), Y(y as number)]], { w: 3, seed: `pen${i}`, color: col as string }));
    [["#7b8cc4", 0.05], ["#cc4431", 0.04], ["#f4ecdb", 0.045]].forEach(([col, h], i) => s.shape(s.hand(rect(X(2.0 - i * 0.01), Y(0.81 + (i + 1) * 0.045), M(0.3), M(h as number)), 0.3, `bk${i}`), { seed: `bk${i}`, fill: col as string, w: 1.8 }));
    s.shape(s.hand([[X(2.3), Y(0.92)], [X(2.42), Y(0.92)], [X(2.4), Y(0.81)], [X(2.32), Y(0.81)]], 0.3, "pot"), { seed: "pot", fill: "#c65b3f", w: 2 });
    [[2.36, 1.02, 0.07, -0.3], [2.31, 0.98, 0.06, -1.1], [2.42, 0.99, 0.06, 0.6]].forEach(([x, y, rr, rot], i) => s.shape(ellipsePts(X(x), Y(y), M(rr * 0.5), M(rr), 12, rot), { seed: `lf${i}`, fill: i % 2 ? C.green : C.greenDark, w: 1.8, smooth: true }));
    return finishLayer(s, mode, {
      tint: NIGHT,
      lit: (l) => {
        l.fill(screen, "#2b3566");
      },
    });
  },
};

// ---------- chaise de bureau (vue de dos) ----------
const chairSpec = { name: "chair", texW: 380, texH: 540, placement: { kind: "vertical" as const, x0: 1.35, x1: 2.05, y0: 0, y1: 1.0, z: -7.45 }, order: 5 };
const chair: LayerSpec = {
  ...chairSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(chairSpec.texW, chairSpec.texH, 1.5);
    const { X, Y, M } = mapper(chairSpec);
    [-1, 0, 1].forEach((k) => s.stroke([[X(1.7), Y(0.12)], [X(1.7 + k * 0.22), Y(0.04)]], { w: 4, seed: `cl${k}`, color: C.metal }));
    [-1, 0, 1].forEach((k) => s.shape(ellipsePts(X(1.7 + k * 0.22), Y(0.03), M(0.03), M(0.03), 8), { seed: `wh${k}`, fill: C.dark, w: 1.6 }));
    s.stroke([[X(1.7), Y(0.12)], [X(1.7), Y(0.45)]], { w: 5, seed: "cpole", color: C.metal });
    s.shape(s.hand(rect(X(1.48), Y(0.5), M(0.44), M(0.07)), 0.4, "seat"), { seed: "seat", fill: "#3a55bf", w: 2.8 });
    const back = ellipsePts(X(1.7), Y(0.76), M(0.2), M(0.2), 18);
    s.shape(back, { seed: "back", fill: "#3a55bf", w: LW, smooth: true });
    s.clipped(back, () => shade(s, rect(X(1.72), Y(1.0), M(0.3), M(0.5)), 0.45));
    // sweat jeté sur le dossier
    s.shape([[X(1.52), Y(0.92)], [X(1.82), Y(0.95)], [X(1.86), Y(0.72)], [X(1.78), Y(0.55)], [X(1.72), Y(0.74)], [X(1.6), Y(0.62)], [X(1.5), Y(0.8)]], { seed: "hoodie", fill: "#cc4431", w: 2.8, smooth: true });
    return finishLayer(s, mode, { tint: NIGHT });
  },
};

// ---------- couette (devant le personnage couché) ----------
const duvetSpec = { name: "duvet", texW: 1040, texH: 420, placement: { kind: "vertical" as const, x0: -1.75, x1: 0.35, y0: 0.2, y1: 1.05, z: -7.5 }, order: 6 };
const duvet: LayerSpec = {
  ...duvetSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(duvetSpec.texW, duvetSpec.texH, 1.5);
    const { X, Y } = mapper(duvetSpec);
    // couette en bosse (corps dessous ou couette froissée), qui retombe sur le côté du lit
    const top: P[] = [[X(-1.6), Y(0.7)], [X(-1.42), Y(0.86)], [X(-1.0), Y(0.92)], [X(-0.55), Y(0.86)], [X(-0.2), Y(0.82)], [X(0.08), Y(0.72)], [X(0.14), Y(0.5)], [X(0.12), Y(0.3)], [X(-1.62), Y(0.3)], [X(-1.66), Y(0.48)]];
    s.shape(top, { seed: "duv", fill: C.duvet, w: LW, smooth: true, cut: 1 });
    s.clipped(top, () => {
      for (let i = 0; i < 7; i++) s.fill(ellipsePts(X(-1.45 + i * 0.24), Y(0.52 + (i % 2) * 0.1), 14, 14, 10), C.duvetPattern, 0.9);
      shade(s, [[X(-1.7), Y(0.42)], [X(0.2), Y(0.44)], [X(0.2), Y(0.25)], [X(-1.7), Y(0.25)]], 0.4);
      shade(s, [[X(-0.1), Y(0.85)], [X(0.25), Y(0.85)], [X(0.25), Y(0.25)], [X(0.0), Y(0.25)]], 0.35);
    });
    // revers du drap et plis
    s.shape([[X(-1.62), Y(0.72)], [X(-1.42), Y(0.87)], [X(-1.38), Y(0.8)], [X(-1.56), Y(0.66)]], { seed: "rev", fill: C.sheet, w: 2.4 });
    [[-1.2, 0.74, -1.05, 0.5], [-0.6, 0.72, -0.5, 0.45], [-0.1, 0.68, -0.05, 0.4]].forEach(([a, b, c2, d], i) => s.stroke([[X(a), Y(b)], [X(c2), Y(d)]], { w: 2, seed: `fold${i}`, color: C.duvetDark, opacity: 0.9 }));
    return finishLayer(s, mode, { tint: NIGHT });
  },
};

// ---------- sol ----------
const floorSpec = { name: "floor", texW: 2800, texH: 2800, placement: { kind: "ground" as const, x0: -3.6, x1: 3.6, z0: -8.4, z1: -1.4 }, order: 2 };
const floor: LayerSpec = {
  ...floorSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(floorSpec.texW, floorSpec.texH, 1.3);
    const { X, Y, M } = mapper(floorSpec);
    const r = new Rand("chFloor");
    s.fill(rect(0, 0, floorSpec.texW, floorSpec.texH), C.floor);
    for (let x = -3.6; x < 3.6; x += 0.2) {
      s.stroke([[X(x), Y(-8.4)], [X(x), Y(-1.4)]], { w: 2.2, seed: `pl${x.toFixed(2)}`, color: C.floorLine, opacity: 0.5, taper: [0.02, 0.02] });
      for (let z = -8.4 + r.range(0, 1.2); z < -1.4; z += r.range(0.9, 1.4)) s.stroke([[X(x), Y(z)], [X(x + 0.2), Y(z)]], { w: 1.8, seed: `pj${x.toFixed(2)}${z.toFixed(2)}`, color: C.floorLine, opacity: 0.4 });
    }
    s.ticks({ x: 0, y: 0, w: floorSpec.texW, h: floorSpec.texH }, { n: 800, len: 20, angle: 90, spread: 6, w: 1.8, opacity: 0.22, seed: "grain" });
    // tapis rond
    const rug = ellipsePts(X(0.2), Y(-6.4), M(1.25), M(0.9), 30);
    s.shape(rug, { seed: "rug", fill: C.rug, w: LW, smooth: true });
    s.outline(ellipsePts(X(0.2), Y(-6.4), M(1.05), M(0.75), 26), { seed: "rugIn", w: 3, color: C.rugLight, smooth: true, lineOpacity: 0.9 });
    // t-shirt par terre, chaussettes
    // t-shirt rouge par terre (corps + manches)
    s.shape([[X(-0.78), Y(-7.0)], [X(-0.66), Y(-7.08)], [X(-0.5), Y(-7.02)], [X(-0.38), Y(-7.1)], [X(-0.3), Y(-6.95)], [X(-0.42), Y(-6.9)], [X(-0.4), Y(-6.62)], [X(-0.72), Y(-6.6)], [X(-0.7), Y(-6.9)], [X(-0.84), Y(-6.92)]], { seed: "tee", fill: "#cc4431", w: 2.6, smooth: false });
    s.shape(ellipsePts(X(0.95), Y(-5.6), M(0.1), M(0.05), 10, 0.4), { seed: "sock", fill: "#e9b94f", w: 2, smooth: true });
    // ombres sous les meubles
    shade(s, [[X(-2.3), Y(-7.92)], [X(0.9), Y(-7.92)], [X(0.95), Y(-7.6)], [X(-2.25), Y(-7.6)]], 0.4);
    shade(s, [[X(1.05), Y(-8.17)], [X(2.45), Y(-8.17)], [X(2.4), Y(-7.95)], [X(1.0), Y(-7.95)]], 0.35);
    // rayures de soleil du matin sur le sol, de la fenêtre vers la gauche
    const stripes: P[][] = [];
    for (let i = 0; i < 6; i++) {
      const z0 = -8.3 + i * 0.3;
      stripes.push([[X(1.1 - i * 0.35), Y(z0)], [X(2.0 - i * 0.35), Y(z0 - 0.1)], [X(1.9 - i * 0.4), Y(z0 + 0.14)], [X(1.0 - i * 0.4), Y(z0 + 0.24)]]);
    }
    if (mode === "day") stripes.forEach((st) => s.fill(st, C.morning, 0.4));
    return finishLayer(s, mode, { tint: NIGHT, lit: (l) => stripes.forEach((st) => l.fill(st, "#a9bcff", 0.14)), glows: [{ x: X(0.6), y: Y(-7.6), rx: M(0.8), ry: M(0.6), color: "#8fb0ff", opacity: 0.4 }] });
  },
};

// ---------- plafond ----------
const ceilSpec = { name: "ceiling", texW: 1400, texH: 1400, placement: { kind: "ground" as const, x0: -3.6, x1: 3.6, z0: -8.4, z1: -1.4, y: 2.75 }, order: 1 };
const ceiling: LayerSpec = {
  ...ceilSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(ceilSpec.texW, ceilSpec.texH, 1.0);
    const { X, Y, M } = mapper(ceilSpec);
    s.fill(rect(0, 0, ceilSpec.texW, ceilSpec.texH), C.ceiling);
    shade(s, rect(0, 0, ceilSpec.texW, Y(-8.1)), 0.25);
    s.stroke([[X(0.2), Y(-5.4)], [X(0.2), Y(-5.4) + 2]], { w: 3, seed: "cord" });
    s.shape(ellipsePts(X(0.2), Y(-5.4), M(0.22), M(0.22), 18), { seed: "lamp", fill: "#f3ede2", w: 3, smooth: true });
    return finishLayer(s, mode, { tint: "#47468a" });
  },
};

// ---------- premier plan : panier à linge flou en bas à droite ----------
const fgSpec = { name: "foreground", texW: 600, texH: 520, placement: { kind: "vertical" as const, x0: 0.55, x1: 1.25, y0: 0, y1: 0.6, z: -3.4 }, order: 9 };
const foreground: LayerSpec = {
  ...fgSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(fgSpec.texW, fgSpec.texH, 0.9);
    const { X, Y } = mapper(fgSpec);
    s.blurred(1.8, () => {
      const basket: P[] = [[X(0.7), Y(0.42)], [X(1.2), Y(0.42)], [X(1.15), Y(0)], [X(0.75), Y(0)]];
      s.shape([[X(0.72), Y(0.42)], [X(0.85), Y(0.56)], [X(1.0), Y(0.5)], [X(1.12), Y(0.58)], [X(1.18), Y(0.42)]], { seed: "laundry", fill: "#cc4431", w: 4, smooth: true });
      s.shape(basket, { seed: "basket", fill: "#d9c8a4", w: 5 });
      for (let i = 1; i < 6; i++) s.stroke([[X(0.7 + i * 0.085), Y(0.4)], [X(0.74 + i * 0.075), Y(0.02)]], { w: 3, seed: `wv${i}`, color: "#a8916a" });
      s.clipped(basket, () => shade(s, [[X(1.0), Y(0.5)], [X(1.3), Y(0.5)], [X(1.3), Y(0)], [X(0.95), Y(0)]], 0.45));
    });
    return finishLayer(s, mode, { tint: "#3c3a72" });
  },
};

export const CHAMBRE: LayerSpec[] = [outside, ceiling, floor, wall, desk, bed, chair, duvet, foreground];
