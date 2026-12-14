import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useChurnStore } from '../../stores/useChurnStore';
import { createHoloFoilMaterial } from '../shaders/HoloFoilMaterial';
import { createIridescentRimMaterial } from '../shaders/IridescentRimMaterial';
import { drawBackSurface } from '../textures/cardSurfaceTexture';
import { CARD_HEIGHT, CARD_WIDTH, createBevelFrameGeometry, createRoundedCardShape } from './cardGeometry';

interface BackplateLayerProps {
  riskColorTarget: React.MutableRefObject<THREE.Color>;
  riskIntensityRef: React.MutableRefObject<number>;
}

export function BackplateLayer({ riskColorTarget, riskIntensityRef }: BackplateLayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);
  const customer = useChurnStore((s) => s.customer);
  const prediction = useChurnStore((s) => s.prediction);

  const chassisGeo = useMemo(() => {
    const shape = createRoundedCardShape(CARD_WIDTH, CARD_HEIGHT, 0.16);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 24,
    });
    geo.center();
    return geo;
  }, []);

  const rimGeo = useMemo(() => createBevelFrameGeometry(), []);
  const rimMaterial = useMemo(() => createIridescentRimMaterial(), []);
  const holoMat = useMemo(() => createHoloFoilMaterial(), []);

  const backCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 640;
    return c;
  }, []);

  const backTexture = useMemo(() => {
    const tex = new THREE.CanvasTexture(backCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, [backCanvas]);

  useEffect(() => {
    drawBackSurface(backCanvas, customer, prediction);
    backTexture.needsUpdate = true;
  }, [backCanvas, backTexture, customer, prediction]);

  useEffect(() => {
    return () => {
      chassisGeo.dispose();
      rimGeo.dispose();
      rimMaterial.dispose();
      holoMat.dispose();
      backTexture.dispose();
    };
  }, [chassisGeo, rimGeo, rimMaterial, holoMat, backTexture]);

  useFrame((_state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    elapsedRef.current += delta;
    const t = useChurnStore.getState().transient;
    const ex = t.explodeFactor;
    g.position.set(ex * 0.36, -ex * 0.78, -0.015 - ex * 1.04);

    holoMat.uniforms.uTime.value = elapsedRef.current;
    holoMat.uniforms.uRiskColor.value.lerp(riskColorTarget.current, 0.1);
    holoMat.uniforms.uTilt.value.set(t.slotHover[0], t.slotHover[1]);

    rimMaterial.uniforms.uTime.value = elapsedRef.current;
    rimMaterial.uniforms.uRiskColor.value.lerp(riskColorTarget.current, 0.12);
    rimMaterial.uniforms.uRiskIntensity.value = riskIntensityRef.current;
    rimMaterial.uniforms.uPointer.value.set(t.slotHover[0], t.slotHover[1]);
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={chassisGeo}>
        <meshStandardMaterial color="#18181C" metalness={0.88} roughness={0.28} />
      </mesh>
      <mesh geometry={rimGeo} material={rimMaterial} />
      {/* Back face rotated PI around Y so it reads cleanly when flipped */}
      <mesh position={[0, 0, -0.0135]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[CARD_WIDTH - 0.08, CARD_HEIGHT - 0.08]} />
        <meshBasicMaterial map={backTexture} transparent opacity={0.96} toneMapped={false} />
      </mesh>
      {/* Holographic strip */}
      <mesh position={[0, 0.72, -0.0145]} rotation={[0, Math.PI, 0]} material={holoMat}>
        <planeGeometry args={[CARD_WIDTH - 0.14, 0.24]} />
      </mesh>
    </group>
  );
}
