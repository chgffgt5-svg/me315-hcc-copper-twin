import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ComputedProcess, ProcessInputs } from '../engine/types';
import { setupStudioEnvironment } from './studioLighting';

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
    scene.background = new THREE.Color(0x111318);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(3.4, 2.2, 4.1);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    const studio = setupStudioEnvironment(renderer, scene);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.4;
    controls.maxDistance = 12;

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 48),
      new THREE.MeshStandardMaterial({
        color: 0x1b1e26,
        roughness: 0.78,
        metalness: 0.2,
        envMapIntensity: 0.55,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.08;
    scene.add(floor);

    const specimenGroup = new THREE.Group();
    scene.add(specimenGroup);

    const makeHollowZone = (
      rOut: number,
      rIn: number,
      len: number,
      phiLen: number,
      mat: THREE.Material,
      key: string
    ) => {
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
      const scale = 0.92 / (c.doCastMm / 2);
      const lenUnits = Math.min(4.2, Math.max(1.8, (inp.lengthMm / c.doCastMm) * 0.42));
      const phiLen = sec ? Math.PI * 1.48 : Math.PI * 2;

      const rOdCast = (c.doCastMm / 2) * scale;
      const rOdFin = (inp.doFinMm / 2) * scale;
      const rIdFin = (c.diFinMm / 2) * scale;
      const rIdCast = (c.diCastMm / 2) * scale;
      const rMid = rIdFin + (rOdFin - rIdFin) * 0.65;

      // Rich authentic UNS C12200 copper (never washed white)
      const baseHex = c.alloy.id === 'C12200' ? '#c86428' : c.alloy.colorHex;
      const baseColor = new THREE.Color(baseHex);

      if (!mach && inp.allowOdMm > 0.05) {
        const matSkin = new THREE.MeshStandardMaterial({
          color: baseColor.clone().multiplyScalar(0.76),
          roughness: 0.56,
          metalness: 0.72,
          bumpMap: studio.brushedTexture,
          bumpScale: 0.012,
          envMapIntensity: 0.65,
          side: THREE.DoubleSide,
        });
        specimenGroup.add(makeHollowZone(rOdCast, rOdFin, lenUnits, phiLen, matSkin, 'do_fin'));
      }

      const matChill = new THREE.MeshStandardMaterial({
        color: baseColor.clone().lerp(new THREE.Color('#de7c3e'), 0.35),
        roughness: 0.3,
        metalness: 0.88,
        roughnessMap: studio.brushedTexture,
        bumpMap: studio.brushedTexture,
        bumpScale: 0.008,
        envMapIntensity: 0.72,
        side: THREE.DoubleSide,
      });
      specimenGroup.add(makeHollowZone(rOdFin, rMid, lenUnits, phiLen, matChill, 'alloy'));

      const matCol = new THREE.MeshStandardMaterial({
        color: baseColor.clone(),
        roughness: 0.38,
        metalness: 0.84,
        roughnessMap: studio.brushedTexture,
        envMapIntensity: 0.68,
        side: THREE.DoubleSide,
      });
      specimenGroup.add(makeHollowZone(rMid, rIdFin, lenUnits, phiLen, matCol, 't_fin'));

      if (!mach && inp.allowIdMm > 0.05) {
        const matDross = new THREE.MeshStandardMaterial({
          color: 0x5c4a3d,
          roughness: 0.88,
          metalness: 0.22,
          bumpMap: studio.brushedTexture,
          bumpScale: 0.02,
          envMapIntensity: 0.45,
          side: THREE.DoubleSide,
        });
        specimenGroup.add(makeHollowZone(rIdFin, rIdCast, lenUnits, phiLen, matDross, 'allow_id'));
      }

      if (sec) {
        const rOutVis = mach ? rOdFin : rOdCast;
        const rInVis = mach ? rIdFin : rIdCast;
        const capMat = new THREE.MeshStandardMaterial({
          color: 0xde7d42,
          roughness: 0.34,
          metalness: 0.82,
          envMapIntensity: 0.68,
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
      studio.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={hostRef} className="viewport-canvas" aria-label="3D Copper Tube CAD Specimen" />;
};
