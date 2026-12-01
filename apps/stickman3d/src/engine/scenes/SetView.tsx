import React from "react";
import { LayerMesh, useSetTextures } from "./Layer";
import { LayerSpec, Mode } from "./types";

/** cameraZ : les plans verticaux à moins de 1,3 m devant la caméra (ou derrière elle) sont masqués, sinon ils envahiraient l'image */
export const SetView: React.FC<{ layers: LayerSpec[]; mode?: Mode; cameraZ?: number; time?: number }> = ({ layers, mode = "day", cameraZ, time = 0 }) => {
  const textures = useSetTextures(layers, mode);
  if (!textures) return null;
  return (
    <>
      {layers.map((l, i) =>
        cameraZ !== undefined && l.placement.kind === "vertical" && l.placement.z > cameraZ - 1.3 ? null : <LayerMesh key={l.name} spec={l} tex={textures[i]} offsetX={l.scroll ? -((l.scroll.speed * time) % l.scroll.period) : 0} />,
      )}
    </>
  );
};
