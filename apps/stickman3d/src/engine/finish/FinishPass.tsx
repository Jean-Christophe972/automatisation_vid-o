import { useFrame, useThree } from "@react-three/fiber";
import React, { useEffect, useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";

// Passe « vieux dessin animé » appliquée à l'image composée (guide TOON, FINISH) :
// encre adoucie ~1 px puis masque flou (rayon 5, 60 %) → liseré pâle autour des traits ;
// marbrure lente des aplats ; couleurs plus floues que la luminance et décalées de 2 px ;
// bloom léger, ton chaud, noirs relevés vers le brun, vignettage, grain sur la luminance seule.

const frag = /* glsl */ `
uniform sampler2D tDiffuse;
uniform vec2 uRes;
uniform float uTime;
uniform float uAmount;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
vec3 tx(vec2 uv) { return texture2D(tDiffuse, uv).rgb; }
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 disc(vec2 uv, float r) {
  vec2 px = 1.0 / uRes;
  vec3 acc = tx(uv);
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    float a = fi * 2.39996;
    float rr = r * sqrt((fi + 0.5) / 16.0);
    acc += tx(uv + vec2(cos(a), sin(a)) * rr * px);
  }
  return acc / 17.0;
}
void main() {
  vec2 px = 1.0 / uRes;
  vec3 c0 = tx(vUv);
  vec3 soft = (c0 * 4.0 + tx(vUv + vec2(px.x, 0.0)) + tx(vUv - vec2(px.x, 0.0)) + tx(vUv + vec2(0.0, px.y)) + tx(vUv - vec2(0.0, px.y))) / 8.0;
  vec3 wide = disc(vUv, 5.0);
  float Y = luma(soft);
  Y = Y + 0.42 * (Y - luma(wide));
  vec3 cr = disc(vUv + vec2(2.0 * px.x, 0.0), 2.2);
  vec3 cg = disc(vUv, 2.2);
  vec3 cb = disc(vUv - vec2(2.0 * px.x, 0.0), 2.2);
  vec3 chroma = vec3(cr.r, cg.g, cb.b);
  vec3 col = chroma + (Y - luma(chroma));
  // marbrure lente
  float mott = vnoise(vUv * vec2(5.0, 9.0) + vec2(uTime * 0.11, uTime * 0.07)) - 0.5;
  col *= 1.0 + mott * 0.05;
  // (pas de bloom : il faisait un halo autour de la tête blanche du personnage)
  // ton chaud + noirs relevés vers le brun
  col *= vec3(1.03, 1.0, 0.94);
  col = vec3(0.09, 0.055, 0.035) + col * (1.0 - vec3(0.09, 0.055, 0.035));
  // vignettage léger
  vec2 q = vUv - 0.5;
  q.x *= uRes.x / uRes.y;
  col *= mix(0.8, 1.0, smoothstep(0.9, 0.3, length(q)));
  // grain sur la luminance seulement
  float g = hash(vUv * uRes + fract(uTime * 7.13) * 91.7) - 0.5;
  col += g * 0.05;
  gl_FragColor = vec4(mix(c0, clamp(col, 0.0, 1.0), uAmount), 1.0);
}
`;

const vert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const FinishPass: React.FC<{ amount?: number }> = ({ amount = 1 }) => {
  const { gl, scene, camera } = useThree();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const target = useMemo(() => {
    const t = new THREE.WebGLRenderTarget(width, height, { samples: 4, type: THREE.UnsignedByteType });
    return t;
  }, [width, height]);
  const post = useMemo(() => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: target.texture },
        uRes: { value: new THREE.Vector2(width, height) },
        uTime: { value: 0 },
        uAmount: { value: amount },
      },
      vertexShader: vert,
      fragmentShader: frag,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    const sc = new THREE.Scene();
    sc.add(quad);
    return { mat, sc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  }, [target, width, height, amount]);
  useEffect(() => () => target.dispose(), [target]);
  useFrame(() => {
    post.mat.uniforms.uTime.value = frame / fps;
    gl.setRenderTarget(target);
    gl.clear();
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    gl.render(post.sc, post.cam);
  }, 1);
  return null;
};
