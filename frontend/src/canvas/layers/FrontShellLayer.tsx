import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useChurnStore } from '../../stores/useChurnStore';
import { createIridescentRimMaterial } from '../shaders/IridescentRimMaterial';
import { drawFrontSurface } from '../textures/cardSurfaceTexture';
import { CARD_HEIGHT, CARD_WIDTH, createBevelFrameGeometry, createRoundedCardShape } from './cardGeometry';
import { createLayerFocusState, stepLayerFocus } from './layerFocus';

const COLOR_FULL = new THREE.Color('#FFFFFF');
const COLOR_DIM = new THREE.Color('#706D68');
const COLOR_PLATE_DARK = new THREE.Color('#121215');
const COLOR_PLATE_DIM = new THREE.Color('#0B0B0D');
const COLOR_PLATE_GLOW = new THREE.Color('#A88346');

interface FrontShellLayerProps {
  riskColorTarget: React.MutableRefObject<THREE.Color>;
  riskIntensityRef: React.MutableRefObject<number>;
  compactPerf?: boolean;
  sealed?: boolean;
}

export function FrontShellLayer({
  riskColorTarget,
  riskIntensityRef,
  compactPerf = false,
  sealed = false,
}: FrontShellLayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const plateMatRef = useRef<THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial | null>(null);
  const decalMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const focusStateRef = useRef(createLayerFocusState());
  const elapsedRef = useRef(0);
  const customer = useChurnStore((s) => s.customer);
  const prediction = useChurnStore((s) => s.prediction);
  const activeModelId = useChurnStore((s) => s.activeModelId);

  const plateGeo = useMemo(() => {
    const shape = createRoundedCardShape(CARD_WIDTH, CARD_HEIGHT, 0.16);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: compactPerf ? 1 : 2,
      curveSegments: compactPerf ? 12 : 24,
    });
    geo.center();
    return geo;
  }, [compactPerf]);

  const rimGeo = useMemo(() => createBevelFrameGeometry(), []);
  const rimMaterial = useMemo(() => createIridescentRimMaterial(), []);

  const surfaceCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 1280;
    return c;
  }, []);

  const frontTexture = useMemo(() => {
    const tex = new THREE.CanvasTexture(surfaceCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = compactPerf ? 4 : 8;
    return tex;
  }, [surfaceCanvas, compactPerf]);

  useEffect(() => {
    let active = true;
    const render = () => {
      if (!active) return;
      drawFrontSurface(surfaceCanvas, customer, prediction, activeModelId);
      frontTexture.needsUpdate = true;
    };
    render();
    document.fonts?.ready.then(render);
    return () => {
      active = false;
    };
  }, [surfaceCanvas, frontTexture, customer, prediction, activeModelId]);

  useEffect(() => {
    return () => {
      plateGeo.dispose();
      rimGeo.dispose();
      rimMaterial.dispose();
      frontTexture.dispose();
    };
  }, [plateGeo, rimGeo, rimMaterial, frontTexture]);

  useFrame((_state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    elapsedRef.current += delta;
    const t = useChurnStore.getState().transient;
    const ex = sealed ? 0 : t.explodeFactor;
    const { focus, dim } = stepLayerFocus(focusStateRef.current, delta, 1, t, sealed);

    const layerScale = sealed ? 1 : 1 + focus * 0.036 - dim * 0.015;
    const zLift = sealed ? 0 : Math.min(1, ex * 2) * focus * 0.08;
    // Diagonal stepped fan keeps EMV chip, NFC coil, and AI core visible even on narrow mobile viewports
    g.position.set(-ex * 0.44, ex * 0.9, 0.015 + ex * 1.08 + zLift);
    g.scale.set(layerScale, layerScale, sealed ? 1 : 1 + focus * 0.22);

    rimMaterial.uniforms.uTime.value = elapsedRef.current;
    rimMaterial.uniforms.uRiskColor.value.lerp(riskColorTarget.current, 0.12);
    rimMaterial.uniforms.uRiskIntensity.value = riskIntensityRef.current;
    rimMaterial.uniforms.uPointer.value.set(t.slotHover[0], t.slotHover[1]);
    rimMaterial.uniforms.uFocus.value = sealed ? 0 : focus - dim;

    if (decalMatRef.current) {
      decalMatRef.current.color.lerpColors(COLOR_FULL, COLOR_DIM, sealed ? 0 : dim);
    }
    if (plateMatRef.current) {
      plateMatRef.current.color.lerpColors(COLOR_PLATE_DARK, COLOR_PLATE_DIM, sealed ? 0 : dim);
      plateMatRef.current.emissive.copy(COLOR_PLATE_GLOW);
      plateMatRef.current.emissiveIntensity = sealed ? 0 : focus * 0.22;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={plateGeo}>
        {compactPerf ? (
          <meshStandardMaterial ref={plateMatRef} color="#19191E" metalness={0.68} roughness={0.3} />
        ) : (
          <meshPhysicalMaterial
            ref={plateMatRef}
            color="#121215"
            metalness={0.82}
            roughness={0.26}
            clearcoat={0.35}
            clearcoatRoughness={0.18}
          />
        )}
      </mesh>
      <mesh position={[0, 0, 0.0155]}>
        <planeGeometry args={[CARD_WIDTH - 0.08, CARD_HEIGHT - 0.08]} />
        <meshBasicMaterial ref={decalMatRef} map={frontTexture} toneMapped={false} />
      </mesh>
      <mesh geometry={rimGeo} material={rimMaterial} />
    </group>
  );
}
