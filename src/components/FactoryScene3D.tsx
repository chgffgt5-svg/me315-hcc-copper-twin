import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CameraPreset, ComputedProcess, CycleStageId, ProcessInputs } from '../engine/types';
import { setupStudioEnvironment } from './studioLighting';

export interface FactorySceneProps {
  inputs: ProcessInputs;
  calc: ComputedProcess;
  stage: CycleStageId;
  stageProgress: number;
  playing: boolean;
  flirMode: boolean;
  cutaway: boolean;
  cameraPreset: CameraPreset;
  // Split-Screen Curtain (Golden Reference 75G Left vs Comparison Run Right)
  splitMode: boolean;
  splitPercent: number; // 0..100
  refInputs: ProcessInputs;
  refCalc: ComputedProcess;
  compInputs: ProcessInputs;
  compCalc: ComputedProcess;
  // Guided Auto Demo Tour step (0, 1, 2 for factory views; null = free)
  tourStep: number | null;
  onInspectPart: (key: string) => void;
  onUserInteract?: () => void;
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

/** Bright studio copper thermal color from room UNS C12200 copper to 1170°C incandescent molten copper */
function copperThermalColor(tempC: number, alloyHex: string, outColor: THREE.Color, outEmissive: THREE.Color) {
  const brightHex = alloyHex === '#d97745' ? '#e67e3c' : alloyHex;
  const base = new THREE.Color(brightHex);
  if (tempC < 480) {
    outColor.copy(base);
    outEmissive.setRGB(0, 0, 0);
    return;
  }
  const hot = Math.max(0, Math.min(1, (tempC - 480) / 720));
  const glow = new THREE.Color().setRGB(
    Math.min(1, 0.92 + 0.08 * hot),
    Math.pow(hot, 1.3) * 0.76,
    Math.pow(hot, 2.8) * 0.32
  );
  outColor.copy(base).lerp(glow, Math.min(1, hot * 1.1));
  outEmissive.copy(glow).multiplyScalar(0.18 + hot * 1.35);
}

export const FactoryScene3D: React.FC<FactorySceneProps> = (props) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x161920);
    scene.fog = new THREE.Fog(0x161920, 18, 42);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(5.4, 3.6, 7.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    // Bright PMREM RoomEnvironment + 4-light studio rig (exposure = 1.4)
    const studio = setupStudioEnvironment(renderer, scene);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.68, 0);
    controls.minDistance = 2.1;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.49;

    // Localized studio point lights on launder, cooling spray jacket, and Stage 6 boring head
    const moltenPointLight = new THREE.PointLight(0xff8c2e, 0.8, 10, 1.5);
    moltenPointLight.position.set(0, 1.1, 0.8);
    scene.add(moltenPointLight);

    const launderAccentLight = new THREE.PointLight(0xfff1dc, 1.6, 7, 1.6);
    launderAccentLight.position.set(3.2, 2.2, 1.4);
    scene.add(launderAccentLight);

    const coolingAccentLight = new THREE.PointLight(0xbae6fd, 1.4, 7, 1.6);
    coolingAccentLight.position.set(0, 2.2, -1.2);
    scene.add(coolingAccentLight);

    const boringAccentLight = new THREE.PointLight(0xfef3c7, 1.5, 7, 1.6);
    boringAccentLight.position.set(-4.0, 1.8, 1.4);
    scene.add(boringAccentLight);

    // Bright studio floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x242832,
      roughness: 0.78,
      metalness: 0.18,
      envMapIntensity: 1.0,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 26), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.65;
    scene.add(floor);

    const tagInspect = (obj: THREE.Object3D, key: string) => {
      obj.traverse((child) => {
        child.userData.inspectKey = key;
      });
    };

    // ===== BRIGHT INDUSTRIAL MATERIALS (envMapIntensity = 1.6) =====
    const castIronMat = new THREE.MeshStandardMaterial({
      color: 0x525d6d,
      roughness: 0.46,
      metalness: 0.62,
      envMapIntensity: 1.45,
    });
    const machinedSteelMat = new THREE.MeshStandardMaterial({
      color: 0xb4bfcc,
      roughness: 0.24,
      metalness: 0.9,
      envMapIntensity: 1.65,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      color: 0xe68422,
      roughness: 0.38,
      metalness: 0.3,
      envMapIntensity: 1.3,
    });
    const brassNozzleMat = new THREE.MeshStandardMaterial({
      color: 0xdca542,
      roughness: 0.28,
      metalness: 0.88,
      envMapIntensity: 1.6,
    });

    // ===== 1. HEAVY MACHINE BED & DRIVE MOTOR =====
    const bedGroup = new THREE.Group();
    const mainBed = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 2.2), castIronMat);
    mainBed.position.set(0, -0.42, 0);
    bedGroup.add(mainBed);

    const railGeo = new THREE.BoxGeometry(10.8, 0.12, 0.14);
    const railFront = new THREE.Mesh(railGeo, machinedSteelMat);
    railFront.position.set(0.3, -0.14, 0.88);
    const railBack = railFront.clone();
    railBack.position.z = -0.88;
    bedGroup.add(railFront, railBack);

    const bumperL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 2.24), hazardMat);
    bumperL.position.set(-2.82, -0.42, 0);
    const bumperR = bumperL.clone();
    bumperR.position.x = 2.82;
    bedGroup.add(bumperL, bumperR);
    scene.add(bedGroup);
    tagInspect(bedGroup, 'part_mold');

    const motorBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.95, 24),
      new THREE.MeshStandardMaterial({
        color: 0x3b6696,
        roughness: 0.36,
        metalness: 0.68,
        envMapIntensity: 1.5,
      })
    );
    motorBody.rotation.z = Math.PI / 2;
    motorBody.position.set(-1.35, 0.08, -1.22);
    scene.add(motorBody);
    tagInspect(motorBody, 'part_motor');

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
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.04), castIronMat);
      m.add(ridge);
      scene.add(m);
      rollerMeshes.push(m);
      tagInspect(m, 'part_rollers');
    });

    // ===== 3. ROTATING AISI H13 STEEL MOLD =====
    const MOLD_LEN = 4.4;
    const MOLD_Y = 0.72;
    const moldGroup = new THREE.Group();
    moldGroup.position.set(0, MOLD_Y, 0);
    scene.add(moldGroup);

    const moldOuterMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b5,
      roughness: 0.28,
      metalness: 0.88,
      envMapIntensity: 1.65,
      side: THREE.DoubleSide,
    });
    const moldZirconMat = new THREE.MeshStandardMaterial({
      color: 0xd8dfd0,
      roughness: 0.78,
      metalness: 0.08,
      envMapIntensity: 1.1,
      side: THREE.BackSide,
    });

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

    const tireGeo = new THREE.TorusGeometry(0.71, 0.075, 16, 40);
    tireGeo.rotateY(Math.PI / 2);
    const tireL = new THREE.Mesh(tireGeo, machinedSteelMat);
    tireL.position.x = -1.55;
    const tireR = tireL.clone();
    tireR.position.x = 1.55;

    const markerMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.35, envMapIntensity: 1.4 });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), markerMat);
      dot.position.set(-1.55, Math.cos(a) * 0.74, Math.sin(a) * 0.74);
      const dot2 = dot.clone();
      dot2.position.x = 1.55;
      moldGroup.add(dot, dot2);
    }

    const capGeo = new THREE.RingGeometry(0.42, 0.68, 40);
    const capL = new THREE.Mesh(capGeo, moldOuterMat);
    capL.rotation.y = -Math.PI / 2;
    capL.position.x = -MOLD_LEN / 2;
    const capR = new THREE.Mesh(capGeo, moldOuterMat);
    capR.rotation.y = Math.PI / 2;
    capR.position.x = MOLD_LEN / 2;

    moldGroup.add(moldLower, moldUpper, zirconLower, zirconUpper, tireL, tireR, capL, capR);
    tagInspect(moldGroup, 'part_mold');

    // ===== 4. COPPER TUBE SHELL + INNER DROSS LAYER + POROSITY / CRACK OVERLAYS =====
    const tubeGroup = new THREE.Group();
    tubeGroup.position.set(0, MOLD_Y, 0);
    scene.add(tubeGroup);

    const copperOuterMat = new THREE.MeshStandardMaterial({
      color: 0xe67e3c,
      emissive: 0x000000,
      roughness: 0.24,
      metalness: 0.88,
      envMapIntensity: 1.65,
      side: THREE.DoubleSide,
    });
    const drossInnerMat = new THREE.MeshStandardMaterial({
      color: 0x735c4b,
      emissive: 0x000000,
      roughness: 0.85,
      metalness: 0.25,
      envMapIntensity: 1.1,
      side: THREE.DoubleSide,
    });

    const buildTubeMesh = (rOut: number, rIn: number, len: number, phiStart: number, phiLen: number, mat: THREE.Material) => {
      const pts = [
        new THREE.Vector2(rIn, -len / 2),
        new THREE.Vector2(rOut, -len / 2),
        new THREE.Vector2(rOut, len / 2),
        new THREE.Vector2(rIn, len / 2),
        new THREE.Vector2(rIn, -len / 2),
      ];
      const geo = new THREE.LatheGeometry(pts, 44, phiStart, phiLen);
      geo.rotateZ(-Math.PI / 2);
      return new THREE.Mesh(geo, mat);
    };

    const tubeLower = buildTubeMesh(0.545, 0.45, MOLD_LEN - 0.14, Math.PI * 0.25, Math.PI * 1.5, copperOuterMat);
    const tubeUpper = buildTubeMesh(0.545, 0.45, MOLD_LEN - 0.14, -Math.PI * 0.25, Math.PI * 0.5, copperOuterMat);
    const drossLower = buildTubeMesh(0.45, 0.422, MOLD_LEN - 0.14, Math.PI * 0.25, Math.PI * 1.5, drossInnerMat);
    const drossUpper = buildTubeMesh(0.45, 0.422, MOLD_LEN - 0.14, -Math.PI * 0.25, Math.PI * 0.5, drossInnerMat);

    tubeGroup.add(tubeLower, tubeUpper, drossLower, drossUpper);
    tagInspect(tubeGroup, 'alloy');

    // Porosity defect pits visible on low-G shell (< 60 G)
    const porosityGroup = new THREE.Group();
    const pitMat = new THREE.MeshBasicMaterial({ color: 0x1a120e });
    for (let i = 0; i < 28; i++) {
      const x = ((i / 27) - 0.5) * (MOLD_LEN - 0.5);
      const a = Math.PI * 0.45 + (i * 1.73) % (Math.PI * 1.1);
      const pit = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), pitMat);
      pit.position.set(x, Math.cos(a) * 0.445, Math.sin(a) * 0.445);
      porosityGroup.add(pit);
    }
    porosityGroup.visible = false;
    tubeGroup.add(porosityGroup);
    tagInspect(porosityGroup, 'defect_raining');

    // Longitudinal Hot Tearing Cracks (visible when GF_OD > 100 G)
    const crackGroup = new THREE.Group();
    const crackMat = new THREE.MeshBasicMaterial({ color: 0xff2200 });
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI * 2) / 6 + 0.35;
      const crack = new THREE.Mesh(new THREE.BoxGeometry(MOLD_LEN * 0.76, 0.028, 0.028), crackMat);
      crack.position.set(i % 2 === 0 ? 0.2 : -0.25, Math.cos(angle) * 0.555, Math.sin(angle) * 0.555);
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

    const basinMat = new THREE.MeshStandardMaterial({
      color: 0x647080,
      roughness: 0.52,
      metalness: 0.55,
      envMapIntensity: 1.45,
    });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 0.55, 24), basinMat);
    basin.position.set(3.2, 1.02, 0);
    carriageGroup.add(basin);

    const moltenPoolMat = new THREE.MeshStandardMaterial({
      color: 0xff922b,
      emissive: 0xff5a00,
      emissiveIntensity: 1.6,
      roughness: 0.18,
    });
    const basinPool = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 24), moltenPoolMat);
    basinPool.position.set(3.2, 1.18, 0);
    carriageGroup.add(basinPool);

    const ladlePivot = new THREE.Group();
    ladlePivot.position.set(3.85, 1.85, 0);
    const ladleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.92, 24), basinMat);
    const ladleMetal = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 24), moltenPoolMat);
    ladleMetal.position.y = 0.36;
    const ladleSpout = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.18), basinMat);
    ladleSpout.position.set(-0.42, 0.36, 0);
    ladlePivot.add(ladleBody, ladleMetal, ladleSpout);
    carriageGroup.add(ladlePivot);
    tagInspect(ladlePivot, 'part_ladle');
    tagInspect(basin, 'part_ladle');

    const ladleStream = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.72, 12), moltenPoolMat);
    ladleStream.position.set(3.25, 1.56, 0);
    carriageGroup.add(ladleStream);

    const launderGroup = new THREE.Group();
    const launderPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 5.1, 18, 1, true, Math.PI * 0.2, Math.PI * 1.6),
      new THREE.MeshStandardMaterial({
        color: 0xa48870,
        roughness: 0.6,
        metalness: 0.35,
        envMapIntensity: 1.35,
        side: THREE.DoubleSide,
      })
    );
    launderPipe.rotation.z = Math.PI / 2;
    launderPipe.position.set(0.55, MOLD_Y + 0.04, 0);

    const launderStream = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.0, 12), moltenPoolMat);
    launderStream.rotation.z = Math.PI / 2;
    launderStream.position.set(0.55, MOLD_Y + 0.05, 0);

    const tipSplash = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.45, 12), moltenPoolMat);
    tipSplash.position.set(-1.98, MOLD_Y - 0.18, 0);

    launderGroup.add(launderPipe, launderStream, tipSplash);
    carriageGroup.add(launderGroup);
    tagInspect(launderGroup, 'part_launder');

    // ===== 6. 3D EXTERNAL WATER-SPRAY COOLING JACKET (MANIFOLD + 5 RINGS + 20 NOZZLES + MIST) =====
    const quenchGroup = new THREE.Group();
    quenchGroup.position.set(0, MOLD_Y, 0);
    const quenchPipeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.25,
      metalness: 0.78,
      envMapIntensity: 1.6,
    });

    // Overhead longitudinal water supply manifold pipe
    const mainManifold = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 3.0, 16), quenchPipeMat);
    mainManifold.rotation.z = Math.PI / 2;
    mainManifold.position.set(0, 0.96, -0.42);
    quenchGroup.add(mainManifold);

    // 5 circumferential header arcs + 4 conical brass spray nozzles per arc (20 nozzles total!)
    const ringXs = [-1.2, -0.6, 0, 0.6, 1.2];
    const nozzleAngles = [0.25, 0.85, 1.65, 2.35];
    ringXs.forEach((qx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.034, 12, 36, Math.PI * 1.28), quenchPipeMat);
      ring.rotation.y = Math.PI / 2;
      ring.rotation.x = -Math.PI * 0.14;
      ring.position.x = qx;
      quenchGroup.add(ring);

      nozzleAngles.forEach((ang) => {
        const nz = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 10), brassNozzleMat);
        const ny = Math.sin(ang) * 0.90;
        const nzz = Math.cos(ang) * 0.90;
        nz.position.set(qx, ny, nzz);
        nz.lookAt(qx, 0, 0);
        nz.rotateX(Math.PI / 2);
        quenchGroup.add(nz);
      });
    });
    scene.add(quenchGroup);
    tagInspect(quenchGroup, 'cooling_jacket');

    // Dynamic 340-particle mist cones scaling with Cooling Water Flow (L/min)
    const MIST_N = 340;
    const mistPos = new Float32Array(MIST_N * 3);
    const mistBaseAngle = new Float32Array(MIST_N);
    const mistRingIdx = new Uint8Array(MIST_N);
    const mistPhase = new Float32Array(MIST_N);
    for (let i = 0; i < MIST_N; i++) {
      mistRingIdx[i] = i % ringXs.length;
      mistBaseAngle[i] = nozzleAngles[i % nozzleAngles.length] + (Math.random() - 0.5) * 0.34;
      mistPhase[i] = Math.random();
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
    const mistMat = new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.09, transparent: true, opacity: 0.78 });
    const mistPoints = new THREE.Points(mistGeo, mistMat);
    mistPoints.visible = false;
    scene.add(mistPoints);

    // ===== 7. RAINING DEFECT PARTICLES (GF_ID < 60 G) =====
    const RAIN_N = 125;
    const rainPos = new Float32Array(RAIN_N * 3);
    const rainSpeed = new Float32Array(RAIN_N);
    for (let i = 0; i < RAIN_N; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * (MOLD_LEN - 0.45);
      rainPos[i * 3 + 1] = MOLD_Y + 0.38 - Math.random() * 0.76;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 0.52;
      rainSpeed[i] = 0.02 + Math.random() * 0.026;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0xffa438, size: 0.125, transparent: true, opacity: 0.96 })
    );
    rainPoints.visible = false;
    scene.add(rainPoints);

    // ===== 8. STAGE 6 CNC INTERNAL BORING BAR + SWARF CHIPS =====
    const boringGroup = new THREE.Group();
    boringGroup.position.set(-5.3, MOLD_Y, 0);
    const boringHeadstock = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.95, 1.15), castIronMat);
    boringHeadstock.position.set(-2.5, -0.25, 0);
    const boringShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 4.9, 20),
      machinedSteelMat
    );
    boringShaft.rotation.z = Math.PI / 2;
    const cutterHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.41, 0.22, 16),
      brassNozzleMat
    );
    cutterHead.rotation.z = Math.PI / 2;
    cutterHead.position.x = 2.42;
    const tooth = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.12, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xffe082, metalness: 0.95, roughness: 0.18, envMapIntensity: 1.7 })
    );
    tooth.position.set(2.46, 0.42, 0);
    boringGroup.add(boringHeadstock, boringShaft, cutterHead, tooth);
    scene.add(boringGroup);
    tagInspect(boringGroup, 'part_boring');

    const CHIP_N = 90;
    const chipPos = new Float32Array(CHIP_N * 3);
    const chipGeo = new THREE.BufferGeometry();
    chipGeo.setAttribute('position', new THREE.BufferAttribute(chipPos, 3));
    const chipPoints = new THREE.Points(
      chipGeo,
      new THREE.PointsMaterial({ color: 0xf49b63, size: 0.085 })
    );
    chipPoints.visible = false;
    scene.add(chipPoints);

    // ===== CAMERA PRESETS & AUTO TOUR TARGETS =====
    const camGoal = { pos: new THREE.Vector3(5.4, 3.6, 7.0), target: new THREE.Vector3(0, 0.68, 0), active: false };
    let lastPreset: CameraPreset = propsRef.current.cameraPreset;
    let lastTourStep: number | null = propsRef.current.tourStep;

    const applyPreset = (p: CameraPreset) => {
      camGoal.active = true;
      if (p === 'iso') {
        camGoal.pos.set(5.4, 3.6, 7.0);
        camGoal.target.set(0.15, 0.68, 0);
      } else if (p === 'cutaway') {
        camGoal.pos.set(0.15, 1.55, 5.4);
        camGoal.target.set(0, 0.72, 0);
      } else if (p === 'bore') {
        camGoal.pos.set(-5.4, 1.25, 1.75);
        camGoal.target.set(-1.6, 0.72, 0);
      } else if (p === 'launder') {
        camGoal.pos.set(4.1, 2.0, 3.2);
        camGoal.target.set(1.75, 0.85, 0);
      }
    };

    const applyTourCamera = (step: number) => {
      camGoal.active = true;
      if (step === 0) {
        // Macro 1: Retracting pouring launder entering mold mouth
        camGoal.pos.set(3.85, 1.85, 2.95);
        camGoal.target.set(1.7, 0.82, 0);
      } else if (step === 1) {
        // Macro 2: Close-up radial thermal solidification front (FLIR)
        camGoal.pos.set(0.1, 1.45, 3.7);
        camGoal.target.set(0, 0.72, 0);
      } else if (step === 2) {
        // Macro 3: Stage 6 CNC inner boring bar scraping 3.0 mm dross
        camGoal.pos.set(-4.7, 1.32, 2.15);
        camGoal.target.set(-2.3, 0.72, 0);
      }
    };

    const handleUserControlStart = () => {
      camGoal.active = false;
      propsRef.current.onUserInteract?.();
    };
    controls.addEventListener('start', handleUserControlStart);

    // ===== POINTER RAYCASTING =====
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downXY = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downXY = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.buttons > 0 && propsRef.current.tourStep !== null) {
        if (Math.hypot(e.clientX - downXY.x, e.clientY - downXY.y) > 4) {
          camGoal.active = false;
          propsRef.current.onUserInteract?.();
        }
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downXY.x, e.clientY - downXY.y) > 6) return;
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
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Reusable state applier (enables silky 60fps dual-scissor Split-Screen Curtain!)
    const tmpC1 = new THREE.Color();
    const tmpC2 = new THREE.Color();
    let spinAngleRef = 0;
    let spinAngleMain = 0;

    const applyMachineState = (
      inp: ProcessInputs,
      c: ComputedProcess,
      st: CycleStageId,
      p: number,
      flir: boolean,
      showCutaway: boolean,
      angle: number,
      now: number,
      dt: number,
      isSplit: boolean
    ) => {
      moldUpper.visible = !showCutaway;
      zirconUpper.visible = !showCutaway;
      tubeUpper.visible = !showCutaway;
      drossUpper.visible = !showCutaway;

      // In Split-Screen mode, ensure metal is visibly inside the spinning mold (if user was on preheat/spinup, preview pour/solidify!)
      const effSt: CycleStageId = isSplit && (st === 'preheat' || st === 'spinup') ? 'pour' : st;
      const effP = isSplit && (st === 'preheat' || st === 'spinup') ? 0.65 : p;

      let copperTempC = inp.tPourC;
      let moldTempC = inp.tMoldC;
      let tubeFillFrac = 1;
      let tubeExtractOffsetX = 0;
      let launderOffsetX = 4.6;
      let pouringActive = false;
      let quenchActive = false;
      let boringActive = false;
      let boringTravel = 0;
      let ladleTilt = 0;
      let showTube = true;

      if (effSt === 'preheat') {
        showTube = false;
        moldTempC = 60 + effP * (inp.tMoldC - 60);
        launderOffsetX = 4.5;
      } else if (effSt === 'spinup') {
        showTube = false;
        launderOffsetX = 4.5 * (1 - effP);
      } else if (effSt === 'pour') {
        pouringActive = true;
        ladleTilt = 0.55;
        const maxFill = c.defects.coldShut ? c.fillFractionAtFreeze : 1.0;
        tubeFillFrac = Math.max(0.06, Math.min(maxFill, effP));
        launderOffsetX = effP * 4.45;
        copperTempC = inp.tPourC - effP * 55;
        moldTempC = inp.tMoldC + effP * 140;
      } else if (effSt === 'solidify') {
        quenchActive = true;
        tubeFillFrac = c.defects.coldShut ? c.fillFractionAtFreeze : 1.0;
        launderOffsetX = 4.55;
        copperTempC = inp.tPourC - 55 - effP * (inp.tPourC - 55 - 520);
        moldTempC = inp.tMoldC + 140 + Math.sin(effP * Math.PI) * 90;
      } else if (effSt === 'extract') {
        tubeFillFrac = c.defects.coldShut ? c.fillFractionAtFreeze : 1.0;
        launderOffsetX = 4.65;
        copperTempC = 520 - effP * 340;
        moldTempC = inp.tMoldC + 80 * (1 - effP);
        tubeExtractOffsetX = Math.max(0, (effP - 0.25) / 0.75) * -3.2;
      } else if (effSt === 'boring') {
        tubeFillFrac = c.defects.coldShut ? c.fillFractionAtFreeze : 1.0;
        launderOffsetX = 4.65;
        copperTempC = 85;
        moldTempC = inp.tMoldC;
        tubeExtractOffsetX = -3.2;
        boringActive = true;
        boringTravel = effP;
      }

      moldGroup.rotation.x = angle;
      rollerMeshes.forEach((r) => {
        r.rotation.x = -angle * 2.4;
      });
      tubeGroup.rotation.x = effSt === 'boring' ? now * 0.0022 : angle;

      carriageGroup.position.x = launderOffsetX;
      ladlePivot.rotation.z = ladleTilt;
      ladleStream.visible = pouringActive;
      launderStream.visible = pouringActive;
      tipSplash.visible = pouringActive;

      tubeGroup.visible = showTube;
      if (showTube) {
        tubeGroup.scale.set(tubeFillFrac, 1, 1);
        const startX = -MOLD_LEN / 2 + 0.07;
        const curLen = (MOLD_LEN - 0.14) * tubeFillFrac;
        tubeGroup.position.x = startX + curLen / 2 + tubeExtractOffsetX;
      }

      // Stage 6 Boring Bar
      if (boringActive) {
        boringGroup.visible = true;
        boringGroup.position.x = -7.8 + boringTravel * 4.2;
        cutterHead.rotation.x += 12 * dt;
        const remainingDross = Math.max(0.01, 1 - boringTravel);
        drossLower.visible = remainingDross > 0.04;
        drossUpper.visible = !showCutaway && remainingDross > 0.04;
        drossLower.scale.set(remainingDross, 1, 1);
        drossUpper.scale.set(remainingDross, 1, 1);
        drossLower.position.x = (1 - remainingDross) * ((MOLD_LEN - 0.14) / 2);
        drossUpper.position.x = drossLower.position.x;

        chipPoints.visible = boringTravel > 0.08 && boringTravel < 0.96;
        const cutX = boringGroup.position.x + 2.42;
        const pos = chipGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < CHIP_N; i++) {
          const ph = (now * 0.004 + i * 0.37) % 1;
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
        boringGroup.visible = effSt === 'extract';
        boringGroup.position.x = -7.9;
        drossLower.scale.set(1, 1, 1);
        drossUpper.scale.set(1, 1, 1);
        drossLower.position.x = 0;
        drossUpper.position.x = 0;
        drossLower.visible = true;
        drossUpper.visible = !showCutaway;
        chipPoints.visible = false;
      }

      // Physical Studio PBR vs FLIR Ironbow
      if (flir) {
        const tNormCopper = (copperTempC - 180) / 1020;
        const tNormMold = (moldTempC - 120) / 1020;
        const tNormInner = Math.min(1, tNormCopper + (effSt === 'solidify' ? 0.14 : 0.05));
        flirColor(tNormCopper, tmpC1);
        copperOuterMat.color.copy(tmpC1);
        copperOuterMat.emissive.copy(tmpC1).multiplyScalar(0.55);
        copperOuterMat.metalness = 0.12;
        copperOuterMat.roughness = 0.82;

        flirColor(tNormInner, tmpC2);
        drossInnerMat.color.copy(tmpC2);
        drossInnerMat.emissive.copy(tmpC2).multiplyScalar(0.65);

        flirColor(tNormMold, tmpC2);
        moldOuterMat.color.copy(tmpC2);
        moldOuterMat.emissive.copy(tmpC2).multiplyScalar(0.35);
        moldOuterMat.metalness = 0.18;
        moltenPointLight.intensity = 0.5;
      } else {
        copperThermalColor(copperTempC, c.alloy.colorHex, tmpC1, tmpC2);
        copperOuterMat.color.copy(tmpC1);
        copperOuterMat.emissive.copy(tmpC2);
        copperOuterMat.metalness = copperTempC > 1050 ? 0.28 : 0.88;
        copperOuterMat.roughness = copperTempC > 1050 ? 0.22 : 0.24;

        if (copperTempC > 560) {
          drossInnerMat.color.copy(tmpC1).multiplyScalar(0.84);
          drossInnerMat.emissive.copy(tmpC2).multiplyScalar(0.75);
        } else {
          drossInnerMat.color.setHex(0x735c4b);
          drossInnerMat.emissive.setRGB(0, 0, 0);
        }

        moldOuterMat.color.setHex(0x94a3b5);
        moldOuterMat.emissive.setRGB(
          Math.max(0, (moldTempC - 260) / 800) * 0.45,
          Math.max(0, (moldTempC - 350) / 1100) * 0.15,
          0
        );
        moldOuterMat.metalness = 0.88;
        moltenPointLight.intensity = showTube && copperTempC > 650 ? ((copperTempC - 600) / 600) * 3.0 : pouringActive ? 2.6 : 0.4;
      }

      // 3D Water-Spray Cooling Jacket mist scaled by Cooling Water Flow (10 -> 120 L/min)
      mistPoints.visible = quenchActive;
      if (quenchActive) {
        const flowNorm = Math.max(0.2, Math.min(1.6, c.coolingWaterFlowLpm / 45));
        mistMat.opacity = Math.min(0.95, 0.35 + flowNorm * 0.42);
        mistMat.size = 0.068 + flowNorm * 0.032;
        const pos = mistGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < MIST_N; i++) {
          mistPhase[i] = (mistPhase[i] + dt * (1.1 + flowNorm * 1.15)) % 1;
          const ph = mistPhase[i];
          const r = 0.88 - ph * 0.26;
          const ang = mistBaseAngle[i];
          const spreadX = (Math.sin(i * 4.1) * 0.18) * ph;
          pos.setXYZ(i, ringXs[mistRingIdx[i]] + spreadX, MOLD_Y + Math.sin(ang) * r, Math.cos(ang) * r);
        }
        pos.needsUpdate = true;
      }

      // Live Defect 1: Raining + Porosity pits (GF_ID < 60 G)
      const rainingNow = c.defects.raining && (effSt === 'pour' || (effSt === 'solidify' && effP < 0.75) || isSplit);
      rainPoints.visible = rainingNow;
      porosityGroup.visible = c.defects.raining && showTube;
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

      // Live Defect 2: Longitudinal Hot Tearing Cracks (GF_OD > 100 G)
      crackGroup.visible = c.defects.hotTearing && (effSt === 'solidify' || effSt === 'extract' || effSt === 'boring' || isSplit);
    };

    // ===== MAIN RENDER LOOP =====
    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const {
        inputs: inp,
        calc: c,
        stage: st,
        stageProgress: p,
        flirMode: flir,
        cutaway: cut,
        cameraPreset: preset,
        splitMode,
        splitPercent,
        refInputs,
        refCalc,
        compInputs,
        compCalc,
        tourStep,
      } = propsRef.current;

      if (tourStep !== lastTourStep) {
        lastTourStep = tourStep;
        if (tourStep !== null && tourStep < 3) {
          applyTourCamera(tourStep);
        }
      } else if (preset !== lastPreset && tourStep === null) {
        lastPreset = preset;
        applyPreset(preset);
      }

      if (camGoal.active) {
        camera.position.lerp(camGoal.pos, 0.065);
        controls.target.lerp(camGoal.target, 0.065);
        if (camera.position.distanceTo(camGoal.pos) < 0.03) camGoal.active = false;
      }

      const showCutaway = cut || preset === 'cutaway' || splitMode;
      const spinFrac =
        st === 'preheat'
          ? 0.12
          : st === 'spinup'
            ? 0.12 + 0.88 * p
            : st === 'extract'
              ? Math.max(0, 1 - p * 2.2)
              : st === 'boring'
                ? 0.25
                : 1.0;

      spinAngleMain += ((inp.rpm / 1116) * 14.0 * spinFrac) * dt;
      spinAngleRef += ((refInputs.rpm / 1116) * 14.0 * (splitMode ? 1.0 : spinFrac)) * dt;

      controls.update();

      const w = renderer.domElement.clientWidth || width;
      const h = renderer.domElement.clientHeight || height;

      if (!splitMode) {
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, w, h);
        applyMachineState(inp, c, st, p, flir, showCutaway, spinAngleMain, now, dt, false);
        renderer.render(scene, camera);
      } else {
        // Dual-scissor synchronized split-screen render!
        const splitPx = Math.max(1, Math.min(w - 1, Math.round((splitPercent / 100) * w)));
        renderer.setScissorTest(true);
        renderer.setViewport(0, 0, w, h);

        // LEFT HALF: Golden Reference (75 G / 1116 RPM)
        renderer.setScissor(0, 0, splitPx, h);
        applyMachineState(refInputs, refCalc, st, p, flir, true, spinAngleRef, now, dt, true);
        renderer.render(scene, camera);

        // RIGHT HALF: Comparison Run (defaults to 40 G Low -> visible Raining & porosity!)
        renderer.setScissor(splitPx, 0, w - splitPx, h);
        applyMachineState(compInputs, compCalc, st, p, flir, true, spinAngleMain * (compInputs.rpm / Math.max(1, inp.rpm)), now, dt, true);
        renderer.render(scene, camera);

        renderer.setScissorTest(false);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      studio.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={hostRef} className="viewport-canvas" aria-label="3D Horizontal Centrifugal Casting Factory Line" />;
};
