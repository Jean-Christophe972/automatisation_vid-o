import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CameraRig } from "../engine/camera/CameraRig";
import { FinishPass } from "../engine/finish/FinishPass";
import { SetView } from "../engine/scenes/SetView";
import { STREET } from "../sets/street";

/** Image fixe du décor « rue » pour validation (sans personnage). */
export const StreetStill: React.FC<{ finish: boolean; view?: "base" | "orbit" }> = ({ finish, view = "base" }) => {
  const { width, height } = useVideoConfig();
  // œil à 1,6 m, légère contre-plongée de 5° vers les toits
  const tilt = (5 * Math.PI) / 180;
  return (
    <AbsoluteFill style={{ backgroundColor: "#b6d8e4" }}>
      <ThreeCanvas width={width} height={height} flat linear gl={{ antialias: true, preserveDrawingBuffer: true }} onCreated={({ gl }) => gl.setClearColor("#b6d8e4")}>
        <CameraRig
          pose={
            view === "orbit"
              ? { position: [1.0, 1.85, -1.4], target: [-0.2, 1.6 + Math.tan(tilt) * 10, -11], fov: 42 }
              : { position: [0, 1.6, 0], target: [0, 1.6 + Math.tan(tilt) * 10, -10], fov: 46 }
          }
        />
        <SetView layers={STREET} />
        {finish ? <FinishPass /> : null}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
