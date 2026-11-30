import type { Expression } from "./expressions";
import { capShapes, Face } from "./Face";
import type { Proportions, Pt, Skeleton } from "./skeleton";
import type { Theme } from "../styles/theme";

// L'habillage dessine le squelette dans le style du compte, en coordonnées locales (hanche en 0, 0).
export type SkinProps = {
  s: Skeleton;
  pr: Proportions;
  expr: Expression;
  theme: Theme;
  frame: number;
  blink: boolean;
  talk?: number;
  // « other » : personnage secondaire (t-shirt bleu, cheveux au lieu de la casquette).
  variant?: "hero" | "other";
};

const Head: React.FC<SkinProps & { children?: React.ReactNode; capFill?: React.ReactNode }> = ({
  s, pr, expr, theme, frame, blink, talk, children,
}) => (
  <g transform={`translate(${s.head.x} ${s.head.y}) rotate(${s.headAngle})`}>
    {children}
    <Face R={pr.headR} expr={expr} ink={theme.ink} inkW={theme.inkW} blink={blink} frame={frame} talk={talk} />
  </g>
);

// Bras avant levé (coude au-dessus de l'épaule) : dessiné derrière la tête pour ne pas cacher le visage.
const frontArmBehind = (s: Skeleton) => s.elbowF.y < s.shoulder.y - 8;

const mix = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/* ------------------------------ Stick Figure Story ------------------------------ */
// Cartoon coloré : membres épais à bouts ronds, t-shirt, grosse tête blanche, casquette orange.

export const StickSkin: React.FC<SkinProps> = (p) => {
  const { s, pr, theme } = p;
  const other = p.variant === "other";
  const shirt = other ? "#3B6FD8" : theme.shirt;
  const W = pr.limbW;
  const R = pr.headR;
  const seg = (a: Pt, b: Pt, w = W, c = theme.limb) => (
    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c} strokeWidth={w} strokeLinecap="round" />
  );
  const arm = (sh: Pt, el: Pt, ha: Pt) => (
    <g>
      {seg(sh, el)}
      {seg(el, ha)}
      {seg(sh, mix(sh, el, 0.5), W * 2.1, shirt)}
      <circle cx={ha.x} cy={ha.y} r={W * 0.85} fill={theme.limb} />
    </g>
  );
  const leg = (k: Pt, a: Pt, t: Pt) => (
    <g>
      {seg(s.hip, k)}
      {seg(k, a)}
      {seg(a, t, W * 1.35)}
    </g>
  );
  const top = mix(s.hip, s.neck, 0.92);
  const cap = capShapes(pr.headR);
  return (
    <g>
      {arm(s.shoulder, s.elbowB, s.handB)}
      {leg(s.kneeB, s.ankleB, s.toeB)}
      {leg(s.kneeF, s.ankleF, s.toeF)}
      {seg(top, s.hip, 60, shirt)}
      {!other && <circle cx={mix(s.hip, s.neck, 0.62).x + 9} cy={mix(s.hip, s.neck, 0.62).y} r={7} fill={theme.cap} />}
      {frontArmBehind(s) && arm(s.shoulder, s.elbowF, s.handF)}
      <Head {...p}>
        <circle r={pr.headR} fill={theme.headFill} stroke={theme.ink} strokeWidth={theme.inkW} />
        {other ? (
          <path
            d={`M ${-0.95 * R} ${-0.3 * R} Q ${-0.9 * R} ${-1.05 * R} 0 ${-1.02 * R} Q ${0.4 * R} ${-1.3 * R} ${0.5 * R} ${-0.95 * R} Q ${0.95 * R} ${-0.9 * R} ${0.92 * R} ${-0.4 * R} Q ${0.5 * R} ${-0.7 * R} ${-0.2 * R} ${-0.62 * R} Q ${-0.7 * R} ${-0.6 * R} ${-0.95 * R} ${-0.3 * R} Z`}
            fill="#5A3A22" stroke={theme.ink} strokeWidth={theme.inkW} strokeLinejoin="round"
          />
        ) : (
          <>
            <path d={cap.dome} fill={theme.cap} stroke={theme.ink} strokeWidth={theme.inkW} strokeLinejoin="round" />
            <path d={cap.band} fill="none" stroke={theme.capDark} strokeWidth={theme.inkW * 1.4} />
            <path d={cap.brim} fill={theme.capDark} stroke={theme.ink} strokeWidth={theme.inkW} strokeLinejoin="round" />
            <circle {...cap.button} fill={theme.capDark} stroke={theme.ink} strokeWidth={theme.inkW * 0.7} />
          </>
        )}
      </Head>
      {!frontArmBehind(s) && arm(s.shoulder, s.elbowF, s.handF)}
    </g>
  );
};
