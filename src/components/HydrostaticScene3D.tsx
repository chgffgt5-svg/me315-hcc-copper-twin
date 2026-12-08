import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ComputedProcess, HydrostaticTestResult } from '../engine/types';
import { setupStudioEnvironment } from './studioLighting';

interface HydrostaticScene3DProps {
  calc: ComputedProcess;
  hydroResult: HydrostaticTestResult;
  onInspectPart: (key: string) => void;
  onUserInteract?: () => void;
}

export const HydrostaticScene3D: React.FC<HydrostaticScene3DProps> = ({
  calc,
  hydroResult,
  onInspectPart,
  onUserInteract,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ calc, hydroResult, onInspectPart, onUserInteract });
  propsRef.current = { calc, hydroResult, onInspectPart, onUserInteract };

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x161920);
    scene.fog = new THREE.Fog(0x161920, 16, 36);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0.4, 2.35, 6.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    const studio = setupStudioEnvironment(renderer, scene);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.78, 0);
    controls.minDistance = 2.6;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI * 0.49;

    const stopTour = () => propsRef.current.onUserInteract?.();
    controls.addEventListener('start', stopTour);

    const tagInspect = (obj: THREE.Object3D, key: string) => {
      obj.traverse((ch) => {
        ch.userData.inspectKey = key;
      });
    };

    // Bright studio workshop floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 24),
      new THREE.MeshStandardMaterial({ color: 0x232730, roughness: 0.78, metalness: 0.18, envMapIntensity: 1.0 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.65;
    scene.add(floor);

    // Materials — bright brushed industrial steel & burnished UNS C12200 copper
    const benchMat = new THREE.MeshStandardMaterial({ color: 0x525d6d, roughness: 0.42, metalness: 0.72, envMapIntensity: 1.4 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xb0bac8, roughness: 0.24, metalness: 0.9, envMapIntensity: 1.65 });
    const clampRedMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.36, metalness: 0.55, envMapIntensity: 1.45 });
    const sealMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85, metalness: 0.1 });
    const waterPipeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28, metalness: 0.65, envMapIntensity: 1.5 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a036, roughness: 0.28, metalness: 0.88, envMapIntensity: 1.6 });

    // Localized bright inspection lamp above the test bay
    const bayLight = new THREE.PointLight(0xeef6ff, 2.2, 10, 1.5);
    bayLight.position.set(0, 2.6, 1.4);
    scene.add(bayLight);

    // ===== 1. HYDROSTATIC TEST BENCH & TWIN SUPPORT CRADLES =====
    const benchGroup = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.42, 2.1), benchMat);
    base.position.set(0, -0.44, 0);
    const waterTray = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 0.14, 1.45),
      new THREE.MeshStandardMaterial({ color: 0x2c3440, roughness: 0.4, metalness: 0.65, envMapIntensity: 1.3 })
    );
    waterTray.position.set(0, -0.18, 0);
    // Twin V-block support cradles
    for (const cx of [-1.25, 1.25]) {
      const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.88), steelMat);
      cradle.position.set(cx, 0.08, 0);
      benchGroup.add(cradle);
    }
    benchGroup.add(base, waterTray);
    scene.add(benchGroup);
    tagInspect(benchGroup, 'hydro_test');

    // ===== 2. HYDRAULIC CLAMPING END-CAPS (LEFT & RIGHT) =====
    const Y_AXIS = 0.82;
    const TUBE_LEN = 4.0;
    const clampGroup = new THREE.Group();

    for (const side of [-1, 1]) {
      // Heavy pedestal housing
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.55, 1.35), benchMat);
      housing.position.set(side * 2.95, 0.46, 0);
      // Hydraulic cylinder barrel
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.85, 24), clampRedMat);
      cyl.rotation.z = Math.PI / 2;
      cyl.position.set(side * 2.52, Y_AXIS, 0);
      // Chrome piston rod
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 20), steelMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(side * 2.22, Y_AXIS, 0);
      // Heavy flange end-cap sealing the copper tube
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.18, 36), steelMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(side * (TUBE_LEN / 2 + 0.09), Y_AXIS, 0);
      // Viton gasket ring
      const gasket = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 36), sealMat);
      gasket.rotation.z = Math.PI / 2;
      gasket.position.set(side * (TUBE_LEN / 2 + 0.01), Y_AXIS, 0);

      clampGroup.add(housing, cyl, rod, cap, gasket);
    }

    // Left pressurized water manifold + top pressure gauge dial
    const feedPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.05, 16), waterPipeMat);
    feedPipe.position.set(-2.12, Y_AXIS + 0.65, 0);
    const gaugeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 28), brassMat);
    gaugeBody.rotation.x = Math.PI / 2;
    gaugeBody.position.set(-2.12, Y_AXIS + 1.22, 0.06);
    const gaugeFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.22, 28),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    gaugeFace.position.set(-2.12, Y_AXIS + 1.22, 0.13);
    const gaugeNeedlePivot = new THREE.Group();
    gaugeNeedlePivot.position.set(-2.12, Y_AXIS + 1.22, 0.14);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.01), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    needle.position.y = 0.07;
    gaugeNeedlePivot.add(needle);

    clampGroup.add(feedPipe, gaugeBody, gaugeFace, gaugeNeedlePivot);
    scene.add(clampGroup);
    tagInspect(clampGroup, 'part_hydro_caps');

    // ===== 3. FINISHED MACHINED UNS C12200 COPPER TUBE UNDER PRESSURE =====
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xe67e3c,
      emissive: 0x000000,
      roughness: 0.22,
      metalness: 0.9,
      envMapIntensity: 1.65,
    });
    const tubeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, TUBE_LEN, 48), copperMat);
    tubeMesh.rotation.z = Math.PI / 2;
    tubeMesh.position.set(0, Y_AXIS, 0);
    scene.add(tubeMesh);
    tagInspect(tubeMesh, 'hydro_test');

    // Subtle hoop-stress indicator bands (glow softly as internal pressure rises)
    const hoopBandMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.0,
    });
    const hoopRings: THREE.Mesh[] = [];
    for (const hx of [-1.2, -0.4, 0.4, 1.2]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.515, 0.014, 10, 44), hoopBandMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(hx, Y_AXIS, 0);
      scene.add(ring);
      hoopRings.push(ring);
    }

    // Porosity pinhole spots (visible ONLY when cast at low G < 60)
    const poreGroup = new THREE.Group();
    const leakOrigins: { pos: THREE.Vector3; dir: THREE.Vector3 }[] = [
      { pos: new THREE.Vector3(-1.35, Y_AXIS + 0.36, 0.35), dir: new THREE.Vector3(-0.08, 0.72, 0.68).normalize() },
      { pos: new THREE.Vector3(-0.62, Y_AXIS + 0.48, 0.14), dir: new THREE.Vector3(0.05, 0.95, 0.28).normalize() },
      { pos: new THREE.Vector3(0.18, Y_AXIS + 0.24, 0.44), dir: new THREE.Vector3(0.06, 0.48, 0.87).normalize() },
      { pos: new THREE.Vector3(0.88, Y_AXIS + 0.45, -0.22), dir: new THREE.Vector3(0.08, 0.88, -0.45).normalize() },
      { pos: new THREE.Vector3(1.42, Y_AXIS + 0.30, 0.40), dir: new THREE.Vector3(0.10, 0.60, 0.79).normalize() },
      { pos: new THREE.Vector3(-0.15, Y_AXIS - 0.18, 0.47), dir: new THREE.Vector3(-0.04, -0.22, 0.97).normalize() },
    ];
    const poreMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.95 });
    leakOrigins.forEach((lk) => {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), poreMat);
      dot.position.copy(lk.pos);
      poreGroup.add(dot);
    });
    poreGroup.visible = false;
    scene.add(poreGroup);

    // Longitudinal crack seam (visible when GF_OD > 100)
    const crackSeam = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.032, 0.032),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    crackSeam.position.set(0, Y_AXIS + 0.44, 0.26);
    crackSeam.visible = false;
    scene.add(crackSeam);

    // ===== 4. 3D PRESSURIZED WATER SPRAY LEAK JETS =====
    const JET_COUNT = 360;
    const jetPos = new Float32Array(JET_COUNT * 3);
    const jetPhase = new Float32Array(JET_COUNT);
    const jetOriginIdx = new Uint8Array(JET_COUNT);
    const jetSpread = new Float32Array(JET_COUNT * 3);
    for (let i = 0; i < JET_COUNT; i++) {
      jetPhase[i] = Math.random();
      jetOriginIdx[i] = i % leakOrigins.length;
      jetSpread[i * 3] = (Math.random() - 0.5) * 0.22;
      jetSpread[i * 3 + 1] = (Math.random() - 0.5) * 0.22;
      jetSpread[i * 3 + 2] = (Math.random() - 0.5) * 0.22;
    }
    const jetGeo = new THREE.BufferGeometry();
    jetGeo.setAttribute('position', new THREE.BufferAttribute(jetPos, 3));
    const jetPoints = new THREE.Points(
      jetGeo,
      new THREE.PointsMaterial({
        color: 0x38bdf8,
        size: 0.095,
        transparent: true,
        opacity: 0.92,
      })
    );
    jetPoints.visible = false;
    scene.add(jetPoints);

    // Pointer raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downXY = { x: 0, y: 0 };
    const onDown = (e: PointerEvent) => {
      downXY = { x: e.clientX, y: e.clientY };
      stopTour();
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downXY.x, e.clientY - downXY.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      for (const h of hits) {
        if (h.object.userData?.inspectKey) {
          propsRef.current.onInspectPart(h.object.userData.inspectKey);
          break;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    let last = performance.now();
    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const { calc: c, hydroResult: hr } = propsRef.current;

      // Update copper alloy color
      copperMat.color.set(c.alloy.id === 'C12200' ? '#e67e3c' : c.alloy.colorHex);

      // Animate pressure gauge needle (0 -> 50 Bar sweeps +135° to -135°)
      const normP = Math.max(0, Math.min(1, hr.effectiveBar / 50));
      const targetAngle = (1 - normP * 2) * 2.2;
      gaugeNeedlePivot.rotation.z += (targetAngle - gaugeNeedlePivot.rotation.z) * 0.15;

      // Subtle elastic hoop-stress expansion & visual ring cue
      const strainScale = 1 + normP * 0.018;
      tubeMesh.scale.set(1, strainScale, strainScale);
      hoopBandMat.opacity = hr.leaking ? 0.65 : normP * 0.45;
      hoopBandMat.color.setHex(hr.leaking ? 0xf43f5e : normP > 0.5 ? 0x34d399 : 0x38bdf8);

      // Defect surface markers
      poreGroup.visible = c.gfId < 60 || c.defects.coldShut;
      crackSeam.visible = c.gfOd > 100;

      // 3D pressurized water jet bursts when leaking!
      jetPoints.visible = hr.leaking;
      if (hr.leaking) {
        const pressureBoost = 1.4 + Math.min(2.2, hr.appliedBar / 18);
        const pos = jetGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < JET_COUNT; i++) {
          jetPhase[i] = (jetPhase[i] + dt * (1.2 + pressureBoost * 0.55)) % 1;
          const t = jetPhase[i];
          const src = leakOrigins[jetOriginIdx[i]];
          const vx = (src.dir.x + jetSpread[i * 3]) * pressureBoost;
          const vy = (src.dir.y + jetSpread[i * 3 + 1]) * pressureBoost;
          const vz = (src.dir.z + jetSpread[i * 3 + 2]) * pressureBoost;
          const px = src.pos.x + vx * t;
          const py = Math.max(-0.12, src.pos.y + vy * t - 2.6 * t * t);
          const pz = src.pos.z + vz * t;
          pos.setXYZ(i, px, py, pz);
        }
        pos.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      studio.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={hostRef} className="viewport-canvas" aria-label="3D Hydrostatic Pressure Test Station" />;
};
