import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions } from "../engine/captions/Captions";
import { CameraRig } from "../engine/camera/CameraRig";
import { VoiceData } from "../engine/character/anim";
import { Character3D } from "../engine/character/Character3D";
import { FinishPass } from "../engine/finish/FinishPass";
import { SetView } from "../engine/scenes/SetView";
import { cameraAt, characterAt, flashAt, FPS, resolveScenario } from "../scenario/plan";
import { drawEffects, EffectsOverlay } from "../engine/effects/Overlay";
import { characterOrder } from "../scenario/decors";
import { CAST } from "../engine/character/cast";
import { EXPRESSIONS, POSES } from "../engine/character/presets";
import { Expression, Pose } from "../engine/character/rig";
import { Outfit } from "../engine/character/draw";
import { Scenario } from "../scenario/types";
import { validateScenario } from "../scenario/validate";

export type ScenarioProps = Scenario & { _voices?: Record<string, VoiceData>; finish?: boolean } & Record<string, unknown>;

/** Charge les voix, vérifie le scénario (erreur claire avant tout rendu) et fixe la durée. */
export const calculateScenarioMetadata: CalculateMetadataFunction<ScenarioProps> = async ({ props }) => {
  const voices: Record<string, VoiceData> = {};
  for (const v of props.voices ?? []) {
    const r = await fetch(staticFile(`voice/${v.id}.json`));
    if (r.ok) voices[v.id] = await r.json();
  }
  const { errors, warnings } = validateScenario(props, voices);
  warnings.forEach((w) => console.warn(`[scénario ${props.id}] ${w}`));
  if (errors.length) throw new Error(`Scénario « ${props.id} » invalide :\n- ${errors.join("\n- ")}`);
  return { durationInFrames: Math.round(props.duration * FPS), props: { ...props, _voices: voices } };
};

/** Composition générique : toute vidéo du compte A est un scenario.json rendu par ce composant. */
export const ScenarioVideo: React.FC<ScenarioProps> = (props) => {
  const frame = useCurrentFrame();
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
        {(R.decor.extras?.[R.mode] ?? []).map((e, i) => (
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
      {R.voices.map((v) => (
        <Sequence key={v.id} from={Math.round(v.at * FPS)}>
          <Audio src={staticFile(`voice/${v.id}.mp3`)} volume={v.volume} />
        </Sequence>
      ))}
      <EffectsOverlay svg={fxSvg} />
      {props.captions?.hide ? null : R.voices.map((v) => <Captions key={v.id} words={v.words} start={Math.round(v.at * FPS)} y={props.captions?.y ?? 300} />)}
      {flash > 0 ? <AbsoluteFill style={{ backgroundColor: "#fffaf0", opacity: flash }} /> : null}
    </AbsoluteFill>
  );
};
