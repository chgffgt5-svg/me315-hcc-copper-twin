import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ComputedProcess, HydrostaticTestResult } from '../engine/types';
import { setupStudioEnvironment } from './studioLighting';
import { ZoomAction } from './FactoryScene3D';

export type HydroTestPhase = 'idle' | 'clamping' | 'filling' | 'pressurizing' | 'holding' | 'leaking';

interface HydrostaticScene3DProps {
  calc: ComputedProcess;
  hydroResult: HydrostaticTestResult;
  frozen: boolean;
  testRunning: boolean;
  testPhase: HydroTestPhase;
  fillFraction: number; // 0..1
  leakIntensity: number; // 0..1
  zoomAction?: ZoomAction | null;
  onInspectPart: (key: string) => void;
  onUserInteract?: () => void;
}

/** Deterministic offline high-resolution 0-50 Bar analog pressure gauge dial texture */
function createPressureGaugeTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d');
  if (ctx) {
    const cx = 256;
    const cy = 256;

    // Brushed ivory dial face
    ctx.fillStyle = '#f3f5f8';
    ctx.beginPath();
    ctx.arc(cx, cy, 248, 0, Math.PI * 2);
    ctx.fill();

    // Outer metallic inner bezel ring
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 236, 0, Math.PI * 2);
    ctx.stroke();

    // Sweep angle: 0 Bar at 135° (lower-left) -> 50 Bar at 405° (lower-right), clockwise
    const barToRad = (bar: number) => ((135 + (bar / 50) * 270) * Math.PI) / 180;

    // Green nominal proof zone (20-32 Bar) & red danger overpressure zone (35-50 Bar)
    ctx.lineWidth = 18;
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.32)';
    ctx.beginPath();
    ctx.arc(cx, cy, 198, barToRad(20), barToRad(32));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(220, 38, 38, 0.34)';
    ctx.beginPath();
    ctx.arc(cx, cy, 198, barToRad(35), barToRad(50));
    ctx.stroke();

    // Major & minor ticks
    for (let b = 0; b <= 50; b += 2.5) {
      const ang = barToRad(b);
      const isMajor = b % 10 === 0;
      const isProof = b === 25;
      const rOut = 214;
      const rIn = isMajor ? 176 : isProof ? 170 : 194;
      ctx.strokeStyle = isProof ? '#dc2626' : '#0f172a';
      ctx.lineWidth = isProof ? 7 : isMajor ? 6 : 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
      ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
      ctx.stroke();

      if (isMajor || isProof) {
        const rTxt = 142;
        ctx.fillStyle = isProof ? '#dc2626' : '#0f172a';
        ctx.font = isProof ? 'bold 30px monospace' : 'bold 34px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(b), cx + Math.cos(ang) * rTxt, cy + Math.sin(ang) * rTxt);
      }
    }

    // Center captions
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BAR', cx, cy + 72);

    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('ASTM B88 · 25 PROOF', cx, cy + 108);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('HYDROSTATIC', cx, cy - 52);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const HydrostaticScene3D: React.FC<HydrostaticScene3DProps> = ({
  calc,
  hydroResult,
  frozen,
  testRunning,
  testPhase,
  fillFraction,
  leakIntensity,
  zoomAction,
  onInspectPart,
  onUserInteract,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({
    calc,
    hydroResult,
    frozen,
    testRunning,
    testPhase,
    fillFraction,
    leakIntensity,
    zoomAction,
    onInspectPart,
    onUserInteract,
  });
  propsRef.current = {
    calc,
    hydroResult,
    frozen,
    testRunning,
    testPhase,
    fillFraction,
    leakIntensity,
    zoomAction,
    onInspectPart,
    onUserInteract,
  };

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111318);
    scene.fog = new THREE.Fog(0x111318, 16, 38);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0.35, 2.25, 6.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    // Calibrated dark-foundry studio lighting (zero white-out) + brushed PBR map
    const studio = setupStudioEnvironment(renderer, scene);
    const brushed = studio.brushedTexture;
    const gaugeDialTex = createPressureGaugeTexture();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.82, 0);
    controls.minDistance = 2.0;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI * 0.495;

    const tagInspect = (obj: THREE.Object3D, key: string) => {
      obj.traverse((ch) => {
        ch.userData.inspectKey = key;
      });
    };

    // Dark workshop floor + subtle floor grid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 24),
      new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.86, metalness: 0.12, envMapIntensity: 0.42 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.65;
    scene.add(floor);

    const grid = new THREE.GridHelper(22, 22, 0x2b3240, 0x1e232d);
    grid.position.y = -0.642;
    scene.add(grid);

    // Calibrated foundry PBR materials
    const benchMat = new THREE.MeshStandardMaterial({
      color: 0x3b4352,
      roughness: 0.54,
      metalness: 0.6,
      envMapIntensity: 0.58,
      bumpMap: brushed,
      bumpScale: 0.012,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x8492a4,
      roughness: 0.28,
      metalness: 0.86,
      envMapIntensity: 0.72,
      roughnessMap: brushed,
      bumpMap: brushed,
      bumpScale: 0.008,
    });
    const clampRedMat = new THREE.MeshStandardMaterial({
      color: 0xb23b0d,
      roughness: 0.4,
      metalness: 0.48,
      envMapIntensity: 0.58,
    });
    const sealMat = new THREE.MeshStandardMaterial({ color: 0x1f2024, roughness: 0.88, metalness: 0.08 });
    const waterPipeMat = new THREE.MeshStandardMaterial({
      color: 0x1d8ac4,
      roughness: 0.32,
      metalness: 0.62,
      envMapIntensity: 0.65,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc9912e,
      roughness: 0.3,
      metalness: 0.85,
      envMapIntensity: 0.72,
      roughnessMap: brushed,
    });

    // Focused overhead test-bay inspection lamp
    const bayLight = new THREE.PointLight(0xeef6ff, 1.35, 11, 1.6);
    bayLight.position.set(-0.4, 2.8, 1.9);
    scene.add(bayLight);

    // ===== 1. HYDROSTATIC TEST BENCH, CATCH TRAY & WET PUDDLE SHEEN =====
    const benchGroup = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.42, 2.1), benchMat);
    base.position.set(0, -0.44, 0);
    const waterTray = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 0.14, 1.45),
      new THREE.MeshStandardMaterial({ color: 0x242b36, roughness: 0.48, metalness: 0.58, envMapIntensity: 0.55 })
    );
    waterTray.position.set(0, -0.18, 0);

    // Dynamic glossy wet puddle sheen in catch tray when leaking
    const puddleMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.08,
      metalness: 0.25,
      envMapIntensity: 0.9,
      transparent: true,
      opacity: 0.0,
    });
    const puddleMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.25), puddleMat);
    puddleMesh.rotation.x = -Math.PI / 2;
    puddleMesh.position.set(0, -0.105, 0);
    benchGroup.add(puddleMesh);

    for (const cx of [-1.25, 1.25]) {
      const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.88), steelMat);
      cradle.position.set(cx, 0.08, 0);
      benchGroup.add(cradle);
    }
    benchGroup.add(base, waterTray);
    scene.add(benchGroup);
    tagInspect(benchGroup, 'hydro_test');

    // ===== 2. HYDRAULIC CLAMPING END-CAPS (ANIMATED SLIDING RAMS) + HIGH-RES 0-50 BAR GAUGE =====
    const Y_AXIS = 0.82;
    const TUBE_LEN = 4.0;
    const clampGroup = new THREE.Group();
    const slidingRams: { group: THREE.Group; side: number }[] = [];

    for (const side of [-1, 1]) {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.55, 1.35), benchMat);
      housing.position.set(side * 2.98, 0.46, 0);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.88, 24), clampRedMat);
      cyl.rotation.z = Math.PI / 2;
      cyl.position.set(side * 2.55, Y_AXIS, 0);
      clampGroup.add(housing, cyl);

      // Animated sliding piston rod + flange end-cap + Viton gasket
      const ramGroup = new THREE.Group();
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.65, 20), steelMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(side * 2.25, Y_AXIS, 0);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.18, 36), steelMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(side * (TUBE_LEN / 2 + 0.09), Y_AXIS, 0);
      const gasket = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 36), sealMat);
      gasket.rotation.z = Math.PI / 2;
      gasket.position.set(side * (TUBE_LEN / 2 + 0.01), Y_AXIS, 0);
      ramGroup.add(rod, cap, gasket);
      clampGroup.add(ramGroup);
      slidingRams.push({ group: ramGroup, side });
    }

    // Left pressurized water manifold + enlarged High-Resolution 0-50 Bar Analog Pressure Gauge
    const feedPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.05, 16), waterPipeMat);
    feedPipe.position.set(-2.12, Y_AXIS + 0.65, 0);

    const gaugeGroup = new THREE.Group();
    gaugeGroup.position.set(-2.12, Y_AXIS + 1.32, 0.06);
    const gaugeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.15, 36), brassMat);
    gaugeBody.rotation.x = Math.PI / 2;
    const gaugeFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 36),
      new THREE.MeshBasicMaterial({ map: gaugeDialTex })
    );
    gaugeFace.position.z = 0.078;

    const gaugeNeedlePivot = new THREE.Group();
    gaugeNeedlePivot.position.z = 0.09;
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.24, 0.012), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    needle.position.y = 0.095;
    const needleHub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.024, 16), steelMat);
    needleHub.rotation.x = Math.PI / 2;
    gaugeNeedlePivot.add(needle, needleHub);

    gaugeGroup.add(gaugeBody, gaugeFace, gaugeNeedlePivot);
    clampGroup.add(feedPipe, gaugeGroup);
    scene.add(clampGroup);
    tagInspect(clampGroup, 'part_hydro_caps');

    // ===== 3. FINISHED MACHINED UNS C12200 COPPER TUBE + INTERNAL PRESSURIZED WATER COLUMN =====
    const tubeAssembly = new THREE.Group();
    tubeAssembly.position.set(0, Y_AXIS, 0);
    scene.add(tubeAssembly);

    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xc86428,
      emissive: 0x000000,
      roughness: 0.25,
      metalness: 0.86,
      envMapIntensity: 0.72,
      roughnessMap: brushed,
      bumpMap: brushed,
      bumpScale: 0.008,
      side: THREE.DoubleSide,
    });
    // Main copper body with a clean front inspection slot so internal water fill is visibly clear
    const copperShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, TUBE_LEN, 48, 1, false, Math.PI * 0.22, Math.PI * 1.56),
      copperMat
    );
    copperShell.rotation.z = Math.PI / 2;
    tubeAssembly.add(copperShell);

    // Translucent front inspection strip (shows pressurized blue water filling the bore!)
    const windowStripMat = new THREE.MeshStandardMaterial({
      color: 0xd88248,
      roughness: 0.16,
      metalness: 0.45,
      envMapIntensity: 0.65,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const windowStrip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.501, 0.501, TUBE_LEN, 28, 1, true, -Math.PI * 0.22, Math.PI * 0.44),
      windowStripMat
    );
    windowStrip.rotation.z = Math.PI / 2;
    tubeAssembly.add(windowStrip);

    // Internal pressurized 3D water column (fills from left inlet toward right cap!)
    const waterColMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.28,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78,
    });
    const waterColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, TUBE_LEN - 0.08, 32), waterColMat);
    waterColumn.rotation.z = Math.PI / 2;
    tubeAssembly.add(waterColumn);
    tagInspect(tubeAssembly, 'hydro_test');

    // Subtle hoop-stress indicator rings
    const hoopBandMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.0,
    });
    for (const hx of [-1.2, -0.4, 0.4, 1.2]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.515, 0.014, 10, 44), hoopBandMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(hx, Y_AXIS, 0);
      scene.add(ring);
    }

    // Porosity pinhole spots + glistening seepage beads (visible when cast at low G < 60)
    const poreGroup = new THREE.Group();
    const leakOrigins: { pos: THREE.Vector3; dir: THREE.Vector3 }[] = [
      { pos: new THREE.Vector3(-1.35, Y_AXIS + 0.36, 0.35), dir: new THREE.Vector3(-0.08, 0.72, 0.68).normalize() },
      { pos: new THREE.Vector3(-0.62, Y_AXIS + 0.48, 0.14), dir: new THREE.Vector3(0.05, 0.95, 0.28).normalize() },
      { pos: new THREE.Vector3(0.18, Y_AXIS + 0.24, 0.44), dir: new THREE.Vector3(0.06, 0.48, 0.87).normalize() },
      { pos: new THREE.Vector3(0.88, Y_AXIS + 0.45, -0.22), dir: new THREE.Vector3(0.08, 0.88, -0.45).normalize() },
      { pos: new THREE.Vector3(1.42, Y_AXIS + 0.30, 0.40), dir: new THREE.Vector3(0.10, 0.60, 0.79).normalize() },
      { pos: new THREE.Vector3(-0.15, Y_AXIS - 0.18, 0.47), dir: new THREE.Vector3(-0.04, -0.22, 0.97).normalize() },
    ];
    const poreMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.95 });
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.85,
    });
    const seepageBeads: THREE.Mesh[] = [];
    leakOrigins.forEach((lk) => {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), poreMat);
      dot.position.copy(lk.pos);
      poreGroup.add(dot);

      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), beadMat);
      bead.position.copy(lk.pos).addScaledVector(lk.dir, 0.035);
      bead.visible = false;
      scene.add(bead);
      seepageBeads.push(bead);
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

    // ===== 4. PROGRESSIVE REALISTIC 3D WATER SPRAY ARCS (InstancedMesh Droplets + Fine Mist Cloud) =====
    const DROP_COUNT = 220;
    const dropGeo = new THREE.CapsuleGeometry(0.015, 0.075, 4, 8);
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
    });
    const dropInstanced = new THREE.InstancedMesh(dropGeo, dropMat, DROP_COUNT);
    dropInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    dropInstanced.visible = false;
    scene.add(dropInstanced);

    const dropPhase = new Float32Array(DROP_COUNT);
    const dropOriginIdx = new Uint8Array(DROP_COUNT);
    const dropSpread = new Float32Array(DROP_COUNT * 3);
    for (let i = 0; i < DROP_COUNT; i++) {
      dropPhase[i] = Math.random();
      dropOriginIdx[i] = i % leakOrigins.length;
      dropSpread[i * 3] = (Math.random() - 0.5) * 0.2;
      dropSpread[i * 3 + 1] = (Math.random() - 0.5) * 0.2;
      dropSpread[i * 3 + 2] = (Math.random() - 0.5) * 0.2;
    }
    const dropDummy = new THREE.Object3D();
    const velVec = new THREE.Vector3();
    const upVec = new THREE.Vector3(0, 1, 0);

    // Fine rising mist cloud around leak spray
    const MIST_COUNT = 160;
    const mistPos = new Float32Array(MIST_COUNT * 3);
    const mistPhase = new Float32Array(MIST_COUNT);
    for (let i = 0; i < MIST_COUNT; i++) {
      mistPhase[i] = Math.random();
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
    const mistMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.11,
      transparent: true,
      opacity: 0.45,
    });
    const mistPoints = new THREE.Points(mistGeo, mistMat);
    mistPoints.visible = false;
    scene.add(mistPoints);

    // ===== CAMERA AUTO-FOCUS ON PRESSURE GAUGE & LEAK ZONE + INDEPENDENT FREE ZOOM ALWAYS =====
    const camGoal = {
      pos: new THREE.Vector3(0.35, 2.25, 6.0),
      target: new THREE.Vector3(0, 0.82, 0),
      active: false,
    };
    const tmpOffset = new THREE.Vector3();
    const tmpScaled = new THREE.Vector3();
    let userZoomFactor = 1.0;
    let lastPhase: HydroTestPhase = propsRef.current.testPhase;
    let lastZoomSeq: number = propsRef.current.zoomAction?.seq ?? 0;
    let clampOpenFrac = 0.0; // 0 = sealed tight, 1 = retracted open

    const onWheel = (e: WheelEvent) => {
      if (camGoal.active) {
        userZoomFactor = Math.max(0.45, Math.min(2.2, userZoomFactor * (e.deltaY > 0 ? 1.08 : 0.92)));
      }
    };
    const onControlStart = () => {
      camGoal.active = false;
    };
    controls.addEventListener('start', onControlStart);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

    // Pointer raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downXY = { x: 0, y: 0 };
    const onDown = (e: PointerEvent) => {
      downXY = { x: e.clientX, y: e.clientY };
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
    let simSec = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const rawDt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const {
        calc: c,
        hydroResult: hr,
        frozen: isFrozen,
        testRunning: isRunning,
        testPhase: phase,
        fillFraction: fillFrac,
        leakIntensity: leakInt,
        zoomAction: zAct,
      } = propsRef.current;

      const effDt = isFrozen ? 0 : rawDt;
      simSec += effDt;

      // Explicit Zoom In / Out buttons
      if (zAct && zAct.seq !== lastZoomSeq) {
        lastZoomSeq = zAct.seq;
        const mult = zAct.dir > 0 ? 0.84 : 1.18;
        userZoomFactor = Math.max(0.45, Math.min(2.2, userZoomFactor * mult));
        if (!camGoal.active) {
          tmpOffset.copy(camera.position).sub(controls.target);
          const nextDist = Math.max(controls.minDistance, Math.min(controls.maxDistance, tmpOffset.length() * mult));
          tmpOffset.setLength(nextDist);
          camera.position.copy(controls.target).add(tmpOffset);
        }
      }

      // Camera auto-focus choreography during Run Test sequence
      if (phase !== lastPhase) {
        lastPhase = phase;
        if (isRunning && phase === 'clamping') {
          clampOpenFrac = 0.36;
          camGoal.active = true;
          camGoal.pos.set(0.35, 2.25, 6.0);
          camGoal.target.set(0, 0.82, 0);
        } else if (isRunning && phase === 'pressurizing') {
          // Zoom smoothly closer to Pressure Gauge + tube wall!
          camGoal.active = true;
          camGoal.pos.set(-0.75, 1.72, 4.15);
          camGoal.target.set(-0.65, 1.15, 0);
        } else if (isRunning && phase === 'leaking') {
          // Frame both Pressure Gauge drop AND pressurized water leak jets!
          camGoal.active = true;
          camGoal.pos.set(-0.2, 1.78, 4.65);
          camGoal.target.set(-0.25, 0.95, 0);
        }
      }

      if (camGoal.active) {
        tmpOffset.copy(camGoal.pos).sub(camGoal.target).multiplyScalar(userZoomFactor);
        tmpScaled.copy(camGoal.target).add(tmpOffset);
        camera.position.lerp(tmpScaled, 0.065);
        controls.target.lerp(camGoal.target, 0.065);
        if (camera.position.distanceTo(tmpScaled) < 0.03) camGoal.active = false;
      }

      // Update calibrated UNS C12200 copper color
      copperMat.color.set(c.alloy.id === 'C12200' ? '#c86428' : c.alloy.colorHex);

      // Animate hydraulic clamping rams (retract at start of clamping, then smoothly seal tight!)
      if (phase === 'clamping') {
        clampOpenFrac = Math.max(0, clampOpenFrac - effDt * 0.34);
      } else {
        clampOpenFrac += (0 - clampOpenFrac) * 0.16;
      }
      slidingRams.forEach(({ group, side }) => {
        group.position.x = side * clampOpenFrac;
      });

      // Internal 3D pressurized water column filling left -> right (empty during clamping)
      const effFill = phase === 'clamping' ? 0 : Math.max(0, Math.min(1, fillFrac));
      waterColumn.visible = effFill > 0.02;
      if (waterColumn.visible) {
        waterColumn.scale.set(1, effFill, 1);
        const fullW = TUBE_LEN - 0.08;
        waterColumn.position.x = -fullW / 2 + (fullW * effFill) / 2;
        const pressNorm = Math.max(0, Math.min(1, hr.effectiveBar / 50));
        waterColMat.emissiveIntensity = 0.22 + pressNorm * 0.35 + Math.sin(simSec * 6.0) * 0.04 * pressNorm;
      }

      // High-res 0 -> 50 Bar gauge needle (+135° at 0 Bar clockwise to -135° at 50 Bar)
      // Note: in Three.js Z-rotation, +angle is CCW, so 0 Bar = +2.356 rad (lower-left), 50 Bar = -2.356 rad (lower-right)
      const normP = Math.max(0, Math.min(1, hr.effectiveBar / 50));
      const shudder = hr.leaking && !isFrozen ? Math.sin(simSec * 36) * 0.045 * leakInt : 0;
      const targetAngle = (1 - normP * 2) * (Math.PI * 0.75) + shudder;
      gaugeNeedlePivot.rotation.z += (targetAngle - gaugeNeedlePivot.rotation.z) * 0.16;

      // Subtle elastic hoop-stress expansion & visual ring cue
      const strainScale = 1 + normP * 0.016;
      tubeAssembly.scale.set(1, strainScale, strainScale);
      hoopBandMat.opacity = hr.leaking ? 0.6 : normP * 0.42;
      hoopBandMat.color.setHex(hr.leaking ? 0xf43f5e : normP > 0.45 ? 0x34d399 : 0x38bdf8);

      // Defect surface markers
      poreGroup.visible = c.gfId < 60 || c.defects.coldShut;
      crackSeam.visible = c.gfOd > 100;

      // Progressive Realistic Leak Sequence:
      // Stage 1 (leakInt 0..0.32): Glistening seepage beads swell at porosity holes
      // Stage 2 (leakInt 0.28..1.0): High-velocity 3D water spray arcs + rising mist cloud + wet puddle sheen
      const effectiveLeak = hr.leaking ? Math.max(0.05, leakInt) : 0;

      seepageBeads.forEach((bead, idx) => {
        if (effectiveLeak > 0) {
          bead.visible = true;
          const beadScale = Math.min(1.25, effectiveLeak * 3.2) * (0.85 + Math.sin(simSec * 8 + idx) * 0.15);
          bead.scale.setScalar(beadScale);
        } else {
          bead.visible = false;
        }
      });

      const sprayActive = effectiveLeak > 0.22;
      dropInstanced.visible = sprayActive;
      mistPoints.visible = sprayActive;

      // Wet puddle sheen grows smoothly in catch tray below
      puddleMat.opacity += ((sprayActive ? Math.min(0.68, effectiveLeak * 0.72) : 0) - puddleMat.opacity) * 0.06;

      if (sprayActive) {
        const sprayStrength = Math.max(0.15, (effectiveLeak - 0.22) / 0.78);
        const pressureBoost = (1.1 + Math.min(2.2, hr.appliedBar / 18)) * (0.45 + 0.55 * sprayStrength);

        for (let i = 0; i < DROP_COUNT; i++) {
          if (effDt > 0) {
            dropPhase[i] = (dropPhase[i] + effDt * (1.05 + pressureBoost * 0.55)) % 1;
          }
          const t = dropPhase[i];
          const src = leakOrigins[dropOriginIdx[i]];
          const vx = (src.dir.x + dropSpread[i * 3]) * pressureBoost;
          const vy = (src.dir.y + dropSpread[i * 3 + 1]) * pressureBoost;
          const vz = (src.dir.z + dropSpread[i * 3 + 2]) * pressureBoost;

          const px = src.pos.x + vx * t;
          const py = Math.max(-0.1, src.pos.y + vy * t - 2.85 * t * t);
          const pz = src.pos.z + vz * t;

          // Orient elongated droplet along instantaneous velocity tangent
          velVec.set(vx, vy - 5.7 * t, vz).normalize();
          dropDummy.position.set(px, py, pz);
          dropDummy.quaternion.setFromUnitVectors(upVec, velVec);
          const s = (0.55 + 0.65 * sprayStrength) * (1 - t * 0.35);
          dropDummy.scale.set(s, s * (1.0 + pressureBoost * 0.35), s);
          dropDummy.updateMatrix();
          dropInstanced.setMatrixAt(i, dropDummy.matrix);
        }
        dropInstanced.instanceMatrix.needsUpdate = true;

        // Fine mist cloud billowing around spray arcs
        const mPos = mistGeo.attributes.position as THREE.BufferAttribute;
        mistMat.opacity = 0.2 + sprayStrength * 0.38;
        for (let i = 0; i < MIST_COUNT; i++) {
          if (effDt > 0) {
            mistPhase[i] = (mistPhase[i] + effDt * 0.75) % 1;
          }
          const t = mistPhase[i];
          const src = leakOrigins[i % leakOrigins.length];
          const spread = 0.35 + t * 0.85;
          mPos.setXYZ(
            i,
            src.pos.x + (src.dir.x * 0.9 + Math.sin(i * 3.7) * 0.45) * spread * sprayStrength,
            Math.max(-0.08, src.pos.y + src.dir.y * 0.8 * spread + t * 0.22 - t * t * 0.65),
            src.pos.z + (src.dir.z * 0.9 + Math.cos(i * 2.9) * 0.45) * spread * sprayStrength
          );
        }
        mPos.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      gaugeDialTex.dispose();
      studio.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={hostRef} className="viewport-canvas" aria-label="3D Hydrostatic Pressure Test Station" />;
};
