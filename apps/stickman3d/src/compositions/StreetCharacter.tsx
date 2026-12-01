import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CameraRig } from "../engine/camera/CameraRig";
import { Character3D } from "../engine/character/Character3D";
import { EXPRESSIONS, ExpressionName, OUTFITS, POSES } from "../engine/character/presets";
import { FinishPass } from "../engine/finish/FinishPass";
import { SetView } from "../engine/scenes/SetView";
import { STREET } from "../sets/street";

/** Image fixe : le personnage posé sur le trottoir, avec son ombre. */
export const StreetCharacter: React.FC<{ finish: boolean; pose?: keyof typeof POSES; expr?: ExpressionName }> = ({ finish, pose = "debout", expr = "neutre" }) => {
  const { width, height } = useVideoConfig();
  const tilt = (5 * Math.PI) / 180;
  return (
    <AbsoluteFill style={{ backgroundColor: "#b6d8e4" }}>
      <ThreeCanvas width={width} height={height} flat linear gl={{ antialias: true, preserveDrawingBuffer: true }} onCreated={({ gl }) => gl.setClearColor("#b6d8e4")}>
        <CameraRig pose={{ position: [0, 1.6, 0], target: [0, 1.6 + Math.tan(tilt) * 10, -10], fov: 46 }} />
        <SetView layers={STREET} />
        <Character3D at={[0.25, -6.2]} pose={POSES[pose]} expr={EXPRESSIONS[expr]} outfit={OUTFITS.base} seed="rue" />
        {finish ? <FinishPass /> : null}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
