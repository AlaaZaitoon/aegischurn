import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isCoarsePointerDevice } from '../lib/deviceProfile';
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
  compactPerf?: boolean;
}

export function ExplodedBankCard({ lowPerf, compactPerf = false }: ExplodedBankCardProps) {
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

    const vw = window.innerWidth || 1280;
    const isSnappy = compactPerf || isCoarsePointerDevice() || vw < 768;
    const lerpRate = Math.min(1, delta * (isSnappy ? 16.0 : 9.0));

    if (transient.stageMode === 'story') {
      riskColorTarget.current.copy(COLOR_BRASS);
      riskIntensityRef.current = 0.28;

      const vh = window.innerHeight || 720;
      const isMobile = vw < 768;
      const isShortMobile = isMobile && vh < 720;
      const exit = transient.storyExit;
      const heroBlend = Math.min(1, transient.storyProgress / 0.13);
      const heroEase = heroBlend * heroBlend * (3 - 2 * heroBlend);

      const heroBaseScale = isShortMobile ? 0.48 : vw < 500 ? 0.54 : isMobile ? 0.56 : 0.86;
      const explodeTaper = isMobile ? 1 - 0.14 * heroEase : 1;
      const storyScale = heroBaseScale * explodeTaper * (1 - exit * 0.34);

      const vp = state.viewport.getCurrentViewport(state.camera, [0, 0, 0]);
      // Center Hero card generously below KPI chips (~290px) and well above scroll cue
      const visibleFrac = Math.min(1, vh / Math.max(1, state.size.height || vh));
      const heroScreenY = (isShortMobile ? 0.675 : 0.645) * visibleFrac;
      const mobileHeroTargetY = (0.5 - heroScreenY) * vp.height;
      const mobileStoryLiftY = (isShortMobile ? 0.19 : 0.17) * (vp.height * 0.5);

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

    // Read batched snapshot written by coalesced scroll/ResizeObserver (zero DOM reflow inside useFrame)
    const sr = transient.slotRect;
    if (sr) {
      const cw = sr.cw || vw;
      const ch = sr.ch || window.innerHeight || 720;
      const cx = sr.left + sr.width * 0.5;
      const cy = sr.top + sr.height * 0.5;
      const ndcX = (cx / cw) * 2 - 1;
      const ndcY = -((cy / ch) * 2 - 1);

      const vp = state.viewport.getCurrentViewport(state.camera, [0, 0, 0]);
      const worldX = ndcX * (vp.width / 2);
      const worldY = ndcY * (vp.height / 2);

      const slotWorldW = (sr.width / cw) * vp.width;
      const slotWorldH = (sr.height / ch) * vp.height;
      const fitScale = Math.min(
        Math.max(Math.min((slotWorldW * 0.86) / 3.48, (slotWorldH * 0.86) / 2.22), 0.32),
        0.74,
      );
      const dockScale = fitScale * (0.86 + 0.14 * dockEase);
      const dockZ = (1 - dockEase) * -0.45;

      // Gentle breathing animation strictly contained inside the padded card slot
      const idleFloatY = Math.sin(elapsedRef.current * 1.4) * 0.012;
      const idleSwayY = Math.sin(elapsedRef.current * 0.9) * 0.032;

      // Exact lock to DOM slot rect avoids any vertical or horizontal drift on scroll
      group.position.set(worldX, worldY + idleFloatY, dockZ);
      group.scale.set(dockScale, dockScale, dockScale);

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

  const effectiveCompact = lowPerf || compactPerf;

  return (
    <group ref={rootRef}>
      <FrontShellLayer
        riskColorTarget={riskColorTarget}
        riskIntensityRef={riskIntensityRef}
        compactPerf={effectiveCompact}
      />
      <EmvChipLayer riskColorTarget={riskColorTarget} />
      <NfcCoilLayer compactPerf={effectiveCompact} />
      <AiCoreLayer riskColorTarget={riskColorTarget} lowPerf={effectiveCompact} />
      <BackplateLayer
        riskColorTarget={riskColorTarget}
        riskIntensityRef={riskIntensityRef}
        compactPerf={effectiveCompact}
      />
    </group>
  );
}
