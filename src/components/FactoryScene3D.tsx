import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CameraPreset, ComputedProcess, CycleStageId, ProcessInputs } from '../engine/types';
import { setupStudioEnvironment } from './studioLighting';

export interface ZoomAction {
  dir: 1 | -1;
  seq: number;
}

export interface FactorySceneProps {
  inputs: ProcessInputs;
  calc: ComputedProcess;
  stage: CycleStageId;
  stageProgress: number;
  playing: boolean;
  frozen: boolean;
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
  zoomAction?: ZoomAction | null;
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

/** Calibrated UNS C12200 copper thermal color — rich metallic bronze-copper at room temp to incandescent 1170°C melt */
function copperThermalColor(tempC: number, alloyHex: string, outColor: THREE.Color, outEmissive: THREE.Color) {
  const richHex = alloyHex === '#d97745' ? '#c86428' : alloyHex;
  const base = new THREE.Color(richHex);
  if (tempC < 480) {
    outColor.copy(base);
    outEmissive.setRGB(0, 0, 0);
    return;
  }
  const hot = Math.max(0, Math.min(1, (tempC - 480) / 720));
  const glow = new THREE.Color().setRGB(
    Math.min(1, 0.9 + 0.1 * hot),
    Math.pow(hot, 1.35) * 0.68,
    Math.pow(hot, 2.9) * 0.24
  );
  outColor.copy(base).lerp(glow, Math.min(1, hot * 1.05));
  outEmissive.copy(glow).multiplyScalar(0.14 + hot * 0.92);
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
    scene.background = new THREE.Color(0x111318);
    scene.fog = new THREE.Fog(0x111318, 18, 44);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(5.4, 3.4, 6.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    // Calibrated Industrial Foundry Studio Lighting (exposure = 1.05, zero white-out) + brushed metal PBR texture
    const studio = setupStudioEnvironment(renderer, scene);
    const brushed = studio.brushedTexture;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.68, 0);
    controls.minDistance = 1.75;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.495;

    // Subtle localized accent lights calibrated to foundry exposure
    const moltenPointLight = new THREE.PointLight(0xff7a22, 0.65, 9, 1.6);
    moltenPointLight.position.set(0, 1.05, 0.75);
    scene.add(moltenPointLight);

    const launderAccentLight = new THREE.PointLight(0xffe9d0, 0.85, 7, 1.7);
    launderAccentLight.position.set(3.2, 2.2, 1.4);
    scene.add(launderAccentLight);

    const coolingAccentLight = new THREE.PointLight(0x93c5fd, 0.8, 7, 1.7);
    coolingAccentLight.position.set(0, 2.2, -1.2);
    scene.add(coolingAccentLight);

    const boringAccentLight = new THREE.PointLight(0xfde68a, 0.85, 7, 1.7);
    boringAccentLight.position.set(-4.0, 1.8, 1.4);
    scene.add(boringAccentLight);

    // Dark foundry workshop floor with subtle safety apron
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x1a1d24,
      roughness: 0.86,
      metalness: 0.12,
      envMapIntensity: 0.42,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(38, 28), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.65;
    scene.add(floor);

    const floorGrid = new THREE.GridHelper(26, 26, 0x2b3240, 0x1f242e);
    floorGrid.position.y = -0.642;
    scene.add(floorGrid);

    const tagInspect = (obj: THREE.Object3D, key: string) => {
      obj.traverse((child) => {
        child.userData.inspectKey = key;
      });
    };

    // ===== CALIBRATED FOUNDRY PBR MATERIALS (Brushed texture + balanced envMapIntensity 0.55–0.74) =====
    const castIronMat = new THREE.MeshStandardMaterial({
      color: 0x3c4452,
      roughness: 0.56,
      metalness: 0.58,
      envMapIntensity: 0.58,
      bumpMap: brushed,
      bumpScale: 0.012,
    });
    const machinedSteelMat = new THREE.MeshStandardMaterial({
      color: 0x8a97a8,
      roughness: 0.3,
      metalness: 0.86,
      envMapIntensity: 0.72,
      roughnessMap: brushed,
      bumpMap: brushed,
      bumpScale: 0.008,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      color: 0xd97718,
      roughness: 0.44,
      metalness: 0.25,
      envMapIntensity: 0.5,
    });
    const brassNozzleMat = new THREE.MeshStandardMaterial({
      color: 0xc9912e,
      roughness: 0.32,
      metalness: 0.84,
      envMapIntensity: 0.7,
      roughnessMap: brushed,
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
        color: 0x2f557f,
        roughness: 0.42,
        metalness: 0.62,
        envMapIntensity: 0.62,
        bumpMap: brushed,
        bumpScale: 0.01,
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

    // ===== 3. ROTATING AISI H13 STEEL MOLD (Becomes smoothly translucent in S3 Pour!) =====
    const MOLD_LEN = 4.4;
    const MOLD_Y = 0.72;
    const moldGroup = new THREE.Group();
    moldGroup.position.set(0, MOLD_Y, 0);
    scene.add(moldGroup);

    const moldOuterMat = new THREE.MeshStandardMaterial({
      color: 0x7c8999,
      roughness: 0.32,
      metalness: 0.85,
      envMapIntensity: 0.72,
      roughnessMap: brushed,
      bumpMap: brushed,
      bumpScale: 0.01,
      side: THREE.DoubleSide,
      transparent: false,
      opacity: 1.0,
    });
    const moldZirconMat = new THREE.MeshStandardMaterial({
      color: 0xc2c9bc,
      roughness: 0.82,
      metalness: 0.06,
      envMapIntensity: 0.45,
      side: THREE.BackSide,
      transparent: false,
      opacity: 1.0,
    });

    const moldLower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, MOLD_LEN, 44, 1, true, Math.PI * 0.25, Math.PI * 1.5),
      moldOuterMat
    );
    moldLower.rotation.z = Math.PI / 2;

    const moldUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, MOLD_LEN, 44, 1, true, -Math.PI * 0.25, Math.PI * 0.5),
      moldOuterMat
    );
    moldUpper.rotation.z = Math.PI / 2;

    const zirconLower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, MOLD_LEN, 44, 1, true, Math.PI * 0.25, Math.PI * 1.5),
      moldZirconMat
    );
    zirconLower.rotation.z = Math.PI / 2;

    const zirconUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, MOLD_LEN, 44, 1, true, -Math.PI * 0.25, Math.PI * 0.5),
      moldZirconMat
    );
    zirconUpper.rotation.z = Math.PI / 2;

    const tireGeo = new THREE.TorusGeometry(0.71, 0.075, 16, 40);
    tireGeo.rotateY(Math.PI / 2);
    const tireL = new THREE.Mesh(tireGeo, machinedSteelMat);
    tireL.position.x = -1.55;
    const tireR = tireL.clone();
    tireR.position.x = 1.55;

    const markerMat = new THREE.MeshStandardMaterial({
      color: 0xe69119,
      roughness: 0.38,
      metalness: 0.3,
      envMapIntensity: 0.55,
    });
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

    // ===== 4. COPPER TUBE SHELL + INNER DROSS LAYER + REALISTIC POROSITY & HOT-TEAR FISSURES =====
    const tubeShowcasePivot = new THREE.Group();
    tubeShowcasePivot.position.set(0, MOLD_Y, 0);
    scene.add(tubeShowcasePivot);

    const showcaseSpot = new THREE.SpotLight(0xffe6cc, 0, 16, Math.PI / 3.0, 0.55, 1.35);
    showcaseSpot.position.set(-3.0, 4.6, 4.6);
    scene.add(showcaseSpot);
    scene.add(showcaseSpot.target);

    const tubeGroup = new THREE.Group();
    tubeShowcasePivot.add(tubeGroup);

    const copperOuterMat = new THREE.MeshStandardMaterial({
      color: 0xc86428,
      emissive: 0x000000,
      roughness: 0.28,
      metalness: 0.86,
      envMapIntensity: 0.72,
      roughnessMap: brushed,
      bumpMap: brushed,
      bumpScale: 0.008,
      side: THREE.DoubleSide,
    });
    const drossInnerMat = new THREE.MeshStandardMaterial({
      color: 0x624d3e,
      emissive: 0x000000,
      roughness: 0.88,
      metalness: 0.22,
      envMapIntensity: 0.48,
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

    // Deep recessed porosity craters with oxidized rims on low-G shell (< 60 G)
    const porosityGroup = new THREE.Group();
    const pitCoreMat = new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 0.96, metalness: 0.05 });
    const pitRimMat = new THREE.MeshStandardMaterial({ color: 0x452b1c, roughness: 0.85, metalness: 0.2 });
    const pitGeo = new THREE.SphereGeometry(0.038, 10, 10);
    const rimGeo = new THREE.TorusGeometry(0.042, 0.011, 8, 14);
    for (let i = 0; i < 36; i++) {
      const x = ((i / 35) - 0.5) * (MOLD_LEN - 0.42);
      const a = Math.PI * 0.35 + ((i * 1.79) % (Math.PI * 1.3));
      const scale = 0.72 + ((i * 37) % 10) * 0.065;
      const pit = new THREE.Mesh(pitGeo, pitCoreMat);
      pit.position.set(x, Math.cos(a) * 0.442, Math.sin(a) * 0.442);
      pit.scale.set(scale * 1.35, scale, scale);
      const rim = new THREE.Mesh(rimGeo, pitRimMat);
      rim.position.copy(pit.position);
      rim.lookAt(x, 0, 0);
      rim.scale.setScalar(scale);
      porosityGroup.add(pit, rim);
    }
    porosityGroup.visible = false;
    tubeGroup.add(porosityGroup);
    tagInspect(porosityGroup, 'defect_raining');

    // Multi-segment jagged glowing Longitudinal Hot Tearing Fissures (visible when GF_OD > 100 G)
    const crackGroup = new THREE.Group();
    const crackGlowMat = new THREE.MeshStandardMaterial({
      color: 0xff3b14,
      emissive: 0xff2200,
      emissiveIntensity: 1.55,
      roughness: 0.3,
    });
    const crackBevelMat = new THREE.MeshStandardMaterial({
      color: 0x1b0b08,
      roughness: 0.92,
      metalness: 0.1,
    });
    for (let i = 0; i < 6; i++) {
      const baseAngle = (i * Math.PI * 2) / 6 + 0.38;
      const startX = -MOLD_LEN * 0.38 + (i % 2 === 0 ? 0.14 : -0.18);
      const segs = 7;
      const segLen = (MOLD_LEN * 0.72) / segs;
      for (let s = 0; s < segs; s++) {
        const jag = ((s % 2 === 0 ? 1 : -1) * (0.045 + (i % 3) * 0.015));
        const ang = baseAngle + jag;
        const cx = startX + s * segLen;
        const rCrack = 0.553;
        const bevel = new THREE.Mesh(new THREE.BoxGeometry(segLen * 1.06, 0.044, 0.044), crackBevelMat);
        bevel.position.set(cx, Math.cos(ang) * (rCrack - 0.004), Math.sin(ang) * (rCrack - 0.004));
        bevel.rotation.y = (s % 2 === 0 ? 1 : -1) * 0.11;

        const core = new THREE.Mesh(new THREE.BoxGeometry(segLen * 1.04, 0.022, 0.022), crackGlowMat);
        core.position.set(cx, Math.cos(ang) * (rCrack + 0.006), Math.sin(ang) * (rCrack + 0.006));
        core.rotation.y = bevel.rotation.y;
        crackGroup.add(bevel, core);
      }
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
      color: 0x4f5a69,
      roughness: 0.58,
      metalness: 0.52,
      envMapIntensity: 0.58,
      bumpMap: brushed,
      bumpScale: 0.01,
    });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 0.55, 24), basinMat);
    basin.position.set(3.2, 1.02, 0);
    carriageGroup.add(basin);

    const moltenPoolMat = new THREE.MeshStandardMaterial({
      color: 0xff922b,
      emissive: 0xff5a00,
      emissiveIntensity: 1.35,
      roughness: 0.2,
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
        color: 0x8d745f,
        roughness: 0.64,
        metalness: 0.32,
        envMapIntensity: 0.55,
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
      color: 0x2b9ed8,
      roughness: 0.3,
      metalness: 0.74,
      envMapIntensity: 0.68,
    });

    const mainManifold = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 3.0, 16), quenchPipeMat);
    mainManifold.rotation.z = Math.PI / 2;
    mainManifold.position.set(0, 0.96, -0.42);
    quenchGroup.add(mainManifold);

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
    const mistMat = new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.088, transparent: true, opacity: 0.76 });
    const mistPoints = new THREE.Points(mistGeo, mistMat);
    mistPoints.visible = false;
    scene.add(mistPoints);

    // ===== 7. REALISTIC 3D MOLTEN DROPLET STREAKS FOR RAINING DEFECT (GF_ID < 60 G) =====
    const RAIN_N = 90;
    const rainDropGeo = new THREE.CapsuleGeometry(0.017, 0.095, 4, 8);
    const rainDropMat = new THREE.MeshStandardMaterial({
      color: 0xffaa38,
      emissive: 0xff5a00,
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.25,
    });
    const rainMesh = new THREE.InstancedMesh(rainDropGeo, rainDropMat, RAIN_N);
    rainMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    rainMesh.visible = false;
    scene.add(rainMesh);
    tagInspect(rainMesh, 'defect_raining');

    const rainX = new Float32Array(RAIN_N);
    const rainY = new Float32Array(RAIN_N);
    const rainZ = new Float32Array(RAIN_N);
    const rainVy = new Float32Array(RAIN_N);
    const rainVz = new Float32Array(RAIN_N);
    const rainScale = new Float32Array(RAIN_N);
    for (let i = 0; i < RAIN_N; i++) {
      rainX[i] = (Math.random() - 0.5) * (MOLD_LEN - 0.55);
      rainY[i] = MOLD_Y + 0.4 - Math.random() * 0.78;
      rainZ[i] = (Math.random() - 0.5) * 0.44;
      rainVy[i] = 0.6 + Math.random() * 1.1;
      rainVz[i] = (Math.random() - 0.5) * 0.28;
      rainScale[i] = 0.75 + Math.random() * 0.75;
    }
    const rainDummy = new THREE.Object3D();

    // ===== 8. STAGE 6 CNC INTERNAL BORING BAR + SWARF CHIPS =====
    const boringGroup = new THREE.Group();
    boringGroup.position.set(-5.3, MOLD_Y, 0);
    const boringHeadstock = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.95, 1.15), castIronMat);
    boringHeadstock.position.set(-2.5, -0.25, 0);
    const boringShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 4.9, 20), machinedSteelMat);
    boringShaft.rotation.z = Math.PI / 2;
    const cutterHead = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.22, 16), brassNozzleMat);
    cutterHead.rotation.z = Math.PI / 2;
    cutterHead.position.x = 2.42;
    const tooth = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.12, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xffe082, metalness: 0.9, roughness: 0.2, envMapIntensity: 0.75 })
    );
    tooth.position.set(2.46, 0.42, 0);
    boringGroup.add(boringHeadstock, boringShaft, cutterHead, tooth);
    scene.add(boringGroup);
    tagInspect(boringGroup, 'part_boring');

    const CHIP_N = 90;
    const chipPos = new Float32Array(CHIP_N * 3);
    const chipGeo = new THREE.BufferGeometry();
    chipGeo.setAttribute('position', new THREE.BufferAttribute(chipPos, 3));
    const chipPoints = new THREE.Points(chipGeo, new THREE.PointsMaterial({ color: 0xe6884c, size: 0.082 }));
    chipPoints.visible = false;
    scene.add(chipPoints);

    // ===== CINEMATIC CAMERAS + INDEPENDENT FREE ZOOM ALWAYS + LOCKED AUTO TOUR =====
    const camGoal = {
      pos: new THREE.Vector3(5.4, 3.4, 6.8),
      target: new THREE.Vector3(0, 0.68, 0),
      active: false,
    };
    const tmpCamOffset = new THREE.Vector3();
    const tmpScaledGoal = new THREE.Vector3();
    let userZoomFactor = 1.0; // Persists independently so Zoom In/Out ALWAYS works even during Auto Tour!
    let lastPreset: CameraPreset = propsRef.current.cameraPreset;
    let lastTourStep: number | null = propsRef.current.tourStep;
    let lastStage: CycleStageId = propsRef.current.stage;
    let lastSplitMode: boolean = propsRef.current.splitMode;
    let lastCompRpm: number = propsRef.current.compInputs.rpm;
    let lastZoomSeq: number = propsRef.current.zoomAction?.seq ?? 0;

    const applyPreset = (p: CameraPreset) => {
      camGoal.active = true;
      if (p === 'iso') {
        camGoal.pos.set(5.4, 3.4, 6.8);
        camGoal.target.set(0.15, 0.68, 0);
      } else if (p === 'cutaway') {
        camGoal.pos.set(0.15, 1.55, 5.1);
        camGoal.target.set(0, 0.72, 0);
      } else if (p === 'bore') {
        camGoal.pos.set(-5.2, 1.32, 2.05);
        camGoal.target.set(-1.9, 0.72, 0);
      } else if (p === 'launder') {
        camGoal.pos.set(3.9, 1.85, 3.55);
        camGoal.target.set(1.15, 0.78, 0);
      }
    };

    const applyStageCamera = (st: CycleStageId) => {
      camGoal.active = true;
      if (st === 'preheat' || st === 'spinup') {
        camGoal.pos.set(5.2, 3.3, 6.6);
        camGoal.target.set(0.2, 0.7, 0);
      } else if (st === 'pour') {
        // Front-side cinematic angle directly into the translucent spinning mold mouth & pouring launder
        camGoal.pos.set(3.9, 1.85, 3.6);
        camGoal.target.set(0.95, 0.78, 0);
      } else if (st === 'solidify') {
        camGoal.pos.set(1.35, 2.15, 5.05);
        camGoal.target.set(0, 0.75, 0);
      } else if (st === 'extract') {
        camGoal.pos.set(-3.7, 2.05, 4.85);
        camGoal.target.set(-1.35, 0.72, 0);
      } else if (st === 'boring') {
        camGoal.pos.set(-5.1, 1.38, 2.35);
        camGoal.target.set(-2.1, 0.72, 0);
      }
    };

    const applyTourCamera = (step: number) => {
      camGoal.active = true;
      if (step === 0) {
        // Tour 1/7: S1 Preheat — H13 steel mold & zircon wash overview
        camGoal.pos.set(5.1, 3.2, 6.4);
        camGoal.target.set(0.15, 0.72, 0);
      } else if (step === 1) {
        // Tour 2/7: S2 Spin-Up — Mold accelerating on rollers & launder entering
        camGoal.pos.set(4.3, 2.35, 5.15);
        camGoal.target.set(0.85, 0.75, 0);
      } else if (step === 2) {
        // Tour 3/7: S3 Pour — Front-side angle into translucent spinning mold mouth & retracting launder
        camGoal.pos.set(3.85, 1.82, 3.3);
        camGoal.target.set(1.15, 0.78, 0);
      } else if (step === 3) {
        // Tour 4/7: S4 Solidify (FLIR) — Radial thermal solidification front + water-spray jacket
        camGoal.pos.set(0.2, 1.55, 3.9);
        camGoal.target.set(0, 0.72, 0);
      } else if (step === 4) {
        // Tour 5/7: S5 Extract — Hydraulic push-out of solidified copper tube
        camGoal.pos.set(-3.65, 2.05, 4.75);
        camGoal.target.set(-1.35, 0.72, 0);
      } else if (step === 5) {
        // Tour 6/7: S6 ID Bore — CNC boring bar shaving 3.0 mm inner dross, then transitions to 3D Showcase Reveal
        camGoal.pos.set(-4.9, 1.36, 2.28);
        camGoal.target.set(-2.2, 0.72, 0);
      }
    };

    // Wheel zoom ALWAYS works smoothly — even during Auto Demo Tour or stage camera glides!
    const onWheel = (e: WheelEvent) => {
      if (camGoal.active || propsRef.current.tourStep !== null) {
        userZoomFactor = Math.max(0.45, Math.min(2.2, userZoomFactor * (e.deltaY > 0 ? 1.08 : 0.92)));
      }
    };

    let isUserDragging = false;
    let showcaseUserOverride = false;
    // Orbit drag pauses non-tour glide without EVER aborting Auto Demo Tour
    const handleUserControlStart = () => {
      isUserDragging = true;
      showcaseUserOverride = true;
      if (propsRef.current.tourStep === null) {
        camGoal.active = false;
      }
    };
    const handleUserControlEnd = () => {
      isUserDragging = false;
    };
    controls.addEventListener('start', handleUserControlStart);
    controls.addEventListener('end', handleUserControlEnd);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

    // ===== POINTER RAYCASTING =====
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downXY = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downXY = { x: e.clientX, y: e.clientY };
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
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // ===== REUSABLE MACHINE STATE APPLIER (60fps Dual-Scissor Split-Screen + Transparent Pour + S6 Showcase Reveal) =====
    const tmpC1 = new THREE.Color();
    const tmpC2 = new THREE.Color();
    let spinAngleRef = 0;
    let spinAngleMain = 0;
    let spinAngleComp = 0;
    let simTimeSec = 0;
    let moldOpacity = 1.0;
    let showcaseSpinY = 0;
    let inShowcaseNow = false;

    const applyMachineState = (
      inp: ProcessInputs,
      c: ComputedProcess,
      st: CycleStageId,
      p: number,
      flir: boolean,
      showCutaway: boolean,
      angle: number,
      simSec: number,
      effDt: number,
      isSplit: boolean
    ) => {
      moldUpper.visible = !showCutaway;
      zirconUpper.visible = !showCutaway;
      tubeUpper.visible = !showCutaway;
      drossUpper.visible = !showCutaway;

      // In Split-Screen mode, if user opens split on S1/S2, preview S3 Pour immediately so both halves are active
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
      let boringPhase: 'none' | 'cutting' | 'retracting' | 'showcase' = 'none';
      let boringTravel = 0;
      let retractFrac = 0;
      let showcaseFrac = 0;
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
        if (isSplit) {
          // In Split-Screen, keep continuous horizontal comparison showing final clean vs defective tube!
          boringActive = true;
          boringPhase = 'cutting';
          boringTravel = effP;
        } else if (effP < 0.54) {
          boringActive = true;
          boringPhase = 'cutting';
          boringTravel = effP / 0.54;
        } else if (effP < 0.64) {
          boringActive = true;
          boringPhase = 'retracting';
          boringTravel = 1.0;
          retractFrac = (effP - 0.54) / 0.10;
        } else {
          // Cinematic 3D Finished Product Showcase Reveal!
          boringActive = false;
          boringPhase = 'showcase';
          boringTravel = 1.0;
          const rawK = Math.min(1, (effP - 0.64) / 0.18);
          showcaseFrac = rawK * rawK * (3 - 2 * rawK); // Smoothstep
        }
      }

      moldGroup.rotation.x = angle;
      rollerMeshes.forEach((r) => {
        r.rotation.x = -angle * 2.4;
      });

      carriageGroup.position.x = launderOffsetX;
      ladlePivot.rotation.z = ladleTilt;
      ladleStream.visible = pouringActive;
      launderStream.visible = pouringActive;
      tipSplash.visible = pouringActive;

      tubeShowcasePivot.visible = showTube;
      if (showTube) {
        tubeGroup.scale.set(tubeFillFrac, 1, 1);
        const startX = -MOLD_LEN / 2 + 0.07;
        const curLen = (MOLD_LEN - 0.14) * tubeFillFrac;
        const baseX = startX + curLen / 2 + tubeExtractOffsetX;

        if (boringPhase === 'showcase') {
          // Glide cleanly away from machine exit, rise up, stand at an angled hero tilt (~56°), and turntable spin!
          const px = THREE.MathUtils.lerp(baseX, -5.2, showcaseFrac);
          const py = THREE.MathUtils.lerp(MOLD_Y, 1.42, showcaseFrac);
          const pz = THREE.MathUtils.lerp(0, 1.65, showcaseFrac);
          tubeShowcasePivot.position.set(px, py, pz);
          tubeShowcasePivot.rotation.set(0, showcaseSpinY * showcaseFrac, 0.98 * showcaseFrac);
          tubeGroup.rotation.set(0, 0, 0);

          showcaseSpot.intensity = 28 * showcaseFrac;
          showcaseSpot.position.set(px + 2.1, py + 3.2, pz + 3.0);
          showcaseSpot.target.position.set(px, py, pz);
        } else {
          tubeShowcasePivot.position.set(baseX, MOLD_Y, 0);
          tubeShowcasePivot.rotation.set(0, 0, 0);
          tubeGroup.rotation.set(effSt === 'boring' ? simSec * 2.2 : angle, 0, 0);
          showcaseSpot.intensity = 0;
        }
      } else {
        showcaseSpot.intensity = 0;
      }

      // Stage 3 Transparent Mold (smoothly becomes crystal-clear translucent during S3 Pour!)
      const targetMoldOpacity = effSt === 'pour' && !flir ? 0.24 : 1.0;
      moldOpacity += (targetMoldOpacity - moldOpacity) * 0.12;
      const isMoldGlass = moldOpacity < 0.98;
      moldOuterMat.transparent = isMoldGlass;
      moldOuterMat.opacity = moldOpacity;
      moldOuterMat.depthWrite = !isMoldGlass;
      moldZirconMat.transparent = isMoldGlass;
      moldZirconMat.opacity = isMoldGlass ? moldOpacity * 0.72 : 1.0;
      moldZirconMat.depthWrite = !isMoldGlass;

      // Stage 6 Boring Bar & Inner Dross Removal
      if (boringPhase === 'cutting' && boringActive) {
        boringGroup.visible = true;
        boringGroup.position.x = -7.8 + boringTravel * 4.2;
        cutterHead.rotation.x += 12 * effDt;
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
          const ph = (simSec * 4.0 + i * 0.37) % 1;
          const ang = i * 2.39;
          pos.setXYZ(
            i,
            cutX - ph * 0.95,
            MOLD_Y + Math.sin(ang) * (0.28 - ph * 0.25) - ph * ph * 0.65,
            Math.cos(ang) * (0.28 + ph * 0.22)
          );
        }
        pos.needsUpdate = true;
      } else if (boringPhase === 'retracting') {
        boringGroup.visible = true;
        boringGroup.position.x = THREE.MathUtils.lerp(-3.6, -8.3, retractFrac);
        drossLower.visible = false;
        drossUpper.visible = false;
        chipPoints.visible = false;
      } else if (boringPhase === 'showcase') {
        // Inner dross 100% removed, boring bar parked away for unobstructed hero showcase!
        boringGroup.visible = false;
        drossLower.visible = false;
        drossUpper.visible = false;
        chipPoints.visible = false;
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

      // Calibrated Foundry Studio PBR vs FLIR Ironbow
      if (flir) {
        const tNormCopper = (copperTempC - 180) / 1020;
        const tNormMold = (moldTempC - 120) / 1020;
        const tNormInner = Math.min(1, tNormCopper + (effSt === 'solidify' ? 0.14 : 0.05));
        flirColor(tNormCopper, tmpC1);
        copperOuterMat.color.copy(tmpC1);
        copperOuterMat.emissive.copy(tmpC1).multiplyScalar(0.5);
        copperOuterMat.metalness = 0.12;
        copperOuterMat.roughness = 0.82;

        flirColor(tNormInner, tmpC2);
        drossInnerMat.color.copy(tmpC2);
        drossInnerMat.emissive.copy(tmpC2).multiplyScalar(0.58);

        flirColor(tNormMold, tmpC2);
        moldOuterMat.color.copy(tmpC2);
        moldOuterMat.emissive.copy(tmpC2).multiplyScalar(0.32);
        moldOuterMat.metalness = 0.18;
        moltenPointLight.intensity = 0.45;
      } else {
        copperThermalColor(copperTempC, c.alloy.colorHex, tmpC1, tmpC2);
        copperOuterMat.color.copy(tmpC1);
        copperOuterMat.emissive.copy(tmpC2);
        copperOuterMat.metalness = copperTempC > 1050 ? 0.28 : 0.86;
        copperOuterMat.roughness = copperTempC > 1050 ? 0.24 : boringPhase === 'showcase' ? 0.22 : 0.28;

        if (copperTempC > 560) {
          drossInnerMat.color.copy(tmpC1).multiplyScalar(0.82);
          drossInnerMat.emissive.copy(tmpC2).multiplyScalar(0.68);
        } else {
          drossInnerMat.color.setHex(0x624d3e);
          drossInnerMat.emissive.setRGB(0, 0, 0);
        }

        moldOuterMat.color.setHex(0x7c8999);
        moldOuterMat.emissive.setRGB(
          Math.max(0, (moldTempC - 260) / 800) * 0.36,
          Math.max(0, (moldTempC - 350) / 1100) * 0.12,
          0
        );
        moldOuterMat.metalness = 0.85;
        moltenPointLight.intensity =
          showTube && copperTempC > 650 ? ((copperTempC - 600) / 600) * 2.1 : pouringActive ? 1.85 : 0.35;
      }

      // 3D Water-Spray Cooling Jacket mist scaled by Cooling Water Flow (10 -> 120 L/min)
      mistPoints.visible = quenchActive;
      if (quenchActive) {
        const flowNorm = Math.max(0.2, Math.min(1.6, c.coolingWaterFlowLpm / 45));
        mistMat.opacity = Math.min(0.92, 0.34 + flowNorm * 0.4);
        mistMat.size = 0.066 + flowNorm * 0.03;
        const pos = mistGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < MIST_N; i++) {
          mistPhase[i] = (mistPhase[i] + effDt * (1.1 + flowNorm * 1.15)) % 1;
          const ph = mistPhase[i];
          const r = 0.88 - ph * 0.26;
          const ang = mistBaseAngle[i];
          const spreadX = Math.sin(i * 4.1) * 0.18 * ph;
          pos.setXYZ(i, ringXs[mistRingIdx[i]] + spreadX, MOLD_Y + Math.sin(ang) * r, Math.cos(ang) * r);
        }
        pos.needsUpdate = true;
      }

      // Live Defect 1: 3D Molten Teardrop Streaks + Deep Porosity Craters (GF_ID < 60 G)
      // During pour/solidify molten drops rain inside the mold; porosity craters persist cleanly on the finished defective tube!
      const rainingNow = c.defects.raining && (effSt === 'pour' || (effSt === 'solidify' && effP < 0.82));
      rainMesh.visible = rainingNow;
      porosityGroup.visible = c.defects.raining && showTube;
      if (rainingNow) {
        for (let i = 0; i < RAIN_N; i++) {
          if (effDt > 0) {
            rainVy[i] += 2.6 * effDt;
            rainY[i] -= rainVy[i] * effDt;
            rainZ[i] += rainVz[i] * effDt;
            if (rainY[i] < MOLD_Y - 0.43) {
              rainY[i] = MOLD_Y + 0.41;
              rainX[i] = (Math.random() - 0.5) * (MOLD_LEN - 0.55) * Math.max(0.3, tubeFillFrac);
              rainZ[i] = (Math.random() - 0.5) * 0.42;
              rainVy[i] = 0.35 + Math.random() * 0.55;
            }
          }
          const stretch = 0.9 + Math.min(1.6, rainVy[i] * 0.55);
          rainDummy.position.set(rainX[i], rainY[i], rainZ[i]);
          rainDummy.rotation.set(rainVz[i] * 0.4, 0, 0);
          rainDummy.scale.set(rainScale[i] * 0.85, rainScale[i] * stretch, rainScale[i] * 0.85);
          rainDummy.updateMatrix();
          rainMesh.setMatrixAt(i, rainDummy.matrix);
        }
        rainMesh.instanceMatrix.needsUpdate = true;
      }

      // Live Defect 2: Jagged Glowing Longitudinal Hot Tearing Fissures (GF_OD > 100 G)
      crackGroup.visible = c.defects.hotTearing && (effSt === 'solidify' || effSt === 'extract' || effSt === 'boring' || isSplit);
    };

    // ===== MAIN RENDER LOOP =====
    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const {
        inputs: inp,
        calc: c,
        stage: st,
        stageProgress: p,
        frozen,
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
        zoomAction,
      } = propsRef.current;

      const effDt = frozen ? 0 : rawDt;
      simTimeSec += effDt;

      // Handle explicit Zoom In / Zoom Out button triggers (works BOTH in free-orbit and during Auto Tour!)
      if (zoomAction && zoomAction.seq !== lastZoomSeq) {
        lastZoomSeq = zoomAction.seq;
        const mult = zoomAction.dir > 0 ? 0.84 : 1.18;
        userZoomFactor = Math.max(0.45, Math.min(2.2, userZoomFactor * mult));
        if (!camGoal.active) {
          tmpCamOffset.copy(camera.position).sub(controls.target);
          const nextDist = Math.max(controls.minDistance, Math.min(controls.maxDistance, tmpCamOffset.length() * mult));
          tmpCamOffset.setLength(nextDist);
          camera.position.copy(controls.target).add(tmpCamOffset);
        }
      }

      // Detect Split-Screen activation or comparison RPM change -> focus nicely on cutaway without halting motion!
      if (splitMode !== lastSplitMode || (splitMode && compInputs.rpm !== lastCompRpm)) {
        lastSplitMode = splitMode;
        lastCompRpm = compInputs.rpm;
        if (splitMode && compCalc.hasCriticalDefect) {
          camGoal.active = true;
          camGoal.pos.set(0.55, 1.62, 4.1);
          camGoal.target.set(0, 0.72, 0);
        }
      }

      // S6 Post-Boring Cinematic 3D Product Showcase Reveal camera tracking
      const isShowcaseActive = st === 'boring' && p >= 0.64 && !splitMode;
      if (isShowcaseActive && !inShowcaseNow) {
        inShowcaseNow = true;
        showcaseSpinY = 0;
        showcaseUserOverride = false;
      } else if (!isShowcaseActive && inShowcaseNow) {
        inShowcaseNow = false;
        showcaseUserOverride = false;
      }

      if (isShowcaseActive) {
        showcaseSpinY += effDt * 0.72;
        if (!isUserDragging && (!showcaseUserOverride || tourStep !== null)) {
          const orb = (p - 0.64) * 2.2;
          camGoal.active = true;
          camGoal.target.set(-5.2, 1.42, 1.65);
          camGoal.pos.set(
            -5.2 + Math.cos(orb + 0.65) * 4.35,
            1.95,
            1.65 + Math.sin(orb + 0.65) * 4.35
          );
        }
      }

      // Tour > Preset > Stage automatic camera glides (starts from S1!)
      if (tourStep !== lastTourStep) {
        lastTourStep = tourStep;
        if (tourStep !== null && tourStep < 6) {
          applyTourCamera(tourStep);
        }
      } else if (preset !== lastPreset && tourStep === null) {
        lastPreset = preset;
        applyPreset(preset);
      } else if (st !== lastStage && tourStep === null && !splitMode) {
        lastStage = st;
        applyStageCamera(st);
      } else {
        lastStage = st;
      }

      // Smooth camera glide honoring independent userZoomFactor
      if (camGoal.active) {
        tmpCamOffset.copy(camGoal.pos).sub(camGoal.target).multiplyScalar(userZoomFactor);
        tmpScaledGoal.copy(camGoal.target).add(tmpCamOffset);
        camera.position.lerp(tmpScaledGoal, 0.068);
        controls.target.lerp(camGoal.target, 0.068);
        if (tourStep === null && !isShowcaseActive && camera.position.distanceTo(tmpScaledGoal) < 0.03) {
          camGoal.active = false;
        }
      }

      const showCutaway = splitMode ? true : cut;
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

      // Continuous live motion in BOTH normal mode and Split-Screen (no halting!)
      spinAngleMain += (inp.rpm / 1116) * 14.0 * spinFrac * effDt;
      spinAngleRef += (refInputs.rpm / 1116) * 14.0 * spinFrac * effDt;
      spinAngleComp += (compInputs.rpm / 1116) * 14.0 * spinFrac * effDt;

      controls.update();

      const w = renderer.domElement.clientWidth || width;
      const h = renderer.domElement.clientHeight || height;

      if (!splitMode) {
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, w, h);
        applyMachineState(inp, c, st, p, flir, showCutaway, spinAngleMain, simTimeSec, effDt, false);
        renderer.render(scene, camera);
      } else {
        // Dual-scissor synchronized split-screen render (continuous normal run -> clear final defective casting!)
        const splitPx = Math.max(1, Math.min(w - 1, Math.round((splitPercent / 100) * w)));
        renderer.setScissorTest(true);
        renderer.setViewport(0, 0, w, h);

        // LEFT HALF: Golden Reference (75 G / 1116 RPM)
        renderer.setScissor(0, 0, splitPx, h);
        applyMachineState(refInputs, refCalc, st, p, flir, true, spinAngleRef, simTimeSec, effDt, true);
        renderer.render(scene, camera);

        // RIGHT HALF: Comparison Run (40 G Low or 130 G High — runs continuously to final defective tube!)
        renderer.setScissor(splitPx, 0, w - splitPx, h);
        applyMachineState(compInputs, compCalc, st, p, flir, true, spinAngleComp, simTimeSec, effDt, true);
        renderer.render(scene, camera);

        renderer.setScissorTest(false);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', handleUserControlStart);
      controls.removeEventListener('end', handleUserControlEnd);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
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
