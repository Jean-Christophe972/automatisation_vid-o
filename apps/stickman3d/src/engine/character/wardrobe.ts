// Garde-robe en calques : coiffures, chapeaux, vêtements et détails, pour tous les personnages
// (même squelette et même trait que le héros). Chaque élément est un Accessory placé sur un calque.
import { INK, INK_FINE } from "../ink/ink";
import { Accessory, DrawCtx } from "./draw";
import { add, BODY, V } from "./rig";

type Pt = [number, number];

/** point du contour de la tête (angle en radians, k = rayon relatif) dans le repère du visage */
const hp = (c: DrawCtx, a: number, k = 1, dy = 0): V => c.F(Math.cos(a) * BODY.headRx * k, Math.sin(a) * BODY.headRy * k + dy);
const arc = (c: DrawCtx, a0: number, a1: number, k: number | ((a: number, i: number) => number), n = 24, dy = 0): V[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return hp(c, a, typeof k === "number" ? k : k(a, i), dy);
  });
const face = (c: DrawCtx, pts: Pt[]): V[] => pts.map(([x, y]) => c.F(x, y));
const torso = (c: DrawCtx, pts: Pt[]): V[] => pts.map(([x, y]) => c.TP(x, y));

/** forme encrée avec ombre côté droit, comme le reste du personnage */
const ink = (c: DrawCtx, pts: V[], fill: string, key: string, o: { w?: number; smooth?: boolean; shade?: number; noLine?: boolean } = {}) => {
  const pp = pts.map(c.T);
  c.s.shape(pp, { seed: `${c.seed}${key}`, fill, noLine: true, smooth: o.smooth ?? true, cut: 0.5, misreg: 1 });
  if ((o.shade ?? 0.35) > 0) c.s.clipped(pp, () => c.shadeFill(face(c, [[16, 60], [60, 60], [60, -60], [20, -60]]).map(c.T), (o.shade ?? 0.35) * 0.75));
  if (!o.noLine) c.s.outline(pp, { seed: `${c.seed}${key}O`, w: o.w ?? 4.2, smooth: o.smooth ?? true, gaps: 0.1 });
};
const strokes = (c: DrawCtx, lines: Pt[][], key: string, color = INK_FINE, w = 1.6, opacity = 0.7, frame: "face" | "torso" = "face") =>
  lines.forEach((l, i) =>
    c.s.stroke((frame === "face" ? face(c, l) : torso(c, l)).map(c.T), { w, seed: `${c.seed}${key}${i}`, color, opacity, taper: [0.25, 0.5] }),
  );

// ---------- coiffures ----------

/** cheveux longs : masse derrière la tête jusqu'aux épaules + frange et mèches devant */
export const LONG_HAIR = (color: string): Accessory[] => [
  {
    name: "cheveux longs (dos)",
    layer: "behindHead",
    draw: (c) => {
      const pts = [...arc(c, -0.05, Math.PI + 0.05, 1.12), ...face(c, [[-34, -14], [-36, -36], [-27, -46], [-14, -40], [14, -40], [27, -46], [36, -36], [34, -14]])];
      ink(c, pts, color, "hairL", { shade: 0.3 });
      strokes(c, [[[-30, -12], [-31, -34]], [[30, -12], [31, -36]], [[-25, -20], [-24, -40]]], "hairLs");
    },
  },
  {
    name: "cheveux longs (frange)",
    layer: "head",
    draw: (c) => {
      const fringe: Pt[] = [];
      for (let i = 0; i <= 8; i++) {
        const x = 27 - (54 * i) / 8;
        fringe.push([x, i % 2 ? 13.5 : 18.5]);
      }
      const pts = [...arc(c, 0.28, Math.PI - 0.28, 1.08), ...face(c, fringe.reverse())];
      ink(c, pts, color, "hairF", { shade: 0.3 });
      // mèches qui encadrent le visage
      ink(c, face(c, [[-31, 10], [-26, 12], [-25, -12], [-29, -22], [-32.5, -4]]), color, "hairSl", { shade: 0.2, w: 3.6 });
      ink(c, face(c, [[31, 10], [26, 12], [25, -12], [29, -22], [32.5, -4]]), color, "hairSr", { shade: 0.45, w: 3.6 });
      strokes(c, [[[-8, 28], [-2, 19]], [[6, 29], [10, 20]], [[-18, 24], [-15, 17]]], "hairFs", "#ffffff", 1.6, 0.35);
    },
  },
];

/** cheveux courts en bataille */
export const MESSY_HAIR = (color: string): Accessory => ({
  name: "cheveux en bataille",
  layer: "head",
  draw: (c) => {
    const top = arc(c, 0.22, Math.PI - 0.22, (_, i) => 1.07 + (i % 2 ? 0.1 : -0.02), 18);
    const bottom = face(c, [[-28, 13], [-20, 19], [-14, 16], [-6, 21], [2, 17], [10, 21], [17, 17], [24, 19], [28, 13]]).reverse();
    ink(c, [...top, ...bottom], color, "messy", { smooth: false, shade: 0.3 });
    strokes(c, [[[-10, 26], [-4, 21]], [[8, 27], [12, 22]]], "messyS", "#ffffff", 1.5, 0.3);
  },
});

/** crâne dégarni : touffes sur les côtés et quelques mèches rabattues */
export const BALDING = (color: string): Accessory => ({
  name: "crâne dégarni",
  layer: "head",
  draw: (c) => {
    ([-1, 1] as const).forEach((sd) => {
      const a0 = sd === 1 ? -0.35 : Math.PI - 0.55;
      const a1 = sd === 1 ? 0.55 : Math.PI + 0.35;
      const outer = arc(c, a0, a1, 1.07, 10);
      const inner = arc(c, a1, a0, 0.9, 10);
      ink(c, [...outer, ...inner], color, `bald${sd}`, { shade: sd === 1 ? 0.45 : 0.15, w: 3.6 });
    });
    strokes(c, [[[-16, 25.5], [-2, 28.5], [14, 26.5]], [[-12, 22.5], [2, 25.6], [16, 23.6]]], "comb", color, 2.2, 0.9);
  },
});

/** chignon : calotte lisse devant, chignon derrière le haut du crâne */
export const BUN = (color: string): Accessory[] => [
  {
    name: "chignon",
    layer: "behindHead",
    draw: (c) => {
      const ctr = hp(c, Math.PI / 2, 1.16);
      const pts = Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2;
        return add(ctr, [Math.cos(a) * 10.5, Math.sin(a) * 9]);
      });
      ink(c, pts, color, "bun", { shade: 0.3 });
      strokes(c, [[[-6, BODY.headRy * 1.16 + 3], [5, BODY.headRy * 1.16 - 2]]], "bunS");
    },
  },
  {
    name: "calotte",
    layer: "head",
    draw: (c) => {
      ink(c, [...arc(c, 0.18, Math.PI - 0.18, 1.05), ...face(c, [[-27, 12], [-12, 19.5], [-2, 22], [10, 20.5], [27, 12]])], color, "cap", { shade: 0.3 });
      strokes(c, [[[-2, 22], [-4, 29]], [[-14, 19], [-12, 26]], [[10, 20], [12, 27]]], "capS");
    },
  },
];

/** raie sur le côté, coupe nette */
export const SIDE_PART = (color: string): Accessory => ({
  name: "raie sur le côté",
  layer: "head",
  draw: (c) => {
    const pts = [...arc(c, 0.2, Math.PI - 0.2, 1.06), ...face(c, [[-28, 11], [-16, 17], [-8, 23], [4, 19], [16, 17], [28, 11]])];
    ink(c, pts, color, "side", { shade: 0.3 });
    strokes(c, [[[-8, 23], [-9, 30.5]], [[-6, 22], [8, 29], [18, 25]]], "sideS", "#ffffff", 1.5, 0.3);
  },
});

/** cheveux plaqués en arrière, brillants */
export const SLICKED = (color: string): Accessory => ({
  name: "cheveux plaqués",
  layer: "head",
  draw: (c) => {
    const pts = [...arc(c, 0.22, Math.PI - 0.22, 1.05), ...face(c, [[-28, 12], [-10, 19], [0, 20.5], [10, 19], [28, 12]])];
    ink(c, pts, color, "slick", { shade: 0.3 });
    strokes(c, [[[-14, 20], [-10, 28], [-2, 31]], [[0, 21], [6, 28], [14, 29]], [[12, 19], [18, 24], [24, 24]]], "slickS", "#fff6d8", 2, 0.75);
  },
});

/** cheveux bouclés en volume */
export const CURLY = (color: string): Accessory[] => [
  {
    name: "boucles (volume)",
    layer: "behindHead",
    draw: (c) => {
      const pts = arc(c, -0.35, Math.PI + 0.35, (a) => 1.2 + 0.05 * Math.sin(a * 16), 40);
      ink(c, [...pts, ...face(c, [[-30, -6], [30, -6]]).reverse()], color, "curlB", { shade: 0.3 });
    },
  },
  {
    name: "boucles (devant)",
    layer: "head",
    draw: (c) => {
      const top = arc(c, 0.15, Math.PI - 0.15, (a) => 1.1 + 0.04 * Math.sin(a * 18), 30);
      const bottom: Pt[] = [];
      for (let i = 0; i <= 10; i++) bottom.push([-28 + 5.6 * i, 13 + (i % 2 ? 4 : 0)]);
      ink(c, [...top, ...face(c, bottom)], color, "curlF", { shade: 0.3 });
      strokes(c, [[[-14, 22], [-11, 24], [-9, 21]], [[4, 25], [7, 27], [9, 24]], [[16, 20], [19, 22], [21, 19]]], "curlS", "#ffffff", 1.4, 0.3);
    },
  },
];

/** queue de cheval */
export const PONYTAIL = (color: string): Accessory[] => [
  {
    name: "queue de cheval",
    layer: "behindHead",
    draw: (c) => {
      ink(c, face(c, [[22, 22], [34, 20], [42, 4], [40, -18], [33, -28], [31, -10], [27, 6]]), color, "pony", { shade: 0.4 });
    },
  },
  {
    name: "calotte",
    layer: "head",
    draw: (c) => {
      ink(c, [...arc(c, 0.2, Math.PI - 0.2, 1.05), ...face(c, [[-28, 11], [-12, 18], [0, 20], [12, 18], [28, 11]])], color, "ponyF", { shade: 0.3 });
      ink(c, face(c, [[24, 16], [29, 18], [30, 12], [25, 11]]), "#d6484f", "scrunch", { w: 3, shade: 0.2 });
    },
  },
];

// ---------- chapeaux ----------

export const BEANIE = (color: string, dark: string): Accessory => ({
  name: "bonnet",
  layer: "head",
  draw: (c) => {
    ink(c, [...arc(c, 0.15, Math.PI - 0.15, 1.1), ...face(c, [[-30, 15], [30, 15]])], color, "beanie", { shade: 0.35 });
    const band = face(c, [[-31.5, 9], [31.5, 9], [31, 17], [-31, 17]]);
    ink(c, band, dark, "beanieB", { smooth: false, shade: 0.4 });
    for (let i = 0; i < 9; i++) strokes(c, [[[-26 + i * 6.5, 10], [-26 + i * 6.5, 16]]], `rib${i}`, INK, 1.4, 0.5);
    const pom = hp(c, Math.PI / 2, 1.2);
    ink(c, Array.from({ length: 16 }, (_, i) => add(pom, [Math.cos((i / 16) * 6.283) * 5.5, Math.sin((i / 16) * 6.283) * 5])), dark, "pom", { shade: 0.3 });
  },
});

/** casquette d'agent (générique, sans aucun insigne réel) */
export const OFFICER_CAP = (color: string): Accessory => ({
  name: "casquette d'agent",
  layer: "head",
  draw: (c) => {
    ink(c, face(c, [[-27, 19], [27, 19], [36, 34], [32, 38], [-32, 38], [-36, 34]]), color, "ocap", { shade: 0.35 });
    ink(c, face(c, [[-27.5, 15.5], [27.5, 15.5], [27.5, 20], [-27.5, 20]]), "#1b1d26", "oband", { smooth: false, shade: 0 });
    ink(c, face(c, [[-19, 16], [19, 16], [15, 11.5], [0, 10.5], [-15, 11.5]]), "#15161c", "ovisor", { shade: 0 });
    const b = c.F(0, 27);
    const star = Array.from({ length: 10 }, (_, i) => {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 2.2 : 5;
      return add(b, [Math.cos(a) * r, Math.sin(a) * r]);
    });
    ink(c, star, "#e7b94e", "ostar", { smooth: false, w: 2.4, shade: 0.2 });
  },
});

// ---------- visage ----------

export const MOUSTACHE = (color: string): Accessory => ({
  name: "moustache",
  layer: "head",
  draw: (c) => {
    const x = c.faceX;
    ink(c, face(c, [[x, -7.5], [x - 4, -6], [x - 10, -8.5], [x - 12.5, -12.5], [x - 7, -11], [x, -10], [x + 7, -11], [x + 12.5, -12.5], [x + 10, -8.5], [x + 4, -6]]), color, "must", { w: 3.4, shade: 0.3 });
  },
});

export const SUNGLASSES: Accessory = {
  name: "lunettes de soleil",
  layer: "head",
  draw: (c) => {
    (["A", "B"] as const).forEach((id) => {
      const e = c.eyes[id];
      const pts = face(c, [[e.x - 8.5, e.y + 6.5], [e.x + 8.5, e.y + 6.5], [e.x + 8, e.y - 3], [e.x + 3, e.y - 7], [e.x - 4, e.y - 7], [e.x - 8.2, e.y - 2]]);
      ink(c, pts, "#1d1f2b", `sun${id}`, { shade: 0, w: 3.6 });
      strokes(c, [[[e.x - 5, e.y + 3.5], [e.x - 1, e.y - 1]]], `sunH${id}`, "#ffffff", 2, 0.6);
    });
    strokes(c, [[[c.eyes.A.x + 8.5, c.eyes.A.y + 4], [(c.eyes.A.x + c.eyes.B.x) / 2, c.eyes.A.y + 5], [c.eyes.B.x - 8.5, c.eyes.B.y + 4]]], "sunBr", INK, 3, 1);
  },
};

export const EARRINGS = (color = "#e7b94e"): Accessory => ({
  name: "boucles d'oreilles",
  layer: "head",
  draw: (c) => {
    [-1, 1].forEach((sd) => {
      const p = c.F(sd * (BODY.headRx - 1.5), -7);
      ink(c, Array.from({ length: 12 }, (_, i) => add(p, [Math.cos((i / 12) * 6.283) * 2.2, Math.sin((i / 12) * 6.283) * 2.2 - 2])), color, `ear${sd}`, { w: 2.2, shade: 0.2 });
    });
  },
});

// ---------- vêtements ----------

/** veste de costume : chemise en V, cravate éventuelle, revers, boutons */
export const SUIT = (lapel: string, shirt = "#fbfaf5", tie: string | null = "#a33a3a"): Accessory => ({
  name: "costume",
  layer: "torso",
  draw: (c) => {
    ink(c, torso(c, [[-6.8, 39.8], [6.8, 39.8], [0, 15]]), shirt, "shirtV", { smooth: false, shade: 0.25 });
    if (tie) {
      ink(c, torso(c, [[-1.7, 35.5], [1.7, 35.5], [3, 20], [0, 16.5], [-3, 20]]), tie, "stie", { smooth: false, w: 3.2 });
      ink(c, torso(c, [[-2.4, 39], [2.4, 39], [1.7, 35.3], [-1.7, 35.3]]), tie, "stieK", { smooth: false, w: 3 });
    } else {
      strokes(c, [[[0, 38], [0, 18]]], "openShirt", INK_FINE, 1.4, 0.6, "torso");
    }
    ([-1, 1] as const).forEach((sd) => {
      ink(c, torso(c, [[sd * 6.8, 40], [sd * 11.5, 36], [sd * 8, 30], [sd * 1.2, 14.5], [sd * 3.6, 24]]), lapel, `lap${sd}`, { smooth: false, shade: sd === 1 ? 0.4 : 0.15, w: 3.4 });
    });
    [11, 4].forEach((y, i) =>
      ink(c, Array.from({ length: 10 }, (_, k) => add(c.TP(1.8, y), [Math.cos((k / 10) * 6.283) * 1.3, Math.sin((k / 10) * 6.283) * 1.3])), "#2a2420", `btn${i}`, { w: 1.6, shade: 0 }),
    );
    strokes(c, [[[1.2, 14], [1.6, -6]]], "suitEdge", INK, 2, 0.8, "torso");
  },
});

/** gilet sans manches sur chemise */
export const VEST = (color: string): Accessory => ({
  name: "gilet",
  layer: "torso",
  draw: (c) => {
    ink(c, torso(c, [[-14.2, -6], [14.2, -6], [15.2, 22], [13.8, 35.5], [6.4, 39.5], [0, 19], [-6.4, 39.5], [-13.8, 35.5], [-15.2, 22]]), color, "vest", { shade: 0.35 });
    [14, 8, 2].forEach((y, i) => ink(c, Array.from({ length: 10 }, (_, k) => add(c.TP(0.8, y), [Math.cos((k / 10) * 6.283) * 1.1, Math.sin((k / 10) * 6.283) * 1.1])), "#e9dcc0", `vb${i}`, { w: 1.4, shade: 0 }));
    strokes(c, [[[0, 19], [0.3, -6]]], "vestEdge", INK, 1.8, 0.8, "torso");
  },
});

/** cardigan ouvert sur un haut clair */
export const CARDIGAN = (inner = "#f1e6cf"): Accessory => ({
  name: "cardigan",
  layer: "torso",
  draw: (c) => {
    ink(c, torso(c, [[-5, 39.6], [5, 39.6], [3.2, -7], [-3.2, -7]]), inner, "cardIn", { smooth: false, shade: 0.2, w: 3.2 });
    [28, 18, 8].forEach((y, i) => ink(c, Array.from({ length: 10 }, (_, k) => add(c.TP(-4.6, y), [Math.cos((k / 10) * 6.283) * 1.2, Math.sin((k / 10) * 6.283) * 1.2])), "#e9dcc0", `cb${i}`, { w: 1.4, shade: 0 }));
  },
});

/** sweat à capuche : capuche derrière la nuque, cordons, poche ventrale */
export const HOODIE = (color: string): Accessory[] => [
  {
    name: "capuche",
    layer: "behindHead",
    draw: (c) => {
      ink(c, [...torso(c, [[-17, 36], [-19, 44], [-14, 52]]), ...torso(c, [[14, 52], [19, 44], [17, 36]])], color, "hood", { shade: 0.35 });
    },
  },
  {
    name: "cordons et poche",
    layer: "torso",
    draw: (c) => {
      strokes(c, [[[-3.5, 38], [-4, 27]], [[3.5, 38], [4.2, 26]]], "cord", "#f3ecdf", 2.4, 1, "torso");
      const pocket = torso(c, [[-10, 11], [10, 11], [13, -1.5], [-13, -1.5]]);
      c.s.outline(pocket.map(c.T), { seed: `${c.seed}pocket`, w: 2.6, smooth: false, gaps: 0.1 });
    },
  },
];

/** uniforme d'agent : épaulettes, poches à rabat, plaque générique */
export const UNIFORM = (dark: string): Accessory => ({
  name: "uniforme",
  layer: "torso",
  draw: (c) => {
    ([-1, 1] as const).forEach((sd) => {
      ink(c, torso(c, [[sd * 7.5, 38.5], [sd * 15.5, 35.5], [sd * 15.5, 33], [sd * 7.5, 36]]), dark, `epa${sd}`, { smooth: false, w: 2.6, shade: 0.2 });
      ink(c, torso(c, [[sd * 4, 26], [sd * 12, 26], [sd * 12, 22], [sd * 8, 20.5], [sd * 4, 22]]), dark, `flap${sd}`, { smooth: false, w: 2.6, shade: 0.2 });
    });
    strokes(c, [[[0, 37], [0, -6]]], "uniLine", INK, 1.8, 0.7, "torso");
    const b = c.TP(-8, 30);
    ink(c, [add(b, [-2.6, 2.6]), add(b, [2.6, 2.6]), add(b, [2.6, -0.8]), add(b, [0, -3.2]), add(b, [-2.6, -0.8])], "#e7b94e", "badge", { smooth: false, w: 2.2, shade: 0.2 });
  },
});

export const GOLD_CHAIN: Accessory = {
  name: "chaîne en or",
  layer: "torso",
  draw: (c) => {
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const x = -7.5 + 15 * t;
      const y = 39 - Math.sin(t * Math.PI) * 13;
      const p = c.TP(x, y);
      ink(c, Array.from({ length: 8 }, (_, k) => add(p, [Math.cos((k / 8) * 6.283) * 1.4, Math.sin((k / 8) * 6.283) * 1])), "#e7b94e", `ch${i}`, { w: 1.2, shade: 0 });
    }
  },
};

export const NAME_BADGE: Accessory = {
  name: "badge nominatif",
  layer: "torso",
  draw: (c) => {
    ink(c, torso(c, [[-12.5, 30], [-5.5, 30], [-5.5, 26], [-12.5, 26]]), "#fbfaf5", "nb", { smooth: false, w: 2.2, shade: 0.2 });
    strokes(c, [[[-11.5, 28], [-6.5, 28]]], "nbL", "#3a55bf", 1.6, 0.9, "torso");
  },
};

/** couronne dorée à pointes et pierres (posée sur le haut du crâne, légèrement de travers) */
export const CROWN: Accessory = {
  name: "couronne",
  layer: "head",
  draw: (c) => {
    const base = BODY.headRy * 0.78;
    const pts = face(c, [[-17, base - 1], [17, base + 1.5], [19, base + 14], [11, base + 8], [5, base + 17], [-1, base + 8.5], [-7, base + 16], [-13, base + 7], [-19, base + 12]]);
    ink(c, pts, "#e9b94f", "crown", { smooth: false, shade: 0.4 });
    ink(c, face(c, [[-17.5, base - 1.5], [17.5, base + 1.2], [17.5, base + 4.6], [-17.5, base + 2]]), "#c4932f", "crownBand", { smooth: false, w: 3, shade: 0.3 });
    ([[-9, base + 1.6, "#cc4431"], [0, base + 2.4, "#3a55bf"], [9, base + 3.2, "#4d9a5b"]] as Array<[number, number, string]>).forEach(([x, y, col], i) =>
      ink(c, Array.from({ length: 10 }, (_, k) => c.F(x + Math.cos((k / 10) * 6.283) * 1.6, y + Math.sin((k / 10) * 6.283) * 1.4)), col, `gem${i}`, { w: 1.6, shade: 0 }),
    );
    [[5, base + 17], [-7, base + 16], [19, base + 14], [-19, base + 12]].forEach(([x, y], i) =>
      ink(c, Array.from({ length: 8 }, (_, k) => c.F(x + Math.cos((k / 8) * 6.283) * 1.3, y + Math.sin((k / 8) * 6.283) * 1.3)), "#fff0b3", `tip${i}`, { w: 1.4, shade: 0 }),
    );
  },
};
