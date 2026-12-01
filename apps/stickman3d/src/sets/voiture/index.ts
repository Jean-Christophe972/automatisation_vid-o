// Décor 8 : intérieur de voiture. On voit le conducteur depuis le siège passager : tableau de bord et volant
// devant lui (à gauche de l'écran), sa portière derrière lui avec la vitre par laquelle la rue défile.
// Deux plans qui défilent (rue proche, fond lointain plus lent) : vraie parallaxe de mouvement.
import { Rand } from "../../engine/ink/rng";
import { ellipsePts, INK_FINE, layer, LW, P, rect, shade } from "../kit";

const C = { sky: "#bfe0ee", body: "#cdbfa6", bodyLight: "#e0d4bd", trim: "#7d6a55", seat: "#7a5a44", seatLight: "#946f55", dash: "#2c2f3b", dashTop: "#383c4a", wood: "#8f5a33", metal: "#a3a9ba" };

// motif de rue périodique (10 m), répété pour couvrir le plan
const PERIOD = 10;
const SPEED = -7; // la voiture roule vers la gauche de l'écran : le décor file vers la droite

const street = layer(
  "street",
  { kind: "vertical", x0: -15, x1: 15, y0: -1, y1: 6, z: -12 },
  [3000, 700],
  1,
  0.9,
  (s, { X, Y, M }, mode) => {
    const r0 = new Rand("carStreet");
    const lit: P[][] = [];
    s.fill(rect(0, Y(-0.2), 3000, Y(-1) - Y(-0.2)), "#8d90ad");
    for (let rep = -2; rep < 2; rep++) {
      const r = new Rand("carStreetMotif");
      const ox = rep * PERIOD;
      // façades basses colorées, arbres, réverbère : motif identique d'une période à l'autre
      let x = 0;
      while (x < PERIOD - 0.5) {
        const w = r.range(2.2, 3.3);
        const h = r.range(3.0, 4.6);
        const col = r.pick(["#e8856a", "#f4e4bf", "#909ce0", "#efc570", "#e9b7a3"]);
        const f = s.hand(rect(X(ox + x), Y(h), M(w - 0.05), Y(-0.2) - Y(h)), 1, `f${rep}${x.toFixed(1)}`);
        s.shape(f, { seed: `f${x.toFixed(1)}`, fill: col, w: 2.4 });
        s.clipped(f, () => shade(s, rect(X(ox + x + w * 0.6), Y(h + 1), M(w), M(h + 2)), 0.3));
        for (let wy = 0.6; wy < h - 0.8; wy += 1.3)
          for (let wx = x + 0.35; wx < x + w - 0.6; wx += 0.8) {
            const wpts = rect(X(ox + wx), Y(wy + 0.7), M(0.45), M(0.7));
            s.shape(wpts, { seed: `w${wx.toFixed(1)}${wy.toFixed(1)}`, fill: "#2b3a86", w: 1.6, cut: 0.2 });
            if (r.chance(0.4)) lit.push(wpts);
          }
        x += w;
      }
      // arbre et réverbère au premier plan de la rue
      const tx = ox + 4.5;
      s.stroke([[X(tx), Y(-0.2)], [X(tx), Y(1.8)]], { w: 6, seed: `tr${rep}`, color: "#6e4a32" });
      s.shape(ellipsePts(X(tx), Y(2.6), M(1.0), M(0.9), 18), { seed: `tc${rep}`, fill: "#6b9a4b", w: 2.6, smooth: true });
      s.stroke([[X(ox + 8.2), Y(-0.2)], [X(ox + 8.2), Y(3.2)]], { w: 4, seed: `lp${rep}`, color: "#2f3a4a" });
      s.shape([[X(ox + 8.05), Y(3.45)], [X(ox + 8.35), Y(3.45)], [X(ox + 8.3), Y(3.2)], [X(ox + 8.1), Y(3.2)]], { seed: `lh${rep}`, fill: "#e9b94f", w: 2 });
      s.fill(rect(X(ox), Y(-0.05), M(PERIOD), M(0.15)), "#bdb5c4");
    }
    void r0;
    return {
      tint: "#3c3f86",
      glows: ({ X, Y, M }) => [-2, -1, 0, 1].map((rep) => ({ x: X(rep * PERIOD + 8.2), y: Y(3.3), rx: M(1.4), ry: M(1.4), color: "#ffcc7a", opacity: 0.8 })),
      lit: (l) => lit.forEach((w, i) => l.fill(w, i % 2 ? "#ffd98f" : "#ffe7a8", 0.9)),
    };
  },
  { speed: SPEED, period: PERIOD },
);

// fond lointain : ciel et collines, qui défilent plus lentement (plus loin)
const far = layer(
  "far",
  { kind: "vertical", x0: -60, x1: 60, y0: -6, y1: 22, z: -45 },
  [3000, 700],
  0,
  0.6,
  (s, { X, Y, M }) => {
    s.fill(rect(0, 0, 3000, 700), C.sky);
    for (let rep = -3; rep < 3; rep++) {
      const ox = rep * 20;
      const hills: P[] = [[X(ox), Y(-6)]];
      for (let k = 0; k <= 10; k++) hills.push([X(ox + k * 2), Y(2 + Math.sin((k / 10) * Math.PI * 2) * 2.5 + 2)]);
      hills.push([X(ox + 20), Y(-6)]);
      s.shape(hills, { seed: `h${rep}`, fill: "#a9b8e0", w: 2, smooth: true, lineOpacity: 0.6 });
      s.shape(ellipsePts(X(ox + 6), Y(14), M(3), M(1), 14), { seed: `cl${rep}`, fill: "#f3e7c7", w: 2, smooth: true });
    }
    return { tint: "#2f3278", lit: (l, { X, Y }) => l.dots({ x: 0, y: 0, w: 3000, h: Y(8) }, { n: 80, r: 2, color: "#fff7dd", opacity: 0.9, seed: "stars" }) };
  },
  { speed: SPEED, period: 20 },
);

// portière derrière le conducteur : panneau, vitre ouverte sur la rue, montants, toit
const WIN = { x0: -1.6, x1: 1.9, y0: 0.95, y1: 1.5 };
const door = layer("door", { kind: "vertical", x0: -2.8, x1: 2.8, y0: -2.0, y1: 2.6, z: -5.4 }, [2800, 2300], 3, 1.6, (s, { X, Y, M }) => {
  const b = { x0: -2.8, x1: 2.8, y0: -2.0, y1: 2.6 };
  [
    rect(X(b.x0), Y(b.y1), X(WIN.x0) - X(b.x0) + 2, M(b.y1 - b.y0)),
    rect(X(WIN.x1) - 2, Y(b.y1), X(b.x1) - X(WIN.x1) + 2, M(b.y1 - b.y0)),
    rect(X(WIN.x0), Y(b.y1), M(WIN.x1 - WIN.x0), Y(WIN.y1) - Y(b.y1) + 2),
    rect(X(WIN.x0), Y(WIN.y0) - 2, M(WIN.x1 - WIN.x0), Y(b.y0) - Y(WIN.y0) + 2),
  ].forEach((p) => s.fill(p, C.body));
  // garniture de porte : accoudoir, poignée, haut-parleur
  s.shape(s.hand(rect(X(-1.4), Y(0.72), M(2.6), M(0.12)), 0.4, "armrest"), { seed: "armrest", fill: C.trim, w: LW });
  s.shape(s.hand(rect(X(0.9), Y(0.86), M(0.22), M(0.06)), 0.3, "handle"), { seed: "handle", fill: C.metal, w: 2.2 });
  s.shape(ellipsePts(X(-0.9), Y(0.3), M(0.18), M(0.18), 16), { seed: "spk", fill: C.trim, w: 2.4, smooth: true });
  s.dots({ x: X(-1.08), y: Y(0.48), w: M(0.36), h: M(0.36) }, { n: 30, r: 1.6, color: "#5d6480", opacity: 0.8, seed: "spkD", inside: (p) => Math.hypot(p[0] - X(-0.9), p[1] - Y(0.3)) < M(0.16) });
  s.stroke([[X(-2.8), Y(0.9)], [X(2.8), Y(0.9)]], { w: 2, seed: "beltline", color: C.bodyLight });
  // contour de vitre, montant central (B), ciel de toit
  s.outline(rect(X(WIN.x0), Y(WIN.y1), M(WIN.x1 - WIN.x0), M(WIN.y1 - WIN.y0)), { seed: "winO", w: LW });
  s.shape(s.hand(rect(X(1.9), Y(1.6), M(0.22), M(0.7)), 0.4, "bpillar"), { seed: "bpillar", fill: C.trim, w: LW });
  s.fill(rect(X(-2.8), Y(2.6), M(5.6), Y(1.62) - Y(2.6)), "#cfcbc3");
  s.stroke([[X(-2.8), Y(1.62)], [X(2.8), Y(1.62)]], { w: 2.4, seed: "roofline" });
  shade(s, rect(X(-2.8), Y(0.9), M(5.6), M(1.7)), 0.25);
  return { tint: "#4a4d92" };
});

// siège du conducteur (derrière lui) et appuie-tête
const seat = layer("seat", { kind: "vertical", x0: -0.4, x1: 0.8, y0: 0, y1: 1.6, z: -4.95 }, [540, 720], 4, 1.4, (s, { X, Y, M }) => {
  const back: P[] = [[X(0.05), Y(1.15)], [X(0.55), Y(1.2)], [X(0.62), Y(0.45)], [X(0.0), Y(0.4)]];
  s.shape(back, { seed: "sback", fill: C.seat, w: LW, smooth: true });
  s.clipped(back, () => shade(s, rect(X(0.35), Y(1.3), M(0.4), M(1.0)), 0.35));
  s.stroke([[X(0.2), Y(1.1)], [X(0.25), Y(0.5)]], { w: 1.8, seed: "seam", color: C.seatLight });
  s.shape(s.hand(rect(X(0.12), Y(1.48), M(0.36), M(0.22)), 0.4, "head"), { seed: "head", fill: C.seat, w: LW });
  s.stroke([[X(0.22), Y(1.26)], [X(0.22), Y(1.2)]], { w: 3, seed: "hp1", color: C.metal });
  s.stroke([[X(0.38), Y(1.26)], [X(0.38), Y(1.2)]], { w: 3, seed: "hp2", color: C.metal });
  s.shape(s.hand(rect(X(-0.3), Y(0.48), M(0.9), M(0.12)), 0.4, "cushion"), { seed: "cushion", fill: C.seatLight, w: LW });
  return { tint: "#4a4d92" };
});

// tableau de bord et volant (devant le conducteur, à gauche de l'écran ; derrière ses mains)
const dash = layer("dash", { kind: "vertical", x0: -2.8, x1: -0.15, y0: -2.0, y1: 1.6, z: -4.75 }, [1320, 1800], 4, 1.4, (s, { X, Y, M }) => {
  const d: P[] = [[X(-2.8), Y(1.0)], [X(-0.9), Y(1.02)], [X(-0.6), Y(0.9)], [X(-0.55), Y(0.55)], [X(-0.8), Y(-2.0)], [X(-2.8), Y(-2.0)]];
  s.shape(d, { seed: "dash", fill: C.dash, w: LW, smooth: true });
  s.fill([[X(-2.8), Y(1.0)], [X(-0.9), Y(1.02)], [X(-0.75), Y(0.96)], [X(-2.8), Y(0.94)]], C.dashTop);
  // compteur rond et écran central (sans marque)
  const g = ellipsePts(X(-1.15), Y(0.86), M(0.09), M(0.09), 18);
  s.shape(g, { seed: "gauge", fill: "#1a1c26", w: 2.4, smooth: true });
  s.stroke([[X(-1.15), Y(0.86)], [X(-1.09), Y(0.92)]], { w: 2.4, seed: "needle", color: "#e5404f" });
  const scr = rect(X(-2.1), Y(0.85), M(0.42), M(0.24));
  s.shape(scr, { seed: "scr", fill: "#1a1c26", w: 2.4 });
  s.fill(rect(X(-2.07), Y(0.82), M(0.36), M(0.18)), "#3a55bf");
  s.stroke([[X(-2.03), Y(0.7)], [X(-1.9), Y(0.76)], [X(-1.78), Y(0.73)]], { w: 2.4, seed: "gps", color: "#e9b94f" });
  // volant vu de trois quarts (ellipse) avec colonne
  s.stroke([[X(-0.62), Y(0.72)], [X(-0.38), Y(0.82)]], { w: 9, seed: "column", color: "#1a1c26" });
  const wheelO = ellipsePts(X(-0.34), Y(0.86), M(0.07), M(0.21), 24);
  s.outline(wheelO, { seed: "wheel", w: 14, smooth: true, color: "#1a1c26" });
  s.outline(wheelO, { seed: "wheelHi", w: 3, smooth: true, color: "#4a4f63" });
  // pare-brise (montant A en diagonale) au-dessus du tableau de bord
  s.shape([[X(-0.6), Y(1.6)], [X(-0.42), Y(1.6)], [X(-0.95), Y(1.02)], [X(-1.12), Y(1.02)]], { seed: "apillar", fill: C.trim, w: LW });
  return { tint: "#4a4d92", glows: ({ X, Y, M }) => [{ x: X(-1.9), y: Y(0.75), rx: M(0.5), ry: M(0.35), color: "#7fa8ff", opacity: 0.7 }, { x: X(-1.15), y: Y(0.86), rx: M(0.25), ry: M(0.25), color: "#ff9a6a", opacity: 0.6 }] };
});

// premier plan : console centrale et levier, flous en bas
const consoleL = layer("console", { kind: "vertical", x0: -0.2, x1: 1.4, y0: -2.0, y1: 0.7, z: -3.6 }, [900, 1520], 9, 0.9, (s, { X, Y, M }) => {
  s.blurred(1.8, () => {
    s.shape([[X(-0.1), Y(0.35)], [X(1.3), Y(0.42)], [X(1.4), Y(-2.0)], [X(-0.2), Y(-2.0)]], { seed: "cons", fill: C.trim, w: 5 });
    s.stroke([[X(0.6), Y(0.4)], [X(0.62), Y(0.6)]], { w: 9, seed: "gear", color: "#1a1c26" });
    s.shape(ellipsePts(X(0.62), Y(0.64), M(0.07), M(0.06), 12), { seed: "knob", fill: C.metal, w: 4, smooth: true });
    s.shape(ellipsePts(X(1.0), Y(0.38), M(0.1), M(0.04), 12), { seed: "cup", fill: "#f4ecdb", w: 4 });
  });
  void INK_FINE;
  return { tint: "#3c3a72" };
});

export const VOITURE = [far, street, door, seat, dash, consoleL];
