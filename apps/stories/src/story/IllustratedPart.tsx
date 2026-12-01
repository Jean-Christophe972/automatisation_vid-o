import { AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { THEME as T } from "../styles/theme";
import { Shot, type LevelShot } from "./LevelReel";
import { Pill, stroke, Subtitles, wrap } from "./StoryPart";
import type { Word } from "./types";

// Partie d'histoire illustrée par IA et animée en 2,5D (niveau 2) : chaque plan = décor vidé + personnages
// détourés animés + effet ; voix, sous-titres mot à mot, accroche, bandeau « PARTIE n », carton de fin.
export type IllustratedShot = LevelShot & { start: number; end: number; text: string };

export type IllustratedPartProps = {
  part: number;
  parts_total: number;
  title: string;
  hook: string;
  audio: string;
  duration_s: number;
  shots: IllustratedShot[];
  words: Word[];
};

const FADE = 6;

export const IllustratedPart: React.FC<IllustratedPartProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const total = props.duration_s;
  const hookOut = interpolate(t, [2.4, 2.8], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const hookIn = spring({ frame, fps, config: { damping: 12, stiffness: 200 } });
  const endIn = spring({ frame: frame - Math.round((total - 3.2) * fps), fps, config: { damping: 11 } });
  const long = props.hook.length > 40;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {props.audio && props.audio !== "none" && <Audio src={staticFile(props.audio)} />}
      {props.shots.map((s, i) => {
        const from = Math.max(0, Math.round(s.start * fps) - (i ? FADE : 0));
        const len = Math.max(1, Math.round(s.end * fps) - from);
        return (
          <Sequence key={i} from={from} durationInFrames={len + (i < props.shots.length - 1 ? FADE : 0)}>
            <Shot s={s} i={i} len={len} />
          </Sequence>
        );
      })}
      <AbsoluteFill>
        <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
          <Pill y={262} text={`PARTIE ${props.part}`} bg={T.ink} fg="#FFFFFF" size={40} />
          {props.part === 1 && hookOut > 0 && (
            <g opacity={hookOut} transform={`translate(540 520) scale(${0.7 + 0.3 * hookIn}) translate(-540 -520)`}>
              {wrap(props.hook, long ? 24 : 20).slice(0, 3).map((line, n) => (
                <text key={n} x={540} y={400 + n * (long ? 84 : 100)} textAnchor="middle" fontSize={long ? 76 : 88}
                  fontFamily={T.hookFont} fill="#FFFFFF" {...stroke} strokeWidth={16}>{line}</text>
              ))}
            </g>
          )}
          {t > total - 3.2 && (
            <g transform={`translate(540 470) scale(${endIn}) translate(-540 -470)`}>
              {props.part < props.parts_total ? (
                <>
                  <Pill y={420} text="LA SUITE DANS" bg={T.gold} fg={T.ink} size={54} />
                  <Pill y={525} text={`LA PARTIE ${props.part + 1} →`} bg={T.gold} fg={T.ink} size={54} />
                </>
              ) : (
                <Pill y={440} text="DIS-LE EN COMMENTAIRE !" bg={T.gold} fg={T.ink} size={52} />
              )}
            </g>
          )}
          <Subtitles words={props.words} t={t} />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
