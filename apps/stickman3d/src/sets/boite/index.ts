// Décor 10 : boîte de nuit. Mur de LED, cabine du DJ (silhouette, casque, platines), faisceaux colorés,
// boule à facettes, foule en silhouettes, piste à dalles lumineuses.
// « night » = la fête (tout s'allume) ; « day » = lumières de service allumées, salle vide et terne.
import { Rand } from "../../engine/ink/rng";
import { ellipsePts, layer, LW, P, rect, shade } from "../kit";

const C = { wall: "#2a2540", panel: "#3a3358", booth: "#1c1a2a", boothTop: "#2f2b45", crowd: "#1a1630", crowd2: "#251f40", floor: "#2b2640", tile: "#3a3358", ceiling: "#221e36", metal: "#a3a9ba" };
const NEON = ["#ff4fa8", "#4fd8ff", "#b46bff", "#ffd84a", "#5fff9a"];
const PARTY = "#ffffff";

const wall = layer("wall", { kind: "vertical", x0: -4.2, x1: 4.2, y0: 0, y1: 3.4, z: -10 }, [3360, 1360], 3, 1.6, (s, { X, Y, M }, mode, r) => {
  s.fill(rect(0, 0, 3360, 1360), C.wall);
  // mur de LED : grille de carrés
  const leds: Array<[P[], string]> = [];
  for (let x = -4.1; x < 4.1; x += 0.3)
    for (let y = 1.35; y < 3.3; y += 0.3) {
      const sq = rect(X(x), Y(y + 0.24), M(0.24), M(0.24));
      s.fill(sq, C.panel);
      leds.push([sq, NEON[Math.floor(Math.abs(Math.sin(x * 3.1 + y * 5.7)) * NEON.length) % NEON.length]]);
    }
  // cabine du DJ : comptoir, platines, silhouette avec casque et bras levé
  const booth = s.hand(rect(X(-1.1), Y(1.25), M(2.2), M(1.25)), 0.5, "booth");
  s.shape(booth, { seed: "booth", fill: C.booth, w: LW });
  s.shape(s.hand(rect(X(-1.15), Y(1.32), M(2.3), M(0.07)), 0.3, "boothTop"), { seed: "boothTop", fill: C.boothTop, w: 2.4 });
  [-0.55, 0.55].forEach((x, i) => s.shape(ellipsePts(X(x), Y(1.36), M(0.2), M(0.04), 16), { seed: `deck${i}`, fill: "#3b3a44", w: 2 }));
  const dj: P[] = [[X(-0.25), Y(1.32)], [X(0.25), Y(1.32)], [X(0.28), Y(1.8)], [X(0.15), Y(1.95)], [X(0.0), Y(1.97)], [X(-0.15), Y(1.95)], [X(-0.28), Y(1.8)]];
  s.shape(dj, { seed: "dj", fill: "#120f20", w: 2.6, smooth: true });
  s.shape(ellipsePts(X(0), Y(2.12), M(0.17), M(0.17), 16), { seed: "djHead", fill: "#120f20", w: 2.6, smooth: true });
  s.stroke([[X(-0.18), Y(2.12)], [X(-0.15), Y(2.3)], [X(0.15), Y(2.3)], [X(0.18), Y(2.12)]], { w: 4, seed: "phones", color: "#ff4fa8" });
  s.stroke([[X(0.25), Y(1.8)], [X(0.45), Y(2.2)], [X(0.5), Y(2.5)]], { w: 9, seed: "djArm", color: "#120f20" });
  s.clipped(booth, () => {
    for (let x = -1.0; x < 1.1; x += 0.2) s.stroke([[X(x), Y(0.6)], [X(x + 0.1), Y(0.6)]], { w: 4, seed: `eq${x.toFixed(1)}`, color: NEON[Math.floor((x + 1) * 5) % NEON.length], opacity: 0.6 });
  });
  void r;
  return {
    tint: mode === "night" ? PARTY : "#c9c4d8",
    lit: (l) => {
      leds.forEach(([sq, col]) => l.fill(sq, col, 0.55));
      l.stroke([[X(-1.0), Y(0.6)], [X(1.0), Y(0.6)]], { w: 6, seed: "eqLit", color: "#ff4fa8", opacity: 0.8 });
    },
    glows: ({ X, Y, M }) => [
      { x: X(0), y: Y(2.3), rx: M(4), ry: M(1.4), color: "#b46bff", opacity: 0.6 },
      { x: X(-2.5), y: Y(2), rx: M(1.6), ry: M(1.6), color: "#ff4fa8", opacity: 0.5 },
      { x: X(2.5), y: Y(2), rx: M(1.6), ry: M(1.6), color: "#4fd8ff", opacity: 0.5 },
    ],
  };
});

// faisceaux lumineux (seulement pendant la fête) : triangles colorés translucides depuis le plafond
const beams = layer("beams", { kind: "vertical", x0: -4.2, x1: 4.2, y0: 0, y1: 3.4, z: -9.2 }, [1680, 680], 4, 1.0, (s, { X, Y }, mode) => {
  if (mode === "night") {
    [[-2.5, "#ff4fa8", -1.0], [-0.8, "#4fd8ff", 0.6], [1.2, "#b46bff", -0.4], [2.8, "#5fff9a", 1.4]].forEach(([x, col, to]) => {
      s.fill([[X(x as number), Y(3.4)], [X((x as number) + 0.12), Y(3.4)], [X((x as number) + (to as number) + 0.6), Y(0)], [X((x as number) + (to as number) - 0.4), Y(0)]], col as string, 0.22);
    });
  }
  return { tint: PARTY };
});

// foule en silhouettes (bras levés), devant la cabine
const crowd = layer("crowd", { kind: "vertical", x0: -4.2, x1: 4.2, y0: 0, y1: 2.2, z: -8.6 }, [3360, 880], 4, 1.6, (s, { X, Y, M }, mode) => {
  if (mode !== "night") return { tint: PARTY };
  const r = new Rand("crowd");
  for (let i = 0; i < 22; i++) {
    const x = -4 + i * 0.38 + r.range(-0.08, 0.08);
    // passage au centre : on voit le DJ derrière la foule
    if (Math.abs(x) < 1.05) continue;
    const h = r.range(1.45, 1.75);
    const col = i % 2 ? C.crowd : C.crowd2;
    const body: P[] = [[X(x - 0.19), Y(0)], [X(x + 0.19), Y(0)], [X(x + 0.2), Y(h - 0.45)], [X(x + 0.12), Y(h - 0.32)], [X(x - 0.12), Y(h - 0.32)], [X(x - 0.2), Y(h - 0.45)]];
    s.shape(body, { seed: `cb${i}`, fill: col, w: 2.2, smooth: true });
    s.shape(ellipsePts(X(x), Y(h - 0.15), M(0.15), M(0.15), 14), { seed: `ch${i}`, fill: col, w: 2.2, smooth: true });
    if (r.chance(0.55)) {
      const sd = r.chance(0.5) ? 1 : -1;
      s.stroke([[X(x + sd * 0.16), Y(h - 0.42)], [X(x + sd * 0.3), Y(h + 0.05)], [X(x + sd * 0.26), Y(h + 0.3)]], { w: 8, seed: `ca${i}`, color: col });
    }
    // liseré néon sur les contours (contre-jour)
    s.stroke([[X(x - 0.12), Y(h - 0.02)], [X(x), Y(h + 0.01)], [X(x + 0.12), Y(h - 0.02)]], { w: 2.4, seed: `cr${i}`, color: NEON[i % NEON.length], opacity: 0.8 });
  }
  return { tint: PARTY };
});

const floor = layer("floor", { kind: "ground", x0: -4.2, x1: 4.2, z0: -10, z1: -1.4 }, [2400, 2400], 2, 1.2, (s, { X, Y, M }, mode) => {
  s.fill(rect(0, 0, 2400, 2400), C.floor);
  const tiles: Array<[P[], string]> = [];
  for (let x = -3.6, i = 0; x < 3.6; x += 0.6, i++)
    for (let z = -9.4, j = 0; z < -2.4; z += 0.6, j++) {
      const t = rect(X(x + 0.02), Y(z + 0.02), M(0.56), Y(z + 0.58) - Y(z + 0.02));
      s.fill(t, C.tile);
      tiles.push([t, NEON[(i * 3 + j * 2) % NEON.length]]);
    }
  shade(s, rect(0, 0, 2400, Y(-9.2)), 0.4);
  return {
    tint: mode === "night" ? PARTY : "#c9c4d8",
    lit: (l) => tiles.forEach(([t, col], k) => (k % 3 ? null : l.fill(t, col, 0.55))),
    glows: ({ X, Y, M }) => [{ x: X(0), y: Y(-7), rx: M(3.4), ry: M(3), color: "#b46bff", opacity: 0.45 }],
  };
});

const ceiling = layer("ceiling", { kind: "ground", x0: -4.2, x1: 4.2, z0: -10, z1: -1.4, y: 3.4 }, [1400, 1400], 1, 1.0, (s, { X, Y, M }, mode) => {
  s.fill(rect(0, 0, 1400, 1400), C.ceiling);
  for (let x = -4; x <= 4; x += 1) s.stroke([[X(x), Y(-10)], [X(x), Y(-1.4)]], { w: 3, seed: `tr${x}`, color: "#3b3a44" });
  // boule à facettes
  const ball = ellipsePts(X(0), Y(-6.5), M(0.35), M(0.35), 20);
  s.shape(ball, { seed: "ball", fill: "#c9ced9", w: LW, smooth: true });
  s.clipped(ball, () => {
    for (let k = -4; k <= 4; k++) {
      s.stroke([[X(k * 0.08), Y(-6.85)], [X(k * 0.08), Y(-6.15)]], { w: 1.4, seed: `bv${k}`, color: "#8a90a6" });
      s.stroke([[X(-0.35), Y(-6.5 + k * 0.08)], [X(0.35), Y(-6.5 + k * 0.08)]], { w: 1.4, seed: `bh${k}`, color: "#8a90a6" });
    }
  });
  return {
    tint: mode === "night" ? PARTY : "#c9c4d8",
    lit: (l) => {
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39;
        const d = 0.6 + (i % 7) * 0.45;
        l.fill(ellipsePts(X(Math.cos(a) * d), Y(-6.5 + Math.sin(a) * d), M(0.05), M(0.05), 6), "#ffffff", 0.9);
      }
    },
  };
});

export const BOITE = [ceiling, floor, wall, beams, crowd];
