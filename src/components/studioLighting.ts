import * as THREE from 'three';

export interface StudioRig {
  envTexture: THREE.Texture;
  brushedTexture: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates a deterministic procedural brushed-metal CanvasTexture (100% offline)
 * so machined H13 steel and UNS C12200 copper show authentic lathe micro-grooves
 * instead of flat plastic shading.
 */
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#909090';
    ctx.fillRect(0, 0, 256, 256);
    // Deterministic subtle circumferential lathe brush lines
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let y = 0; y < 256; y++) {
      const v = Math.floor(118 + rand() * 44);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 256, 1);
    }
    for (let i = 0; i < 420; i++) {
      const y = Math.floor(rand() * 256);
      const x = Math.floor(rand() * 220);
      const w = 18 + Math.floor(rand() * 56);
      const v = rand() > 0.5 ? 182 : 96;
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(x, y, w, 1);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Calibrated Industrial Foundry Studio Lighting (Zero White-Out Blowout!):
 * - Replaces harsh white RoomEnvironment with a custom dark-foundry PMREM light-box
 *   (warm overhead factory bay fixture + subtle cool side reflections)
 * - ACESFilmicToneMapping at balanced exposure = 1.05 so metals NEVER wash out to white on refresh
 * - Focused Overhead Foundry SpotLight + balanced Hemisphere + Rim light to sculpt copper & steel
 */
export function setupStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): StudioRig {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // Build a calibrated dark foundry studio environment map (never overexposes!)
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x14171e);

  // Overhead warm foundry light bank (subtle, controlled luminance)
  const topPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 6),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.35, 1.22), side: THREE.DoubleSide })
  );
  topPanel.position.set(0, 7, 0);
  topPanel.rotation.x = Math.PI / 2;
  envScene.add(topPanel);

  // Subtle front-left cool studio fill strip
  const leftPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.58, 0.68, 0.82), side: THREE.DoubleSide })
  );
  leftPanel.position.set(-8, 3, 4);
  leftPanel.lookAt(0, 0, 0);
  envScene.add(leftPanel);

  // Subtle warm copper bounce strip on lower right
  const rightPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 3.5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.45, 0.34), side: THREE.DoubleSide })
  );
  rightPanel.position.set(8, 2.2, -3);
  rightPanel.lookAt(0, 0, 0);
  envScene.add(rightPanel);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromScene(envScene, 0.06);
  scene.environment = envRT.texture;
  pmrem.dispose();

  // Dispose temporary env scene geometries & materials
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      (obj.material as THREE.Material).dispose();
    }
  });

  // 1. Balanced Ambient Hemisphere (no harsh white wash)
  const hemi = new THREE.HemisphereLight(0xdce6f5, 0x262220, 0.55);
  scene.add(hemi);

  // 2. Overhead Focused Foundry SpotLight (like an industrial bay lamp directly illuminating the machine!)
  const overheadSpot = new THREE.SpotLight(0xfff4e4, 48, 28, Math.PI / 3.4, 0.52, 1.5);
  overheadSpot.position.set(1.2, 8.8, 4.2);
  overheadSpot.target.position.set(0, 0.65, 0);
  scene.add(overheadSpot);
  scene.add(overheadSpot.target);

  // 3. Soft Front-Side Key Directional (sculpts metallic form)
  const keyLight = new THREE.DirectionalLight(0xfff1e0, 1.25);
  keyLight.position.set(5.5, 7.5, 6.5);
  scene.add(keyLight);

  // 4. Crisp Cool Back-Rim Light (separates cylindrical edges cleanly from dark foundry floor)
  const rimLight = new THREE.DirectionalLight(0xa5c8f0, 0.95);
  rimLight.position.set(-5.5, 4.8, -7.5);
  scene.add(rimLight);

  const brushedTexture = createBrushedMetalTexture();

  return {
    envTexture: envRT.texture,
    brushedTexture,
    dispose: () => {
      envRT.dispose();
      brushedTexture.dispose();
    },
  };
}
