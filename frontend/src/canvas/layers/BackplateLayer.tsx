import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useChurnStore } from '../../stores/useChurnStore';
import { createHoloFoilMaterial } from '../shaders/HoloFoilMaterial';
import { createIridescentRimMaterial } from '../shaders/IridescentRimMaterial';
import { drawBackSurface } from '../textures/cardSurfaceTexture';
import { CARD_HEIGHT, CARD_WIDTH, createBevelFrameGeometry, createRoundedCardShape } from './cardGeometry';
import { createLayerFocusState, stepLayerFocus } from './layerFocus';

const COLOR_FULL = new THREE.Color('#FFFFFF');
const COLOR_DIM = new THREE.Color('#706D68');
const CHASSIS_BASE = new THREE.Color('#25252C');
const CHASSIS_DIM = new THREE.Color('#131317');
const CHASSIS_EMISSIVE_BASE = new THREE.Color('#141312');
const CHASSIS_EMISSIVE_GLOW = new THREE.Color('#6F542D');

interface BackplateLayerProps {
  riskColorTarget: React.MutableRefObject<THREE.Color>;
  riskIntensityRef: React.MutableRefObject<number>;
  compactPerf?: boolean;
  sealed?: boolean;
}

export function BackplateLayer({
  riskColorTarget,
  riskIntensityRef,
  compactPerf = false,
  sealed = false,
}: BackplateLayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const chassisMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const decalMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const focusStateRef = useRef(createLayerFocusState());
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
      bevelSegments: compactPerf ? 1 : 2,
      curveSegments: compactPerf ? 12 : 24,
    });
    geo.center();
    return geo;
  }, [compactPerf]);

  const rimGeo = useMemo(() => createBevelFrameGeometry(), []);
  const rimMaterial = useMemo(() => createIridescentRimMaterial(), []);
  const holoMat = useMemo(() => createHoloFoilMaterial(), []);

  const backCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 1280;
    return c;
  }, []);

  const backTexture = useMemo(() => {
    const tex = new THREE.CanvasTexture(backCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = compactPerf ? 4 : 8;
    return tex;
  }, [backCanvas, compactPerf]);

  useEffect(() => {
    let active = true;
    const render = () => {
      if (!active) return;
      drawBackSurface(backCanvas, customer, prediction);
      backTexture.needsUpdate = true;
    };
    render();
    document.fonts?.ready.then(render);
    return () => {
      active = false;
    };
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
    const ex = sealed ? 0 : t.explodeFactor;
    const { focus, dim } = stepLayerFocus(focusStateRef.current, delta, 5, t, sealed);

    const layerScale = sealed ? 1 : 1 + focus * 0.042 - dim * 0.015;
    const zLift = sealed ? 0 : Math.min(1, ex * 2) * focus * 0.08;
    g.position.set(ex * 0.44, -ex * 0.86, -0.015 - ex * 1.08 + zLift);
    g.scale.set(layerScale, layerScale, sealed ? 1 : 1 + focus * 0.24);

    holoMat.uniforms.uTime.value = elapsedRef.current;
    holoMat.uniforms.uRiskColor.value.lerp(riskColorTarget.current, 0.1);
    holoMat.uniforms.uTilt.value.set(t.slotHover[0], t.slotHover[1]);

    rimMaterial.uniforms.uTime.value = elapsedRef.current;
    rimMaterial.uniforms.uRiskColor.value.lerp(riskColorTarget.current, 0.12);
    rimMaterial.uniforms.uRiskIntensity.value = riskIntensityRef.current;
    rimMaterial.uniforms.uPointer.value.set(t.slotHover[0], t.slotHover[1]);
    rimMaterial.uniforms.uFocus.value = sealed ? 0 : focus - dim;

    if (decalMatRef.current) {
      decalMatRef.current.color.lerpColors(COLOR_FULL, COLOR_DIM, sealed ? 0 : dim);
    }
    if (chassisMatRef.current) {
      chassisMatRef.current.color.lerpColors(CHASSIS_BASE, CHASSIS_DIM, sealed ? 0 : dim);
      chassisMatRef.current.emissive.lerpColors(CHASSIS_EMISSIVE_BASE, CHASSIS_EMISSIVE_GLOW, sealed ? 0 : focus);
      chassisMatRef.current.emissiveIntensity = sealed
        ? 0.28
        : Math.max(0.08, (0.28 + focus * 0.16) * (1 - 0.65 * dim));
    }
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={chassisGeo}>
        <meshStandardMaterial
          ref={chassisMatRef}
          color="#2D2D35"
          emissive="#191715"
          emissiveIntensity={0.4}
          metalness={0.6}
          roughness={0.34}
        />
      </mesh>
      <mesh geometry={rimGeo} material={rimMaterial} />
      {/* Back face rotated PI around Y so it reads cleanly when flipped */}
      <mesh position={[0, 0, -0.0135]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[CARD_WIDTH - 0.08, CARD_HEIGHT - 0.08]} />
        <meshBasicMaterial ref={decalMatRef} map={backTexture} toneMapped={false} />
      </mesh>
      {/* Holographic strip */}
      <mesh position={[0, 0.72, -0.0145]} rotation={[0, Math.PI, 0]} material={holoMat}>
        <planeGeometry args={[CARD_WIDTH - 0.14, 0.24]} />
      </mesh>
    </group>
  );
}
