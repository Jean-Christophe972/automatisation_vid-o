import { ellipsePts, INK, INK_FINE, inPoly, P, rect, Svg } from "../../engine/ink/ink";
import { Rand } from "../../engine/ink/rng";
import { LayerSpec, mapper, Mode } from "../../engine/scenes/types";
import { finishLayer } from "../../engine/scenes/night";
import { PAL, SHADE_OPACITY } from "./palette";

// Plan moyen : la rangée d'immeubles de l'autre côté de la rue (z = -30 m), trottoir d'en face compris.
const spec = {
  name: "facades",
  texW: 2800,
  texH: 1960,
  placement: { kind: "vertical" as const, x0: -10, x1: 10, y0: 0, y1: 14, z: -30 },
  order: 2,
};

const K = 1.86;
const LW = 3.6;

type Mapper = ReturnType<typeof mapper>;

const shadeFill = (s: Svg, pts: P[], op = SHADE_OPACITY) => s.fill(pts, PAL.shade, op, ` style="mix-blend-mode:multiply"`);

/** Fenêtre à la française : encadrement, vitres, reflets, embrasure ombrée, volets, balcon, jardinière. */
const frenchWindow = (
  s: Svg,
  m: Mapper,
  x: number,
  y: number,
  w: number,
  h: number,
  o: { seed: string; shutters?: string; balcony?: boolean; flowers?: boolean; surround?: string; open?: boolean },
) => {
  const { X, Y, M } = m;
  const r = new Rand(o.seed);
  // encadrement en pierre
  const sur = s.hand(rect(X(x - 0.12), Y(y + h + 0.14), M(w + 0.24), M(h + 0.28)), 1.2, `${o.seed}s`);
  s.shape(sur, { seed: `${o.seed}s`, fill: o.surround ?? PAL.cream, w: LW * 0.8 });
  // clé de voûte
  const kx = x + w / 2;
  s.shape(s.hand([[X(kx - 0.16), Y(y + h + 0.36)], [X(kx + 0.16), Y(y + h + 0.36)], [X(kx + 0.11), Y(y + h + 0.06)], [X(kx - 0.11), Y(y + h + 0.06)]], 0.8, `${o.seed}k`), {
    seed: `${o.seed}k`,
    fill: o.surround ?? PAL.cream,
    w: LW * 0.7,
  });
  const glass = s.hand(rect(X(x), Y(y + h), M(w), M(h)), 1, `${o.seed}g`);
  s.shape(glass, { seed: `${o.seed}g`, fill: PAL.glass, w: LW * 0.9 });
  s.clipped(glass, () => {
    // reflet du ciel en diagonale (deux tons, bord dur)
    const t = r.range(0.15, 0.45);
    s.fill(
      [
        [X(x + w * t), Y(y + h)],
        [X(x + w * (t + 0.32)), Y(y + h)],
        [X(x + w * (t - 0.25)), Y(y)],
        [X(x + w * (t - 0.57)), Y(y)],
      ],
      PAL.glassHi,
      0.75,
    );
    s.fill(
      [
        [X(x + w * (t + 0.42)), Y(y + h)],
        [X(x + w * (t + 0.5)), Y(y + h)],
        [X(x + w * (t - 0.07)), Y(y)],
        [X(x + w * (t - 0.15)), Y(y)],
      ],
      PAL.glassHi,
      0.5,
    );
    // rideau pâle dans un coin, parfois
    if (r.chance(0.5)) {
      const side = r.chance(0.5) ? x + 0.06 : x + w - 0.32;
      s.shape([[X(side), Y(y + h - 0.05)], [X(side + 0.26), Y(y + h - 0.05)], [X(side + 0.2), Y(y + 0.1)], [X(side + 0.04), Y(y + 0.1)]], {
        seed: `${o.seed}cur`,
        fill: "#e9d9ee",
        w: LW * 0.5,
        lineOpacity: 0.7,
      });
    }
    // embrasure : ombre portée en haut et à gauche (soleil en haut à gauche)
    shadeFill(s, [[X(x - 0.1), Y(y + h + 0.1)], [X(x + w + 0.1), Y(y + h + 0.1)], [X(x + w + 0.1), Y(y + h - 0.18)], [X(x + 0.14), Y(y + h - 0.2)], [X(x + 0.16), Y(y - 0.1)], [X(x - 0.1), Y(y - 0.1)]], 0.65);
  });
  // croisillons
  s.stroke([[X(x + w / 2), Y(y + h)], [X(x + w / 2), Y(y)]], { w: LW * 0.75, seed: `${o.seed}m`, smooth: false, taper: [0.05, 0.05] });
  for (let i = 1; i <= 3; i++) {
    const yy = y + (h * i) / 4;
    s.stroke([[X(x + 0.02), Y(yy)], [X(x + w / 2), Y(yy + 0.01)]], { w: LW * 0.45, seed: `${o.seed}t${i}`, smooth: false, color: INK_FINE });
    s.stroke([[X(x + w / 2), Y(yy)], [X(x + w - 0.02), Y(yy - 0.01)]], { w: LW * 0.45, seed: `${o.seed}u${i}`, smooth: false, color: INK_FINE });
  }
  // volets
  if (o.shutters) {
    const sw = w * 0.52;
    [x - sw - 0.13, x + w + 0.13].forEach((sx, i) => {
      const sh = s.hand(rect(X(sx), Y(y + h + 0.06), M(sw), M(h + 0.04)), 1.2, `${o.seed}v${i}`);
      s.shape(sh, { seed: `${o.seed}v${i}`, fill: o.shutters!, w: LW * 0.85 });
      // lames : rangées de tirets courts
      for (let yy = y + 0.16; yy < y + h; yy += 0.17) {
        s.stroke([[X(sx + 0.05), Y(yy)], [X(sx + sw - 0.05), Y(yy + r.range(-0.01, 0.01))]], {
          w: 1.4,
          seed: `${o.seed}l${i}${yy.toFixed(2)}`,
          color: INK_FINE,
          opacity: 0.55,
          taper: [0.3, 0.3],
        });
      }
      // ombre du volet de droite (côté opposé au soleil)
      if (i === 1) s.clipped(sh, () => shadeFill(s, rect(X(sx + sw * 0.55), Y(y + h + 0.1), M(sw), M(h + 0.2)), 0.35));
      // ferrures
      s.stroke([[X(sx + 0.04), Y(y + h * 0.82)], [X(sx + sw * 0.6), Y(y + h * 0.82)]], { w: 1.8, seed: `${o.seed}f${i}`, opacity: 0.8 });
      s.stroke([[X(sx + 0.04), Y(y + h * 0.18)], [X(sx + sw * 0.6), Y(y + h * 0.18)]], { w: 1.8, seed: `${o.seed}g${i}`, opacity: 0.8 });
    });
  }
  // jardinière
  if (o.flowers) {
    const bx = X(x + 0.05);
    const by = Y(y + 0.28);
    const box = s.hand(rect(bx, by, M(w - 0.1), M(0.26)), 1, `${o.seed}box`);
    s.shape(box, { seed: `${o.seed}box`, fill: PAL.terracotta, w: LW * 0.75 });
    s.ticks({ x: bx, y: by - M(0.32), w: M(w - 0.1), h: M(0.3) }, { n: 26, len: 9, angle: -90, spread: 30, color: PAL.greenDark, opacity: 1, w: 2.4, seed: `${o.seed}lv` });
    s.dots({ x: bx + M(0.05), y: by - M(0.3), w: M(w - 0.2), h: M(0.22) }, { n: 16, r: 4.5, color: r.pick([PAL.red, "#e86f9c", PAL.gold]), opacity: 1, seed: `${o.seed}fl` });
    s.dots({ x: bx + M(0.05), y: by - M(0.3), w: M(w - 0.2), h: M(0.22) }, { n: 8, r: 3.5, color: "#fff2c9", opacity: 1, seed: `${o.seed}fl2` });
  }
  // balcon en fer forgé
  if (o.balcony) {
    const bx0 = x - 0.18;
    const bx1 = x + w + 0.18;
    const by0 = y - 0.05;
    const by1 = y + 0.9;
    // dalle
    s.shape(s.hand(rect(X(bx0 - 0.08), Y(by0 + 0.02), M(bx1 - bx0 + 0.16), M(0.14)), 0.8, `${o.seed}dal`), { seed: `${o.seed}dal`, fill: PAL.stone, w: LW * 0.8 });
    // ombre de la dalle sur le mur, vers le bas à droite
    shadeFill(s, [[X(bx0), Y(by0 - 0.12)], [X(bx1 + 0.08), Y(by0 - 0.12)], [X(bx1 + 0.35), Y(by0 - 0.42)], [X(bx0 + 0.28), Y(by0 - 0.42)]]);
    s.stroke([[X(bx0), Y(by1)], [X(bx1), Y(by1 + 0.01)]], { w: LW * 1.1, seed: `${o.seed}rail`, smooth: false, taper: [0.04, 0.04] });
    s.stroke([[X(bx0), Y(by1 - 0.12)], [X(bx1), Y(by1 - 0.11)]], { w: LW * 0.5, seed: `${o.seed}rail2`, smooth: false });
    const n = Math.round((bx1 - bx0) / 0.13);
    for (let i = 0; i <= n; i++) {
      const bx = bx0 + ((bx1 - bx0) * i) / n;
      s.stroke([[X(bx), Y(by1)], [X(bx), Y(by0 + 0.1)]], { w: 1.7, seed: `${o.seed}b${i}`, smooth: false, taper: [0.05, 0.1], wobble: 0.3 });
    }
    // volutes
    for (let i = 0; i < 3; i++) {
      const cx = X(bx0 + ((bx1 - bx0) * (i + 0.5)) / 3);
      const cy = Y((by0 + by1) / 2);
      const curl = ellipsePts(cx, cy, M(0.13), M(0.17), 10).slice(0, 9);
      s.stroke(curl, { w: 2.2, seed: `${o.seed}c${i}`, taper: [0.1, 0.3] });
      s.stroke(ellipsePts(cx, cy, M(0.05), M(0.06), 8).slice(0, 7), { w: 1.8, seed: `${o.seed}cc${i}`, taper: [0.1, 0.3] });
    }
  }
};

/** Enduit : petits traits, points et quelques fissures, jamais de longues hachures. */
const plaster = (s: Svg, poly: P[], area: { x: number; y: number; w: number; h: number }, seed: string, density = 1) => {
  const inside = inPoly(poly);
  s.ticks(area, { n: Math.round(70 * density), len: 7, angle: 20, spread: 40, w: 1.5, opacity: 0.5, seed: `${seed}tk`, inside });
  s.dots(area, { n: Math.round(60 * density), r: 1.6, opacity: 0.45, seed: `${seed}dt`, inside });
};

const awning = (s: Svg, m: Mapper, x0: number, x1: number, yTop: number, drop: number, c1: string, c2: string, seed: string, label?: string) => {
  const { X, Y, M } = m;
  const yB = yTop - drop;
  // ombre de l'auvent sur la vitrine : bande diagonale franche
  shadeFill(s, [[X(x0 + 0.1), Y(yB)], [X(x1 + 0.1), Y(yB)], [X(x1 + 0.6), Y(yB - 0.95)], [X(x0 + 0.6), Y(yB - 0.55)]], 0.6);
  const body: P[] = [[X(x0 + 0.15), Y(yTop)], [X(x1 - 0.15), Y(yTop)], [X(x1 + 0.12), Y(yB)], [X(x0 - 0.12), Y(yB)]];
  s.shape(s.hand(body, 1, seed), { seed, fill: c1, w: LW });
  // rayures
  const n = Math.round((x1 - x0) / 0.38);
  s.clipped(body, () => {
    for (let i = 0; i < n; i += 2) {
      const a = i / n;
      const b = (i + 1) / n;
      const topX = (t: number) => X(x0 + 0.15 + (x1 - x0 - 0.3) * t);
      const botX = (t: number) => X(x0 - 0.12 + (x1 - x0 + 0.24) * t);
      s.fill([[topX(a), Y(yTop)], [topX(b), Y(yTop)], [botX(b), Y(yB)], [botX(a), Y(yB)]], c2);
    }
    // côté droit dans l'ombre
    shadeFill(s, [[X(x0 + (x1 - x0) * 0.62), Y(yTop + 0.1)], [X(x1 + 0.5), Y(yTop + 0.1)], [X(x1 + 0.5), Y(yB - 0.1)], [X(x0 + (x1 - x0) * 0.5), Y(yB - 0.1)]], 0.35);
  });
  // lambrequin festonné
  const sc: P[] = [];
  const ns = Math.round((x1 - x0 + 0.24) / 0.38);
  for (let i = 0; i <= ns; i++) {
    const xx = x0 - 0.12 + ((x1 - x0 + 0.24) * i) / ns;
    sc.push([X(xx), Y(yB)]);
    if (i < ns) sc.push([X(xx + (x1 - x0 + 0.24) / ns / 2), Y(yB - 0.2)]);
  }
  const val: P[] = [[X(x0 - 0.12), Y(yB + 0.02)], [X(x1 + 0.12), Y(yB + 0.02)], ...sc.slice().reverse()];
  s.shape(val, { seed: `${seed}v`, fill: c2, w: LW * 0.8, smooth: false });
  if (label) {
    s.raw(
      `<text x="${X((x0 + x1) / 2)}" y="${Y(yB) + M(0.13)}" font-family="Futura, 'Avenir Next', 'DejaVu Sans', sans-serif" font-weight="700" font-size="${M(0.17)}" letter-spacing="${M(0.04)}" fill="${INK}" text-anchor="middle">${label}</text>`,
    );
  }
};

const bistroTable = (s: Svg, m: Mapper, x: number, seed: string) => {
  const { X, Y, M } = m;
  s.shape(ellipsePts(X(x), Y(0.75), M(0.36), M(0.08), 14), { seed: `${seed}top`, fill: "#d8d2e6", w: LW * 0.8, smooth: true });
  s.stroke([[X(x), Y(0.72)], [X(x), Y(0.06)]], { w: 3, seed: `${seed}leg` });
  s.stroke([[X(x - 0.2), Y(0.02)], [X(x), Y(0.08)], [X(x + 0.2), Y(0.02)]], { w: 2.4, seed: `${seed}foot`, smooth: false });
  // tasse + sous-tasse
  s.shape(rect(X(x + 0.04), Y(0.9), M(0.1), M(0.11)), { seed: `${seed}cup`, fill: "#fff5e0", w: 2 });
  // chaises en rotin (deux de profil)
  [-1, 1].forEach((d, i) => {
    const cx = x + d * 0.55;
    const back = cx + d * 0.17;
    s.stroke([[X(back), Y(0.95)], [X(back + d * 0.02), Y(0.0)]], { w: 2.8, seed: `${seed}cb${i}`, color: PAL.wood === "" ? INK : INK });
    s.shape(s.hand(rect(X(cx - 0.19), Y(0.5), M(0.38), M(0.07)), 0.5, `${seed}seat${i}`), { seed: `${seed}seat${i}`, fill: PAL.wood, w: 2.4 });
    s.stroke([[X(cx - d * 0.16), Y(0.45)], [X(cx - d * 0.18), Y(0.0)]], { w: 2.4, seed: `${seed}cl${i}` });
    s.shape(s.hand(rect(X(Math.min(back, back - d * 0.03) - 0.0), Y(0.95), M(0.05), M(0.42)), 0.5, `${seed}cw${i}`), { seed: `${seed}cw${i}`, fill: PAL.wood, w: 1.8 });
    s.dashRow([X(cx - 0.17), Y(0.5)], [X(cx + 0.17), Y(0.5)], { n: 7, len: 4, w: 1.4, seed: `${seed}cr${i}`, opacity: 0.6 });
  });
};

export const facadesLayer: LayerSpec = {
  ...spec,
  draw: (mode: Mode = "day") => {
    const s = new Svg(spec.texW, spec.texH, K);
    const m = mapper(spec);
    const { X, Y, M } = m;
    const r = new Rand("facades");

    // ---------- trottoir d'en face (bande de pierre au pied des façades) ----------
    // (le vrai trottoir est sur le plan du sol ; ici seulement la plinthe)

    // ---------- B0 : immeuble bleu pervenche, coupé par le bord gauche ----------
    const b0: P[] = s.hand([[X(-10.4), Y(9.0)], [X(-6.4), Y(9.0)], [X(-6.4), Y(0)], [X(-10.4), Y(0)]], 1, "b0");
    s.shape(b0, { seed: "b0", fill: PAL.periwinkle, w: LW });
    plaster(s, b0, { x: X(-10), y: Y(9), w: M(3.6), h: M(9) }, "b0p");
    // corniche + acrotère
    s.shape(s.hand(rect(X(-10.4), Y(9.35), M(4.1), M(0.4)), 1, "b0c"), { seed: "b0c", fill: PAL.cream, w: LW });
    shadeFill(s, [[X(-10.4), Y(8.95)], [X(-6.3), Y(8.95)], [X(-6.0), Y(8.55)], [X(-10.1), Y(8.55)]]);
    [3.9, 6.6].forEach((fy, i) => frenchWindow(s, m, -9.1, fy, 0.95, 1.8, { seed: `b0w${i}`, shutters: PAL.cobalt, flowers: i === 1 }));
    // rideau métallique de boutique fermée, avec affiches et un tag
    const shutter = s.hand(rect(X(-9.9), Y(2.7), M(3.1), M(2.7)), 1, "b0rs");
    s.shape(shutter, { seed: "b0rs", fill: "#b3b6cb", w: LW });
    for (let yy = 0.15; yy < 2.7; yy += 0.13) s.stroke([[X(-9.85), Y(yy)], [X(-6.85), Y(yy + r.range(-0.01, 0.01))]], { w: 1.5, seed: `rs${yy.toFixed(2)}`, color: INK_FINE, opacity: 0.5, taper: [0.1, 0.1] });
    s.shape(s.hand(rect(X(-9.5), Y(2.2), M(0.6), M(0.85)), 1.5, "poster1"), { seed: "poster1", fill: PAL.gold, w: 2.4 });
    s.shape(s.hand(rect(X(-9.3), Y(1.9), M(0.4), M(0.3)), 1.5, "poster1b"), { seed: "poster1b", fill: PAL.red, w: 1.8 });
    s.shape(s.hand(rect(X(-8.6), Y(2.35), M(0.55), M(0.75)), 1.5, "poster2"), { seed: "poster2", fill: "#f3efe4", w: 2.4 });
    for (let k = 0; k < 4; k++) s.stroke([[X(-8.52), Y(2.18 - k * 0.12)], [X(-8.15 + r.range(-0.08, 0)), Y(2.18 - k * 0.12)]], { w: 1.4, seed: `p2l${k}`, opacity: 0.7 });
    s.stroke([[X(-8.0), Y(0.9)], [X(-7.7), Y(1.3)], [X(-7.5), Y(0.85)], [X(-7.25), Y(1.25)], [X(-7.0), Y(0.95)]], { w: 4.5, seed: "tag", color: "#d0458a", opacity: 0.9 });
    s.stroke([[X(-8.05), Y(0.78)], [X(-7.0), Y(0.82)]], { w: 2.4, seed: "tag2", color: "#d0458a", opacity: 0.8 });

    // ---------- B1 : immeuble saumon, boulangerie ----------
    const b1: P[] = s.hand([[X(-6.4), Y(8.6)], [X(-1.0), Y(8.6)], [X(-1.0), Y(0)], [X(-6.4), Y(0)]], 1, "b1");
    s.shape(b1, { seed: "b1", fill: PAL.salmon, w: LW });
    plaster(s, b1, { x: X(-6.4), y: Y(8.6), w: M(5.4), h: M(8.6) }, "b1p", 1.4);
    // toit mansardé en zinc
    const roof1: P[] = s.hand([[X(-6.5), Y(8.75)], [X(-0.9), Y(8.75)], [X(-1.35), Y(10.8)], [X(-6.05), Y(10.8)]], 1.2, "b1r");
    s.shape(roof1, { seed: "b1r", fill: PAL.zinc, w: LW });
    s.clipped(roof1, () => {
      for (let xx = -6.3; xx < -1; xx += 0.42) s.stroke([[X(xx), Y(8.8)], [X(xx + 0.08), Y(10.8)]], { w: 1.9, seed: `z1${xx.toFixed(2)}`, color: INK_FINE, opacity: 0.6 });
      shadeFill(s, [[X(-3.2), Y(11)], [X(-0.5), Y(11)], [X(-0.5), Y(8.6)], [X(-2.6), Y(8.6)]], 0.4);
    });
    // lucarnes
    [-5.0, -2.8].forEach((dx, i) => {
      const dorm: P[] = [[X(dx - 0.45), Y(9.0)], [X(dx + 0.45), Y(9.0)], [X(dx + 0.45), Y(10.2)], [X(dx), Y(10.75)], [X(dx - 0.45), Y(10.2)]];
      s.shape(s.hand(dorm, 1, `dorm${i}`), { seed: `dorm${i}`, fill: PAL.cream, w: LW * 0.9 });
      const g = s.hand(rect(X(dx - 0.27), Y(10.05), M(0.54), M(0.9)), 0.8, `dormg${i}`);
      s.shape(g, { seed: `dormg${i}`, fill: PAL.glass, w: LW * 0.7 });
      s.clipped(g, () => s.fill([[X(dx - 0.1), Y(10.1)], [X(dx + 0.1), Y(10.1)], [X(dx - 0.2), Y(9.1)], [X(dx - 0.4), Y(9.1)]], PAL.glassHi, 0.7));
      s.stroke([[X(dx), Y(10.05)], [X(dx), Y(9.15)]], { w: 2, seed: `dm${i}` });
    });
    // cheminées en brique avec pots
    [-5.8, -1.9].forEach((cx, i) => {
      const ch = s.hand(rect(X(cx), Y(11.9), M(0.55), M(1.6)), 1, `ch1${i}`);
      s.shape(ch, { seed: `ch1${i}`, fill: PAL.terracotta, w: LW * 0.9 });
      for (let yy = 10.5; yy < 11.85; yy += 0.22) s.stroke([[X(cx + 0.03), Y(yy)], [X(cx + 0.52), Y(yy)]], { w: 1.3, seed: `chb${i}${yy.toFixed(2)}`, color: INK_FINE, opacity: 0.5 });
      s.clipped(ch, () => shadeFill(s, rect(X(cx + 0.3), Y(12), M(0.4), M(2))));
      [0.12, 0.33].forEach((px, j) => s.shape(s.hand(rect(X(cx + px), Y(12.25), M(0.13), M(0.36)), 0.6, `pot${i}${j}`), { seed: `pot${i}${j}`, fill: PAL.salmonDark, w: 2.2 }));
    });
    // corniche
    s.shape(s.hand(rect(X(-6.55), Y(8.85), M(5.7), M(0.32)), 1, "b1c"), { seed: "b1c", fill: PAL.cream, w: LW });
    shadeFill(s, [[X(-6.4), Y(8.53)], [X(-1.0), Y(8.53)], [X(-0.7), Y(8.2)], [X(-6.1), Y(8.2)]]);
    s.dashRow([X(-6.5), Y(8.62)], [X(-0.9), Y(8.62)], { n: 40, len: 5, w: 1.6, seed: "b1dent", opacity: 0.7 });
    // fenêtres étages
    [-5.55, -4.05, -2.55].forEach((wx, i) => {
      frenchWindow(s, m, wx + 0.28, 3.85, 0.85, 1.75, { seed: `b1a${i}`, shutters: PAL.green, balcony: true });
      frenchWindow(s, m, wx + 0.28, 6.35, 0.85, 1.6, { seed: `b1b${i}`, shutters: PAL.green, flowers: i !== 1 });
    });
    // plaque de rue
    const plaque = s.hand(rect(X(-6.25), Y(3.75), M(1.05), M(0.32)), 0.8, "plaque");
    s.shape(plaque, { seed: "plaque", fill: "#2f4fb0", w: 2.4 });
    s.shape(s.hand(rect(X(-6.2), Y(3.71), M(0.95), M(0.24)), 0.5, "plaque2"), { seed: "plaque2", noLine: false, w: 1.4, color: "#f3ead2", fill: undefined });
    s.text(X(-5.725), Y(3.53), "RUE DES LILAS", { size: M(0.13), fill: "#f3ead2", family: "Avenir Next Condensed, Arial Narrow, DejaVu Sans Condensed, sans-serif" });
    // rez-de-chaussée : bossages en pierre
    const rdc1 = s.hand(rect(X(-6.4), Y(3.35), M(5.4), M(3.35)), 1, "rdc1");
    s.shape(rdc1, { seed: "rdc1", fill: PAL.stone, w: LW });
    s.clipped(rdc1, () => {
      for (let yy = 0.42; yy < 3.3; yy += 0.42) s.stroke([[X(-6.4), Y(yy)], [X(-1.0), Y(yy + r.range(-0.02, 0.02))]], { w: 2, seed: `bos${yy.toFixed(2)}`, color: INK_FINE, opacity: 0.6, taper: [0.02, 0.02] });
    });
    // devanture boulangerie : bandeau + vitrine + porte
    const band = s.hand(rect(X(-6.1), Y(3.2), M(4.8), M(0.48)), 1, "band");
    s.shape(band, { seed: "band", fill: PAL.cobalt, w: LW });
    s.text(X(-3.7), Y(2.85), "Boulangerie", { size: M(0.34), fill: PAL.gold, family: "Didot, Bodoni 72, Georgia, serif", italic: true, spacing: M(0.02) });
    const vit = s.hand(rect(X(-6.0), Y(2.55), M(3.1), M(2.15)), 1, "vit");
    s.shape(vit, { seed: "vit", fill: "#f1d9a6", w: LW });
    s.clipped(vit, () => {
      // étagères de pains
      [1.05, 1.65].forEach((sy, j) => {
        s.stroke([[X(-6.0), Y(sy)], [X(-2.9), Y(sy)]], { w: 2.6, seed: `shelf${j}`, smooth: false });
        for (let k = 0; k < 7; k++) {
          const bx = -5.85 + k * 0.42 + r.range(-0.04, 0.04);
          const loaf = ellipsePts(X(bx + 0.17), Y(sy + 0.11), M(0.19), M(0.1), 12, r.range(-0.25, 0.25));
          s.shape(loaf, { seed: `loaf${j}${k}`, fill: k % 3 === 0 ? PAL.gold : "#d99a45", w: 2.2, smooth: true });
          for (let t = 0; t < 3; t++) s.stroke([[X(bx + 0.07 + t * 0.09), Y(sy + 0.15)], [X(bx + 0.12 + t * 0.09), Y(sy + 0.08)]], { w: 1.5, seed: `slash${j}${k}${t}`, color: INK_FINE, opacity: 0.8 });
        }
      });
      // baguettes debout dans un panier
      for (let k = 0; k < 5; k++) {
        const bx = -3.55 + k * 0.1;
        s.shape(s.hand([[X(bx), Y(0.45)], [X(bx + 0.08), Y(0.45)], [X(bx + 0.06 + r.range(-0.05, 0.05)), Y(1.0)], [X(bx + 0.02), Y(1.0)]], 0.5, `bag${k}`), { seed: `bag${k}`, fill: "#e0a54e", w: 1.8 });
      }
      s.shape(s.hand(rect(X(-3.65), Y(0.5), M(0.62), M(0.3)), 0.8, "basket"), { seed: "basket", fill: PAL.wood, w: 2.2 });
      s.dashRow([X(-3.62), Y(0.36)], [X(-3.06), Y(0.36)], { n: 9, len: 5, w: 1.3, seed: "basketd", opacity: 0.7 });
      // reflet de vitrine en diagonale
      s.fill([[X(-5.2), Y(2.6)], [X(-4.6), Y(2.6)], [X(-5.8), Y(0.4)], [X(-6.4), Y(0.4)]], "#ffffff", 0.35);
    });
    // porte vitrée
    const door1 = s.hand(rect(X(-2.6), Y(2.6), M(1.2), M(2.6)), 1, "door1");
    s.shape(door1, { seed: "door1", fill: PAL.cobalt, w: LW });
    const dg = s.hand(rect(X(-2.45), Y(2.45), M(0.9), M(1.6)), 0.8, "door1g");
    s.shape(dg, { seed: "door1g", fill: PAL.glass, w: 2.4 });
    s.clipped(dg, () => s.fill([[X(-2.2), Y(2.5)], [X(-1.95), Y(2.5)], [X(-2.45), Y(1.2)], [X(-2.7), Y(1.2)]], PAL.glassHi, 0.7));
    s.shape(ellipsePts(X(-1.62), Y(1.05), M(0.05), M(0.05), 8), { seed: "knob1", fill: PAL.gold, w: 1.6, smooth: true });
    awning(s, m, -6.2, -2.75, 2.75, 0.75, PAL.red, PAL.cream, "aw1");
    // ombre portée en diagonale d'un immeuble hors champ à gauche (signature deux tons)
    s.clipped(b0, () => shadeFill(s, [[X(-10.5), Y(9.5)], [X(-8.6), Y(9.5)], [X(-4.6), Y(0)], [X(-10.5), Y(0)]], 0.5));
    s.clipped(b1, () => shadeFill(s, [[X(-10.5), Y(9.5)], [X(-8.6), Y(9.5)], [X(-4.6), Y(-0.1)], [X(-10.5), Y(-0.1)]], 0.5));

    // ---------- B2 : immeuble crème, café ----------
    const b2: P[] = s.hand([[X(-1.0), Y(9.4)], [X(4.4), Y(9.4)], [X(4.4), Y(0)], [X(-1.0), Y(0)]], 1, "b2");
    s.shape(b2, { seed: "b2", fill: PAL.cream, w: LW });
    plaster(s, b2, { x: X(-1), y: Y(9.4), w: M(5.4), h: M(9.4) }, "b2p", 1.2);
    s.clipped(b2, () => {
      // fissure et tache d'humidité
      s.crack([X(3.9), Y(8.9)], { len: 70, angle: 115, seed: "crk1" });
      s.crack([X(-0.7), Y(3.9)], { len: 50, angle: 60, seed: "crk2" });
    });
    const roof2: P[] = s.hand([[X(-1.1), Y(9.55)], [X(4.5), Y(9.55)], [X(4.05), Y(11.4)], [X(-0.65), Y(11.4)]], 1.2, "b2r");
    s.shape(roof2, { seed: "b2r", fill: PAL.zincDark, w: LW });
    s.clipped(roof2, () => {
      for (let xx = -0.9; xx < 4.4; xx += 0.42) s.stroke([[X(xx), Y(9.6)], [X(xx + 0.06), Y(11.4)]], { w: 1.9, seed: `z2${xx.toFixed(2)}`, color: INK_FINE, opacity: 0.6 });
      s.dashRow([X(-1), Y(10.5)], [X(4.4), Y(10.5)], { n: 30, len: 4, w: 1.4, seed: "z2d", opacity: 0.4 });
      shadeFill(s, [[X(2.2), Y(11.6)], [X(4.8), Y(11.6)], [X(4.8), Y(9.4)], [X(2.9), Y(9.4)]], 0.4);
    });
    [0.2, 2.9].forEach((cx, i) => {
      const ch = s.hand(rect(X(cx), Y(12.4), M(0.6), M(1.3)), 1, `ch2${i}`);
      s.shape(ch, { seed: `ch2${i}`, fill: PAL.cream, w: LW * 0.9 });
      s.clipped(ch, () => shadeFill(s, rect(X(cx + 0.32), Y(12.5), M(0.4), M(2))));
      s.shape(s.hand(rect(X(cx - 0.06), Y(12.5), M(0.72), M(0.14)), 0.6, `cap2${i}`), { seed: `cap2${i}`, fill: PAL.stone, w: 2.4 });
    });
    // antenne râteau
    s.stroke([[X(1.6), Y(11.4)], [X(1.62), Y(13.2)]], { w: 2.2, seed: "ant" });
    [12.4, 12.75, 13.05].forEach((yy, i) => s.stroke([[X(1.2 + i * 0.08), Y(yy)], [X(2.0 - i * 0.08), Y(yy + 0.02)]], { w: 1.8, seed: `antb${i}` }));
    s.shape(s.hand(rect(X(-1.15), Y(9.75), M(5.7), M(0.38)), 1, "b2c"), { seed: "b2c", fill: PAL.stone, w: LW });
    shadeFill(s, [[X(-1.0), Y(9.35)], [X(4.4), Y(9.35)], [X(4.7), Y(8.95)], [X(-0.7), Y(8.95)]]);
    // pigeons sur la corniche
    [[0.7, 1], [1.05, -1]].forEach(([px, d], i) => {
      const body = ellipsePts(X(px), Y(9.88), M(0.13), M(0.08), 10);
      s.shape(body, { seed: `pig${i}`, fill: "#9aa0c8", w: 2, smooth: true });
      s.shape(ellipsePts(X(px + d * 0.12), Y(9.98), M(0.05), M(0.05), 8), { seed: `pigh${i}`, fill: "#9aa0c8", w: 1.8, smooth: true });
      s.dots({ x: X(px + d * 0.13), y: Y(10.0), w: 1, h: 1 }, { n: 1, r: 1.6, color: INK, opacity: 1, seed: `pige${i}` });
    });
    [-0.35, 1.25, 2.85].forEach((wx, i) => {
      frenchWindow(s, m, wx, 3.95, 0.95, 1.9, { seed: `b2a${i}`, balcony: i !== 1, shutters: i === 1 ? PAL.cobalt : undefined, surround: PAL.stone });
      frenchWindow(s, m, wx, 6.85, 0.95, 1.8, { seed: `b2b${i}`, flowers: i === 1, surround: PAL.stone, balcony: i === 1 });
    });
    // café : vitrine sombre, auvent vert, terrasse
    const caf = s.hand(rect(X(-0.85), Y(3.4), M(5.1), M(3.4)), 1, "caf");
    s.shape(caf, { seed: "caf", fill: PAL.greenDark, w: LW });
    s.text(X(1.7), Y(3.03), "CAFÉ DU COIN", { size: M(0.3), fill: PAL.cream, spacing: M(0.08) });
    const cv = s.hand(rect(X(-0.65), Y(2.6), M(4.7), M(2.0)), 1, "cafv");
    s.shape(cv, { seed: "cafv", fill: "#3b2a3f", w: LW });
    s.clipped(cv, () => {
      // intérieur chaud : comptoir, lampes suspendues, silhouette du serveur
      s.fill(rect(X(-0.65), Y(1.0), M(4.7), M(1.0)), "#7a4a35");
      s.fill(rect(X(-0.65), Y(1.05), M(4.7), M(0.08)), PAL.gold);
      [0.3, 1.7, 3.1].forEach((lx, i) => {
        s.stroke([[X(lx), Y(2.6)], [X(lx), Y(2.05)]], { w: 1.5, seed: `lw${i}`, color: PAL.cream, opacity: 0.6 });
        s.shape([[X(lx - 0.18), Y(1.9)], [X(lx + 0.18), Y(1.9)], [X(lx + 0.08), Y(2.06)], [X(lx - 0.08), Y(2.06)]], { seed: `lamp${i}`, fill: PAL.gold, w: 1.8 });
        s.raw(`<ellipse cx="${X(lx)}" cy="${Y(1.82)}" rx="${M(0.22)}" ry="${M(0.1)}" fill="#ffe3a0" fill-opacity="0.55"/>`);
      });
      s.shape(s.hand([[X(2.3), Y(1.0)], [X(2.75), Y(1.0)], [X(2.7), Y(1.65)], [X(2.53), Y(1.78)], [X(2.36), Y(1.65)]], 1, "waiter"), { seed: "waiter", fill: "#2a1d2c", w: 2 });
      s.shape(ellipsePts(X(2.53), Y(1.9), M(0.12), M(0.13), 10), { seed: "waiterh", fill: "#2a1d2c", w: 2, smooth: true });
      // reflets
      s.fill([[X(0.0), Y(2.65)], [X(0.7), Y(2.65)], [X(-0.3), Y(0.5)], [X(-1.0), Y(0.5)]], "#ffffff", 0.18);
      s.fill([[X(1.0), Y(2.65)], [X(1.2), Y(2.65)], [X(0.2), Y(0.5)], [X(0.0), Y(0.5)]], "#ffffff", 0.14);
    });
    for (let k = 1; k < 4; k++) s.stroke([[X(-0.65 + k * 1.175), Y(2.6)], [X(-0.65 + k * 1.175), Y(0.6)]], { w: 2.6, seed: `cm${k}`, smooth: false });
    const plinthCafe = s.hand(rect(X(-0.85), Y(0.6), M(5.1), M(0.6)), 1, "cafp");
    s.shape(plinthCafe, { seed: "cafp", fill: PAL.stone, w: LW });
    s.clipped(plinthCafe, () => shadeFill(s, rect(X(-0.9), Y(0.65), M(5.3), M(0.25)), 0.35));
    awning(s, m, -0.8, 4.2, 2.7, 0.85, PAL.green, PAL.cream, "aw2");
    // ardoise du menu
    const slate: P[] = s.hand([[X(-0.6), Y(1.25)], [X(-0.05), Y(1.25)], [X(0.0), Y(0.0)], [X(-0.12), Y(0.0)], [X(-0.33), Y(0.55)], [X(-0.55), Y(0.0)], [X(-0.65), Y(0.0)]], 0.8, "slate");
    s.shape(rect(X(-0.6), Y(1.25), M(0.55), M(0.7)), { seed: "slateb", fill: "#2e3240", w: 2.6 });
    s.stroke([[X(-0.62), Y(0.55)], [X(-0.68), Y(0.0)]], { w: 2.4, seed: "sl1" });
    s.stroke([[X(-0.03), Y(0.55)], [X(0.03), Y(0.0)]], { w: 2.4, seed: "sl2" });
    void slate;
    for (let k = 0; k < 4; k++) s.stroke([[X(-0.52), Y(1.1 - k * 0.13)], [X(-0.2 + r.range(-0.08, 0.05)), Y(1.1 - k * 0.13)]], { w: 1.3, seed: `chalk${k}`, color: "#f1ede2", opacity: 0.85 });
    bistroTable(s, m, 1.0, "t1");
    bistroTable(s, m, 2.8, "t2");

    // ---------- B3 : maison ocre plus basse, toit de tuiles ----------
    const b3: P[] = s.hand([[X(4.4), Y(6.3)], [X(10.4), Y(6.3)], [X(10.4), Y(0)], [X(4.4), Y(0)]], 1, "b3");
    s.shape(b3, { seed: "b3", fill: PAL.ochre, w: LW });
    plaster(s, b3, { x: X(4.4), y: Y(6.3), w: M(6), h: M(6.3) }, "b3p", 1.2);
    const roof3: P[] = s.hand([[X(4.2), Y(6.3)], [X(10.6), Y(6.3)], [X(10.6), Y(7.6)], [X(5.6), Y(8.7)]], 1.2, "b3r");
    s.shape(roof3, { seed: "b3r", fill: PAL.terracotta, w: LW });
    s.clipped(roof3, () => {
      // rangées de tuiles : petits arcs
      for (let yy = 6.5; yy < 8.7; yy += 0.28) {
        for (let xx = 4.2 + ((yy * 10) % 2) * 0.15; xx < 10.6; xx += 0.3) {
          s.stroke([[X(xx), Y(yy)], [X(xx + 0.15), Y(yy - 0.08)], [X(xx + 0.3), Y(yy)]], { w: 1.4, seed: `tile${xx.toFixed(2)}${yy.toFixed(2)}`, color: INK_FINE, opacity: 0.55 });
        }
      }
      shadeFill(s, [[X(4.2), Y(6.3)], [X(5.6), Y(8.7)], [X(4.0), Y(8.7)]], 0.4);
    });
    s.shape(s.hand(rect(X(4.3), Y(6.45), M(6.2), M(0.22)), 1, "b3c"), { seed: "b3c", fill: PAL.cream, w: LW * 0.9 });
    shadeFill(s, [[X(4.4), Y(6.23)], [X(10.4), Y(6.23)], [X(10.6), Y(5.95)], [X(4.6), Y(5.95)]]);
    frenchWindow(s, m, 5.0, 3.7, 0.95, 1.75, { seed: "b3a0", shutters: PAL.cobalt, flowers: true });
    frenchWindow(s, m, 8.9, 3.7, 0.95, 1.75, { seed: "b3a1", shutters: PAL.cobalt });
    // porte cochère bleue en arc
    const archPts: P[] = [[X(6.6), Y(0)], [X(6.6), Y(2.5)], [X(6.8), Y(2.95)], [X(7.3), Y(3.2)], [X(7.8), Y(2.95)], [X(8.0), Y(2.5)], [X(8.0), Y(0)]];
    s.shape(s.hand([[X(6.45), Y(0)], [X(6.45), Y(2.55)], [X(6.7), Y(3.1)], [X(7.3), Y(3.4)], [X(7.9), Y(3.1)], [X(8.15), Y(2.55)], [X(8.15), Y(0)]], 1, "archs"), { seed: "archs", fill: PAL.stone, w: LW, smooth: false });
    s.shape(archPts, { seed: "door3", fill: PAL.cobalt, w: LW, smooth: false });
    s.clipped(archPts, () => {
      shadeFill(s, [[X(6.5), Y(3.4)], [X(8.1), Y(3.4)], [X(8.1), Y(2.9)], [X(6.8), Y(2.6)], [X(6.8), Y(0)], [X(6.5), Y(0)]], 0.6);
      s.stroke([[X(7.3), Y(2.4)], [X(7.3), Y(0)]], { w: 2.4, seed: "door3m", smooth: false });
      [[6.75, 1.4], [7.42, 1.4], [6.75, 0.25], [7.42, 0.25]].forEach(([px, py], i) =>
        s.shape(s.hand(rect(X(px), Y(py + 0.95), M(0.45), M(0.9)), 0.6, `pan${i}`), { seed: `pan${i}`, w: 1.8, lineOpacity: 0.8 }),
      );
    });
    s.shape(ellipsePts(X(7.18), Y(1.25), M(0.06), M(0.06), 8), { seed: "knock", fill: PAL.gold, w: 1.6, smooth: true });
    // étincelle sur le heurtoir
    s.stroke([[X(7.13), Y(1.32)], [X(7.23), Y(1.32)]], { w: 1.4, seed: "sp1", color: "#fffbe8" });
    // pots de fleurs devant la porte
    [6.15, 8.45].forEach((px, i) => {
      s.shape(s.hand([[X(px - 0.2), Y(0.45)], [X(px + 0.2), Y(0.45)], [X(px + 0.15), Y(0)], [X(px - 0.15), Y(0)]], 0.6, `pp${i}`), { seed: `pp${i}`, fill: PAL.terracotta, w: 2.4 });
      const bush = ellipsePts(X(px), Y(0.75), M(0.3), M(0.34), 12);
      s.shape(bush, { seed: `bush${i}`, fill: PAL.green, w: 2.4, smooth: true, cut: 1.6 });
      s.clipped(bush, () => shadeFill(s, ellipsePts(X(px + 0.18), Y(0.62), M(0.3), M(0.34), 10), 0.4));
      s.ticks({ x: X(px - 0.25), y: Y(1.0), w: M(0.5), h: M(0.5) }, { n: 14, len: 6, angle: -60, spread: 40, color: PAL.greenDark, opacity: 0.9, w: 1.8, seed: `bt${i}` });
    });
    // vélo appuyé contre le mur
    const bx = 9.3;
    [bx - 0.42, bx + 0.42].forEach((wx, i) => {
      s.outline(ellipsePts(X(wx), Y(0.33), M(0.33), M(0.33), 16), { seed: `wheel${i}`, w: 2.6, smooth: true });
      s.outline(ellipsePts(X(wx), Y(0.33), M(0.05), M(0.05), 6), { seed: `hub${i}`, w: 1.6, smooth: true });
    });
    s.stroke([[X(bx - 0.42), Y(0.33)], [X(bx - 0.05), Y(0.75)], [X(bx + 0.3), Y(0.75)], [X(bx + 0.42), Y(0.33)]], { w: 3, seed: "frame", color: PAL.red, smooth: false });
    s.stroke([[X(bx - 0.05), Y(0.75)], [X(bx), Y(0.33)], [X(bx + 0.42), Y(0.33)]], { w: 3, seed: "frame2", color: PAL.red, smooth: false });
    s.stroke([[X(bx - 0.1), Y(0.92)], [X(bx + 0.06), Y(0.92)]], { w: 4.5, seed: "saddle" });
    s.stroke([[X(bx + 0.3), Y(0.75)], [X(bx + 0.34), Y(0.98)], [X(bx + 0.48), Y(1.0)]], { w: 2.4, seed: "bar" });
    // grande ombre diagonale sur le bas de B3 (l'arbre et la rue d'à côté)
    s.clipped(b3, () => shadeFill(s, [[X(8.4), Y(6.4)], [X(10.6), Y(6.4)], [X(10.6), Y(0)], [X(5.4), Y(0)]], 0.45));

    // ---------- descentes d'eau pluviale entre les immeubles ----------
    [-6.4, -1.0, 4.4].forEach((px, i) => {
      const top = i === 0 ? 8.9 : i === 1 ? 8.6 : 6.3;
      const pipe = s.hand(rect(X(px - 0.06), Y(top), M(0.12), M(top)), 0.6, `pipe${i}`);
      s.shape(pipe, { seed: `pipe${i}`, fill: "#9aa0bf", w: 2.4 });
      for (let yy = 1.2; yy < top; yy += 1.6) s.stroke([[X(px - 0.11), Y(yy)], [X(px + 0.11), Y(yy)]], { w: 3, seed: `pb${i}${yy}` });
    });

    // ---------- réverbère parisien sur le trottoir d'en face ----------
    const lx = -1.3;
    s.shape(s.hand([[X(lx - 0.07), Y(4.2)], [X(lx + 0.07), Y(4.2)], [X(lx + 0.1), Y(0.4)], [X(lx - 0.1), Y(0.4)]], 0.5, "lpost"), { seed: "lpost", fill: "#2f3550", w: 2.6 });
    s.shape(s.hand([[X(lx - 0.2), Y(0.45)], [X(lx + 0.2), Y(0.45)], [X(lx + 0.26), Y(0)], [X(lx - 0.26), Y(0)]], 0.5, "lbase"), { seed: "lbase", fill: "#2f3550", w: 2.6 });
    const lantern: P[] = [[X(lx - 0.24), Y(4.75)], [X(lx + 0.24), Y(4.75)], [X(lx + 0.16), Y(4.25)], [X(lx - 0.16), Y(4.25)]];
    s.shape(lantern, { seed: "lant", fill: "#f8e7a8", w: 2.6 });
    s.shape([[X(lx - 0.32), Y(4.75)], [X(lx + 0.32), Y(4.75)], [X(lx), Y(5.0)]], { seed: "lcap", fill: "#2f3550", w: 2.6 });
    s.stroke([[X(lx), Y(4.75)], [X(lx), Y(4.25)]], { w: 1.6, seed: "lm" });
    s.stroke([[X(lx - 0.04), Y(4.62)], [X(lx + 0.06), Y(4.62)]], { w: 1.6, seed: "lsp", color: "#ffffff" });

    // ---------- arbre devant B3 (feuillage en masses bosselées + petits traits) ----------
    const tx = 7.7;
    s.shape(s.hand([[X(tx - 0.13), Y(4.2)], [X(tx + 0.12), Y(4.2)], [X(tx + 0.18), Y(0)], [X(tx - 0.2), Y(0)]], 1, "trunk"), { seed: "trunk", fill: "#7d5a4a", w: LW });
    s.stroke([[X(tx), Y(3.6)], [X(tx + 0.6), Y(4.5)]], { w: 5, seed: "branch1", color: "#5d3f33" });
    s.stroke([[X(tx), Y(3.2)], [X(tx - 0.7), Y(4.3)]], { w: 4.5, seed: "branch2", color: "#5d3f33" });
    s.ticks({ x: X(tx - 0.12), y: Y(3.5), w: M(0.25), h: M(3.2) }, { n: 18, len: 6, angle: 90, spread: 15, w: 1.5, seed: "bark" });
    const blobs: Array<[number, number, number]> = [
      [tx - 1.2, 5.2, 1.0],
      [tx + 0.1, 5.9, 1.3],
      [tx + 1.3, 5.1, 1.0],
      [tx - 0.4, 4.5, 0.95],
      [tx + 0.8, 4.4, 0.9],
    ];
    blobs.forEach(([cx, cy, rr], i) => {
      const pts: P[] = [];
      const n = 11;
      const br = new Rand(`blob${i}`);
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2;
        const rad = rr * br.range(0.82, 1.08);
        pts.push([X(cx + Math.cos(a) * rad), Y(cy + Math.sin(a) * rad * 0.9)]);
      }
      s.shape(pts, { seed: `blob${i}`, fill: PAL.green, w: LW, smooth: true, cut: 1.8 });
      // ombre côté droit/bas en deux tons
      s.clipped(pts, () => shadeFill(s, [[X(cx + rr * 0.15), Y(cy + rr * 1.2)], [X(cx + rr * 1.3), Y(cy + rr * 1.2)], [X(cx + rr * 1.3), Y(cy - rr * 1.2)], [X(cx - rr * 0.7), Y(cy - rr * 1.2)]], 0.38));
      s.ticks({ x: X(cx - rr), y: Y(cy + rr), w: M(rr * 2), h: M(rr * 1.8) }, { n: 40, len: 7, angle: -50, spread: 35, color: PAL.greenDark, opacity: 0.9, w: 1.9, seed: `lf${i}`, inside: inPoly(pts) });
      s.dots({ x: X(cx - rr), y: Y(cy + rr), w: M(rr), h: M(rr) }, { n: 10, r: 2.4, color: "#a9cf6a", opacity: 0.9, seed: `lfd${i}`, inside: inPoly(pts) });
    });

    // ---------- trottoir d'en face : bordure vue de face ----------
    s.shape(s.hand(rect(X(-10.4), Y(0.12), M(20.8), M(0.12)), 0.6, "plinth"), { seed: "plinth", fill: "#a59cb8", w: 2.6 });
    return finishLayer(s, mode, { tint: "#4f5296", rainTint: "#a7abc4", glows: [
        { x: X(-1.3), y: Y(3.7), rx: M(1.6), ry: M(1.6), color: "#ffcc7a", opacity: 0.85 },
        { x: X(-4.45), y: Y(1.5), rx: M(2.2), ry: M(1.4), color: "#ffd38a", opacity: 0.75 },
        { x: X(1.7), y: Y(1.6), rx: M(2.6), ry: M(1.4), color: "#ffc070", opacity: 0.75 },
      ],
      lit: (l) => {
        ([[-9.1, 6.6, 0.95, 1.8], [-5.27, 6.35, 0.85, 1.6], [-2.27, 3.85, 0.85, 1.75], [1.25, 3.95, 0.95, 1.9], [-0.35, 6.85, 0.95, 1.8], [8.9, 3.7, 0.95, 1.75]] as Array<[number, number, number, number]>).forEach(([x, y, w, h], i) =>
          l.fill(rect(X(x + 0.04), Y(y + h - 0.04), M(w - 0.08), M(h - 0.08)), i % 2 ? "#ffd98f" : "#ffe7a8", 0.88),
        );
      } });
  },
};
