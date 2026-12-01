// Kit d'encre « fait main » (guide TOON, partie build) : chaque trait est un polygone plein
// d'épaisseur variable (lissage Catmull-Rom, pression, bouts effilés, tremblement).
// Jamais de `stroke` SVG. Les aplats sont découpés à la main et légèrement décalés du trait.
//
// Toutes les épaisseurs et amplitudes sont données en pixels d'écran (base 1080 de large) ;
// l'objet Svg les convertit en pixels de texture avec son facteur k.

import { noise1D, Rand } from "./rng";

export type P = [number, number];

export const INK = "#170b08";
export const INK_FINE = "#4d140a";

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();

export const ptsToD = (pts: P[], close = true): string => {
  if (!pts.length) return "";
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) d += `L${f1(pts[i][0])} ${f1(pts[i][1])}`;
  return close ? d + "Z" : d;
};

const dist = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Courbe Catmull-Rom ré-échantillonnée tous les `step` px. */
export const catmull = (pts: P[], step: number, closed = false): P[] => {
  if (pts.length < 2) return pts.slice();
  const src = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  const out: P[] = [];
  for (let i = 1; i < src.length - 2; i++) {
    const [p0, p1, p2, p3] = [src[i - 1], src[i], src[i + 1], src[i + 2]];
    const n = Math.max(2, Math.ceil(dist(p1, p2) / step));
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const c = (a: number, b: number, cc: number, d: number) =>
        0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
      out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  if (!closed) out.push(pts[pts.length - 1]);
  return out;
};

/** Polyligne subdivisée en segments droits (garde les angles vifs). */
export const subdivide = (pts: P[], step: number, closed = false): P[] => {
  const out: P[] = [];
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const k = Math.max(1, Math.ceil(dist(a, b) / step));
    for (let j = 0; j < k; j++) out.push(lerp(a, b, j / k));
  }
  if (!closed) out.push(pts[pts.length - 1]);
  return out;
};

export interface StrokeOpts {
  /** épaisseur de base (px écran) */
  w?: number;
  seed: string | number;
  color?: string;
  opacity?: number;
  /** fraction de longueur effilée au début / à la fin */
  taper?: [number, number];
  /** variation de pression (0 = régulier) */
  pressure?: number;
  /** tremblement latéral (px écran) */
  wobble?: number;
  smooth?: boolean;
}

export interface StrokeOut {
  d: string;
  color: string;
  opacity: number;
}

export class Svg {
  readonly parts: string[] = [];
  readonly defs: string[] = [];
  private uid = 0;

  /** w, h : taille de la texture en px ; k : px de texture par px d'écran. */
  constructor(
    readonly w: number,
    readonly h: number,
    readonly k: number,
  ) {}

  id(prefix = "c"): string {
    return `${prefix}${this.uid++}`;
  }

  raw(s: string) {
    this.parts.push(s);
  }

  fill(pts: P[] | string, color: string, opacity = 1, extra = "") {
    const d = typeof pts === "string" ? pts : ptsToD(pts);
    this.parts.push(`<path d="${d}" fill="${color}"${opacity < 1 ? ` fill-opacity="${opacity}"` : ""}${extra}/>`);
  }

  /** Trait encré plein, épaisseur variable. */
  stroke(pts: P[], o: StrokeOpts) {
    const s = this.strokeD(pts, o);
    if (s) this.fill(s.d, s.color, s.opacity);
  }

  strokeD(pts: P[], o: StrokeOpts): StrokeOut | null {
    const k = this.k;
    const w = (o.w ?? 4) * k;
    const r = new Rand(o.seed);
    const pn = noise1D(r.next() * 1e6);
    const wn = noise1D(r.next() * 1e6);
    const pressure = o.pressure ?? 0.55;
    const wobble = (o.wobble ?? 1.25) * k;
    const [ta, tb] = o.taper ?? [0.22, 0.3];
    const step = Math.max(1.5, w * 0.6);
    const line = o.smooth === false ? subdivide(pts, step) : catmull(pts, step);
    if (line.length < 2) return null;
    const cum = [0];
    for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + dist(line[i - 1], line[i]));
    const L = cum[cum.length - 1];
    if (L < 0.5) return null;
    // long trait = on reprend parfois son souffle : creux de pression
    const left: P[] = [];
    const right: P[] = [];
    for (let i = 0; i < line.length; i++) {
      const t = cum[i] / L;
      const a = line[Math.max(0, i - 1)];
      const b = line[Math.min(line.length - 1, i + 1)];
      let nx = -(b[1] - a[1]);
      let ny = b[0] - a[0];
      const nl = Math.hypot(nx, ny) || 1;
      nx /= nl;
      ny /= nl;
      const tap = Math.min(1, ta > 0 ? Math.pow(t / ta, 0.55) : 1) * Math.min(1, tb > 0 ? Math.pow((1 - t) / tb, 0.55) : 1);
      const pr = 1 + pressure * pn(cum[i] / (34 * k));
      const half = Math.max(0.25 * k, (w * Math.max(0.06, tap) * pr) / 2);
      const off = wobble * wn(cum[i] / (26 * k));
      const cx = line[i][0] + nx * off;
      const cy = line[i][1] + ny * off;
      left.push([cx + nx * half, cy + ny * half]);
      right.push([cx - nx * half, cy - ny * half]);
    }
    return { d: ptsToD([...left, ...right.reverse()]), color: o.color ?? INK, opacity: o.opacity ?? 1 };
  }

  /** Bords découpés à la main : subdivise et décale chaque point. */
  jitter(pts: P[], amp: number, seed: string | number, closed = true, smooth = false): P[] {
    const r = new Rand(seed);
    const n = noise1D(r.next() * 1e6);
    const a = amp * this.k;
    const base = smooth ? catmull(pts, 6 * this.k, closed) : subdivide(pts, 10 * this.k, closed);
    let s = 0;
    return base.map((p, i) => {
      if (i > 0) s += dist(base[i - 1], p);
      return [p[0] + n(s / (18 * this.k)) * a, p[1] + n(s / (18 * this.k) + 77) * a] as P;
    });
  }

  /** Décalage des sommets (géométrie pas tout à fait droite, dessinée à main levée). */
  hand(pts: P[], amp: number, seed: string | number): P[] {
    const r = new Rand(seed);
    const a = amp * this.k;
    return pts.map(([x, y]) => [x + r.gauss() * a * 0.5, y + r.gauss() * a * 0.5] as P);
  }

  /**
   * Forme encrée : aplat découpé main + contour en traits séparés qui se croisent aux coins,
   * avec de rares petites cassures. `smooth` pour les formes courbes.
   */
  shape(
    pts: P[],
    o: {
      seed: string | number;
      fill?: string;
      fillOpacity?: number;
      w?: number;
      color?: string;
      smooth?: boolean;
      /** contour désactivé (aplat seul) */
      noLine?: boolean;
      /** amplitude de découpe de l'aplat (px écran) */
      cut?: number;
      /** décalage d'impression de l'aplat (px écran) */
      misreg?: number;
      gaps?: number;
      lineOpacity?: number;
      /** ne tracer que certains côtés (index des arêtes) */
      sides?: number[];
    },
  ) {
    const r = new Rand(o.seed);
    if (o.fill) {
      const m = (o.misreg ?? 1.7) * this.k;
      const dx = r.range(-m, m);
      const dy = r.range(-m, m);
      const cutPts = this.jitter(pts, o.cut ?? 0.7, `${o.seed}-f`, true, o.smooth).map(([x, y]) => [x + dx, y + dy] as P);
      this.fill(cutPts, o.fill, o.fillOpacity ?? 1);
    }
    if (o.noLine) return;
    this.outline(pts, { ...o, seed: `${o.seed}-o` });
  }

  outline(
    pts: P[],
    o: { seed: string | number; w?: number; color?: string; smooth?: boolean; gaps?: number; lineOpacity?: number; sides?: number[]; closed?: boolean },
  ) {
    const r = new Rand(o.seed);
    const w = o.w ?? 3.6;
    const closed = o.closed ?? true;
    const gaps = o.gaps ?? 0.17;
    if (o.smooth) {
      // courbe : 2 ou 3 arcs qui se chevauchent légèrement
      const curve = catmull(pts, 3 * this.k, closed);
      const n = curve.length;
      const arcs = closed ? r.int(2, 3) : 1;
      const start = r.int(0, n - 1);
      for (let a = 0; a < arcs; a++) {
        const s0 = start + Math.floor((a * n) / arcs) - r.int(1, 4);
        let s1 = start + Math.floor(((a + 1) * n) / arcs) + r.int(1, 5);
        if (r.chance(gaps)) s1 -= r.int(3, 8);
        const seg: P[] = [];
        for (let i = s0; i <= s1; i++) seg.push(curve[((i % n) + n) % n]);
        this.stroke(seg, { w: w * r.range(0.85, 1.15), seed: `${o.seed}-a${a}`, color: o.color, opacity: o.lineOpacity, taper: [0.08, 0.1], smooth: false });
      }
      return;
    }
    const n = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) {
      if (o.sides && !o.sides.includes(i)) continue;
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const L = dist(a, b);
      if (L < 1) continue;
      const ux = (b[0] - a[0]) / L;
      const uy = (b[1] - a[1]) / L;
      // débord aux coins (trait de plume qui dépasse) ou léger manque
      const o0 = r.range(-0.8, 3.4) * this.k;
      let o1 = r.range(-0.8, 3.8) * this.k;
      if (r.chance(gaps)) o1 = -r.range(3, 9) * this.k;
      const p0: P = [a[0] - ux * o0, a[1] - uy * o0];
      const p1: P = [b[0] + ux * o1, b[1] + uy * o1];
      const segs: P[][] = [];
      // cassure au milieu d'un long trait
      if (L > 160 * this.k && r.chance(gaps * 1.5)) {
        const t = r.range(0.35, 0.65);
        const g = r.range(2, 5) * this.k / L;
        segs.push([p0, lerp(p0, p1, t - g)], [lerp(p0, p1, t + g), p1]);
      } else segs.push([p0, p1]);
      segs.forEach((sg, j) =>
        this.stroke(subdivide(sg, 14 * this.k), {
          w: w * r.range(0.8, 1.2),
          seed: `${o.seed}-e${i}-${j}`,
          color: o.color,
          opacity: o.lineOpacity,
          taper: [0.1, 0.14],
          smooth: false,
        }),
      );
      // repasse de plume : un second trait fin, légèrement décalé, sur une partie du côté
      if (L > 30 * this.k && r.chance(0.22)) {
        const t0 = r.range(0.05, 0.4);
        const t1 = Math.min(0.97, t0 + r.range(0.25, 0.55));
        const d = r.range(1.0, 2.2) * this.k * (r.chance(0.5) ? 1 : -1);
        const q0 = lerp(p0, p1, t0);
        const q1 = lerp(p0, p1, t1);
        this.stroke(subdivide([[q0[0] - uy * d, q0[1] + ux * d], [q1[0] - uy * d, q1[1] + ux * d]], 14 * this.k), {
          w: w * 0.38,
          seed: `${o.seed}-r${i}`,
          color: o.color,
          opacity: 0.55 * (o.lineOpacity ?? 1),
          taper: [0.35, 0.4],
          smooth: false,
        });
      }
    }
  }

  /** Petits traits courts (texture : enduit, herbe, bois). Jamais de longues hachures. */
  ticks(
    area: { x: number; y: number; w: number; h: number },
    o: { n: number; len: number; w?: number; angle?: number; spread?: number; color?: string; opacity?: number; seed: string | number; inside?: (p: P) => boolean },
  ) {
    const r = new Rand(o.seed);
    for (let i = 0; i < o.n; i++) {
      const x = area.x + r.next() * area.w;
      const y = area.y + r.next() * area.h;
      if (o.inside && !o.inside([x, y])) continue;
      const ang = ((o.angle ?? 0) + r.gauss() * (o.spread ?? 12)) * (Math.PI / 180);
      const l = o.len * this.k * r.range(0.6, 1.3);
      const p0: P = [x, y];
      const p1: P = [x + Math.cos(ang) * l, y + Math.sin(ang) * l];
      const mid = lerp(p0, p1, 0.5);
      mid[0] += r.gauss() * l * 0.08;
      mid[1] += r.gauss() * l * 0.08;
      this.stroke([p0, mid, p1], { w: (o.w ?? 1.8) * r.range(0.7, 1.2), seed: `${o.seed}-${i}`, color: o.color ?? INK_FINE, opacity: o.opacity ?? 0.75, taper: [0.4, 0.5], wobble: 0.2 });
    }
  }

  dots(area: { x: number; y: number; w: number; h: number }, o: { n: number; r: number; color?: string; opacity?: number; seed: string | number; inside?: (p: P) => boolean; stretchY?: number }) {
    const rr = new Rand(o.seed);
    for (let i = 0; i < o.n; i++) {
      const x = area.x + rr.next() * area.w;
      const y = area.y + rr.next() * area.h;
      if (o.inside && !o.inside([x, y])) continue;
      const rad = o.r * this.k * rr.range(0.6, 1.3);
      this.raw(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rad)}" ry="${f1(rad * rr.range(0.7, 1) * (o.stretchY ?? 1))}" fill="${o.color ?? INK_FINE}" fill-opacity="${o.opacity ?? 0.7}"/>`);
    }
  }

  /** Rangée de petits tirets (tricot, fourrure, frange). */
  dashRow(a: P, b: P, o: { n: number; len: number; angle?: number; w?: number; color?: string; opacity?: number; seed: string | number }) {
    const r = new Rand(o.seed);
    const base = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2 + ((o.angle ?? 0) * Math.PI) / 180;
    for (let i = 0; i < o.n; i++) {
      const p = lerp(a, b, (i + 0.5 + r.gauss() * 0.15) / o.n);
      const l = o.len * this.k * r.range(0.75, 1.2);
      const ang = base + r.gauss() * 0.12;
      this.stroke([p, [p[0] + Math.cos(ang) * l, p[1] + Math.sin(ang) * l]], { w: (o.w ?? 1.8) * r.range(0.8, 1.15), seed: `${o.seed}-${i}`, color: o.color ?? INK, opacity: o.opacity ?? 0.85, taper: [0.3, 0.45], wobble: 0.15 });
    }
  }

  /** Fissure ramifiée. */
  crack(start: P, o: { len: number; angle: number; seed: string | number; w?: number; branches?: number }) {
    const r = new Rand(o.seed);
    const grow = (p: P, ang: number, len: number, depth: number, id: string) => {
      const pts: P[] = [p];
      let cur = p;
      const nseg = r.int(3, 5);
      for (let i = 0; i < nseg; i++) {
        ang += r.gauss() * 0.45;
        const l = (len / nseg) * this.k;
        cur = [cur[0] + Math.cos(ang) * l, cur[1] + Math.sin(ang) * l];
        pts.push(cur);
        if (depth < 2 && r.chance(0.35)) grow(cur, ang + r.pick([-1, 1]) * r.range(0.5, 1.1), len * 0.45, depth + 1, `${id}-${i}`);
      }
      this.stroke(pts, { w: (o.w ?? 1.9) * (1 - depth * 0.3), seed: id, color: INK_FINE, opacity: 0.8, smooth: false, taper: [0.15, 0.6], wobble: 0.2 });
    };
    grow(start, (o.angle * Math.PI) / 180, o.len, 0, String(o.seed));
  }

  /** Groupe découpé par un polygone (ombres posées dans une forme). */
  clipped(poly: P[], draw: () => void) {
    const id = this.id("clip");
    this.defs.push(`<clipPath id="${id}"><path d="${ptsToD(poly)}"/></clipPath>`);
    this.parts.push(`<g clip-path="url(#${id})">`);
    draw();
    this.parts.push(`</g>`);
  }

  group(attrs: string, draw: () => void) {
    this.parts.push(`<g ${attrs}>`);
    draw();
    this.parts.push(`</g>`);
  }

  /** Flou (pour le premier plan et l'arrière-plan lointain). */
  blurred(px: number, draw: () => void) {
    const id = this.id("blur");
    this.defs.push(`<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${f1(px * this.k)}"/></filter>`);
    this.group(`filter="url(#${id})"`, draw);
  }

  /** Texte peint à la main : bords irréguliers via un léger déplacement par bruit. */
  text(x: number, y: number, str: string, o: { size: number; fill: string; family?: string; weight?: number; italic?: boolean; spacing?: number; anchor?: string }) {
    if (!this.defs.some((d) => d.startsWith('<filter id="handText"'))) {
      this.defs.push(
        `<filter id="handText" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${f1(2.6 * this.k)}" xChannelSelector="R" yChannelSelector="G"/></filter>`,
      );
    }
    const fam = o.family ?? "Futura, Avenir Next, DejaVu Sans, sans-serif";
    this.parts.push(
      `<text x="${f1(x)}" y="${f1(y)}" font-family="${fam}" font-weight="${o.weight ?? 700}"${o.italic ? ' font-style="italic"' : ""} font-size="${f1(o.size)}" letter-spacing="${f1(o.spacing ?? 0)}" fill="${o.fill}" text-anchor="${o.anchor ?? "middle"}" filter="url(#handText)">${str}</text>`,
    );
  }

  toString(): string {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}"><defs>${this.defs.join("")}</defs>${this.parts.join("")}</svg>`;
  }
}

export const rect = (x: number, y: number, w: number, h: number): P[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

export const ellipsePts = (cx: number, cy: number, rx: number, ry: number, n = 14, rot = 0): P[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)] as P;
  });

export const inPoly = (pts: P[]) => ([x, y]: P): boolean => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
