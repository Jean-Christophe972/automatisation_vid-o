import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig } from "../engine/camera/CameraRig";
import { FinishPass } from "../engine/finish/FinishPass";
import { SetView } from "../engine/scenes/SetView";
import { STREET } from "../sets/street";

/**
 * Test de parallaxe : travelling latéral PUR (la caméra et sa cible glissent ensemble,
 * aucune rotation, aucun zoom). Chaque plan doit glisser d'autant moins qu'il est loin.
 */
export const StreetTravel: React.FC<{ finish: boolean; amplitude?: number }> = ({ finish, amplitude = 0.7 }) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const tilt = (5 * Math.PI) / 180;
  const x = interpolate(frame, [0, durationInFrames - 1], [-amplitude, amplitude], {
    easing: Easing.inOut(Easing.cubic),
  });
  return (
    <AbsoluteFill style={{ backgroundColor: "#b6d8e4" }}>
      <ThreeCanvas width={width} height={height} flat linear gl={{ antialias: true, preserveDrawingBuffer: true }} onCreated={({ gl }) => gl.setClearColor("#b6d8e4")}>
        <CameraRig pose={{ position: [x, 1.6, 0], target: [x, 1.6 + Math.tan(tilt) * 10, -10], fov: 46 }} />
        <SetView layers={STREET} />
        {finish ? <FinishPass /> : null}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
