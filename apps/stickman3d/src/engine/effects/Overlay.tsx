// Effets visuels dessinés par-dessus l'image, avec le même trait encré :
// pluie de billets, confettis, étincelles de choc, bulle de pensée, lignes de vitesse, symboles au-dessus de la tête.
// Les effets liés à un personnage suivent sa tête projetée à l'écran (la caméra peut bouger).
import React from "react";
import { spring } from "remotion";
import { CameraPose } from "../camera/CameraRig";
import { INK, P, Svg } from "../ink/ink";
import { Rand } from "../ink/rng";

export type V3 = [number, number, number];

/** projette un point 3D (m) en pixels d'écran, et donne l'échelle (px par m) à cette profondeur */
export const project = (cam: CameraPose, p: V3, w: number, h: number): { x: number; y: number; scale: number; visible: boolean } => {
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (a: V3): V3 => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const fwd = norm(sub(cam.target, cam.position));
  const right = norm(cross(fwd, [0, 1, 0]));
  const up = cross(right, fwd);
  const d = sub(p, cam.position);
  const zc = dot(d, fwd);
  const f = h / 2 / Math.tan(((cam.fov / 2) * Math.PI) / 180);
  return { x: w / 2 + (dot(d, right) / zc) * f, y: h / 2 - (dot(d, up) / zc) * f, scale: f / zc, visible: zc > 0.2 };
};

export interface FxItem {
  type: string;
  t: number;
  dur?: number;
  amount?: number;
  item?: string;
  /** tête du personnage concerné, en m (monde) */
  head?: V3;
}

const BILL = "#9cc77e";
const CONF = ["#e5404f", "#e9b94f", "#3a55bf", "#6b9a4b", "#e79aa0", "#7b8cc4", "#f3ede2"];

const rotPts = (cx: number, cy: number, w: number, h: number, a: number): P[] =>
  ([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] as P[]).map(([x, y]) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]);

const heart = (cx: number, cy: number, s: number): P[] =>
  Array.from({ length: 32 }, (_, k) => {
    const t = (k / 32) * Math.PI * 2;
    return [cx + 16 * Math.sin(t) ** 3 * s, cy - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s];
  });

/** dessine tous les effets actifs à l'instant t ; renvoie un SVG (chaîne) ou null */
export const drawEffects = (fx: FxItem[], t: number, cam: CameraPose, W: number, H: number, fps: number): string | null => {
  const active = fx.filter((e) => t >= e.t && t <= e.t + (e.dur ?? defaultDur(e.type)) + 0.4);
  if (!active.length) return null;
  const s = new Svg(W, H, 1);
  active.forEach((e, ei) => {
    const dur = e.dur ?? defaultDur(e.type);
    const u = t - e.t;
    const fade = u > dur ? Math.max(0, 1 - (u - dur) / 0.4) : 1;
    const pop = spring({ frame: u * fps, fps, config: { damping: 10, stiffness: 220, mass: 0.6 } });
    const head = e.head ? project(cam, e.head, W, H) : null;
    const r = new Rand(`fx${ei}${e.type}${e.t}`);
    switch (e.type) {
      case "money":
      case "confetti": {
        const money = e.type === "money";
        const n = Math.round((money ? 26 : 70) * (e.amount ?? 1));
        for (let i = 0; i < n; i++) {
          const x0 = r.range(-60, W + 60);
          const delay = r.range(0, dur * 0.6);
          const speed = r.range(money ? 380 : 450, money ? 620 : 800);
          const sway = r.range(20, 60);
          const ph = r.range(0, 6.28);
          const spin = r.range(1.5, 4) * (r.chance(0.5) ? 1 : -1);
          const tt = u - delay;
          if (tt < 0) continue;
          const y = -120 + tt * speed;
          if (y > H + 120) continue;
          const x = x0 + Math.sin(tt * 2.6 + ph) * sway;
          const a = ph + tt * spin;
          if (money) {
            const flip = Math.abs(Math.cos(tt * 3 + ph));
            const pts = rotPts(x, y, 118, 56 * (0.35 + 0.65 * flip), a);
            s.shape(pts, { seed: `bill${ei}${i}`, fill: BILL, w: 2.6, cut: 0.3, misreg: 0.6, lineOpacity: fade });
            s.outline(rotPts(x, y, 96, 40 * (0.35 + 0.65 * flip), a), { seed: `billIn${ei}${i}`, w: 1.4, color: "#3f6b34", lineOpacity: 0.8 * fade });
            s.fill(rotPts(x, y, 22, 22 * (0.35 + 0.65 * flip), a), "#c9e3a8", fade);
          } else {
            const flip = Math.cos(tt * 7 + ph);
            s.fill(rotPts(x, y, 13 * Math.abs(flip) + 2, 24, a), CONF[i % CONF.length], fade);
          }
        }
        break;
      }
      case "sparks": {
        if (!head?.visible) break;
        const k = Math.min(1, u / 0.3);
        const R0 = head.scale * 0.34;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 + r.range(-0.15, 0.15);
          const r1 = R0 + head.scale * (0.08 + 0.18 * k);
          const r2 = r1 + head.scale * (0.08 + r.range(0, 0.08)) * (1 - k * 0.6);
          s.stroke([[head.x + Math.cos(a) * r1, head.y + Math.sin(a) * r1], [head.x + Math.cos(a) * r2, head.y + Math.sin(a) * r2]], { w: 7 * (1 - k * 0.5), seed: `spk${ei}${i}`, color: i % 2 ? "#ffd84a" : INK, opacity: fade * (1 - k * 0.7), taper: [0.1, 0.6] });
        }
        for (let i = 0; i < 4; i++) {
          const a = r.range(0, 6.28);
          const d = R0 + head.scale * r.range(0.15, 0.3) * k;
          const cx = head.x + Math.cos(a) * d;
          const cy = head.y + Math.sin(a) * d;
          const z = head.scale * 0.05 * (1 - k * 0.5);
          s.shape([[cx, cy - z * 2], [cx + z * 0.5, cy - z * 0.5], [cx + z * 2, cy], [cx + z * 0.5, cy + z * 0.5], [cx, cy + z * 2], [cx - z * 0.5, cy + z * 0.5], [cx - z * 2, cy], [cx - z * 0.5, cy - z * 0.5]], { seed: `star${ei}${i}`, fill: "#fff3a8", w: 2.4, lineOpacity: fade });
        }
        break;
      }
      case "thought": {
        if (!head?.visible) break;
        const sc = head.scale * pop * fade;
        const bx = head.x + head.scale * 0.42;
        const by = head.y - head.scale * 0.78;
        // petites bulles qui montent de la tête
        [[0.2, -0.38, 0.045], [0.3, -0.5, 0.065]].forEach(([dx, dy, rr], i) =>
          s.shape(Array.from({ length: 14 }, (_, k) => [head.x + head.scale * dx + Math.cos((k / 14) * 6.283) * sc * rr, head.y + head.scale * dy + Math.sin((k / 14) * 6.283) * sc * rr] as P), { seed: `tb${ei}${i}`, fill: "#fbfaf5", w: 3, smooth: true }),
        );
        const cloud: P[] = [];
        for (let k = 0; k < 40; k++) {
          const a = (k / 40) * Math.PI * 2;
          const bump = 1 + 0.12 * Math.abs(Math.sin(a * 4));
          cloud.push([bx + Math.cos(a) * sc * 0.36 * bump, by + Math.sin(a) * sc * 0.27 * bump]);
        }
        s.shape(cloud, { seed: `cloud${ei}`, fill: "#fbfaf5", w: 4, smooth: true });
        drawIcon(s, e.item ?? "argent", bx, by, sc * 0.2, `th${ei}`);
        break;
      }
      case "symbol": {
        if (!head?.visible) break;
        const sc = head.scale * (0.55 + 0.45 * pop) * fade;
        const bob = Math.sin(u * 6) * head.scale * 0.015;
        drawIcon(s, e.item ?? "exclamation", head.x + head.scale * 0.3, head.y - head.scale * 0.55 + bob, sc * 0.16, `sy${ei}`);
        break;
      }
      case "rain": {
        // pluie : traits fins et obliques qui tombent vite, en boucle
        const rr = new Rand(`rain${ei}`);
        for (let i = 0; i < 150; i++) {
          const x0 = rr.range(-100, W + 100);
          const y0 = rr.range(0, H + 200);
          const sp = rr.range(1700, 2300);
          const len = rr.range(55, 115);
          const y = ((y0 + u * sp) % (H + 200)) - 100;
          const x = x0 - (y + 100) * 0.18;
          s.stroke([[x, y], [x - len * 0.18, y + len]], { w: rr.range(1.6, 3), seed: `rn${i}`, color: "#eef2ff", opacity: 0.55, taper: [0.2, 0.3], wobble: 0 });
        }
        break;
      }
      case "speedlines": {
        const rr = new Rand(`sl${ei}${Math.floor(u * fps / 2)}`);
        for (let i = 0; i < 46; i++) {
          const a = (i / 46) * Math.PI * 2 + rr.range(-0.05, 0.05);
          const R1 = Math.hypot(W, H) * 0.62;
          const R2 = R1 - rr.range(H * 0.12, H * 0.3);
          s.stroke([[W / 2 + Math.cos(a) * R1, H / 2 + Math.sin(a) * R1], [W / 2 + Math.cos(a) * R2, H / 2 + Math.sin(a) * R2]], { w: rr.range(4, 12), seed: `sl${ei}${i}`, color: INK, opacity: 0.75 * fade, taper: [0.02, 0.9] });
        }
        break;
      }
      default:
        break;
    }
  });
  return s.toString();
};

const defaultDur = (type: string) => ({ money: 2.6, confetti: 2.6, sparks: 0.45, thought: 2.2, speedlines: 1.0, symbol: 1.6 } as Record<string, number>)[type] ?? 1;

/** icônes encrées : argent, coeur, question, idee, exclamation, colere */
const drawIcon = (s: Svg, item: string, cx: number, cy: number, z: number, key: string) => {
  if (z <= 0) return;
  if (item === "coeur") {
    s.shape(heart(cx, cy + z * 0.1, z / 17), { seed: `${key}h`, fill: "#e5404f", w: 4, smooth: true });
    s.fill(heart(cx - z * 0.3, cy - z * 0.3, z / 80), "#ffffff", 0.8);
  } else if (item === "argent") {
    [[-0.45, 0.25, -0.2], [0.05, 0.05, 0.15]].forEach(([dx, dy, a], i) => {
      s.shape(rotPts(cx + dx * z, cy + dy * z, z * 1.5, z * 0.72, a), { seed: `${key}b${i}`, fill: BILL, w: 3 });
      s.fill(rotPts(cx + dx * z, cy + dy * z, z * 0.3, z * 0.3, a), "#c9e3a8");
    });
    s.shape(Array.from({ length: 18 }, (_, k) => [cx + z * 0.6 + Math.cos((k / 18) * 6.283) * z * 0.42, cy + z * 0.45 + Math.sin((k / 18) * 6.283) * z * 0.42] as P), { seed: `${key}c`, fill: "#e9b94f", w: 3, smooth: true });
  } else if (item === "idee") {
    const bulb: P[] = Array.from({ length: 24 }, (_, k) => {
      const a = (k / 24) * Math.PI * 2;
      return [cx + Math.cos(a) * z * 0.62, cy - z * 0.2 + Math.sin(a) * z * 0.62];
    });
    s.shape(bulb, { seed: `${key}bulb`, fill: "#ffe46a", w: 4, smooth: true });
    s.shape(rotPts(cx, cy + z * 0.62, z * 0.55, z * 0.35, 0), { seed: `${key}base`, fill: "#a3a9ba", w: 3 });
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k - 2) * 0.55;
      s.stroke([[cx + Math.cos(a) * z * 0.85, cy - z * 0.2 + Math.sin(a) * z * 0.85], [cx + Math.cos(a) * z * 1.15, cy - z * 0.2 + Math.sin(a) * z * 1.15]], { w: 4, seed: `${key}ray${k}`, taper: [0.1, 0.5] });
    }
  } else if (item === "question") {
    const pts: P[] = [];
    for (let k = 0; k <= 14; k++) {
      const a = Math.PI * 1.1 - (k / 14) * Math.PI * 1.55;
      pts.push([cx + Math.cos(a) * z * 0.42, cy - z * 0.45 - Math.sin(a) * z * 0.42]);
    }
    pts.push([cx + z * 0.05, cy + z * 0.15], [cx, cy + z * 0.35]);
    s.stroke(pts, { w: z * 0.32, seed: `${key}q`, color: "#3a55bf", taper: [0.05, 0.1] });
    s.shape(Array.from({ length: 12 }, (_, k) => [cx + Math.cos((k / 12) * 6.283) * z * 0.14, cy + z * 0.68 + Math.sin((k / 12) * 6.283) * z * 0.14] as P), { seed: `${key}qd`, fill: "#3a55bf", w: 3, smooth: true });
  } else if (item === "colere") {
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const pts: P[] = ([[0.25, 0.95], [0.45, 0.45], [0.95, 0.25]] as P[]).map(([x, y]) => [cx + (x * Math.cos(a) - y * Math.sin(a)) * z * 0.7, cy + (x * Math.sin(a) + y * Math.cos(a)) * z * 0.7]);
      s.stroke(pts, { w: z * 0.22, seed: `${key}a${k}`, color: "#cf3a2e", taper: [0.2, 0.2] });
    }
  } else {
    // point d'exclamation : barre effilée + point, jaune cerné d'encre
    s.shape([[cx - z * 0.22, cy - z * 0.95], [cx + z * 0.22, cy - z * 0.95], [cx + z * 0.08, cy + z * 0.25], [cx - z * 0.08, cy + z * 0.25]], { seed: `${key}ex`, fill: "#ffd84a", w: 4 });
    s.shape(Array.from({ length: 12 }, (_, k) => [cx + Math.cos((k / 12) * 6.283) * z * 0.16, cy + z * 0.58 + Math.sin((k / 12) * 6.283) * z * 0.16] as P), { seed: `${key}exd`, fill: "#ffd84a", w: 4, smooth: true });
  }
};

export const EffectsOverlay: React.FC<{ svg: string | null }> = ({ svg }) =>
  svg ? <div style={{ position: "absolute", inset: 0 }} dangerouslySetInnerHTML={{ __html: svg }} /> : null;
