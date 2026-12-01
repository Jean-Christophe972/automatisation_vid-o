import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect } from "react";
import * as THREE from "three";

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  /** roulis en degrés (caméra à l'épaule) */
  roll?: number;
}

/** Applique une pose de caméra (calculée par image par les presets). */
export const CameraRig: React.FC<{ pose: CameraPose }> = ({ pose }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...pose.position);
    camera.up.set(0, 1, 0);
    camera.lookAt(new THREE.Vector3(...pose.target));
    if (pose.roll) camera.rotateZ((pose.roll * Math.PI) / 180);
    camera.fov = pose.fov;
    camera.near = 0.1;
    camera.far = 400;
    camera.updateProjectionMatrix();
  }, [camera, pose]);
  return null;
};
