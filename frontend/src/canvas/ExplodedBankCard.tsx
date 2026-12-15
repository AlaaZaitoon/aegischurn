import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useChurnStore } from '../stores/useChurnStore';
import { FrontShellLayer } from './layers/FrontShellLayer';
import { EmvChipLayer } from './layers/EmvChipLayer';
import { NfcCoilLayer } from './layers/NfcCoilLayer';
import { AiCoreLayer } from './layers/AiCoreLayer';
import { BackplateLayer } from './layers/BackplateLayer';

const COLOR_BRASS = new THREE.Color('#C8A46E');
const COLOR_SAGE = new THREE.Color('#3E9B6C');
const COLOR_OCHRE = new THREE.Color('#D4943A');
const COLOR_VERMILION = new THREE.Color('#D94E41');

interface ExplodedBankCardProps {
  lowPerf: boolean;
}

export function ExplodedBankCard({ lowPerf }: ExplodedBankCardProps) {
  const rootRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);
  const riskColorTarget = useRef<THREE.Color>(COLOR_BRASS.clone());
  const riskIntensityRef = useRef<number>(0.25);
  const prevModeRef = useRef<'story' | 'hidden' | 'simulator'>('story');
  const dockEnterRef = useRef(1);

  const worldPosVec = useMemo(() => new THREE.Vector3(), []);
  const scaleVec = useMemo(() => new THREE.Vector3(1, 1, 1), []);

  useFrame((state, delta) => {
    const group = rootRef.current;
    if (!group) return;
    elapsedRef.current += delta;

    const store = useChurnStore.getState();
    const { transient, prediction, cardFlipped } = store;

    if (transient.stageMode === 'hidden') {
      prevModeRef.current = 'hidden';
      dockEnterRef.current = 0;
      group.visible = false;
      return;
    }

    const prevMode = prevModeRef.current;
    if (transient.stageMode === 'simulator' && prevMode !== 'simulator') {
      dockEnterRef.current = 0;
    }
    prevModeRef.current = transient.stageMode;
    group.visible = true;

    const lerpRate = Math.min(1, delta * 9.0);

    if (transient.stageMode === 'story') {
      riskColorTarget.current.copy(COLOR_BRASS);
      riskIntensityRef.current = 0.28;

      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const isMobile = vw < 768;
      const isShortMobile = isMobile && vh < 720;
      const exit = transient.storyExit;
      const baseScale = isShortMobile ? 0.36 : vw < 500 ? 0.43 : isMobile ? 0.48 : 0.86;
      const storyScale = baseScale * (1 - exit * 0.34);

      const heroBlend = Math.min(1, transient.storyProgress / 0.13);
      const heroEase = heroBlend * heroBlend * (3 - 2 * heroBlend);

      const vp = state.viewport.getCurrentViewport(state.camera, [0, 0, 0]);
      // Place hero card cleanly below mobile hero KPI pills and above bottom scroll cue;
      // lift exploded beats upward so bottom callout cards never overlap 3D layers.
      const mobileHeroTargetY = (isShortMobile ? -0.35 : -0.31) * (vp.height * 0.5);
      const mobileStoryLiftY = (isShortMobile ? 0.16 : 0.12) * (vp.height * 0.5);

      const heroX = isMobile ? 0 : (1 - heroEase) * 1.95;
      const exitShiftX = isMobile ? 0 : exit * 1.15;
      const heroY = isMobile
        ? (1 - heroEase) * mobileHeroTargetY + heroEase * mobileStoryLiftY
        : 0;
      const exitDropY = -exit * 1.75;

      const floatY = Math.sin(elapsedRef.current * 1.15) * 0.03;
      worldPosVec.set(heroX + exitShiftX, heroY + exitDropY + floatY, -exit * 1.35);
      scaleVec.set(storyScale, storyScale, storyScale);

      if (prevMode !== 'story') {
        group.position.copy(worldPosVec);
        group.scale.copy(scaleVec);
        group.rotation.set(
          transient.cardRot[0] + exit * 0.28,
          transient.cardRot[1] + exit * 0.3,
          transient.cardRot[2],
        );
      } else {
        group.position.lerp(worldPosVec, lerpRate);
        group.scale.lerp(scaleVec, lerpRate);
        group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, transient.cardRot[0] + exit * 0.28, lerpRate);
        group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, transient.cardRot[1] + exit * 0.3, lerpRate);
        group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, transient.cardRot[2], lerpRate);
      }
      return;
    }

    // stageMode === 'simulator': lock X/Y 1:1 to #card-slot rect on every frame so scroll never decouples card
    transient.explodeFactor = 0;
    dockEnterRef.current = Math.min(1, dockEnterRef.current + delta * 2.4);
    const dockEase = 1 - Math.pow(1 - dockEnterRef.current, 3);

    const level = prediction?.risk_level ?? 'moderate';
    if (level === 'low') {
      riskColorTarget.current.copy(COLOR_SAGE);
      riskIntensityRef.current = 0.35;
    } else if (level === 'high') {
      riskColorTarget.current.copy(COLOR_VERMILION);
      riskIntensityRef.current = 0.95;
    } else {
      riskColorTarget.current.copy(COLOR_OCHRE);
      riskIntensityRef.current = 0.62;
    }

    const slotEl = document.getElementById('card-slot');
    const stageWrap = document.getElementById('persistent-stage-wrapper');
    if (slotEl) {
      const rect = slotEl.getBoundingClientRect();
      const canvasRect = state.gl.domElement.getBoundingClientRect();
      const cw = canvasRect.width || stageWrap?.clientWidth || window.innerWidth || 1280;
      const ch = canvasRect.height || stageWrap?.clientHeight || window.innerHeight || 720;
      const cx = rect.left + rect.width / 2 - canvasRect.left;
      const cy = rect.top + rect.height / 2 - canvasRect.top;
      const ndcX = (cx / cw) * 2 - 1;
      const ndcY = -((cy / ch) * 2 - 1);

      const vp = state.viewport.getCurrentViewport(state.camera, [0, 0, 0]);
      const worldX = ndcX * (vp.width / 2);
      const worldY = ndcY * (vp.height / 2);

      const slotWorldW = (rect.width / cw) * vp.width;
      const slotWorldH = (rect.height / ch) * vp.height;
      const fitScale = Math.min(
        Math.max(Math.min((slotWorldW * 0.74) / 3.48, (slotWorldH * 0.74) / 2.22), 0.28),
        0.64,
      );
      const dockScale = fitScale * (0.86 + 0.14 * dockEase);
      const dockZ = (1 - dockEase) * -0.45;

      // Gentle breathing animation strictly contained inside the padded card slot
      const idleFloatY = Math.sin(elapsedRef.current * 1.4) * 0.012;
      const idleSwayY = Math.sin(elapsedRef.current * 0.9) * 0.032;

      // Exact lock to DOM slot rect avoids any vertical or horizontal drift on scroll
      group.position.set(worldX, worldY + idleFloatY, dockZ);
      group.scale.set(dockScale, dockScale, dockScale);

      if (stageWrap) {
        const clipTop = Math.max(64, rect.top + 1);
        const clipRight = Math.max(0, cw - rect.right + 1);
        const clipBottom = Math.max(0, ch - rect.bottom + 1);
        const clipLeft = Math.max(0, rect.left + 1);
        stageWrap.style.clipPath = `inset(${clipTop}px ${clipRight}px ${clipBottom}px ${clipLeft}px round 8px)`;
      }

      const flipY = cardFlipped ? Math.PI : 0;
      const dockRotOffset = (1 - dockEase) * -0.22;
      const tiltX = transient.slotHover[1] * -0.14;
      const tiltY = transient.slotHover[0] * 0.18 + idleSwayY + flipY + dockRotOffset;

      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, tiltX, Math.min(1, delta * 12));
      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, tiltY, Math.min(1, delta * 12));
      group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, 0, Math.min(1, delta * 12));
      return;
    }

    const flipY = cardFlipped ? Math.PI : 0;
    const tiltX = transient.slotHover[1] * -0.16;
    const tiltY = transient.slotHover[0] * 0.2 + flipY;

    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, tiltX, lerpRate);
    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, tiltY, lerpRate);
    group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, 0, lerpRate);
  });

  return (
    <group ref={rootRef}>
      <FrontShellLayer riskColorTarget={riskColorTarget} riskIntensityRef={riskIntensityRef} />
      <EmvChipLayer riskColorTarget={riskColorTarget} />
      <NfcCoilLayer />
      <AiCoreLayer riskColorTarget={riskColorTarget} lowPerf={lowPerf} />
      <BackplateLayer riskColorTarget={riskColorTarget} riskIntensityRef={riskIntensityRef} />
    </group>
  );
}
