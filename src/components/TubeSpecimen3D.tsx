import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ComputedProcess, ProcessInputs } from '../engine/types';

interface TubeSpecimenProps {
  inputs: ProcessInputs;
  calc: ComputedProcess;
  machinedView: boolean;
  sectionCut: boolean;
  onInspectPart: (key: string) => void;
}

export const TubeSpecimen3D: React.FC<TubeSpecimenProps> = ({
  inputs,
  calc,
  machinedView,
  sectionCut,
  onInspectPart,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ inputs, calc, machinedView, sectionCut, onInspectPart });
  stateRef.current = { inputs, calc, machinedView, sectionCut, onInspectPart };

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0b0e);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(3.4, 2.2, 4.1);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.8;
    controls.maxDistance = 11;

    scene.add(new THREE.HemisphereLight(0xd9ecff, 0x1b2230, 0.95));
    const dir1 = new THREE.DirectionalLight(0xfff4e6, 2.3);
    dir1.position.set(5, 7, 6);
    scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0x4fc3f7, 1.0);
    dir2.position.set(-5, -3, -4);
    scene.add(dir2);

    const specimenGroup = new THREE.Group();
    scene.add(specimenGroup);

    const makeHollowZone = (rOut: number, rIn: number, len: number, phiLen: number, mat: THREE.Material, key: string) => {
      const pts = [
        new THREE.Vector2(rIn, -len / 2),
        new THREE.Vector2(rOut, -len / 2),
        new THREE.Vector2(rOut, len / 2),
        new THREE.Vector2(rIn, len / 2),
        new THREE.Vector2(rIn, -len / 2),
      ];
      const geo = new THREE.LatheGeometry(pts, 56, 0, phiLen);
      geo.rotateZ(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.inspectKey = key;
      return mesh;
    };

    const rebuildGeometry = () => {
      while (specimenGroup.children.length > 0) {
        const ch = specimenGroup.children[0] as THREE.Mesh;
        ch.geometry?.dispose();
        if (Array.isArray(ch.material)) ch.material.forEach((m) => m.dispose());
        else (ch.material as THREE.Material)?.dispose();
        specimenGroup.remove(ch);
      }

      const { inputs: inp, calc: c, machinedView: mach, sectionCut: sec } = stateRef.current;
      // Normalize OD to ~0.92 scene units for clean framing regardless of mm size
      const scale = 0.92 / (c.doCastMm / 2);
      const lenUnits = Math.min(4.2, Math.max(1.8, (inp.lengthMm / c.doCastMm) * 0.42));
      const phiLen = sec ? Math.PI * 1.48 : Math.PI * 2;

      const rOdCast = (c.doCastMm / 2) * scale;
      const rOdFin = (inp.doFinMm / 2) * scale;
      const rIdFin = (c.diFinMm / 2) * scale;
      const rIdCast = (c.diCastMm / 2) * scale;
      const rMid = rIdFin + (rOdFin - rIdFin) * 0.65;

      const baseColor = new THREE.Color(c.alloy.colorHex);

      // Zone 1: Outer OD Skin Allowance (only in As-Cast)
      if (!mach && inp.allowOdMm > 0.05) {
        const matSkin = new THREE.MeshStandardMaterial({
          color: baseColor.clone().multiplyScalar(0.78),
          roughness: 0.62,
          metalness: 0.65,
          side: THREE.DoubleSide,
        });
        specimenGroup.add(makeHollowZone(rOdCast, rOdFin, lenUnits, phiLen, matSkin, 'do_fin'));
      }

      // Zone 2: Outer Fine Equiaxed Chill Zone (OD -> rMid)
      const matChill = new THREE.MeshStandardMaterial({
        color: baseColor.clone().multiplyScalar(1.12),
        roughness: 0.22,
        metalness: 0.9,
        side: THREE.DoubleSide,
      });
      specimenGroup.add(makeHollowZone(rOdFin, rMid, lenUnits, phiLen, matChill, 'alloy'));

      // Zone 3: Mid-Wall Dense Radial Columnar Zone (rMid -> rIdFin)
      const matCol = new THREE.MeshStandardMaterial({
        color: baseColor.clone().multiplyScalar(0.92),
        roughness: 0.32,
        metalness: 0.85,
        side: THREE.DoubleSide,
      });
      specimenGroup.add(makeHollowZone(rMid, rIdFin, lenUnits, phiLen, matCol, 't_fin'));

      // Zone 4: Inner Bore Dross & Segregation Layer (only in As-Cast!)
      if (!mach && inp.allowIdMm > 0.05) {
        const matDross = new THREE.MeshStandardMaterial({
          color: 0x5c4738,
          roughness: 0.94,
          metalness: 0.18,
          side: THREE.DoubleSide,
        });
        specimenGroup.add(makeHollowZone(rIdFin, rIdCast, lenUnits, phiLen, matDross, 'allow_id'));
      }

      // Add subtle cut-plane cap outline when sectioned so wall thickness pops visually
      if (sec) {
        const rOutVis = mach ? rOdFin : rOdCast;
        const rInVis = mach ? rIdFin : rIdCast;
        const capMat = new THREE.MeshStandardMaterial({
          color: 0xf4a261,
          roughness: 0.4,
          metalness: 0.6,
          side: THREE.DoubleSide,
        });
        const rect1 = new THREE.Mesh(new THREE.PlaneGeometry(lenUnits, rOutVis - rInVis), capMat);
        rect1.position.set(0, 0, (rOutVis + rInVis) / 2);
        rect1.rotation.x = Math.PI / 2;
        rect1.userData.inspectKey = 't_fin';
        specimenGroup.add(rect1);

        const rect2 = new THREE.Mesh(new THREE.PlaneGeometry(lenUnits, rOutVis - rInVis), capMat);
        const ang = phiLen;
        const rAvg = (rOutVis + rInVis) / 2;
        rect2.position.set(0, Math.sin(ang) * rAvg, Math.cos(ang) * rAvg);
        rect2.rotation.x = Math.PI / 2 - ang;
        rect2.userData.inspectKey = 't_fin';
        specimenGroup.add(rect2);
      }
    };

    rebuildGeometry();

    // Pointer click raycasting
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
      const hits = raycaster.intersectObjects(specimenGroup.children, true);
      if (hits[0]?.object.userData?.inspectKey) {
        stateRef.current.onInspectPart(hits[0].object.userData.inspectKey);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let lastSig = '';
    let rafId = 0;
    const animate = (t: number) => {
      rafId = requestAnimationFrame(animate);
      const { inputs: i, calc: c, machinedView: m, sectionCut: s } = stateRef.current;
      const sig = `${i.alloyId}|${i.doFinMm}|${i.tFinMm}|${i.lengthMm}|${i.allowOdMm}|${i.allowIdMm}|${m}|${s}|${c.alloy.colorHex}`;
      if (sig !== lastSig) {
        lastSig = sig;
        rebuildGeometry();
      }
      specimenGroup.rotation.y = Math.sin(t * 0.00045) * 0.28;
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
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={hostRef} className="viewport-canvas" aria-label="3D Copper Tube CAD Specimen" />;
};
