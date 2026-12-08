import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface StudioRig {
  envTexture: THREE.Texture;
  dispose: () => void;
}

/**
 * Configures bright industrial studio lighting & PBR reflections across all 3D WebGL viewports:
 * - RoomEnvironment via PMREMGenerator for crisp copper & brushed steel specular highlights
 * - High-visibility 4-light studio rig (Hemisphere + Key + Cool Fill + Back Rim)
 * - ACESFilmic tone mapping at 1.4 exposure
 */
export function setupStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): StudioRig {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.4;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  roomEnv.dispose();
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight(0xf4f8ff, 0x4a403a, 1.4);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff8f0, 3.2);
  keyLight.position.set(6, 11, 8);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xdbeafe, 1.8);
  fillLight.position.set(-7, 6, 6);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffffff, 2.0);
  rimLight.position.set(0, 6, -9);
  scene.add(rimLight);

  return {
    envTexture: envRT.texture,
    dispose: () => {
      envRT.dispose();
    },
  };
}
