import React from "react";
import { LayerMesh, useSetTextures } from "./Layer";
import { LayerSpec, Mode } from "./types";

export const SetView: React.FC<{ layers: LayerSpec[]; mode?: Mode }> = ({ layers, mode = "day" }) => {
  const textures = useSetTextures(layers, mode);
  if (!textures) return null;
  return (
    <>
      {layers.map((l, i) => (
        <LayerMesh key={l.name} spec={l} tex={textures[i]} />
      ))}
    </>
  );
};
