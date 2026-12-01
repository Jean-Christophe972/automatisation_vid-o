// Décor 1 : appartement modeste (salon). Point de départ de la plupart des histoires.
// 6 plans : ville derrière la fenêtre, mur du fond (fenêtre, télé, bibliothèque, rideaux), canapé + lampe,
// table basse, sol (parquet, tapis) et plafond, premier plan flou. Versions jour et nuit.
import { ellipsePts, INK_FINE, inPoly, P, rect, Svg } from "../../engine/ink/ink";
import { Rand } from "../../engine/ink/rng";
import { finishLayer } from "../../engine/scenes/night";
import { LayerSpec, mapper, Mode } from "../../engine/scenes/types";

const C = {
  sky: "#bfe0ea",
  wall: "#eed8ae",
  wallStripe: "#e2c693",
  skirting: "#f4ecdb",
  wood: "#b97a45",
  woodDark: "#8f5a33",
  woodLight: "#d39a5e",
  curtain: "#d98a58",
  curtainDark: "#b86c41",
  sofa: "#d6a248",
  sofaDark: "#b98532",
  cushion: "#7b8cc4",
  blanket: "#b4564a",
  floor: "#c8915c",
  floorLine: "#8f5a33",
  rug: "#8f4d55",
  rugBorder: "#e3c68f",
  ceiling: "#f4ebd9",
  frame: "#f6f1e6",
  tvBody: "#25242c",
  tvScreen: "#3a4766",
  plant: "#6b9a4b",
  plantDark: "#4d7a3c",
  pot: "#c65b3f",
  shadeCloth: "#f1e1bf",
  metal: "#3b3a44",
  shade: "#7a72bf",
};
const LW = 3.6;
const shade = (s: Svg, pts: P[], op = 0.45) => s.fill(pts, C.shade, op, ` style="mix-blend-mode:multiply"`);
const NIGHT = "#5b5799";

// ---------- ville derrière la fenêtre ----------
const outSpec = { name: "outside", texW: 2080, texH: 1440, placement: { kind: "vertical" as const, x0: -12, x1: 14, y0: -5, y1: 13, z: -24 }, order: 0 };
const outside: LayerSpec = {
  ...outSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(outSpec.texW, outSpec.texH, 0.85);
    const { X, Y, M } = mapper(outSpec);
    const r = new Rand("salonOut");
    s.fill(rect(0, 0, outSpec.texW, outSpec.texH), C.sky);
    s.fill(rect(0, 0, outSpec.texW, Y(9)), "#b0d6e4");
    // nuages plats
    [[-5, 9.5, 5], [6, 10.6, 4]].forEach(([x, y, w], i) => {
      const pts: P[] = [];
      for (let k = 0; k <= 8; k++) {
        const a = Math.PI * (1 - k / 8);
        pts.push([X(x + Math.cos(a) * w * 0.5), Y(y + Math.sin(a) * 0.9 * (1 + r.range(-0.15, 0.1)))]);
      }
      pts.push([X(x + w * 0.45), Y(y - 0.15)], [X(x - w * 0.45), Y(y - 0.15)]);
      s.shape(pts, { seed: `oc${i}`, fill: "#f3e7c7", w: 2.2, smooth: true });
    });
    // immeubles d'en face, plus bas que la fenêtre (on est en étage)
    const blocks: Array<[number, number, number, string]> = [
      [-12, -7.5, 4.5, "#e9b7a3"], [-7.5, -3.5, 6.5, "#d8d0ef"], [-3.5, 0.5, 3.6, "#f1dfb5"], [0.5, 5, 5.6, "#b9c6e9"], [5, 9, 3.9, "#e9b7a3"], [9, 14, 7, "#d8d0ef"],
    ];
    const lit: Array<[number, number]> = [];
    blocks.forEach(([x0, x1, h, col], i) => {
      const wall = s.hand(rect(X(x0), Y(h), M(x1 - x0), Y(-5) - Y(h)), 1.5, `ob${i}`);
      s.shape(wall, { seed: `ob${i}`, fill: col, w: 2.6, lineOpacity: 0.7 });
      s.clipped(wall, () => shade(s, [[X(x0 + (x1 - x0) * 0.62), Y(h + 2)], [X(x1 + 1), Y(h + 2)], [X(x1 + 1), Y(-6)], [X(x0 + (x1 - x0) * 0.4), Y(-6)]], 0.3));
      // toit : corniche + cheminées
      s.shape(s.hand(rect(X(x0 - 0.15), Y(h + 0.35), M(x1 - x0 + 0.3), M(0.35)), 0.8, `oc${i}`), { seed: `ocr${i}`, fill: "#f4ecdb", w: 2.2 });
      if (i % 2 === 0) s.shape(s.hand(rect(X(x0 + 0.8), Y(h + 1.3), M(0.6), M(0.95)), 0.8, `och${i}`), { seed: `och${i}`, fill: "#c65b3f", w: 2 });
      for (let fy = -4.2; fy < h - 1; fy += 1.6) {
        for (let fx = x0 + 0.6; fx < x1 - 0.7; fx += 1.25) {
          if (r.chance(0.06)) continue;
          const win = s.hand(rect(X(fx), Y(fy + 1.0), M(0.62), M(1.0)), 0.6, `ow${i}${fx}${fy}`);
          s.shape(win, { seed: `ow${i}-${fx}-${fy}`, fill: "#5b6fb3", w: 1.6, lineOpacity: 0.6, cut: 0.3 });
          if (r.chance(0.38)) lit.push([fx, fy]);
        }
      }
    });
    return finishLayer(s, mode, {
      tint: "#3c3f86",
      lit: (l) => {
        // fenêtres allumées, lune, étoiles
        lit.forEach(([fx, fy], i) => l.shape(l.hand(rect(X(fx), Y(fy + 1.0), M(0.62), M(1.0)), 0.6, `lw${i}`), { seed: `lw${i}`, fill: i % 3 ? "#ffd27a" : "#ffe9a8", w: 1.6, lineOpacity: 0.6 }));
        l.shape(ellipsePts(X(7.5), Y(10.8), M(0.9), M(0.9), 20), { seed: "moon", fill: "#fff3cf", w: 2.2, smooth: true });
        l.dots({ x: 0, y: 0, w: outSpec.texW, h: Y(8.5) }, { n: 60, r: 2.2, color: "#fff7dd", opacity: 0.9, seed: "stars" });
      },
    });
  },
};

// ---------- mur du fond ----------
const WIN = { x0: -0.35, x1: 1.15, y0: 1.0, y1: 2.3 };
const wallSpec = { name: "wall", texW: 3240, texH: 1260, placement: { kind: "vertical" as const, x0: -3.6, x1: 3.6, y0: 0, y1: 2.8, z: -8.6 }, order: 3 };
const wall: LayerSpec = {
  ...wallSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(wallSpec.texW, wallSpec.texH, 1.7);
    const { X, Y, M } = mapper(wallSpec);
    const r = new Rand("salonWall");
    // mur en 4 morceaux autour de l'ouverture de la fenêtre (le trou laisse voir la ville)
    const pieces = [rect(X(-3.6), Y(2.8), X(WIN.x0) - X(-3.6) + 2, M(2.8)), rect(X(WIN.x1) - 2, Y(2.8), X(3.6) - X(WIN.x1) + 2, M(2.8)), rect(X(WIN.x0), Y(2.8), M(WIN.x1 - WIN.x0), Y(WIN.y1) - Y(2.8) + 2), rect(X(WIN.x0), Y(WIN.y0) - 2, M(WIN.x1 - WIN.x0), Y(0) - Y(WIN.y0) + 2)];
    pieces.forEach((p) => s.fill(p, C.wall));
    // papier peint à rayures discrètes, interrompues par la fenêtre
    const notWin = (pt: P) => !(pt[0] > X(WIN.x0) && pt[0] < X(WIN.x1) && pt[1] > Y(WIN.y1) && pt[1] < Y(WIN.y0));
    for (let x = -3.55; x < 3.6; x += 0.32) {
      const strip: P[] = rect(X(x), Y(2.68), M(0.12), Y(0.12) - Y(2.68));
      if (x + 0.12 > WIN.x0 && x < WIN.x1) {
        s.fill(rect(X(x), Y(2.68), M(0.12), Y(WIN.y1) - Y(2.68)), C.wallStripe, 0.7);
        s.fill(rect(X(x), Y(WIN.y0), M(0.12), Y(0.12) - Y(WIN.y0)), C.wallStripe, 0.7);
      } else s.fill(strip, C.wallStripe, 0.7);
    }
    s.ticks({ x: 0, y: 0, w: wallSpec.texW, h: wallSpec.texH }, { n: 700, len: 9, angle: 90, spread: 30, w: 1.5, opacity: 0.25, seed: "wallT", inside: notWin });
    // plinthe et corniche
    s.shape(s.hand(rect(X(-3.62), Y(0.13), M(7.24), M(0.13)), 0.6, "skirt"), { seed: "skirt", fill: C.skirting, w: LW * 0.8 });
    s.shape(s.hand(rect(X(-3.62), Y(2.8), M(7.24), M(0.12)), 0.6, "crown"), { seed: "crown", fill: C.skirting, w: LW * 0.8 });
    // fenêtre : cadre, croisillon, appui
    const fr = 0.06;
    const frame = (x: number, y: number, w: number, h: number, k: string) => s.shape(s.hand(rect(X(x), Y(y + h), M(w), M(h)), 0.5, k), { seed: k, fill: C.frame, w: LW * 0.85 });
    frame(WIN.x0 - fr, WIN.y0 - fr, WIN.x1 - WIN.x0 + 2 * fr, fr, "frB");
    frame(WIN.x0 - fr, WIN.y1, WIN.x1 - WIN.x0 + 2 * fr, fr, "frT");
    frame(WIN.x0 - fr, WIN.y0, fr, WIN.y1 - WIN.y0, "frL");
    frame(WIN.x1, WIN.y0, fr, WIN.y1 - WIN.y0, "frR");
    frame((WIN.x0 + WIN.x1) / 2 - 0.025, WIN.y0, 0.05, WIN.y1 - WIN.y0, "frM");
    frame(WIN.x0, (WIN.y0 + WIN.y1) / 2 - 0.02, WIN.x1 - WIN.x0, 0.04, "frH");
    s.shape(s.hand(rect(X(WIN.x0 - 0.14), Y(WIN.y0 - 0.06), M(WIN.x1 - WIN.x0 + 0.28), M(0.06)), 0.5, "sill"), { seed: "sill", fill: C.frame, w: LW * 0.85 });
    shade(s, rect(X(WIN.x0 - 0.12), Y(WIN.y0 - 0.12), M(WIN.x1 - WIN.x0 + 0.24), M(0.05)), 0.35);
    // tringle et rideaux (plis verticaux, ombre côté droit)
    s.stroke([[X(WIN.x0 - 0.55), Y(2.5)], [X(WIN.x1 + 0.55), Y(2.5)]], { w: 5, seed: "rod", color: C.metal });
    [WIN.x0 - 0.55, WIN.x1 + 0.55].forEach((x, i) => s.shape(ellipsePts(X(x), Y(2.5), M(0.035), M(0.035), 10), { seed: `fin${i}`, fill: C.metal, w: 2 }));
    const curtain = (x0: number, x1: number, k: string, flip: boolean) => {
      const pts: P[] = [[X(x0), Y(2.48)], [X(x1), Y(2.48)], [X(x1 + (flip ? -0.08 : 0.08)), Y(0.88)], [X(x0 + (flip ? -0.02 : 0.02)), Y(0.85)]];
      s.shape(s.hand(pts, 0.8, k), { seed: k, fill: C.curtain, w: LW, cut: 0.8 });
      s.clipped(pts, () => {
        for (let i = 1; i < 5; i++) {
          const fx = x0 + ((x1 - x0) * i) / 5;
          shade(s, [[X(fx), Y(2.48)], [X(fx + 0.04), Y(2.48)], [X(fx + 0.07), Y(0.8)], [X(fx + 0.02), Y(0.8)]], 0.35);
          s.stroke([[X(fx - 0.01), Y(2.45)], [X(fx + 0.015), Y(1.6)], [X(fx + 0.02), Y(0.9)]], { w: 1.6, seed: `${k}f${i}`, color: INK_FINE, opacity: 0.5 });
        }
      });
      s.stroke([[X(x0), Y(2.48)], [X(x1), Y(2.48)]], { w: 2, seed: `${k}r`, color: C.curtainDark, opacity: 0.8 });
    };
    curtain(WIN.x0 - 0.52, WIN.x0 + 0.08, "curL", false);
    curtain(WIN.x1 - 0.08, WIN.x1 + 0.52, "curR", true);
    // cadre au mur (montagnes abstraites, aucun texte)
    const pic = s.hand(rect(X(-1.95), Y(2.05), M(0.62), M(0.48)), 0.5, "pic");
    s.shape(pic, { seed: "pic", fill: "#f4ecdb", w: LW * 0.8 });
    s.shape([[X(-1.9), Y(1.62)], [X(-1.72), Y(1.86)], [X(-1.6), Y(1.74)], [X(-1.47), Y(1.92)], [X(-1.38), Y(1.62)]], { seed: "mount", fill: "#7b8cc4", w: 2 });
    s.shape(ellipsePts(X(-1.48), Y(1.97), M(0.035), M(0.035), 10), { seed: "picsun", fill: "#e9b94f", w: 1.6 });
    shade(s, rect(X(-1.32), Y(2.02), M(0.04), M(0.45)), 0.35);
    // meuble télé et télé
    const cab = s.hand(rect(X(-2.15), Y(0.5), M(1.2), M(0.5)), 0.8, "cab");
    s.shape(cab, { seed: "cab", fill: C.wood, w: LW });
    s.clipped(cab, () => shade(s, rect(X(-1.2), Y(0.6), M(0.4), M(0.7)), 0.4));
    [[-2.1, -1.57], [-1.55, -1.0]].forEach(([a, b], i) => {
      s.shape(s.hand(rect(X(a), Y(0.44), M(b - a), M(0.36)), 0.5, `door${i}`), { seed: `door${i}`, fill: C.woodLight, w: 2.4 });
      s.shape(ellipsePts(X(i ? a + 0.06 : b - 0.06), Y(0.27), M(0.018), M(0.018), 8), { seed: `knob${i}`, fill: C.metal, w: 1.4 });
    });
    s.stroke([[X(-2.1), Y(0.03)], [X(-2.06), Y(0.0)]], { w: 4, seed: "cabft1", color: C.woodDark });
    s.stroke([[X(-1.0), Y(0.03)], [X(-1.04), Y(0.0)]], { w: 4, seed: "cabft2", color: C.woodDark });
    const tv = s.hand(rect(X(-1.98), Y(1.12), M(0.86), M(0.52)), 0.5, "tv");
    s.shape(tv, { seed: "tv", fill: C.tvBody, w: LW });
    const screen = rect(X(-1.94), Y(1.08), M(0.78), M(0.44));
    s.fill(screen, C.tvScreen);
    s.clipped(screen, () => {
      s.fill([[X(-1.9), Y(1.08)], [X(-1.78), Y(1.08)], [X(-1.98), Y(0.64)], [X(-2.1), Y(0.64)]], "#ffffff", 0.12);
      s.fill([[X(-1.7), Y(1.08)], [X(-1.66), Y(1.08)], [X(-1.86), Y(0.64)], [X(-1.9), Y(0.64)]], "#ffffff", 0.1);
    });
    s.shape(s.hand(rect(X(-1.62), Y(0.6), M(0.14), M(0.1)), 0.4, "tvst"), { seed: "tvst", fill: C.metal, w: 2.2 });
    // petite plante sur le meuble
    s.shape(s.hand([[X(-1.18), Y(0.72)], [X(-1.02), Y(0.72)], [X(-1.04), Y(0.5)], [X(-1.16), Y(0.5)]], 0.4, "pp"), { seed: "pp", fill: C.pot, w: 2.4 });
    [[-1.1, 0.95, 0.12], [-1.2, 0.85, 0.09], [-1.0, 0.84, 0.1]].forEach(([x, y, rr], i) => {
      const leaf = ellipsePts(X(x), Y(y), M(rr * 0.55), M(rr), 12, (i - 1) * 0.5);
      s.shape(leaf, { seed: `ppl${i}`, fill: i % 2 ? C.plant : C.plantDark, w: 2.2, smooth: true });
    });
    // bibliothèque à droite
    const bx0 = 1.85;
    const bx1 = 2.75;
    const shelf = s.hand(rect(X(bx0), Y(1.95), M(bx1 - bx0), M(1.95)), 0.8, "shelf");
    s.shape(shelf, { seed: "shelf", fill: C.woodDark, w: LW });
    [0.05, 0.5, 0.95, 1.4].forEach((y0, row) => {
      s.fill(rect(X(bx0 + 0.05), Y(y0 + 0.4), M(bx1 - bx0 - 0.1), M(0.4)), "#6e4429");
      let x = bx0 + 0.07;
      while (x < bx1 - 0.12) {
        const bw = r.range(0.04, 0.08);
        const bh = r.range(0.24, 0.36);
        const tilt = r.chance(0.12) ? 0.06 : 0;
        const col = r.pick(["#c65b3f", "#7b8cc4", "#e9b94f", "#6b9a4b", "#f4ecdb", "#8f4d55", "#3a55bf"]);
        const pts: P[] = [[X(x), Y(y0 + 0.02)], [X(x + bw), Y(y0 + 0.02)], [X(x + bw + tilt), Y(y0 + bh)], [X(x + tilt), Y(y0 + bh)]];
        s.shape(pts, { seed: `bk${row}-${x.toFixed(2)}`, fill: col, w: 1.8, cut: 0.2 });
        x += bw + (tilt ? 0.08 : 0.004);
        if (r.chance(0.08)) x += 0.1;
      }
      s.shape(s.hand(rect(X(bx0), Y(y0 + 0.03), M(bx1 - bx0), M(0.04)), 0.4, `sh${row}`), { seed: `sh${row}`, fill: C.wood, w: 2.2 });
    });
    s.clipped(shelf, () => shade(s, rect(X(bx0 + 0.55), Y(2), M(0.5), M(2.1)), 0.35));
    // ombre portée douce du mobilier (lumière de la fenêtre) sur le mur
    shade(s, [[X(-2.15), Y(0.5)], [X(-0.95), Y(0.5)], [X(-0.85), Y(0.42)], [X(-0.85), Y(0.0)], [X(-2.15), Y(0.0)]], 0.0);
    return finishLayer(s, mode, {
      tint: NIGHT,
      glows: [
        { x: X(2.05), y: Y(1.45), rx: M(1.4), ry: M(1.2), color: "#ffb35c", opacity: 0.75 },
        { x: X(-1.55), y: Y(0.85), rx: M(0.9), ry: M(0.7), color: "#7fa8ff", opacity: 0.6 },
      ],
      lit: (l) => {
        l.fill(screen, "#9cc3ff");
        l.clipped(screen, () => {
          // une émission quelconque : un ciel, un soleil et une colline, aucune marque
          l.fill(rect(X(-1.94), Y(0.86), M(0.78), M(0.22)), "#7fd08a");
          l.fill(ellipsePts(X(-1.42), Y(0.98), M(0.07), M(0.07), 12), "#ffe68a");
          l.fill([[X(-1.94), Y(0.64)], [X(-1.16), Y(0.64)], [X(-1.16), Y(0.72)]], "#5aa86a");
        });
        l.outline(screen, { seed: "scrO", w: 2, lineOpacity: 0.7 });
      },
    });
  },
};

// ---------- canapé et lampe ----------
const sofaSpec = { name: "sofa", texW: 1530, texH: 760, placement: { kind: "vertical" as const, x0: -0.6, x1: 2.4, y0: 0, y1: 1.62, z: -8.1 }, order: 4 };
const sofa: LayerSpec = {
  ...sofaSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(sofaSpec.texW, sofaSpec.texH, 1.6);
    const { X, Y, M } = mapper(sofaSpec);
    // dossier, assise, accoudoirs
    const back = s.hand([[X(-0.25), Y(0.88)], [X(1.75), Y(0.88)], [X(1.78), Y(0.42)], [X(-0.28), Y(0.42)]], 0.8, "back");
    s.shape(back, { seed: "back", fill: C.sofa, w: LW, smooth: false });
    [[-0.12, 0.8], [0.84, 1.62]].forEach(([a, b], i) => {
      const cu = s.hand([[X(a), Y(0.84)], [X(b), Y(0.84)], [X(b + 0.02), Y(0.47)], [X(a - 0.02), Y(0.47)]], 0.8, `bc${i}`);
      s.shape(cu, { seed: `bc${i}`, fill: C.sofa, w: LW * 0.8, smooth: true });
      s.clipped(cu, () => shade(s, [[X(b - 0.18), Y(0.9)], [X(b + 0.1), Y(0.9)], [X(b + 0.1), Y(0.4)], [X(b - 0.12), Y(0.4)]], 0.35));
    });
    const seat = s.hand([[X(-0.3), Y(0.47)], [X(1.8), Y(0.47)], [X(1.8), Y(0.12)], [X(-0.3), Y(0.12)]], 0.8, "seat");
    s.shape(seat, { seed: "seat", fill: C.sofaDark, w: LW });
    s.stroke([[X(0.75), Y(0.46)], [X(0.76), Y(0.14)]], { w: 2, seed: "seatSep", color: INK_FINE, opacity: 0.6 });
    [[-0.38, -0.08], [1.52, 1.88]].forEach(([a, b], i) => {
      const arm = s.hand([[X(a), Y(0.66)], [X(b), Y(0.66)], [X(b), Y(0.1)], [X(a), Y(0.1)]], 0.8, `arm${i}`);
      s.shape(arm, { seed: `arm${i}`, fill: C.sofa, w: LW, smooth: true });
      s.clipped(arm, () => shade(s, rect(X(b - 0.1), Y(0.8), M(0.2), M(0.8)), 0.4));
    });
    // pieds
    [-0.3, 1.78].forEach((x, i) => s.shape(s.hand(rect(X(x), Y(0.1), M(0.06), M(0.1)), 0.3, `ft${i}`), { seed: `ft${i}`, fill: C.woodDark, w: 2 }));
    // coussin bleu et plaid
    const cush = ellipsePts(X(0.05), Y(0.62), M(0.2), M(0.17), 14, -0.25);
    s.shape(cush, { seed: "cush", fill: C.cushion, w: LW * 0.85, smooth: true });
    s.clipped(cush, () => shade(s, rect(X(0.08), Y(0.85), M(0.3), M(0.4)), 0.4));
    const plaid: P[] = [[X(1.45), Y(0.72)], [X(1.88), Y(0.7)], [X(1.9), Y(0.32)], [X(1.74), Y(0.2)], [X(1.62), Y(0.36)], [X(1.5), Y(0.5)]];
    s.shape(plaid, { seed: "plaid", fill: C.blanket, w: LW * 0.85, smooth: true });
    s.clipped(plaid, () => {
      for (let i = 0; i < 4; i++) s.stroke([[X(1.5 + i * 0.1), Y(0.7)], [X(1.55 + i * 0.09), Y(0.3)]], { w: 2.2, seed: `pl${i}`, color: "#e3c68f", opacity: 0.8 });
    });
    s.ticks({ x: X(-0.3), y: Y(0.88), w: M(2.1), h: M(0.78) }, { n: 160, len: 7, angle: 80, spread: 40, w: 1.4, opacity: 0.3, seed: "sofT", inside: inPoly([...back]) });
    // lampe sur pied
    const lx = 2.12;
    s.shape(ellipsePts(X(lx), Y(0.02), M(0.16), M(0.03), 14), { seed: "lbase", fill: C.metal, w: 2.6 });
    s.stroke([[X(lx), Y(0.03)], [X(lx + 0.01), Y(1.36)]], { w: 4.6, seed: "lpole", color: C.metal });
    const lamp: P[] = [[X(lx - 0.13), Y(1.58)], [X(lx + 0.13), Y(1.58)], [X(lx + 0.2), Y(1.34)], [X(lx - 0.2), Y(1.34)]];
    s.shape(s.hand(lamp, 0.5, "lamp"), { seed: "lamp", fill: C.shadeCloth, w: LW });
    s.clipped(lamp, () => shade(s, rect(X(lx + 0.03), Y(1.6), M(0.2), M(0.3)), 0.3));
    return finishLayer(s, mode, {
      tint: NIGHT,
      glows: [{ x: X(lx), y: Y(1.2), rx: M(1.3), ry: M(1.0), color: "#ffb35c", opacity: 0.8 }],
      lit: (l) => {
        l.shape(lamp, { seed: "lampOn", fill: "#ffd98f", w: LW });
        l.fill([[X(lx - 0.18), Y(1.34)], [X(lx + 0.18), Y(1.34)], [X(lx + 0.06), Y(1.3)], [X(lx - 0.06), Y(1.3)]], "#fff3c8", 0.9);
      },
    });
  },
};

// ---------- table basse ----------
const tableSpec = { name: "table", texW: 900, texH: 310, placement: { kind: "vertical" as const, x0: 0.45, x1: 2.25, y0: 0, y1: 0.62, z: -7.0 }, order: 6 };
const table: LayerSpec = {
  ...tableSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(tableSpec.texW, tableSpec.texH, 1.25);
    const { X: X0, Y: Y0, M } = mapper(tableSpec);
    // table décalée à droite (+0,55 m) et plus basse (×0,76) : le personnage assis reste lisible
    const X = (m: number) => X0(m + 0.55);
    const Y = (m: number) => Y0(m * 0.76);
    // plateau vu un peu du dessus + chant, pieds obliques
    const top: P[] = [[X(0.1), Y(0.46)], [X(1.45), Y(0.46)], [X(1.4), Y(0.5)], [X(0.15), Y(0.5)]];
    [[0.18, 0.1], [1.38, 1.46], [0.32, 0.27], [1.24, 1.3]].forEach(([a, b], i) => s.stroke([[X(a), Y(0.38)], [X(b), Y(0.0)]], { w: 5, seed: `tl${i}`, color: C.woodDark }));
    s.shape(s.hand(rect(X(0.08), Y(0.46), M(1.39), M(0.07)), 0.4, "tedge"), { seed: "tedge", fill: C.wood, w: LW * 0.9 });
    s.shape(top, { seed: "ttop", fill: C.woodLight, w: LW * 0.8 });
    shade(s, rect(X(1.2), Y(0.46), M(0.3), M(0.07)), 0.35);
    // tasse, télécommande, magazine
    s.shape(s.hand(rect(X(1.12), Y(0.6), M(0.09), M(0.11)), 0.3, "mug"), { seed: "mug", fill: "#f4ecdb", w: 2.4 });
    s.stroke([[X(1.21), Y(0.58)], [X(1.25), Y(0.55)], [X(1.21), Y(0.52)]], { w: 2.4, seed: "mugH" });
    s.shape(s.hand(rect(X(0.3), Y(0.53), M(0.26), M(0.04)), 0.3, "remote"), { seed: "remote", fill: C.tvBody, w: 2 });
    s.shape(s.hand(rect(X(0.68), Y(0.525), M(0.3), M(0.03)), 0.3, "mag"), { seed: "mag", fill: "#c65b3f", w: 2 });
    return finishLayer(s, mode, { tint: NIGHT, glows: [{ x: X(1.7), y: Y(0.5), rx: M(1.2), ry: M(0.6), color: "#ffb35c", opacity: 0.5 }] });
  },
};

// ---------- sol ----------
const floorSpec = { name: "floor", texW: 2800, texH: 2800, placement: { kind: "ground" as const, x0: -3.6, x1: 3.6, z0: -8.6, z1: -1.4 }, order: 2 };
const floor: LayerSpec = {
  ...floorSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(floorSpec.texW, floorSpec.texH, 1.3);
    const { X, Y, M } = mapper(floorSpec);
    const r = new Rand("salonFloor");
    s.fill(rect(0, 0, floorSpec.texW, floorSpec.texH), C.floor);
    // lames de parquet le long de la profondeur, joints décalés
    for (let x = -3.6; x < 3.6; x += 0.17) {
      s.stroke([[X(x), Y(-8.6)], [X(x + r.range(-0.004, 0.004)), Y(-1.4)]], { w: 2.4, seed: `pl${x.toFixed(2)}`, color: C.floorLine, opacity: 0.55, taper: [0.02, 0.02] });
      for (let z = -8.6 + r.range(0, 1.2); z < -1.4; z += r.range(0.9, 1.4)) s.stroke([[X(x), Y(z)], [X(x + 0.17), Y(z)]], { w: 1.8, seed: `pj${x.toFixed(2)}${z.toFixed(2)}`, color: C.floorLine, opacity: 0.45 });
    }
    s.ticks({ x: 0, y: 0, w: floorSpec.texW, h: floorSpec.texH }, { n: 900, len: 20, angle: 90, spread: 6, w: 1.8, opacity: 0.25, seed: "grain" });
    // tapis sous la table
    const rug: P[] = rect(X(-0.7), Y(-7.85), M(2.7), Y(-5.4) - Y(-7.85));
    s.shape(s.hand(rug, 1.2, "rug"), { seed: "rug", fill: C.rug, w: LW });
    s.outline(rect(X(-0.6), Y(-7.78), M(2.5), Y(-5.5) - Y(-7.78)), { seed: "rugB", w: 3, color: C.rugBorder, lineOpacity: 0.9 });
    s.dashRow([X(-0.7), Y(-5.4)], [X(2.0), Y(-5.4)], { n: 40, len: 16, w: 2, color: C.rugBorder, opacity: 0.8, seed: "fringe" });
    // ombres au sol sous les meubles (vers la caméra)
    shade(s, [[X(-0.38), Y(-8.12)], [X(1.9), Y(-8.12)], [X(2.0), Y(-7.9)], [X(-0.3), Y(-7.9)]], 0.4);
    shade(s, [[X(-2.15), Y(-8.6)], [X(-0.95), Y(-8.6)], [X(-0.9), Y(-8.38)], [X(-2.1), Y(-8.38)]], 0.4);
    shade(s, [[X(0.63), Y(-7.02)], [X(2.02), Y(-7.02)], [X(2.1), Y(-6.8)], [X(0.7), Y(-6.8)]], 0.35);
    // lumière du jour de la fenêtre qui s'étale vers nous
    const sun: P[] = [[X(-0.3), Y(-8.55)], [X(1.1), Y(-8.55)], [X(1.95), Y(-6.0)], [X(0.35), Y(-6.0)]];
    if (mode === "day") s.fill(sun, "#fff3d0", 0.32);
    return finishLayer(s, mode, {
      tint: NIGHT,
      glows: [
        { x: X(2.0), y: Y(-7.6), rx: M(1.8), ry: M(1.6), color: "#ffb35c", opacity: 0.7 },
        { x: X(-1.5), y: Y(-7.8), rx: M(1.2), ry: M(1.0), color: "#7fa8ff", opacity: 0.4 },
      ],
    });
  },
};

// ---------- plafond ----------
const ceilSpec = { name: "ceiling", texW: 1400, texH: 1400, placement: { kind: "ground" as const, x0: -3.6, x1: 3.6, z0: -8.6, z1: -1.4, y: 2.8 }, order: 1 };
const ceiling: LayerSpec = {
  ...ceilSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(ceilSpec.texW, ceilSpec.texH, 1.0);
    const { X, Y, M } = mapper(ceilSpec);
    s.fill(rect(0, 0, ceilSpec.texW, ceilSpec.texH), C.ceiling);
    shade(s, rect(0, 0, ceilSpec.texW, Y(-8.3)), 0.25);
    s.shape(ellipsePts(X(0.4), Y(-5.6), M(0.32), M(0.32), 20), { seed: "plaf", fill: "#fbf4e2", w: 3, smooth: true });
    s.outline(ellipsePts(X(0.4), Y(-5.6), M(0.2), M(0.2), 16), { seed: "plafIn", w: 2, smooth: true, lineOpacity: 0.5 });
    return finishLayer(s, mode, { tint: "#4b4888", glows: [{ x: X(2.0), y: Y(-8.0), rx: M(1.6), ry: M(1.4), color: "#ffb35c", opacity: 0.55 }] });
  },
};

// ---------- premier plan ----------
const fgSpec = { name: "foreground", texW: 900, texH: 1200, placement: { kind: "vertical" as const, x0: -1.4, x1: -0.2, y0: 0, y1: 1.6, z: -3.4 }, order: 8 };
const foreground: LayerSpec = {
  ...fgSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(fgSpec.texW, fgSpec.texH, 0.9);
    const { X, Y, M } = mapper(fgSpec);
    s.blurred(1.6, () => {
      // grande plante d'intérieur, feuilles qui entrent par la gauche
      s.stroke([[X(-1.3), Y(0)], [X(-1.05), Y(0.9)], [X(-0.85), Y(1.3)]], { w: 6, seed: "stem", color: C.plantDark });
      const leaves: Array<[number, number, number, number]> = [[-0.85, 1.32, 0.26, -0.6], [-0.68, 1.0, 0.24, -1.1], [-0.98, 0.72, 0.22, -0.3], [-0.6, 0.55, 0.2, -1.4], [-1.05, 1.15, 0.2, 0.2]];
      leaves.forEach(([x, y, rr, rot], i) => {
        const leaf = ellipsePts(X(x), Y(y), M(rr), M(rr * 0.45), 16, rot);
        s.shape(leaf, { seed: `fl${i}`, fill: i % 2 ? C.plant : "#77a852", w: 4.4, smooth: true });
        s.clipped(leaf, () => shade(s, ellipsePts(X(x + 0.06), Y(y - 0.05), M(rr), M(rr * 0.4), 14, rot), 0.4));
        s.stroke([[X(x - Math.cos(-rot) * rr * 0.8), Y(y + Math.sin(-rot) * rr * 0.8)], [X(x + Math.cos(-rot) * rr * 0.8), Y(y - Math.sin(-rot) * rr * 0.8)]], { w: 2, seed: `flv${i}`, color: C.plantDark, opacity: 0.8 });
      });
    });
    return finishLayer(s, mode, { tint: "#3c3a72" });
  },
};

export const SALON: LayerSpec[] = [outside, ceiling, wall, sofa, floor, table, foreground];
