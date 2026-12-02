// Décor 7 : appartement de luxe. Baie vitrée du sol au plafond, terrasse avec piscine à débordement,
// tours de la ville au loin (illuminées la nuit), salon moderne : canapé bas blanc, table en marbre, lampe arc.
import { Rand } from "../../engine/ink/rng";
import { ceilingLamp, ellipsePts, INK_FINE, layer, LW, P, rect, shade } from "../kit";

const C = { sky: "#bfe0ee", frame: "#2c2e38", floor: "#4a4250", floorLine: "#3a3340", sofa: "#f1ede6", sofaShade: "#d6d0c6", marble: "#f4f1ea", gold: "#d9a842", pool: "#5cc8e0", poolDeep: "#2f93b8", deck: "#c9a27a", deckLine: "#a37c58", glass: "#d9eef7" };

const city = layer("city", { kind: "vertical", x0: -30, x1: 30, y0: -25, y1: 25, z: -60 }, [2400, 2000], 0, 0.7, (s, { X, Y, M }) => {
  const r = new Rand("phCity");
  s.fill(rect(0, 0, 2400, 2000), C.sky);
  s.fill(rect(0, 0, 2400, Y(18)), "#a9d3e6");
  const lit: Array<[number, number]> = [];
  for (let x = -30; x < 30; ) {
    const w = r.range(2.5, 5);
    const h = r.range(-6, 14);
    const col = r.pick(["#c5cde9", "#b8bfe4", "#d6cfe8", "#a9b3de"]);
    const t = s.hand(rect(X(x), Y(h), M(w), Y(-25) - Y(h)), 1.5, `t${x.toFixed(1)}`);
    s.shape(t, { seed: `t${x.toFixed(1)}`, fill: col, w: 1.8, lineOpacity: 0.55 });
    for (let fy = -24; fy < h - 0.8; fy += 1.2) {
      s.fill(rect(X(x + 0.3), Y(fy + 0.6), M(w - 0.6), M(0.45)), "#7f8cc8", 0.6);
      for (let fx = x + 0.4; fx < x + w - 0.5; fx += 0.8) if (r.chance(0.35)) lit.push([fx, fy]);
    }
    x += w + r.range(0, 0.6);
  }
  return {
    tint: "#2f3278",
    lit: (l, { X, Y, M }) => {
      lit.forEach(([fx, fy], i) => l.fill(rect(X(fx), Y(fy + 0.6), M(0.55), M(0.45)), i % 3 ? "#ffd27a" : "#fff0b3", 0.95));
      l.shape(ellipsePts(X(14), Y(20), M(1.4), M(1.4), 20), { seed: "moon", fill: "#fff3cf", w: 2, smooth: true });
      l.dots({ x: 0, y: 0, w: 2400, h: Y(16) }, { n: 80, r: 2.2, color: "#fff7dd", opacity: 0.9, seed: "stars" });
    },
  };
});

// terrasse : platelage bois + piscine à débordement (eau qui brille la nuit)
const terrace = layer("terrace", { kind: "ground", x0: -6, x1: 6, z0: -14, z1: -9.5 }, [2400, 900], 1, 1.1, (s, { X, Y, M }) => {
  s.fill(rect(0, 0, 2400, 900), C.deck);
  for (let x = -6; x < 6; x += 0.14) s.stroke([[X(x), Y(-14)], [X(x), Y(-9.5)]], { w: 1.6, seed: `dk${x.toFixed(2)}`, color: C.deckLine, opacity: 0.6, taper: [0.02, 0.02] });
  const pool = rect(X(-3.5), Y(-13.6), M(6.5), Y(-10.6) - Y(-13.6));
  s.shape(pool, { seed: "pool", fill: C.pool, w: LW });
  s.clipped(pool, () => {
    s.fill(rect(X(-3.5), Y(-13.6), M(6.5), M(0.8)), C.poolDeep, 0.6);
    for (let i = 0; i < 18; i++) {
      const x = -3.3 + (i % 6) * 1.1;
      const z = -13.3 + Math.floor(i / 6) * 0.9;
      s.stroke([[X(x), Y(z)], [X(x + 0.25), Y(z + 0.06)], [X(x + 0.5), Y(z)]], { w: 2.2, seed: `wv${i}`, color: "#e6f8ff", opacity: 0.8 });
    }
  });
  s.outline(rect(X(-3.6), Y(-13.7), M(6.7), Y(-10.5) - Y(-13.7)), { seed: "poolEdge", w: 3, color: "#f1ede6", lineOpacity: 0.9 });
  // transats blancs au bord
  [[-5.0, -12.2], [3.9, -12.0]].forEach(([x, z], i) => s.shape(rect(X(x), Y(z), M(0.7), Y(z + 1.6) - Y(z)), { seed: `lng${i}`, fill: "#f6f3ec", w: 2.4 }));
  return { tint: "#3a3c82", glows: ({ X, Y, M }) => [{ x: X(-0.25), y: Y(-12.1), rx: M(3.6), ry: M(1.6), color: "#5fd8ff", opacity: 0.85 }] };
});

// rambarde en verre au bout de la terrasse
const railing = layer("railing", { kind: "vertical", x0: -6, x1: 6, y0: 0, y1: 1.1, z: -14 }, [2400, 220], 2, 1.0, (s, { X, Y, M }) => {
  s.fill(rect(0, Y(1.0), 2400, M(1.0)), C.glass, 0.22);
  s.stroke([[X(-6), Y(1.02)], [X(6), Y(1.02)]], { w: 4, seed: "rail", color: "#8a90a6" });
  for (let x = -6; x <= 6; x += 1.5) s.stroke([[X(x), Y(1.02)], [X(x), Y(0)]], { w: 2.4, seed: `rp${x}`, color: "#8a90a6" });
  return { tint: "#3a3c82" };
});

// baie vitrée : montants fins, reflets ; la vitre est transparente
const bay = layer("bay", { kind: "vertical", x0: -4.2, x1: 4.2, y0: 0, y1: 3.1, z: -9.5 }, [3360, 1240], 3, 1.6, (s, { X, Y, M }) => {
  [-4.2, -2.1, 0, 2.1, 4.2].forEach((x, i) => s.shape(s.hand(rect(X(x - 0.04), Y(3.1), M(0.08), M(3.1)), 0.3, `mul${i}`), { seed: `mul${i}`, fill: C.frame, w: 2.4 }));
  s.shape(s.hand(rect(X(-4.25), Y(0.06), M(8.5), M(0.06)), 0.3, "sill"), { seed: "sill", fill: C.frame, w: 2.4 });
  s.shape(s.hand(rect(X(-4.25), Y(3.12), M(8.5), M(0.1)), 0.3, "head"), { seed: "head", fill: C.frame, w: 2.4 });
  [-3.6, -1.2, 0.9, 3.0].forEach((x, i) => {
    s.fill([[X(x), Y(3.0)], [X(x + 0.35), Y(3.0)], [X(x - 0.25), Y(0.1)], [X(x - 0.6), Y(0.1)]], "#ffffff", 0.12 + (i % 2) * 0.05);
  });
  return { tint: "#3a3c82" };
});

const sofa = layer("sofa", { kind: "vertical", x0: -2.6, x1: 1.2, y0: 0, y1: 1.6, z: -8.1 }, [1710, 720], 4, 1.6, (s, { X, Y, M }) => {
  // canapé bas, blanc, coussins colorés
  const back = s.hand(rect(X(-2.4), Y(0.72), M(3.2), M(0.34)), 0.5, "back");
  s.shape(back, { seed: "back", fill: C.sofa, w: LW });
  const seat = s.hand(rect(X(-2.45), Y(0.42), M(3.3), M(0.3)), 0.5, "seat");
  s.shape(seat, { seed: "seat", fill: C.sofaShade, w: LW });
  [-2.5, 0.75].forEach((x, i) => s.shape(s.hand(rect(X(x), Y(0.6), M(0.12), M(0.5)), 0.4, `arm${i}`), { seed: `arm${i}`, fill: C.sofa, w: LW }));
  [-2.3, 0.6].forEach((x, i) => s.stroke([[X(x), Y(0.12)], [X(x), Y(0.0)]], { w: 4, seed: `leg${i}`, color: C.gold }));
  [["#e9b94f", -2.1], ["#3a55bf", -1.75], ["#cc4431", 0.4]].forEach(([col, x], i) => {
    const cu = ellipsePts(X(x as number), Y(0.66), M(0.17), M(0.14), 14, -0.2);
    s.shape(cu, { seed: `cu${i}`, fill: col as string, w: 2.6, smooth: true });
  });
  // lampe arc dorée qui passe au-dessus du canapé
  s.shape(ellipsePts(X(1.0), Y(0.05), M(0.2), M(0.06), 12), { seed: "lbase", fill: C.marble, w: 2.4 });
  const arc: P[] = [];
  for (let k = 0; k <= 14; k++) {
    const t = k / 14;
    arc.push([X(1.0 - t * 1.6), Y(0.05 + Math.sin(t * Math.PI * 0.85) * 1.5 + t * 0.1)]);
  }
  s.stroke(arc, { w: 4, seed: "arc", color: C.gold });
  const shadeL: P[] = [[X(-0.78), Y(1.08)], [X(-0.42), Y(1.08)], [X(-0.5), Y(1.24)], [X(-0.7), Y(1.24)]];
  s.shape(shadeL, { seed: "lshade", fill: C.gold, w: 2.4 });
  return {
    tint: "#4f4a8c",
    glows: ({ X, Y, M }) => [{ x: X(-0.6), y: Y(0.9), rx: M(1.0), ry: M(0.7), color: "#ffcf70", opacity: 0.8 }],
    lit: (l, { X, Y }) => l.fill([[X(-0.78), Y(1.08)], [X(-0.42), Y(1.08)], [X(-0.38), Y(1.02)], [X(-0.82), Y(1.02)]], "#fff0b3", 0.95),
  };
});

const table = layer("table", { kind: "vertical", x0: -1.8, x1: 0.6, y0: 0, y1: 0.7, z: -7.1 }, [1080, 315], 6, 1.3, (s, { X, Y, M }) => {
  const top = s.hand([[X(-1.55), Y(0.4)], [X(0.35), Y(0.4)], [X(0.25), Y(0.34)], [X(-1.45), Y(0.34)]], 0.3, "ttop");
  s.shape(top, { seed: "ttop", fill: C.marble, w: LW });
  s.dots({ x: X(-1.5), y: Y(0.4), w: M(1.8), h: M(0.06) }, { n: 20, r: 1.4, color: "#cfc6b5", opacity: 0.7, seed: "tv" });
  s.shape(s.hand(rect(X(-0.75), Y(0.34), M(0.2), M(0.34)), 0.3, "tbase"), { seed: "tbase", fill: C.gold, w: 2.4 });
  // seau à champagne
  s.shape(s.hand([[X(-1.25), Y(0.6)], [X(-1.0), Y(0.6)], [X(-1.03), Y(0.4)], [X(-1.22), Y(0.4)]], 0.3, "bucket"), { seed: "bucket", fill: "#c9ced9", w: 2.2 });
  s.shape([[X(-1.14), Y(0.75)], [X(-1.1), Y(0.75)], [X(-1.08), Y(0.6)], [X(-1.16), Y(0.6)]], { seed: "bottle", fill: "#2f5a45", w: 2 });
  return { tint: "#4f4a8c" };
});

const floor = layer("floor", { kind: "ground", x0: -4.2, x1: 4.2, z0: -9.5, z1: -1.4 }, [2400, 2400], 2, 1.2, (s, { X, Y, M }) => {
  s.fill(rect(0, 0, 2400, 2400), C.floor);
  for (let x = -4.2; x <= 4.2; x += 1.2) s.stroke([[X(x), Y(-9.5)], [X(x), Y(-1.4)]], { w: 1.4, seed: `fl${x.toFixed(1)}`, color: C.floorLine, opacity: 0.8, taper: [0.02, 0.02] });
  // tapis clair + reflets de la baie sur le sol poli
  s.shape(s.hand(rect(X(-2.4), Y(-8.0), M(3.4), Y(-6.2) - Y(-8.0)), 1, "rug"), { seed: "rug", fill: "#e8e1d4", w: LW });
  [-3.6, -1.2, 0.9, 3.0].forEach((x) => s.fill([[X(x), Y(-9.45)], [X(x + 0.6), Y(-9.45)], [X(x + 0.9), Y(-6.5)], [X(x + 0.3), Y(-6.5)]], "#ffffff", 0.08));
  shade(s, [[X(-2.5), Y(-8.12)], [X(0.9), Y(-8.12)], [X(0.95), Y(-7.9)], [X(-2.45), Y(-7.9)]], 0.4);
  return { tint: "#3d3b7c", glows: ({ X, Y, M }) => [{ x: X(-0.6), y: Y(-7.6), rx: M(1.6), ry: M(1.2), color: "#ffcf70", opacity: 0.5 }, { x: X(0), y: Y(-9.3), rx: M(4), ry: M(0.8), color: "#5fd8ff", opacity: 0.35 }] };
});

const ceiling = layer("ceiling", { kind: "ground", x0: -4.2, x1: 4.2, z0: -9.5, z1: -1.4, y: 3.1 }, [1400, 1400], 1, 1.0, (s, m) => {
  const { X, Y, M } = m;
  s.fill(rect(0, 0, 1400, 1400), "#f1eee8");
  for (let x = -3; x <= 3; x += 1.5) for (let z = -8.5; z <= -3; z += 1.8) ceilingLamp(s, m, x, z, 0.08, "#fff3c8", `spot${x}${z}`);
  void X; void Y; void M;
  return { tint: "#45488c" };
});

const foreground = layer("foreground", { kind: "vertical", x0: 0.95, x1: 1.85, y0: 0, y1: 1.6, z: -3.4 }, [700, 1240], 9, 0.9, (s, { X: X0, Y, M }) => {
  const X = (m: number) => X0(m + 0.45);
  // grande plante tropicale floue à droite
  s.blurred(1.8, () => {
    s.stroke([[X(1.1), Y(0.35)], [X(0.95), Y(1.2)]], { w: 6, seed: "stem", color: "#4d7a3c" });
    [[0.85, 1.35, 0.3, -0.5], [1.05, 1.1, 0.26, 0.4], [0.75, 0.95, 0.24, -1.0], [1.2, 0.8, 0.22, 0.9]].forEach(([x, y, rr, rot], i) =>
      s.shape(ellipsePts(X(x), Y(y), M(rr), M(rr * 0.5), 16, rot), { seed: `lf${i}`, fill: i % 2 ? "#6b9a4b" : "#77a852", w: 4.4, smooth: true }),
    );
    s.shape([[X(0.9), Y(0.38)], [X(1.3), Y(0.38)], [X(1.25), Y(0)], [X(0.95), Y(0)]], { seed: "pot", fill: "#2c2e38", w: 5 });
  });
  void INK_FINE;
  return { tint: "#3c3a72" };
});

export const PENTHOUSE = [city, terrace, railing, ceiling, floor, bay, sofa, table, foreground];
