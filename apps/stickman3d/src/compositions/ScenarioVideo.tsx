import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions } from "../engine/captions/Captions";
import { HookTitle } from "../engine/captions/HookTitle";
import { CameraRig } from "../engine/camera/CameraRig";
import { VoiceData } from "../engine/character/anim";
import { Character3D } from "../engine/character/Character3D";
import { FinishPass } from "../engine/finish/FinishPass";
import { SetView } from "../engine/scenes/SetView";
import { cameraAt, characterAt, flashAt, FPS, resolveScenario, resolveTime } from "../scenario/plan";
import { drawEffects, EffectsOverlay } from "../engine/effects/Overlay";
import { characterOrder } from "../scenario/decors";
import { CAST } from "../engine/character/cast";
import { EXPRESSIONS, POSES } from "../engine/character/presets";
import { Expression, Pose } from "../engine/character/rig";
import { Outfit } from "../engine/character/draw";
import { Scenario } from "../scenario/types";
import { validateScenario } from "../scenario/validate";

/** texte de fin (« Partie 2 → ») : gros, jaune, cerné d'encre, qui arrive en ressort */
const EndText: React.FC<{ text: string; frame: number; total: number }> = ({ text, frame, total }) => {
  const start = total - Math.round(1.6 * FPS);
  if (frame < start) return null;
  const k = spring({ frame: frame - start, fps: FPS, config: { damping: 10, stiffness: 180, mass: 0.7 } });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 380 }}>
      <div
        style={{
          maxWidth: 960,
          textAlign: "center",
          lineHeight: 1.05,
          fontFamily: "'Avenir Next', 'Futura', 'Arial Black', sans-serif",
          fontWeight: 900,
          fontSize: text.length > 14 ? 104 : 124,
          color: "#ffe21a",
          WebkitTextStroke: "16px #1b0e0a",
          paintOrder: "stroke fill",
          textShadow: "0 9px 0 rgba(27,14,10,0.85)",
          transform: `scale(${0.4 + 0.6 * k}) rotate(${(1 - k) * -8}deg)`,
          textTransform: "uppercase",
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

export type ScenarioProps = Scenario & { _voices?: Record<string, VoiceData>; finish?: boolean; _frame?: number } & Record<string, unknown>;

/** Charge les voix, vérifie le scénario (erreur claire avant tout rendu) et fixe la durée. */
export const calculateScenarioMetadata: CalculateMetadataFunction<ScenarioProps> = async ({ props }) => {
  const voices: Record<string, VoiceData> = {};
  for (const v of props.voices ?? []) {
    const r = await fetch(staticFile(`voice/${v.id}.json`));
    if (r.ok) voices[v.id] = await r.json();
  }
  // répliques enchaînées : « after » = démarre à la fin d'une autre réplique, plus un silence
  const lines = (props.voices ?? []).map((v) => ({ ...v }));
  for (const v of lines) {
    if (v.after) {
      const prev = lines.find((p) => p.id === v.after);
      if (prev && voices[prev.id]) v.at = prev.at + voices[prev.id].duration + (v.gap ?? 0.3);
    }
  }
  props = { ...props, voices: lines };
  // durée « auto » : fin de la dernière réplique + une petite marge
  const auto = (props.duration as unknown) === "auto";
  const duration = auto ? Math.max(1, ...(props.voices ?? []).map((v) => v.at + (voices[v.id]?.duration ?? 0))) + (props.tail ?? 0.7) : props.duration;
  const sc = { ...props, duration };
  const { errors, warnings } = validateScenario(sc, voices);
  warnings.forEach((w) => console.warn(`[scénario ${props.id}] ${w}`));
  if (errors.length) throw new Error(`Scénario « ${props.id} » invalide :\n- ${errors.join("\n- ")}`);
  return { durationInFrames: Math.round(duration * FPS), props: { ...sc, _voices: voices } };
};

/** Composition générique : toute vidéo du compte A est un scenario.json rendu par ce composant. */
export const ScenarioVideo: React.FC<ScenarioProps> = (props) => {
  // _frame : image imposée (couverture : une image fixe tirée de la scène)
  const current = useCurrentFrame();
  const frame = props._frame ?? current;
  const { width, height } = useVideoConfig();
  const R = useMemo(() => resolveScenario(props, props._voices ?? {}), [props]);
  const t = frame / FPS;
  // tous les personnages animés (le principal, puis les autres)
  const states = R.actors.map((a) => characterAt(R, t, a.def.id));
  const posOf = (who: string): [number, number] => {
    const c = states.find((x) => x.id === who) ?? states[0];
    return [c.x, c.z];
  };
  const cam = cameraAt(R, t, posOf);
  // effets : la tête de chaque personnage, en coordonnées du monde
  const headOf = (who: string): [number, number, number] => {
    const c = states.find((x) => x.id === who) ?? states[0];
    const floor = R.decor.floorAt?.(c.x, c.z) ?? 0;
    const h = (c.outfit.shape?.height ?? 1) * (c.pose.pelvis[1] + 67) / 100;
    return [c.x, floor + h, c.z];
  };
  const fxSvg = drawEffects(
    [
      ...R.effects.filter((e) => !["punch", "shake", "flash"].includes(e.type)).map((e) => ({ ...e, head: headOf(e.who ?? "main") })),
      ...(R.mode === "rain" ? [{ type: "rain", t: 0, dur: R.sc.duration }] : []),
    ],
    t,
    cam,
    width,
    height,
    FPS,
  );
  const clear = R.decor.clear[R.mode] ?? "#000000";
  const flash = flashAt(R, t);
  return (
    <AbsoluteFill style={{ backgroundColor: clear }}>
      <ThreeCanvas width={width} height={height} flat linear gl={{ antialias: true, preserveDrawingBuffer: true }} onCreated={({ gl }) => gl.setClearColor(clear)}>
        <CameraRig pose={cam} />
        <SetView layers={R.decor.layers} mode={R.mode} cameraZ={cam.position[2]} time={t} />
        {states.map((ch) => (
          <Character3D
            key={ch.id}
            at={[ch.x, ch.z]}
            y={R.decor.floorAt?.(ch.x, ch.z) ?? 0}
            pose={ch.pose}
            expr={ch.expr}
            outfit={ch.outfit}
            light={R.light}
            order={characterOrder(R.decor.layers, ch.z)}
            shadowDir={R.light.shadowDir}
            shadowStrength={R.light.shadowStrength}
            seed={`${ch.id}b${Math.floor(frame / 4)}`}
          />
        ))}
        {(props.noExtras ? [] : R.decor.extras?.[R.mode] ?? []).map((e, i) => (
          <Character3D
            key={`extra${i}`}
            at={e.at}
            y={e.y ?? 0}
            pose={(POSES as Record<string, Pose>)[e.pose]}
            expr={(EXPRESSIONS as Record<string, Expression>)[e.expression]}
            outfit={(CAST as Record<string, Outfit>)[e.cast]}
            light={R.light}
            order={characterOrder(R.decor.layers, e.at[1])}
            shadowDir={R.light.shadowDir}
            shadowStrength={R.light.shadowStrength * 0.8}
            seed={`extra${i}`}
          />
        ))}
        {props.finish === false ? null : <FinishPass />}
      </ThreeCanvas>
      {props.music ? (
        <Audio
          src={staticFile(props.music.src)}
          startFrom={Math.round((props.music.start ?? 0) * FPS)}
          volume={(f) => {
            const m = props.music!;
            const total = Math.round(R.sc.duration * FPS);
            const fin = m.fadeIn ? Math.min(1, f / 30) : 1;
            const fout = m.fadeOut ? Math.max(0, Math.min(1, (total - f) / 45)) : 1;
            return (m.volume ?? 0.06) * fin * fout;
          }}
        />
      ) : null}
      {R.voices.map((v) => (
        <Sequence key={v.id} from={Math.round(v.at * FPS)}>
          <Audio src={staticFile(`voice/${v.id}.mp3`)} volume={v.volume} />
        </Sequence>
      ))}
      {(props.sfx ?? []).map((s, i) => (
        <Sequence key={`sfx${i}`} from={Math.max(0, Math.round(resolveTime(s.at, R.sc, props._voices ?? {}) * FPS))}>
          <Audio src={staticFile(s.src)} volume={s.volume ?? 0.8} />
        </Sequence>
      ))}
      <EffectsOverlay svg={fxSvg} />
      {props.hook && R.voices[0] ? (
        <HookTitle
          words={R.voices[0].words}
          start={Math.round(R.voices[0].at * FPS)}
          end={Math.round((R.voices[1]?.at ?? R.voices[0].at + R.voices[0].data.duration + 0.4) * FPS)}
        />
      ) : null}
      {props.captions?.hide ? null : R.voices.map((v, k) => {
        if (props.hook && k === 0) return null; // la phrase d'accroche est déjà affichée en gros
        // la ligne s'efface quand la réplique suivante commence
        const next = Math.min(...R.voices.filter((o) => o.at > v.at).map((o) => o.at));
        return <Captions key={v.id} words={v.words} start={Math.round(v.at * FPS)} end={Number.isFinite(next) ? Math.round(next * FPS) : undefined} y={props.captions?.y ?? 300} />;
      })}
      {flash > 0 ? <AbsoluteFill style={{ backgroundColor: "#fffaf0", opacity: flash }} /> : null}
      {props.endText ? <EndText text={props.endText} frame={frame} total={Math.round(R.sc.duration * FPS)} /> : null}
    </AbsoluteFill>
  );
};
