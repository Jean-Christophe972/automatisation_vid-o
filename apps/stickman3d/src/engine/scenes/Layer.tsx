import { useThree } from "@react-three/fiber";
import React, { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import * as THREE from "three";
import { LayerSpec, Mode } from "./types";

/** Rasterise un SVG en texture WebGL (via un canvas, à la taille voulue). */
export const loadSvgTexture = (svg: string, w: number, h: number, anisotropy: number, name = "svg"): Promise<THREE.Texture> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const img = new Image(w, h);
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d")!.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const t = new THREE.CanvasTexture(c);
      t.anisotropy = anisotropy;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.needsUpdate = true;
      resolve(t);
    };
    img.onerror = () => reject(new Error(`SVG invalide : ${name}`));
    img.src = url;
  });

const loadLayerTexture = (spec: LayerSpec, anisotropy: number, mode: Mode) => loadSvgTexture(spec.draw(mode), spec.texW, spec.texH, anisotropy, spec.name);

/**
 * Charge toutes les textures d'un décor, puis redessine la scène avant de rendre la main à Remotion
 * (en rendu, R3F ne dessine qu'à chaque changement d'image : sans ça, la première image est vide).
 */
export const useSetTextures = (layers: LayerSpec[], mode: Mode = "day") => {
  const { gl, advance } = useThree();
  const [state, setState] = useState<{ textures: THREE.Texture[]; handle: number } | null>(null);
  const [handle] = useState(() => delayRender("Textures du décor", { timeoutInMilliseconds: 180000 }));
  useEffect(() => {
    let alive = true;
    Promise.all(layers.map((l) => loadLayerTexture(l, gl.capabilities.getMaxAnisotropy(), mode)))
      .then((textures) => alive && setState({ textures, handle }))
      .catch((e) => {
        console.error(e);
        continueRender(handle);
      });
    return () => {
      alive = false;
    };
  }, [layers, gl, handle, mode]);
  useEffect(() => {
    if (!state) return;
    advance(performance.now());
    continueRender(state.handle);
  }, [state, advance]);
  return state?.textures ?? null;
};

export const LayerMesh: React.FC<{ spec: LayerSpec; tex: THREE.Texture; offsetX?: number }> = ({ spec, tex, offsetX = 0 }) => {
  const p = spec.placement;
  const mat = <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />;
  if (p.kind === "vertical") {
    return (
      <mesh position={[(p.x0 + p.x1) / 2 + offsetX, (p.y0 + p.y1) / 2, p.z]} renderOrder={spec.order}>
        <planeGeometry args={[p.x1 - p.x0, p.y1 - p.y0]} />
        {mat}
      </mesh>
    );
  }
  return (
    <mesh position={[(p.x0 + p.x1) / 2 + offsetX, p.y ?? 0, (p.z0 + p.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={spec.order}>
      <planeGeometry args={[p.x1 - p.x0, p.z1 - p.z0]} />
      {mat}
    </mesh>
  );
};
