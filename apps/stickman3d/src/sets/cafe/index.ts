// Décor 11 : terrasse de café, pour les scènes à deux (date, crush). Façade du café (auvent rayé, vitrine chaude,
// ardoise sans texte, porte), table bistrot ronde avec deux tasses, deux chaises de profil face à face,
// jardinières, guirlande lumineuse (allumée le soir), un client en fond.
import { ellipsePts, INK_FINE, layer, LW, P, rect, shade } from "../kit";

const C = { facade: "#2f5a45", facadeLight: "#3f7058", stone: "#e7dcc2", glass: "#3b2a3f", warm: "#f1c77a", awningA: "#cc3b33", awningB: "#f4ecdb", wood: "#b97a45", metal: "#2f3a4a", tableTop: "#e9e6df", sidewalk: "#d6c6ab", sidewalkLine: "#b8a888", green: "#6b9a4b", greenDark: "#4d7a3c", sky: "#b6d8e4" };

// rue d'en face au loin (simple, derrière le café on ne voit rien : la façade remplit le fond)
const facade = layer("facade", { kind: "vertical", x0: -4.4, x1: 4.4, y0: 0, y1: 4.6, z: -10 }, [3520, 1840], 3, 1.6, (s, { X, Y, M }) => {
  s.fill(rect(0, 0, 3520, 1840), C.stone);
  s.ticks({ x: 0, y: 0, w: 3520, h: 1840 }, { n: 600, len: 10, angle: 90, spread: 30, w: 1.5, opacity: 0.25, seed: "st" });
  // devanture verte
  const front = s.hand(rect(X(-3.2), Y(3.0), M(6.4), M(3.0)), 0.8, "front");
  s.shape(front, { seed: "front", fill: C.facade, w: LW });
  // vitrines et intérieur chaud (comptoir, lampes)
  const wins: P[][] = [rect(X(-2.9), Y(2.3), M(2.2), M(1.6)), rect(X(0.9), Y(2.3), M(2.0), M(1.6))];
  wins.forEach((w, i) => {
    s.shape(w, { seed: `win${i}`, fill: C.glass, w: LW });
    s.clipped(w, () => {
      s.fill(rect(X(-3), Y(1.25), M(6), M(0.6)), "#7a4a35");
      s.fill(rect(X(-3), Y(1.3), M(6), M(0.05)), "#e9b94f");
      [-2.4, -1.4, 1.4, 2.4].forEach((lx, k) => s.shape([[X(lx - 0.12), Y(2.0)], [X(lx + 0.12), Y(2.0)], [X(lx + 0.06), Y(2.12)], [X(lx - 0.06), Y(2.12)]], { seed: `lamp${i}${k}`, fill: "#e9b94f", w: 1.6 }));
      s.fill([[X(-2.6 + i * 3.7), Y(2.3)], [X(-2.4 + i * 3.7), Y(2.3)], [X(-2.9 + i * 3.7), Y(0.7)], [X(-3.1 + i * 3.7), Y(0.7)]], "#ffffff", 0.14);
    });
  });
  // porte vitrée
  const door = s.hand(rect(X(-0.45), Y(2.4), M(1.0), M(2.4)), 0.5, "door");
  s.shape(door, { seed: "door", fill: C.facadeLight, w: LW });
  s.shape(rect(X(-0.33), Y(2.25), M(0.76), M(1.4)), { seed: "doorG", fill: C.glass, w: 2.4 });
  s.shape(s.hand(rect(X(0.38), Y(1.25), M(0.04), M(0.25)), 0.2, "dh"), { seed: "dh", fill: "#e9b94f", w: 1.8 });
  // auvent rayé avec lambrequin festonné
  const aw: P[] = [[X(-3.4), Y(3.35)], [X(3.4), Y(3.35)], [X(3.7), Y(2.85)], [X(-3.7), Y(2.85)]];
  s.shape(aw, { seed: "aw", fill: C.awningB, w: LW });
  s.clipped(aw, () => {
    for (let x = -3.7; x < 3.7; x += 0.5) s.fill([[X(x), Y(3.4)], [X(x + 0.25), Y(3.4)], [X(x + 0.25), Y(2.8)], [X(x), Y(2.8)]], C.awningA);
  });
  for (let x = -3.7; x < 3.7; x += 0.25) {
    const sc: P[] = [];
    for (let k = 0; k <= 6; k++) sc.push([X(x + (k / 6) * 0.25), Y(2.85 - Math.sin((k / 6) * Math.PI) * 0.12)]);
    s.shape([...sc], { seed: `sc${x.toFixed(2)}`, fill: Math.round((x + 3.7) / 0.25) % 2 ? C.awningA : C.awningB, w: 2, smooth: true });
  }
  shade(s, [[X(-3.2), Y(2.84)], [X(3.2), Y(2.84)], [X(3.2), Y(2.3)], [X(-3.2), Y(2.6)]], 0.35);
  // ardoise à menu (gribouillis, pas de texte)
  const slate = s.hand(rect(X(3.25), Y(1.3), M(0.6), M(0.85)), 0.4, "slate");
  s.shape(slate, { seed: "slate", fill: "#2a2a2e", w: LW });
  for (let k = 0; k < 6; k++) s.stroke([[X(3.33), Y(1.15 - k * 0.11)], [X(3.33 + 0.2 + (k % 3) * 0.08), Y(1.16 - k * 0.11)]], { w: 2, seed: `chalk${k}`, color: "#f3ede2", opacity: 0.85 });
  // étages au-dessus : fenêtres
  [-2.6, -0.9, 0.8, 2.5].forEach((x, i) => {
    const w = s.hand(rect(X(x), Y(4.55), M(0.7), M(1.0)), 0.5, `up${i}`);
    s.shape(w, { seed: `up${i}`, fill: "#2b3a86", w: LW * 0.8 });
  });
  return {
    glows: ({ X, Y, M }) => [
      { x: X(-1.8), y: Y(1.5), rx: M(1.8), ry: M(1.2), color: "#ffc070", opacity: 0.85 },
      { x: X(1.9), y: Y(1.5), rx: M(1.6), ry: M(1.2), color: "#ffc070", opacity: 0.85 },
    ],
    lit: (l, { X, Y, M }) => {
      wins.forEach((w) => l.fill(w, "#ffcf80", 0.35));
      [-2.6, 0.8].forEach((x) => l.fill(rect(X(x + 0.05), Y(4.5), M(0.6), M(0.9)), "#ffd98f", 0.85));
    },
  };
});

// guirlande lumineuse au-dessus de la terrasse
const lights = layer("lights", { kind: "vertical", x0: -3, x1: 3.6, y0: 2.2, y1: 3.2, z: -8.2 }, [2640, 400], 4, 1.4, (s, { X, Y, M }) => {
  const pts: P[] = [];
  for (let k = 0; k <= 30; k++) {
    const x = -3 + (k / 30) * 6.6;
    pts.push([X(x), Y(3.0 - Math.sin(((x + 3) / 3.3) * Math.PI) ** 2 * 0.45)]);
  }
  s.stroke(pts, { w: 2.2, seed: "wire", color: "#2a2a2e" });
  const bulbs: P[] = pts.filter((_, k) => k % 2 === 0);
  bulbs.forEach((p, i) => s.shape(ellipsePts(p[0], p[1] + 10, M(0.04), M(0.05), 10), { seed: `bulb${i}`, fill: "#f3ede2", w: 1.6, smooth: true }));
  return {
    glows: ({ M }) => bulbs.map((p) => ({ x: p[0], y: p[1] + 10, rx: M(0.25), ry: M(0.25), color: "#ffd98a", opacity: 0.9 })),
    lit: (l, { M }) => bulbs.forEach((p, i) => l.shape(ellipsePts(p[0], p[1] + 10, M(0.04), M(0.05), 10), { seed: `bOn${i}`, fill: "#fff0b3", w: 1.6, smooth: true })),
  };
});

// chaises de bistrot (vues de profil, derrière les personnages)
const chairs = layer("chairs", { kind: "vertical", x0: -1.2, x1: 1.8, y0: 0, y1: 1.1, z: -7.62 }, [1200, 440], 4, 1.4, (s, { X, Y, M }) => {
  [[-0.42, -1], [1.02, 1]].forEach(([cx, dir], i) => {
    // dossier du côté opposé à la table, assise, pieds
    const bx = cx - dir * 0.2;
    s.stroke([[X(bx), Y(0.46)], [X(bx - dir * 0.04), Y(0.95)]], { w: 5, seed: `cb${i}`, color: C.metal });
    s.shape(ellipsePts(X(bx - dir * 0.04), Y(0.86), M(0.06), M(0.11), 12), { seed: `cbo${i}`, fill: C.wood, w: 2.4, smooth: true });
    s.shape(s.hand(rect(X(cx - 0.22), Y(0.48), M(0.44), M(0.05)), 0.3, `cs${i}`), { seed: `cs${i}`, fill: C.wood, w: 2.6 });
    [[-0.18, -0.22], [0.18, 0.22]].forEach(([a, b], k) => s.stroke([[X(cx + a), Y(0.44)], [X(cx + b), Y(0)]], { w: 4, seed: `cl${i}${k}`, color: C.metal }));
  });
});

// table bistrot ronde (devant les personnages) : plateau vu un peu du dessus, pied central, deux tasses
const table = layer("table", { kind: "vertical", x0: -0.3, x1: 0.9, y0: 0, y1: 1.0, z: -7.3 }, [600, 500], 6, 1.3, (s, { X, Y, M }) => {
  s.stroke([[X(0.3), Y(0.72)], [X(0.3), Y(0.06)]], { w: 6, seed: "foot", color: C.metal });
  s.shape(ellipsePts(X(0.3), Y(0.03), M(0.22), M(0.03), 14), { seed: "base", fill: C.metal, w: 2.4 });
  const top = ellipsePts(X(0.3), Y(0.75), M(0.36), M(0.05), 24);
  s.shape(top, { seed: "top", fill: C.tableTop, w: LW, smooth: true });
  s.stroke([[X(-0.06), Y(0.74)], [X(0.66), Y(0.74)]], { w: 3, seed: "edge", color: "#c9ced9" });
  [[0.12, 0], [0.48, 1]].forEach(([x, i]) => {
    s.shape(s.hand(rect(X(x - 0.04), Y(0.84), M(0.08), M(0.08)), 0.2, `cup${i}`), { seed: `cup${i}`, fill: "#fbfaf5", w: 1.8 });
    s.stroke([[X(x + (i ? -0.04 : 0.04)), Y(0.82)], [X(x + (i ? -0.07 : 0.07)), Y(0.8)], [X(x + (i ? -0.04 : 0.04)), Y(0.78)]], { w: 1.6, seed: `ch${i}` });
    s.shape(ellipsePts(X(x), Y(0.765), M(0.07), M(0.012), 10), { seed: `sau${i}`, fill: "#fbfaf5", w: 1.4 });
  });
  return { glows: ({ X, Y, M }) => [{ x: X(0.3), y: Y(0.8), rx: M(0.5), ry: M(0.25), color: "#ffd98a", opacity: 0.5 }] };
});

// jardinières en bord de terrasse
const planters = layer("planters", { kind: "vertical", x0: -3.6, x1: 3.6, y0: 0, y1: 1.0, z: -8.7 }, [2880, 400], 4, 1.4, (s, { X, Y, M }) => {
  [-2.8, 2.3].forEach((x, i) => {
    const box = s.hand(rect(X(x), Y(0.45), M(1.1), M(0.45)), 0.4, `pb${i}`);
    s.shape(box, { seed: `pb${i}`, fill: C.wood, w: LW });
    for (let k = 0; k < 6; k++) s.shape(ellipsePts(X(x + 0.1 + k * 0.18), Y(0.55 + (k % 2) * 0.06), M(0.13), M(0.12), 12), { seed: `pl${i}${k}`, fill: k % 2 ? C.green : C.greenDark, w: 2, smooth: true });
    s.clipped(box, () => shade(s, rect(X(x + 0.7), Y(0.5), M(0.5), M(0.5)), 0.35));
  });
});

const ground = layer("ground", { kind: "ground", x0: -4.4, x1: 4.4, z0: -10, z1: -1.4 }, [2600, 2400], 2, 1.2, (s, { X, Y, M }) => {
  s.fill(rect(0, 0, 2600, 2400), C.sidewalk);
  for (let x = -4.4; x <= 4.4; x += 0.9) s.stroke([[X(x), Y(-10)], [X(x), Y(-1.4)]], { w: 1.8, seed: `sx${x.toFixed(1)}`, color: C.sidewalkLine, opacity: 0.7 });
  for (let z = -10; z <= -1.4; z += 0.6) s.stroke([[X(-4.4), Y(z)], [X(4.4), Y(z)]], { w: 1.6, seed: `sz${z.toFixed(1)}`, color: C.sidewalkLine, opacity: 0.6 });
  s.ticks({ x: 0, y: 0, w: 2600, h: 2400 }, { n: 600, len: 14, angle: 90, spread: 20, w: 1.6, opacity: 0.3, seed: "sg" });
  shade(s, rect(0, 0, 2600, Y(-9.2)), 0.4);
  void INK_FINE;
  return { glows: ({ X, Y, M }) => [{ x: X(0), y: Y(-8.8), rx: M(3.6), ry: M(1.2), color: "#ffc070", opacity: 0.55 }, { x: X(0.3), y: Y(-7.4), rx: M(1.6), ry: M(1.0), color: "#ffd98a", opacity: 0.45 }] };
});

export const CAFE = [ground, facade, planters, lights, chairs, table];
