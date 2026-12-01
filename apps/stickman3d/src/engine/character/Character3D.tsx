import { useThree } from "@react-three/fiber";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { continueRender, delayRender } from "remotion";
import * as THREE from "three";
import { loadSvgTexture } from "../scenes/Layer";
import { Box, characterSvg, DrawOpts } from "./draw";

/** px de texture par cm : assez pour le cadrage « face » (caméra à 1,9 m) */
const TEX_PX_PER_CM = 10;
const BOX: Box = { x0: -75, x1: 75, y0: -6, y1: 178 };

const SHADE = new THREE.Color("#7a72bf");

/** Matériau « ombre » : multiplie le sol par la couleur d'ombre là où la texture est opaque (comme les ombres des décors). */
const shadowMaterial = (map: THREE.Texture, strength: number) =>
  new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, shade: { value: SHADE }, strength: { value: strength } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader:
      "uniform sampler2D map; uniform vec3 shade; uniform float strength; varying vec2 vUv; void main(){ float a = texture2D(map, vUv).a * strength; gl_FragColor = vec4(mix(vec3(1.0), shade, a), 1.0); }",
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.DstColorFactor,
    blendDst: THREE.ZeroFactor,
    blendEquation: THREE.AddEquation,
  });

/** petite tache d'ombre de contact sous les pieds (dégradé radial) */
const contactTexture = () => {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(128, 64, 4, 128, 64, 120);
  grd.addColorStop(0, "rgba(0,0,0,1)");
  grd.addColorStop(0.55, "rgba(0,0,0,0.7)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.setTransform(1, 0, 0, 0.5, 0, 32);
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
};

export interface CharacterProps extends Omit<DrawOpts, "origin" | "S"> {
  /** position au sol (m) */
  at: [number, number];
  /** hauteur du sol sous le personnage (m) */
  y?: number;
  /** direction de l'ombre portée au sol (x, z), et longueur relative à la taille */
  shadowDir?: [number, number];
  shadowStrength?: number;
  shadowLength?: number;
  order?: number;
}

/**
 * Personnage dans la scène 3D : un plan vertical face caméra dont la texture est le dessin encré,
 * plus son ombre portée (sa silhouette couchée au sol) et une ombre de contact.
 */
export const Character3D: React.FC<CharacterProps> = ({ at, y = 0, shadowDir = [0.14, 0.99], shadowLength = 0.8, shadowStrength = 0.55, order = 5, ...draw }) => {
  const { gl, advance } = useThree();
  const { svg, w, h } = useMemo(() => characterSvg({ ...draw, S: TEX_PX_PER_CM, box: BOX }), [draw.pose, draw.expr, draw.outfit, draw.seed, draw.light, draw.under]);
  const [state, setState] = useState<{ tex: THREE.Texture; handle: number } | null>(null);
  useEffect(() => {
    const handle = delayRender("Texture du personnage", { timeoutInMilliseconds: 60000 });
    let alive = true;
    loadSvgTexture(svg, w, h, gl.capabilities.getMaxAnisotropy(), "personnage")
      .then((tex) => (alive ? setState({ tex, handle }) : continueRender(handle)))
      .catch((e) => {
        console.error(e);
        continueRender(handle);
      });
    return () => {
      alive = false;
    };
  }, [svg, w, h, gl]);
  const prev = useRef<THREE.Texture | null>(null);
  useEffect(() => {
    if (!state) return;
    // la texture précédente (image d'avant) n'est plus utilisée
    if (prev.current && prev.current !== state.tex) prev.current.dispose();
    prev.current = state.tex;
    advance(performance.now());
    continueRender(state.handle);
  }, [state, advance]);
  const contact = useMemo(contactTexture, []);
  const contactMat = useMemo(() => shadowMaterial(contact, Math.min(0.5, shadowStrength)), [contact, shadowStrength]);
  const castMat = useMemo(() => (state ? shadowMaterial(state.tex, shadowStrength) : null), [state, shadowStrength]);
  useEffect(() => () => castMat?.dispose(), [castMat]);
  if (!state || !castMat) return null;

  const W = (BOX.x1 - BOX.x0) / 100;
  const H = (BOX.y1 - BOX.y0) / 100;
  const cx = (BOX.x0 + BOX.x1) / 200;
  const cy = (BOX.y0 + BOX.y1) / 200;
  const yaw = Math.atan2(shadowDir[0], shadowDir[1]);
  const L = H * shadowLength;
  return (
    <group position={[at[0], y, at[1]]}>
      {/* ombre portée : silhouette couchée au sol, la tête vers la direction de l'ombre */}
      <group rotation={[0, yaw, 0]}>
        <mesh position={[cx, 0.004, (L / H) * cy]} rotation={[Math.PI / 2, 0, 0]} scale={[1, L / H, 1]} material={castMat} renderOrder={order - 0.2}>
          <planeGeometry args={[W, H]} />
        </mesh>
      </group>
      <mesh position={[0, 0.006, 0.02]} rotation={[-Math.PI / 2, 0, 0]} material={contactMat} renderOrder={order - 0.1}>
        <planeGeometry args={[0.62, 0.3]} />
      </mesh>
      <mesh position={[cx, cy, 0]} renderOrder={order}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={state.tex} transparent depthWrite={false} depthTest={false} toneMapped={false} />
      </mesh>
    </group>
  );
};
