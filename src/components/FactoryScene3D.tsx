import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CameraPreset, ComputedProcess, CycleStageId, ProcessInputs } from '../engine/types';

export interface FactorySceneProps {
  inputs: ProcessInputs;
  calc: ComputedProcess;
  stage: CycleStageId;
  stageProgress: number; // 0..1 within current stage
  playing: boolean;
  flirMode: boolean;
  cutaway: boolean;
  cameraPreset: CameraPreset;
  onInspectPart: (key: string) => void;
}

/** Map normalized temperature t in [0..1] (200°C -> 1200°C) to FLIR Ironbow RGB */
function flirColor(t: number, out: THREE.Color): THREE.Color {
  const x = Math.max(0, Math.min(1, t));
  if (x < 0.25) {
    const k = x / 0.25;
    return out.setRGB(0.06 + 0.30 * k, 0.03 + 0.03 * k, 0.23 + 0.25 * k);
  }
  if (x < 0.52) {
    const k = (x - 0.25) / 0.27;
    return out.setRGB(0.36 + 0.44 * k, 0.06 + 0.12 * k, 0.48 - 0.20 * k);
  }
  if (x < 0.78) {
    const k = (x - 0.52) / 0.26;
    return out.setRGB(0.80 + 0.18 * k, 0.18 + 0.40 * k, 0.28 - 0.24 * k);
  }
  const k = (x - 0.78) / 0.22;
  return out.setRGB(0.98 + 0.02 * k, 0.58 + 0.40 * k, 0.04 + 0.72 * k);
}

/** Physical copper thermal color from room copper to 1170°C incandescent molten copper */
function copperThermalColor(tempC: number, alloyHex: string, outColor: THREE.Color, outEmissive: THREE.Color) {
  const base = new THREE.Color(alloyHex);
  if (tempC < 480) {
    outColor.copy(base);
    outEmissive.setRGB(0, 0, 0);
    return;
  }
  const hot = Math.max(0, Math.min(1, (tempC - 480) / 720));
  const glow = new THREE.Color().setRGB(
    Math.min(1, 0.85 + 0.15 * hot),
    Math.pow(hot, 1.35) * 0.72,
    Math.pow(hot, 3.0) * 0.28
  );
  outColor.copy(base).lerp(glow, Math.min(1, hot * 1.15));
  outEmissive.copy(glow).multiplyScalar(0.15 + hot * 1.35);
}

export const FactoryScene3D: React.FC<FactorySceneProps> = ({
  inputs,
  calc,
  stage,
  stageProgress,
  playing,
  flirMode,
  cutaway,
  cameraPreset,
  onInspectPart,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({
    inputs,
    calc,
    stage,
    stageProgress,
    playing,
    flirMode,
    cutaway,
    cameraPreset,
    onInspectPart,
  });
  propsRef.current = {
    inputs,
    calc,
    stage,
    stageProgress,
    playing,
    flirMode,
    cutaway,
    cameraPreset,
    onInspectPart,
  };

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0b0e);
    scene.fog = new THREE.Fog(0x0b0b0e, 16, 36);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(5.4, 3.7, 7.1);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.65, 0);
    controls.minDistance = 2.4;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.49;

    // Industrial studio lighting rig
    const hemi = new THREE.HemisphereLight(0xf3ede6, 0x17171c, 0.88);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.25);
    keyLight.position.set(6, 10, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x94b8db, 1.05);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    const moltenPointLight = new THREE.PointLight(0xff7a1a, 0, 9, 1.8);
    moltenPointLight.position.set(0, 0.9, 0.6);
    scene.add(moltenPointLight);

    // Subtle warm charcoal foundry floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x111115,
      roughness: 0.86,
      metalness: 0.14,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.65;
    scene.add(floor);

    // Helper to tag raycastable assemblies
    const tagInspect = (obj: THREE.Object3D, key: string) => {
      obj.traverse((child) => {
        child.userData.inspectKey = key;
      });
    };

    // ===== 1. HEAVY CAST-IRON MACHINE BED & DRIVE MOTOR =====
    const bedGroup = new THREE.Group();
    const castIronMat = new THREE.MeshStandardMaterial({
      color: 0x26313f,
      roughness: 0.65,
      metalness: 0.55,
    });
    const machinedSteelMat = new THREE.MeshStandardMaterial({
      color: 0x8ea0b5,
      roughness: 0.28,
      metalness: 0.88,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.45,
      metalness: 0.25,
    });

    const mainBed = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 2.2), castIronMat);
    mainBed.position.set(0, -0.42, 0);
    bedGroup.add(mainBed);

    // Side rails for carriage & boring bar
    const railGeo = new THREE.BoxGeometry(10.8, 0.12, 0.14);
    const railFront = new THREE.Mesh(railGeo, machinedSteelMat);
    railFront.position.set(0.3, -0.14, 0.88);
    const railBack = railFront.clone();
    railBack.position.z = -0.88;
    bedGroup.add(railFront, railBack);

    // Safety yellow bumper accents
    const bumperL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 2.24), hazardMat);
    bumperL.position.set(-2.82, -0.42, 0);
    const bumperR = bumperL.clone();
    bumperR.position.x = 2.82;
    bedGroup.add(bumperL, bumperR);

    // Drive motor housing on back side
    const motorBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.95, 24),
      new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.4, metalness: 0.65 })
    );
    motorBody.rotation.z = Math.PI / 2;
    motorBody.position.set(-1.35, 0.08, -1.22);
    bedGroup.add(motorBody);
    scene.add(bedGroup);

    // ===== 2. FOUR ROTATING DRIVE ROLLERS =====
    const rollerMeshes: THREE.Mesh[] = [];
    const rollerGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.34, 24);
    rollerGeo.rotateZ(Math.PI / 2);
    const rollerCoords: [number, number][] = [
      [-1.55, 0.62],
      [1.55, 0.62],
      [-1.55, -0.62],
      [1.55, -0.62],
    ];
    rollerCoords.forEach(([rx, rz]) => {
      const m = new THREE.Mesh(rollerGeo, machinedSteelMat);
      m.position.set(rx, 0.12, rz);
      // Add visual spoke ridge so spin speed is unmistakable
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.04), castIronMat);
      m.add(ridge);
      scene.add(m);
      rollerMeshes.push(m);
      tagInspect(m, 'part_mold');
    });

    // ===== 3. ROTATING AISI H13 STEEL MOLD (Axis along X, length 4.4 units = 1000mm) =====
    const MOLD_LEN = 4.4;
    const MOLD_Y = 0.72;
    const moldGroup = new THREE.Group();
    moldGroup.position.set(0, MOLD_Y, 0);
    scene.add(moldGroup);

    const moldOuterMat = new THREE.MeshStandardMaterial({
      color: 0x627386,
      roughness: 0.34,
      metalness: 0.85,
      side: THREE.DoubleSide,
    });
    const moldZirconMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5c0, // Off-white refractory zircon coating
      roughness: 0.88,
      metalness: 0.05,
      side: THREE.BackSide,
    });

    // Build mold in two halves (lower cradle half + removable cutaway upper half)
    const moldLower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, MOLD_LEN, 40, 1, true, Math.PI * 0.25, Math.PI * 1.5),
      moldOuterMat
    );
    moldLower.rotation.z = Math.PI / 2;

    const moldUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, MOLD_LEN, 40, 1, true, -Math.PI * 0.25, Math.PI * 0.5),
      moldOuterMat
    );
    moldUpper.rotation.z = Math.PI / 2;

    // Inner zircon wash lining
    const zirconLower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, MOLD_LEN, 40, 1, true, Math.PI * 0.25, Math.PI * 1.5),
      moldZirconMat
    );
    zirconLower.rotation.z = Math.PI / 2;

    const zirconUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, MOLD_LEN, 40, 1, true, -Math.PI * 0.25, Math.PI * 0.5),
      moldZirconMat
    );
    zirconUpper.rotation.z = Math.PI / 2;

    // Drive tire rings around mold (align with rollers at x = ±1.55)
    const tireGeo = new THREE.TorusGeometry(0.71, 0.075, 16, 40);
    tireGeo.rotateY(Math.PI / 2);
    const tireL = new THREE.Mesh(tireGeo, machinedSteelMat);
    tireL.position.x = -1.55;
    const tireR = tireL.clone();
    tireR.position.x = 1.55;

    // Visual spin markers on the drive tires so high-RPM rotation is unmistakable
    const markerMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.3 });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), markerMat);
      dot.position.set(-1.55, Math.cos(a) * 0.74, Math.sin(a) * 0.74);
      const dot2 = dot.clone();
      dot2.position.x = 1.55;
      moldGroup.add(dot, dot2);
    }

    // End retaining cap rings (hold molten metal inside)
    const capGeo = new THREE.RingGeometry(0.42, 0.68, 40);
    const capL = new THREE.Mesh(capGeo, moldOuterMat);
    capL.rotation.y = -Math.PI / 2;
    capL.position.x = -MOLD_LEN / 2;
    const capR = new THREE.Mesh(capGeo, moldOuterMat);
    capR.rotation.y = Math.PI / 2;
    capR.position.x = MOLD_LEN / 2;

    moldGroup.add(moldLower, moldUpper, zirconLower, zirconUpper, tireL, tireR, capL, capR);
    tagInspect(moldGroup, 'part_mold');

    // ===== 4. COPPER TUBE SHELL (CASTING) + INNER DROSS LAYER =====
    const tubeGroup = new THREE.Group();
    tubeGroup.position.set(0, MOLD_Y, 0);
    scene.add(tubeGroup);

    const copperOuterMat = new THREE.MeshStandardMaterial({
      color: 0xd97745,
      emissive: 0x000000,
      roughness: 0.28,
      metalness: 0.86,
      side: THREE.DoubleSide,
    });
    const drossInnerMat = new THREE.MeshStandardMaterial({
      color: 0x5c4738,
      emissive: 0x000000,
      roughness: 0.92,
      metalness: 0.2,
      side: THREE.DoubleSide,
    });

    // Build hollow tube shell using LatheGeometry (so thickness is real 3D)
    const buildTubeMesh = (rOut: number, rIn: number, len: number, phiStart: number, phiLen: number, mat: THREE.Material) => {
      const pts = [
        new THREE.Vector2(rIn, -len / 2),
        new THREE.Vector2(rOut, -len / 2),
        new THREE.Vector2(rOut, len / 2),
        new THREE.Vector2(rIn, len / 2),
        new THREE.Vector2(rIn, -len / 2),
      ];
      const geo = new THREE.LatheGeometry(pts, 44, phiStart, phiLen);
      geo.rotateZ(-Math.PI / 2); // Align axis along X
      return new THREE.Mesh(geo, mat);
    };

    const tubeLower = buildTubeMesh(0.545, 0.45, MOLD_LEN - 0.14, Math.PI * 0.25, Math.PI * 1.5, copperOuterMat);
    const tubeUpper = buildTubeMesh(0.545, 0.45, MOLD_LEN - 0.14, -Math.PI * 0.25, Math.PI * 0.5, copperOuterMat);

    // Distinct inner dross skin layer (3.0 mm scaled) shaved off in Stage 6
    const drossLower = buildTubeMesh(0.45, 0.422, MOLD_LEN - 0.14, Math.PI * 0.25, Math.PI * 1.5, drossInnerMat);
    const drossUpper = buildTubeMesh(0.45, 0.422, MOLD_LEN - 0.14, -Math.PI * 0.25, Math.PI * 0.5, drossInnerMat);

    tubeGroup.add(tubeLower, tubeUpper, drossLower, drossUpper);
    tagInspect(tubeGroup, 'alloy');

    // Longitudinal Hot Tearing Cracks (visible when GF_OD > 100 G)
    const crackGroup = new THREE.Group();
    const crackMat = new THREE.MeshBasicMaterial({ color: 0xff2200 });
    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5 + 0.35;
      const crack = new THREE.Mesh(new THREE.BoxGeometry(MOLD_LEN * 0.72, 0.025, 0.025), crackMat);
      crack.position.set((i % 2 === 0 ? 0.2 : -0.25), Math.cos(angle) * 0.552, Math.sin(angle) * 0.552);
      crackGroup.add(crack);
    }
    crackGroup.visible = false;
    tubeGroup.add(crackGroup);
    tagInspect(crackGroup, 'defect_tearing');

    // ===== 5. RETRACTING DE LAVAUD POURING LAUNDER & TILTING LADLE CARRIAGE =====
    const carriageGroup = new THREE.Group();
    scene.add(carriageGroup);

    const carriageBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 1.9), castIronMat);
    carriageBase.position.set(3.45, 0.1, 0);
    carriageGroup.add(carriageBase);

    // Pouring basin funnel
    const basinMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.72, metalness: 0.4 });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 0.55, 24), basinMat);
    basin.position.set(3.2, 1.02, 0);
    carriageGroup.add(basin);

    // Glowing molten copper pool inside basin
    const moltenPoolMat = new THREE.MeshStandardMaterial({
      color: 0xff8c1a,
      emissive: 0xff5a00,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const basinPool = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 24), moltenPoolMat);
    basinPool.position.set(3.2, 1.18, 0);
    carriageGroup.add(basinPool);

    // Tilting Ladle above basin
    const ladlePivot = new THREE.Group();
    ladlePivot.position.set(3.85, 1.85, 0);
    const ladleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.92, 24), basinMat);
    const ladleMetal = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.12, 24), moltenPoolMat);
    ladleMetal.position.y = 0.36;
    const ladleSpout = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.18), basinMat);
    ladleSpout.position.set(-0.42, 0.36, 0);
    ladlePivot.add(ladleBody, ladleMetal, ladleSpout);
    carriageGroup.add(ladlePivot);
    tagInspect(ladlePivot, 'part_ladle');
    tagInspect(basin, 'part_ladle');

    // Vertical falling stream from ladle into basin
    const ladleStream = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.72, 12), moltenPoolMat);
    ladleStream.position.set(3.25, 1.56, 0);
    carriageGroup.add(ladleStream);

    // Long Retracting Launder Trough (extends inside spinning mold!)
    const launderGroup = new THREE.Group();
    const launderPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 5.1, 18, 1, true, Math.PI * 0.2, Math.PI * 1.6),
      new THREE.MeshStandardMaterial({ color: 0x7a6552, roughness: 0.78, metalness: 0.3, side: THREE.DoubleSide })
    );
    launderPipe.rotation.z = Math.PI / 2;
    launderPipe.position.set(0.55, MOLD_Y + 0.04, 0);

    // Glowing molten copper stream flowing along launder
    const launderStream = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.0, 12), moltenPoolMat);
    launderStream.rotation.z = Math.PI / 2;
    launderStream.position.set(0.55, MOLD_Y + 0.05, 0);

    // Tip splash dropping from launder tip onto spinning mold wall
    const tipSplash = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.45, 12), moltenPoolMat);
    tipSplash.position.set(-1.98, MOLD_Y - 0.18, 0);

    launderGroup.add(launderPipe, launderStream, tipSplash);
    carriageGroup.add(launderGroup);
    tagInspect(launderGroup, 'part_launder');

    // ===== 6. WATER-SPRAY QUENCH RING & MIST PARTICLES =====
    const quenchGroup = new THREE.Group();
    quenchGroup.position.set(0, MOLD_Y, 0);
    const quenchPipeMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35, metalness: 0.7 });
    for (const qx of [-0.9, 0, 0.9]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.035, 10, 32, Math.PI * 1.3), quenchPipeMat);
      ring.rotation.y = Math.PI / 2;
      ring.rotation.x = -Math.PI * 0.15;
      ring.position.x = qx;
      quenchGroup.add(ring);
    }
    scene.add(quenchGroup);
    tagInspect(quenchGroup, 'part_quench');

    // Mist particle cloud
    const MIST_N = 140;
    const mistPos = new Float32Array(MIST_N * 3);
    const mistVel = new Float32Array(MIST_N * 3);
    for (let i = 0; i < MIST_N; i++) {
      const a = Math.random() * Math.PI * 1.2 - Math.PI * 0.1;
      mistPos[i * 3] = (Math.random() - 0.5) * 2.4;
      mistPos[i * 3 + 1] = MOLD_Y + Math.sin(a) * 0.92;
      mistPos[i * 3 + 2] = Math.cos(a) * 0.92;
      mistVel[i * 3] = (Math.random() - 0.5) * 0.01;
      mistVel[i * 3 + 1] = -Math.sin(a) * 0.025;
      mistVel[i * 3 + 2] = -Math.cos(a) * 0.025;
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
    const mistPoints = new THREE.Points(
      mistGeo,
      new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.09, transparent: true, opacity: 0.72 })
    );
    mistPoints.visible = false;
    scene.add(mistPoints);

    // ===== 7. RAINING DEFECT PARTICLES (Molten droplets falling inside bore when GF_ID < 60 G) =====
    const RAIN_N = 90;
    const rainPos = new Float32Array(RAIN_N * 3);
    const rainSpeed = new Float32Array(RAIN_N);
    for (let i = 0; i < RAIN_N; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * (MOLD_LEN - 0.5);
      rainPos[i * 3 + 1] = MOLD_Y + 0.38 - Math.random() * 0.76;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 0.52;
      rainSpeed[i] = 0.018 + Math.random() * 0.025;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0xff9a2e, size: 0.11, transparent: true, opacity: 0.95 })
    );
    rainPoints.visible = false;
    scene.add(rainPoints);

    // ===== 8. STAGE 6 CNC INTERNAL BORING BAR (Left Side) + COPPER SWARF CHIPS =====
    const boringGroup = new THREE.Group();
    boringGroup.position.set(-5.3, MOLD_Y, 0);
    const boringHeadstock = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.95, 1.15), castIronMat);
    boringHeadstock.position.set(-2.5, -0.25, 0);
    const boringShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 4.9, 20),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.92 })
    );
    boringShaft.rotation.z = Math.PI / 2;
    const cutterHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.41, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.85 })
    );
    cutterHead.rotation.z = Math.PI / 2;
    cutterHead.position.x = 2.42;
    // Carbide cutting tooth
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), new THREE.MeshStandardMaterial({ color: 0xffe082, metalness: 0.9, roughness: 0.2 }));
    tooth.position.set(2.46, 0.42, 0);
    boringGroup.add(boringHeadstock, boringShaft, cutterHead, tooth);
    scene.add(boringGroup);
    tagInspect(boringGroup, 'part_boring');

    // Swarf chips spraying off boring bar
    const CHIP_N = 75;
    const chipPos = new Float32Array(CHIP_N * 3);
    for (let i = 0; i < CHIP_N; i++) {
      chipPos[i * 3] = 0;
      chipPos[i * 3 + 1] = MOLD_Y;
      chipPos[i * 3 + 2] = 0;
    }
    const chipGeo = new THREE.BufferGeometry();
    chipGeo.setAttribute('position', new THREE.BufferAttribute(chipPos, 3));
    const chipPoints = new THREE.Points(
      chipGeo,
      new THREE.PointsMaterial({ color: 0xf59e42, size: 0.075 })
    );
    chipPoints.visible = false;
    scene.add(chipPoints);

    // ===== CAMERA PRESET HELPER =====
    const camGoal = { pos: new THREE.Vector3(5.4, 3.7, 7.1), target: new THREE.Vector3(0, 0.65, 0), active: false };
    let lastPreset: CameraPreset = propsRef.current.cameraPreset;

    const applyPreset = (p: CameraPreset) => {
      camGoal.active = true;
      if (p === 'iso') {
        camGoal.pos.set(5.4, 3.7, 7.1);
        camGoal.target.set(0.2, 0.65, 0);
      } else if (p === 'cutaway') {
        camGoal.pos.set(0.2, 1.55, 5.9);
        camGoal.target.set(0, 0.72, 0);
      } else if (p === 'bore') {
        camGoal.pos.set(-5.8, 1.15, 1.35);
        camGoal.target.set(0, 0.72, 0);
      } else if (p === 'launder') {
        camGoal.pos.set(4.5, 2.35, 3.9);
        camGoal.target.set(1.6, 0.9, 0);
      }
    };

    // Stop camera glide when user manually drags
    controls.addEventListener('start', () => {
      camGoal.active = false;
    });

    // ===== POINTER RAYCASTING FOR CLICKING 3D PARTS =====
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downXY = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downXY = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downXY.x, e.clientY - downXY.y);
      if (dist > 6) return; // Ignore orbit drags
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      for (const h of hits) {
        const key = h.object.userData?.inspectKey;
        if (key) {
          propsRef.current.onInspectPart(key);
          break;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ===== RESIZE OBSERVER =====
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // ===== MAIN RENDER LOOP =====
    let rafId = 0;
    let spinAngle = 0;
    let lastTime = performance.now();
    const tmpC1 = new THREE.Color();
    const tmpC2 = new THREE.Color();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const { inputs: inp, calc: c, stage: st, stageProgress: p, flirMode: flir, cutaway: cut, cameraPreset: preset } =
        propsRef.current;

      if (preset !== lastPreset) {
        lastPreset = preset;
        applyPreset(preset);
      }
      if (camGoal.active) {
        camera.position.lerp(camGoal.pos, 0.08);
        controls.target.lerp(camGoal.target, 0.08);
        if (camera.position.distanceTo(camGoal.pos) < 0.04) camGoal.active = false;
      }

      // Cutaway visibility (show inside of mold + copper tube)
      const showCutaway = cut || preset === 'cutaway';
      moldUpper.visible = !showCutaway;
      zirconUpper.visible = !showCutaway;
      tubeUpper.visible = !showCutaway;
      drossUpper.visible = !showCutaway;

      // Determine effective spin speed, temperatures, launder position, tube axial fill & extraction
      let spinFrac = 0;
      let copperTempC = inp.tPourC;
      let moldTempC = inp.tMoldC;
      let tubeFillFrac = 1;
      let tubeExtractOffsetX = 0;
      let launderOffsetX = 4.6; // Parked outside right
      let pouringActive = false;
      let quenchActive = false;
      let boringActive = false;
      let boringTravel = 0;
      let ladleTilt = 0;
      let showTube = true;

      if (st === 'preheat') {
        spinFrac = 0.12;
        showTube = false;
        moldTempC = 60 + p * (inp.tMoldC - 60);
        launderOffsetX = 4.5;
      } else if (st === 'spinup') {
        spinFrac = 0.12 + 0.88 * p;
        showTube = false;
        // Launder slides into far end of mold
        launderOffsetX = 4.5 * (1 - p);
      } else if (st === 'pour') {
        spinFrac = 1.0;
        pouringActive = true;
        ladleTilt = 0.55;
        const maxFill = c.defects.coldShut ? c.fillFractionAtFreeze : 1.0;
        tubeFillFrac = Math.max(0.04, Math.min(maxFill, p));
        // De Lavaud retracting launder smoothly pulls back from x=0 to x=4.45
        launderOffsetX = p * 4.45;
        copperTempC = inp.tPourC - p * 55;
        moldTempC = inp.tMoldC + p * 140;
      } else if (st === 'solidify') {
        spinFrac = 1.0;
        quenchActive = true;
        tubeFillFrac = c.defects.coldShut ? c.fillFractionAtFreeze : 1.0;
        launderOffsetX = 4.55;
        // Directional cooling from ~1115°C down through 1083°C liquidus to 540°C
        copperTempC = (inp.tPourC - 55) - p * ((inp.tPourC - 55) - 520);
        moldTempC = inp.tMoldC + 140 + Math.sin(p * Math.PI) * 90;
      } else if (st === 'extract') {
        spinFrac = Math.max(0, 1 - p * 2.2);
        tubeFillFrac = c.defects.coldShut ? c.fillFractionAtFreeze : 1.0;
        launderOffsetX = 4.65;
        copperTempC = 520 - p * 340;
        moldTempC = inp.tMoldC + 80 * (1 - p);
        // Extract tube smoothly to left conveyor (up to -3.6 units)
        tubeExtractOffsetX = Math.max(0, (p - 0.25) / 0.75) * -3.2;
      } else if (st === 'boring') {
        spinFrac = 0.28; // Slow chuck rotation for boring
        tubeFillFrac = c.defects.coldShut ? c.fillFractionAtFreeze : 1.0;
        launderOffsetX = 4.65;
        copperTempC = 85;
        moldTempC = inp.tMoldC;
        tubeExtractOffsetX = -3.2;
        boringActive = true;
        boringTravel = p;
      }

      // Spin mold & rollers proportionally to actual RPM (visually readable cadence)
      const visualOmega = (inp.rpm / 1116) * 14.0 * spinFrac;
      spinAngle += visualOmega * dt;
      moldGroup.rotation.x = spinAngle;
      rollerMeshes.forEach((r) => {
        r.rotation.x = -spinAngle * 2.4;
      });
      if (st !== 'boring') {
        tubeGroup.rotation.x = spinAngle;
      } else {
        tubeGroup.rotation.x += 2.2 * dt;
      }

      // Position launder carriage & ladle
      carriageGroup.position.x = launderOffsetX;
      ladlePivot.rotation.z = ladleTilt;
      ladleStream.visible = pouringActive;
      launderStream.visible = pouringActive;
      tipSplash.visible = pouringActive;

      // Tube visibility, axial growth from left end (-MOLD_LEN/2) rightward, and extraction
      tubeGroup.visible = showTube;
      if (showTube) {
        tubeGroup.scale.set(tubeFillFrac, 1, 1);
        const startX = -MOLD_LEN / 2 + 0.07;
        const curLen = (MOLD_LEN - 0.14) * tubeFillFrac;
        tubeGroup.position.x = startX + curLen / 2 + tubeExtractOffsetX;
      }

      // Stage 6 Boring Bar motion & progressive dross removal!
      if (boringActive) {
        boringGroup.visible = true;
        // Enters extracted tube from left (-7.8 -> -3.5)
        boringGroup.position.x = -7.8 + boringTravel * 4.2;
        cutterHead.rotation.x += 12 * dt;
        // Shrink inner dross layer as boring head passes through
        const remainingDross = Math.max(0.01, 1 - boringTravel);
        drossLower.visible = remainingDross > 0.04;
        drossUpper.visible = !showCutaway && remainingDross > 0.04;
        drossLower.scale.set(remainingDross, 1, 1);
        drossUpper.scale.set(remainingDross, 1, 1);
        drossLower.position.x = (1 - remainingDross) * ((MOLD_LEN - 0.14) / 2);
        drossUpper.position.x = drossLower.position.x;

        // Animate flying copper swarf chips near cutting head
        chipPoints.visible = boringTravel > 0.08 && boringTravel < 0.96;
        const cutX = boringGroup.position.x + 2.42;
        const pos = chipGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < CHIP_N; i++) {
          const ph = ((now * 0.004 + i * 0.37) % 1);
          const ang = i * 2.39;
          pos.setXYZ(
            i,
            cutX - ph * 0.95,
            MOLD_Y + Math.sin(ang) * (0.28 - ph * 0.25) - ph * ph * 0.65,
            Math.cos(ang) * (0.28 + ph * 0.22)
          );
        }
        pos.needsUpdate = true;
      } else {
        boringGroup.visible = st === 'extract';
        boringGroup.position.x = -7.9;
        drossLower.scale.set(1, 1, 1);
        drossUpper.scale.set(1, 1, 1);
        drossLower.position.x = 0;
        drossUpper.position.x = 0;
        drossLower.visible = true;
        drossUpper.visible = !showCutaway;
        chipPoints.visible = false;
      }

      // Apply PBR Physical Thermal Color vs FLIR Ironbow Thermal Camera Mode
      if (flir) {
        const tNormCopper = (copperTempC - 180) / 1020;
        const tNormMold = (moldTempC - 120) / 1020;
        const tNormInner = Math.min(1, tNormCopper + (st === 'solidify' ? 0.14 : 0.05));
        flirColor(tNormCopper, tmpC1);
        copperOuterMat.color.copy(tmpC1);
        copperOuterMat.emissive.copy(tmpC1).multiplyScalar(0.55);
        copperOuterMat.metalness = 0.1;
        copperOuterMat.roughness = 0.85;

        flirColor(tNormInner, tmpC2);
        drossInnerMat.color.copy(tmpC2);
        drossInnerMat.emissive.copy(tmpC2).multiplyScalar(0.65);

        flirColor(tNormMold, tmpC2);
        moldOuterMat.color.copy(tmpC2);
        moldOuterMat.emissive.copy(tmpC2).multiplyScalar(0.35);
        moldOuterMat.metalness = 0.15;

        moltenPointLight.intensity = 0.4;
      } else {
        copperThermalColor(copperTempC, c.alloy.colorHex, tmpC1, tmpC2);
        copperOuterMat.color.copy(tmpC1);
        copperOuterMat.emissive.copy(tmpC2);
        copperOuterMat.metalness = copperTempC > 1050 ? 0.25 : 0.86;
        copperOuterMat.roughness = copperTempC > 1050 ? 0.22 : 0.28;

        // Dross inner skin glows when hot, turns dull dark oxide when cool
        if (copperTempC > 560) {
          drossInnerMat.color.copy(tmpC1).multiplyScalar(0.8);
          drossInnerMat.emissive.copy(tmpC2).multiplyScalar(0.75);
        } else {
          drossInnerMat.color.setHex(0x524034);
          drossInnerMat.emissive.setRGB(0, 0, 0);
        }

        moldOuterMat.color.setHex(0x627386);
        moldOuterMat.emissive.setRGB(
          Math.max(0, (moldTempC - 260) / 800) * 0.45,
          Math.max(0, (moldTempC - 350) / 1100) * 0.15,
          0
        );
        moldOuterMat.metalness = 0.85;

        moltenPointLight.intensity = showTube && copperTempC > 650 ? ((copperTempC - 600) / 600) * 3.2 : pouringActive ? 2.8 : 0;
      }

      // Water-quench mist animation
      mistPoints.visible = quenchActive;
      if (quenchActive) {
        const pos = mistGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < MIST_N; i++) {
          let x = pos.getX(i) + mistVel[i * 3];
          let y = pos.getY(i) + mistVel[i * 3 + 1];
          let z = pos.getZ(i) + mistVel[i * 3 + 2];
          const r = Math.hypot(y - MOLD_Y, z);
          if (r < 0.68 || r > 1.05) {
            const a = Math.random() * Math.PI * 1.2 - Math.PI * 0.1;
            x = (Math.random() - 0.5) * 2.2;
            y = MOLD_Y + Math.sin(a) * 0.94;
            z = Math.cos(a) * 0.94;
          }
          pos.setXYZ(i, x, y, z);
        }
        pos.needsUpdate = true;
      }

      // LIVE DEFECT 1: RAINING (GF_ID < 60 G during pour or early solidification)
      const rainingNow = c.defects.raining && (st === 'pour' || (st === 'solidify' && p < 0.65));
      rainPoints.visible = rainingNow;
      if (rainingNow) {
        const pos = rainGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < RAIN_N; i++) {
          let y = pos.getY(i) - rainSpeed[i];
          if (y < MOLD_Y - 0.42) {
            y = MOLD_Y + 0.41;
            pos.setX(i, (Math.random() - 0.5) * (MOLD_LEN - 0.4) * tubeFillFrac);
            pos.setZ(i, (Math.random() - 0.5) * 0.45);
          }
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
      }

      // LIVE DEFECT 2: LONGITUDINAL HOT TEARING (GF_OD > 100 G during solidification & after)
      crackGroup.visible = c.defects.hotTearing && (st === 'solidify' || st === 'extract' || st === 'boring');

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={hostRef} className="viewport-canvas" aria-label="3D Horizontal Centrifugal Casting Factory Line" />;
};
