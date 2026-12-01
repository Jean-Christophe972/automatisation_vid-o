// Décor 4 : banque. Ambiance froide : marbre gris-vert, coffre-fort rond entrouvert (lingots, liasses),
// long comptoir à guichets vitrés (guichetier derrière, en figurant), file d'attente à cordon, damier de marbre.
// Versions jour et soirée (banque fermée, le coffre luit).
import { ellipsePts, INK_FINE, P, rect, Svg } from "../../engine/ink/ink";
import { Rand } from "../../engine/ink/rng";
import { finishLayer } from "../../engine/scenes/night";
import { LayerSpec, mapper, Mode } from "../../engine/scenes/types";

const C = {
  wall: "#a9bfbd",
  wallDark: "#8fa8a6",
  vein: "#7f9896",
  pilaster: "#dde1e6",
  pilasterShade: "#c4c9d2",
  steel: "#a3a9ba",
  steelDark: "#6c7386",
  steelLight: "#c9cedb",
  gold: "#e9b94f",
  goldDark: "#c4932f",
  cash: "#9cc77e",
  counter: "#5b4034",
  counterLight: "#7a5646",
  marbleTop: "#ebe8e2",
  glass: "#bfe0ee",
  brass: "#d1a44a",
  velvet: "#a8323a",
  floorA: "#e6e8ee",
  floorB: "#9aa1b8",
  ceiling: "#e3e6ea",
  dark: "#25242c",
  shade: "#7a72bf",
};
const LW = 3.5;
const shade = (s: Svg, pts: P[], op = 0.45) => s.fill(pts, C.shade, op, ` style="mix-blend-mode:multiply"`);
const NIGHT = "#4c4f92";
const VAULT = { cx: 1.45, cy: 0.98, r: 0.72 };

// ---------- mur du fond : marbre, pilastres, horloge, coffre ----------
const wallSpec = { name: "wall", texW: 3420, texH: 1350, placement: { kind: "vertical" as const, x0: -3.8, x1: 3.8, y0: 0, y1: 3.0, z: -9.5 }, order: 3 };
const wall: LayerSpec = {
  ...wallSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(wallSpec.texW, wallSpec.texH, 1.75);
    const { X, Y, M } = mapper(wallSpec);
    const r = new Rand("bkWall");
    s.fill(rect(0, 0, wallSpec.texW, wallSpec.texH), C.wall);
    // veines de marbre (traits fins sinueux)
    for (let i = 0; i < 26; i++) {
      const x0 = r.range(-3.8, 3.8);
      const y0 = r.range(0.3, 2.8);
      const pts: P[] = [[X(x0), Y(y0)]];
      let x = x0;
      let y = y0;
      for (let k = 0; k < 5; k++) {
        x += r.range(0.08, 0.22);
        y += r.range(-0.12, 0.08);
        pts.push([X(x), Y(y)]);
      }
      s.stroke(pts, { w: 1.6, seed: `vein${i}`, color: C.vein, opacity: 0.6, taper: [0.3, 0.6] });
    }
    // soubassement plus sombre et frise haute
    s.shape(s.hand(rect(X(-3.82), Y(0.85), M(7.64), M(0.85)), 0.6, "dado"), { seed: "dado", fill: C.wallDark, w: LW });
    s.shape(s.hand(rect(X(-3.82), Y(0.18), M(7.64), M(0.18)), 0.4, "skirt"), { seed: "skirt", fill: C.steelDark, w: LW * 0.8 });
    s.shape(s.hand(rect(X(-3.82), Y(3.0), M(7.64), M(0.2)), 0.4, "frieze"), { seed: "frieze", fill: C.pilaster, w: LW * 0.8 });
    for (let x = -3.7; x < 3.8; x += 0.2) s.stroke([[X(x), Y(2.97)], [X(x), Y(2.84)]], { w: 1.6, seed: `den${x.toFixed(1)}`, color: INK_FINE, opacity: 0.5 });
    // pilastres
    [-3.0, -0.35, 2.6].forEach((x, i) => {
      const pl = s.hand(rect(X(x - 0.16), Y(2.8), M(0.32), M(2.8)), 0.5, `pil${i}`);
      s.shape(pl, { seed: `pil${i}`, fill: C.pilaster, w: LW });
      s.clipped(pl, () => shade(s, rect(X(x + 0.05), Y(2.9), M(0.2), M(3)), 0.35));
      [0.08, -0.08].forEach((dx, k) => s.stroke([[X(x + dx), Y(2.6)], [X(x + dx), Y(0.25)]], { w: 1.6, seed: `fl${i}${k}`, color: INK_FINE, opacity: 0.45 }));
      s.shape(s.hand(rect(X(x - 0.2), Y(2.8), M(0.4), M(0.12)), 0.3, `cap${i}`), { seed: `cap${i}`, fill: C.pilaster, w: 2.6 });
    });
    // emblème inventé (pièce stylisée) au-dessus du comptoir, horloge sans chiffres
    const em = ellipsePts(X(-1.7), Y(2.25), M(0.28), M(0.28), 24);
    s.shape(em, { seed: "emb", fill: C.gold, w: LW, smooth: true });
    s.outline(ellipsePts(X(-1.7), Y(2.25), M(0.2), M(0.2), 20), { seed: "embIn", w: 2.4, smooth: true, color: C.goldDark });
    s.stroke([[X(-1.76), Y(2.38)], [X(-1.64), Y(2.12)]], { w: 4, seed: "embBar", color: C.goldDark });
    const clk = ellipsePts(X(0.9), Y(2.4), M(0.2), M(0.2), 22);
    s.shape(clk, { seed: "clk", fill: "#f6f3ec", w: LW, smooth: true });
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      s.stroke([[X(0.9 + Math.cos(a) * 0.16), Y(2.4 + Math.sin(a) * 0.16)], [X(0.9 + Math.cos(a) * 0.18), Y(2.4 + Math.sin(a) * 0.18)]], { w: 1.8, seed: `tick${k}` });
    }
    s.stroke([[X(0.9), Y(2.4)], [X(0.9), Y(2.53)]], { w: 2.4, seed: "hh" });
    s.stroke([[X(0.9), Y(2.4)], [X(0.99), Y(2.34)]], { w: 2, seed: "mh" });
    // appliques murales
    [-2.4, 0.3].forEach((x, i) => {
      s.shape([[X(x - 0.08), Y(2.0)], [X(x + 0.08), Y(2.0)], [X(x + 0.05), Y(1.82)], [X(x - 0.05), Y(1.82)]], { seed: `sc${i}`, fill: "#f6ecd0", w: 2.4 });
      s.stroke([[X(x), Y(1.82)], [X(x), Y(1.7)]], { w: 3, seed: `scs${i}`, color: C.brass });
    });
    // coffre-fort : encadrement, intérieur (lingots, liasses), porte ronde entrouverte
    const frame = ellipsePts(X(VAULT.cx), Y(VAULT.cy), M(VAULT.r + 0.1), M(VAULT.r + 0.1), 40);
    s.shape(frame, { seed: "vframe", fill: C.steelDark, w: LW, smooth: true });
    const inside = ellipsePts(X(VAULT.cx), Y(VAULT.cy), M(VAULT.r), M(VAULT.r), 40);
    s.shape(inside, { seed: "vin", fill: "#3b3f52", w: LW * 0.8, smooth: true });
    s.clipped(inside, () => {
      [0.5, 0.85, 1.2].forEach((y, row) => {
        s.fill(rect(X(VAULT.cx - 0.8), Y(y + 0.02), M(1.6), M(0.04)), C.steelLight);
        for (let k = 0; k < 6; k++) {
          const bx = VAULT.cx - 0.5 + k * 0.17;
          if (row === 1) s.shape(s.hand(rect(X(bx), Y(y + 0.14), M(0.13), M(0.12)), 0.3, `cash${k}`), { seed: `cash${k}`, fill: C.cash, w: 1.6 });
          else s.shape([[X(bx), Y(y + 0.02)], [X(bx + 0.14), Y(y + 0.02)], [X(bx + 0.12), Y(y + 0.09)], [X(bx + 0.02), Y(y + 0.09)]], { seed: `gold${row}${k}`, fill: C.gold, w: 1.6 });
        }
      });
      shade(s, rect(X(VAULT.cx - 0.8), Y(1.75), M(0.5), M(1.6)), 0.4);
    });
    // porte ouverte vers la droite (ellipse en perspective) avec volant et verrous
    const door = ellipsePts(X(VAULT.cx + 0.86), Y(VAULT.cy), M(0.26), M(VAULT.r + 0.04), 32);
    s.shape(door, { seed: "door", fill: C.steel, w: LW, smooth: true });
    s.clipped(door, () => shade(s, rect(X(VAULT.cx + 0.9), Y(2), M(0.4), M(2)), 0.35));
    s.outline(ellipsePts(X(VAULT.cx + 0.86), Y(VAULT.cy), M(0.17), M(VAULT.r * 0.7), 26), { seed: "doorIn", w: 2.4, smooth: true });
    s.stroke([[X(VAULT.cx + 0.8), Y(VAULT.cy - 0.22)], [X(VAULT.cx + 0.92), Y(VAULT.cy + 0.22)]], { w: 4, seed: "wheel1", color: C.steelDark });
    s.stroke([[X(VAULT.cx + 0.92), Y(VAULT.cy - 0.22)], [X(VAULT.cx + 0.8), Y(VAULT.cy + 0.22)]], { w: 4, seed: "wheel2", color: C.steelDark });
    s.shape(ellipsePts(X(VAULT.cx + 0.86), Y(VAULT.cy), M(0.035), M(0.06), 10), { seed: "hub", fill: C.steelLight, w: 2 });
    for (let k = 0; k < 4; k++) s.shape(s.hand(rect(X(VAULT.cx + 0.6), Y(VAULT.cy + 0.45 - k * 0.3), M(0.1), M(0.05)), 0.2, `bolt${k}`), { seed: `bolt${k}`, fill: C.steelLight, w: 1.8 });
    return finishLayer(s, mode, {
      tint: NIGHT,
      glows: [{ x: X(VAULT.cx), y: Y(VAULT.cy), rx: M(1.4), ry: M(1.2), color: "#ffcf6a", opacity: 0.8 }],
      lit: (l) => {
        l.clipped(inside, () => {
          [0.5, 1.2].forEach((y, row) => {
            for (let k = 0; k < 6; k++) {
              const bx = VAULT.cx - 0.5 + k * 0.17;
              l.shape([[X(bx), Y(y + 0.02)], [X(bx + 0.14), Y(y + 0.02)], [X(bx + 0.12), Y(y + 0.09)], [X(bx + 0.02), Y(y + 0.09)]], { seed: `lg${row}${k}`, fill: "#ffd76a", w: 1.6 });
            }
          });
        });
        [-2.4, 0.3].forEach((x, i) => l.fill([[X(x - 0.08), Y(2.0)], [X(x + 0.08), Y(2.0)], [X(x + 0.05), Y(1.82)], [X(x - 0.05), Y(1.82)]], i ? "#fff0c4" : "#ffe7a6", 0.9));
      },
    });
  },
};

// ---------- comptoir à guichets vitrés ----------
const cSpec = { name: "counter", texW: 2280, texH: 900, placement: { kind: "vertical" as const, x0: -2.6, x1: 1.2, y0: 0, y1: 1.5, z: -7.8 }, order: 5 };
const counter: LayerSpec = {
  ...cSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(cSpec.texW, cSpec.texH, 1.65);
    const { X, Y, M } = mapper(cSpec);
    // façade en bois sombre à panneaux, plateau de marbre
    const front = s.hand(rect(X(-2.55), Y(1.0), M(3.6), M(1.0)), 0.6, "front");
    s.shape(front, { seed: "front", fill: C.counter, w: LW });
    [-2.45, -1.55, -0.65, 0.25].forEach((x, i) => {
      const pn = s.hand(rect(X(x), Y(0.86), M(0.78), M(0.66)), 0.4, `pn${i}`);
      s.shape(pn, { seed: `pn${i}`, fill: C.counterLight, w: 2.4 });
      s.clipped(pn, () => shade(s, rect(X(x + 0.5), Y(0.9), M(0.35), M(0.7)), 0.35));
    });
    s.clipped(front, () => shade(s, rect(X(0.75), Y(1.1), M(0.4), M(1.2)), 0.4));
    s.shape(s.hand(rect(X(-2.6), Y(1.06), M(3.72), M(0.07)), 0.4, "top"), { seed: "top", fill: C.marbleTop, w: LW });
    // vitres des guichets, montants en laiton, hygiaphones
    [-2.55, -1.35, -0.15, 1.05].forEach((x, i) => s.shape(s.hand(rect(X(x - 0.025), Y(1.5), M(0.05), M(0.44)), 0.3, `post${i}`), { seed: `post${i}`, fill: C.brass, w: 2.2 }));
    s.shape(s.hand(rect(X(-2.58), Y(1.52), M(3.66), M(0.04)), 0.3, "rail"), { seed: "rail", fill: C.brass, w: 2.2 });
    [-2.5, -1.3, -0.1].forEach((x, i) => {
      const g = rect(X(x), Y(1.48), M(1.15), M(0.41));
      s.fill(g, C.glass, 0.28);
      s.fill([[X(x + 0.15), Y(1.48)], [X(x + 0.3), Y(1.48)], [X(x + 0.12), Y(1.08)], [X(x - 0.03), Y(1.08)]], "#ffffff", 0.3);
      s.fill([[X(x + 0.4), Y(1.48)], [X(x + 0.46), Y(1.48)], [X(x + 0.28), Y(1.08)], [X(x + 0.22), Y(1.08)]], "#ffffff", 0.22);
      s.outline(ellipsePts(X(x + 0.58), Y(1.3), M(0.07), M(0.07), 14), { seed: `hyg${i}`, w: 1.8, smooth: true, lineOpacity: 0.7 });
      for (let k = 0; k < 5; k++) s.fill(ellipsePts(X(x + 0.55 + (k % 3) * 0.03), Y(1.32 - Math.floor(k / 3) * 0.03), M(0.006), M(0.006), 6), C.dark, 0.6);
      s.shape(s.hand(rect(X(x + 0.42), Y(1.1), M(0.34), M(0.02)), 0.2, `slot${i}`), { seed: `slot${i}`, fill: C.steelDark, w: 1.4 });
    });
    // terminal de carte, stylo à chaînette, sonnette, présentoir
    s.shape(s.hand(rect(X(-1.0), Y(1.22), M(0.12), M(0.16)), 0.3, "tpe"), { seed: "tpe", fill: C.dark, w: 2 });
    s.fill(rect(X(-0.98), Y(1.2), M(0.08), M(0.05)), "#8fc7a8");
    s.stroke([[X(-2.1), Y(1.13)], [X(-1.9), Y(1.15)]], { w: 3, seed: "pen", color: C.dark });
    s.stroke([[X(-1.9), Y(1.15)], [X(-1.8), Y(1.11)], [X(-1.72), Y(1.13)]], { w: 1.2, seed: "chain", color: C.steelDark });
    s.shape([[X(0.45), Y(1.13)], [X(0.59), Y(1.13)], [X(0.56), Y(1.2)], [X(0.48), Y(1.2)]], { seed: "bell", fill: C.gold, w: 2 });
    s.fill(ellipsePts(X(0.52), Y(1.215), M(0.012), M(0.01), 6), C.goldDark);
    return finishLayer(s, mode, { tint: NIGHT, glows: [{ x: X(1.2), y: Y(1.2), rx: M(0.9), ry: M(0.6), color: "#ffcf6a", opacity: 0.4 }] });
  },
};

// ---------- file d'attente : poteaux en laiton et cordon rouge ----------
const qSpec = { name: "queue", texW: 620, texH: 360, placement: { kind: "vertical" as const, x0: -2.6, x1: -1.2, y0: 0, y1: 1.05, z: -6.9 }, order: 6 };
const queue: LayerSpec = {
  ...qSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(qSpec.texW, qSpec.texH, 1.3);
    const { X, Y, M } = mapper(qSpec);
    const posts = [-2.4, -1.4];
    for (let i = 0; i < posts.length - 1; i++) {
      const a = posts[i];
      const b = posts[i + 1];
      const pts: P[] = [];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        pts.push([X(a + (b - a) * t), Y(0.88 - Math.sin(t * Math.PI) * 0.16)]);
      }
      s.stroke(pts, { w: 7, seed: `rope${i}`, color: C.velvet });
      s.stroke(pts.map(([x, y]) => [x, y - 3] as P), { w: 2, seed: `ropeH${i}`, color: "#d65f66", opacity: 0.8 });
    }
    posts.forEach((x, i) => {
      s.shape(ellipsePts(X(x), Y(0.02), M(0.13), M(0.03), 14), { seed: `pb${i}`, fill: C.brass, w: 2.4 });
      s.stroke([[X(x), Y(0.03)], [X(x), Y(0.9)]], { w: 6, seed: `pp${i}`, color: C.goldDark });
      s.stroke([[X(x - 0.01), Y(0.06)], [X(x - 0.01), Y(0.88)]], { w: 2, seed: `ph${i}`, color: "#f3d98c", opacity: 0.8 });
      s.shape(ellipsePts(X(x), Y(0.93), M(0.035), M(0.035), 10), { seed: `pk${i}`, fill: C.brass, w: 2 });
    });
    return finishLayer(s, mode, { tint: NIGHT });
  },
};

// ---------- sol : damier de marbre brillant ----------
const floorSpec = { name: "floor", texW: 2600, texH: 2800, placement: { kind: "ground" as const, x0: -3.8, x1: 3.8, z0: -9.5, z1: -1.4 }, order: 2 };
const floor: LayerSpec = {
  ...floorSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(floorSpec.texW, floorSpec.texH, 1.2);
    const { X, Y, M } = mapper(floorSpec);
    const sq = 0.6;
    for (let x = -3.8, i = 0; x < 3.8; x += sq, i++) for (let z = -9.5, j = 0; z < -1.4; z += sq, j++) s.fill(rect(X(x), Y(z), M(sq), Y(z + sq) - Y(z)), (i + j) % 2 ? C.floorA : C.floorB);
    for (let x = -3.8; x <= 3.8; x += sq) s.stroke([[X(x), Y(-9.5)], [X(x), Y(-1.4)]], { w: 1.6, seed: `fx${x.toFixed(1)}`, color: INK_FINE, opacity: 0.35, taper: [0.02, 0.02] });
    // reflets : bandes claires du comptoir et des appliques
    s.fill([[X(-2.6), Y(-7.75)], [X(1.15), Y(-7.75)], [X(1.3), Y(-7.1)], [X(-2.45), Y(-7.1)]], "#5b4034", 0.12);
    s.fill([[X(-2.6), Y(-9.45)], [X(-2.2), Y(-9.45)], [X(-1.9), Y(-8.0)], [X(-2.3), Y(-8.0)]], "#ffffff", 0.18);
    // ombres sous le comptoir
    shade(s, [[X(-2.6), Y(-7.82)], [X(1.15), Y(-7.82)], [X(1.25), Y(-7.55)], [X(-2.5), Y(-7.55)]], 0.4);
    return finishLayer(s, mode, { tint: NIGHT, glows: [{ x: X(1.45), y: Y(-8.8), rx: M(1.6), ry: M(1.4), color: "#ffcf6a", opacity: 0.55 }] });
  },
};

// ---------- plafond à caissons, suspensions ----------
const ceilSpec = { name: "ceiling", texW: 1500, texH: 1500, placement: { kind: "ground" as const, x0: -3.8, x1: 3.8, z0: -9.5, z1: -1.4, y: 3.0 }, order: 1 };
const ceiling: LayerSpec = {
  ...ceilSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(ceilSpec.texW, ceilSpec.texH, 1.0);
    const { X, Y, M } = mapper(ceilSpec);
    s.fill(rect(0, 0, ceilSpec.texW, ceilSpec.texH), C.ceiling);
    for (let x = -3.8; x < 3.8; x += 1.2) for (let z = -9.5; z < -1.4; z += 1.2) {
      const c = rect(X(x + 0.12), Y(z + 0.12), M(0.96), Y(z + 1.08) - Y(z + 0.12));
      s.fill(c, "#d3d8de");
      s.outline(c, { seed: `cof${x.toFixed(1)}${z.toFixed(1)}`, w: 1.8, lineOpacity: 0.5 });
    }
    [[-1.2, -6.5], [1.2, -6.5], [0, -4.2]].forEach(([x, z], i) => s.shape(ellipsePts(X(x), Y(z), M(0.3), M(0.3), 18), { seed: `lamp${i}`, fill: "#f6f1df", w: 2.6, smooth: true }));
    return finishLayer(s, mode, { tint: "#44478a" });
  },
};

// ---------- premier plan : colonne de marbre floue à gauche ----------
const fgSpec = { name: "foreground", texW: 500, texH: 1500, placement: { kind: "vertical" as const, x0: -1.55, x1: -0.85, y0: 0, y1: 2.4, z: -3.6 }, order: 9 };
const foreground: LayerSpec = {
  ...fgSpec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(fgSpec.texW, fgSpec.texH, 0.9);
    const { X, Y, M } = mapper(fgSpec);
    s.blurred(1.8, () => {
      const col = rect(X(-1.55), Y(2.4), M(0.5), M(2.4));
      s.shape(col, { seed: "col", fill: C.pilaster, w: 5 });
      s.clipped(col, () => shade(s, rect(X(-1.2), Y(2.5), M(0.4), M(2.6)), 0.4));
      [-1.42, -1.3, -1.18].forEach((x, i) => s.stroke([[X(x), Y(2.3)], [X(x), Y(0.15)]], { w: 2.2, seed: `cf${i}`, color: INK_FINE, opacity: 0.4 }));
    });
    return finishLayer(s, mode, { tint: "#3c3a72" });
  },
};

export const BANQUE: LayerSpec[] = [ceiling, floor, wall, counter, queue, foreground];
