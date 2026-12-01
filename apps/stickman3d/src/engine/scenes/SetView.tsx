import React from "react";
import { LayerMesh, useSetTextures } from "./Layer";
import { LayerSpec } from "./types";

export const SetView: React.FC<{ layers: LayerSpec[] }> = ({ layers }) => {
  const textures = useSetTextures(layers);
  if (!textures) return null;
  return (
    <>
      {layers.map((l, i) => (
        <LayerMesh key={l.name} spec={l} tex={textures[i]} />
      ))}
    </>
  );
};
