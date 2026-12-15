import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshTransmissionMaterial, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useChurnStore } from '../../stores/useChurnStore';
import type { ModelId } from '../../types/api';
import { CARD_HEIGHT, CARD_WIDTH, createBevelFrameGeometry } from './cardGeometry';
import { createLayerFocusState, stepLayerFocus } from './layerFocus';

const CORE_RIM_BASE = new THREE.Color('#6F5836');
const CORE_RIM_GLOW = new THREE.Color('#FFE09A');
const CRYSTAL_GLOW = new THREE.Color('#DFC498');

const ORBIT_MODELS: ModelId[] = [
  'logreg',
  'sgd',
  'ridge',
  'knn',
  'decision_tree',
  'svm',
  'random_forest',
  'gradient_boosting',
];

interface AiCoreLayerProps {
  riskColorTarget: React.MutableRefObject<THREE.Color>;
  lowPerf: boolean;
}

export function AiCoreLayer({ riskColorTarget, lowPerf }: AiCoreLayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const crystalRef = useRef<THREE.Mesh>(null);
  const crystalMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const orbitRef = useRef<THREE.Group>(null);
  const coreLightMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const coreFrameMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const trackMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const satMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const satMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const focusStateRef = useRef(createLayerFocusState());
  const elapsedRef = useRef(0);

  const activeModelId = useChurnStore((s) => s.activeModelId);
  const consensus = useChurnStore((s) => s.prediction?.model_consensus);

  const coreFrameGeo = useMemo(
    () => createBevelFrameGeometry(CARD_WIDTH - 0.24, CARD_HEIGHT - 0.24, 0.022, 0.11, 0.012),
    [],
  );

  useEffect(() => {
    return () => {
      coreFrameGeo.dispose();
    };
  }, [coreFrameGeo]);

  useFrame((_state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    elapsedRef.current += delta;
    const t = useChurnStore.getState().transient;
    const ex = t.explodeFactor;
    // Hide internal crystal/satellites cleanly when card is sealed so nothing clips front/back plates
    g.visible = ex > 0.04;
    if (!g.visible) return;

    const { focus, dim } = stepLayerFocus(focusStateRef.current, delta, 4, t, false);
    const pulse = Math.sin(elapsedRef.current * 3.0) * 0.25 * focus;
    const layerScale = 1 + focus * 0.085 - dim * 0.05;
    const zLift = Math.min(1, ex * 2) * focus * 0.11;

    g.position.set(0.18 * ex, -ex * 0.34, -0.012 - ex * 0.52 + zLift);
    g.scale.set(layerScale, layerScale, layerScale);

    if (crystalRef.current) {
      const s = Math.min(1.15, (0.35 + ex * 0.72) * (1 + focus * 0.14));
      crystalRef.current.scale.set(s, s, s);
    }
    if (crystalMatRef.current) {
      crystalMatRef.current.emissive.copy(CRYSTAL_GLOW);
      crystalMatRef.current.emissiveIntensity = focus * 0.75;
      crystalMatRef.current.opacity = THREE.MathUtils.clamp(0.46 + focus * 0.28 - dim * 0.2, 0.22, 0.85);
    }

    if (orbitRef.current) {
      const os = Math.min(1.15, (0.4 + ex * 0.65) * (1 + focus * 0.1));
      orbitRef.current.scale.set(os, os, os);
      orbitRef.current.rotation.z += delta * (0.42 + focus * 0.85);
    }
    if (coreLightMatRef.current) {
      coreLightMatRef.current.emissive.lerp(riskColorTarget.current, 0.12);
      coreLightMatRef.current.color.lerp(riskColorTarget.current, 0.12);
      coreLightMatRef.current.emissiveIntensity = Math.max(
        0.35,
        (1.2 + focus * 2.1 + Math.sin(elapsedRef.current * 3.0) * 0.25) * (1 - 0.65 * dim),
      );
    }
    if (coreFrameMatRef.current) {
      coreFrameMatRef.current.emissive.lerpColors(CORE_RIM_BASE, CORE_RIM_GLOW, focus);
      coreFrameMatRef.current.emissiveIntensity = Math.max(0.1, (0.26 + focus * 2.2 + pulse) * (1 - 0.72 * dim));
    }
    if (trackMatRef.current) {
      trackMatRef.current.emissive.lerpColors(CORE_RIM_BASE, CORE_RIM_GLOW, focus);
      trackMatRef.current.emissiveIntensity = Math.max(0.1, (0.32 + focus * 1.9 + pulse) * (1 - 0.72 * dim));
    }
    ORBIT_MODELS.forEach((mid, idx) => {
      const isSelected = mid === activeModelId;
      const sat = satMeshRefs.current[idx];
      if (sat) {
        const baseS = isSelected ? 1.45 : 1.0;
        const nextS = baseS * (1 + focus * 0.24 - dim * 0.1);
        sat.scale.set(nextS, nextS, nextS);
      }
      const mat = satMatRefs.current[idx];
      if (mat) {
        const baseE = isSelected ? 1.5 : 0.75;
        mat.emissiveIntensity = Math.max(0.2, (baseE + focus * 1.35 + pulse * 0.5) * (1 - 0.68 * dim));
      }
    });
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={coreFrameGeo}>
        <meshStandardMaterial
          ref={coreFrameMatRef}
          color="#C8A46E"
          emissive="#6F5836"
          emissiveIntensity={0.26}
          metalness={0.86}
          roughness={0.22}
        />
      </mesh>

      {/* Elliptical track linking the 8 orbital algorithm satellites */}
      <mesh scale={[1, 0.62, 1]}>
        <torusGeometry args={[0.72, 0.012, 10, 48]} />
        <meshStandardMaterial
          ref={trackMatRef}
          color="#DFC498"
          emissive="#6F5836"
          emissiveIntensity={0.32}
          metalness={0.88}
          roughness={0.2}
        />
      </mesh>

      {/* Central glassmorphic prism: single-pass physical glass on mobile (zero extra FBO scene renders) */}
      <mesh ref={crystalRef} rotation={[0.4, 0.6, 0]}>
        <octahedronGeometry args={[0.38, 0]} />
        {lowPerf ? (
          <meshPhysicalMaterial
            ref={crystalMatRef}
            color="#DFC498"
            transparent
            opacity={0.46}
            metalness={0.18}
            roughness={0.12}
            ior={1.48}
            reflectivity={0.9}
          />
        ) : (
          <MeshTransmissionMaterial
            backside
            samples={6}
            resolution={256}
            transmission={0.92}
            thickness={0.45}
            ior={1.48}
            chromaticAberration={0.04}
            roughness={0.08}
            color="#F2F0EC"
          />
        )}
      </mesh>

      {/* Inner illuminated ML nucleus */}
      <mesh scale={[1, 1, 0.1]}>
        <icosahedronGeometry args={[0.14, 1]} />
        <meshStandardMaterial
          ref={coreLightMatRef}
          color="#C8A46E"
          emissive="#C8A46E"
          emissiveIntensity={1.3}
          roughness={0.2}
          metalness={0.3}
        />
      </mesh>

      {/* 8 Orbital Model Satellites */}
      <group ref={orbitRef}>
        {ORBIT_MODELS.map((mid, idx) => {
          const angle = (idx / ORBIT_MODELS.length) * Math.PI * 2;
          const radius = 0.72;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius * 0.62;
          const isSelected = mid === activeModelId;
          const hit = consensus?.find((c) => c.model_id === mid);
          const color = hit
            ? hit.risk_level === 'high'
              ? '#D94E41'
              : hit.risk_level === 'moderate'
                ? '#D4943A'
                : '#3E9B6C'
            : '#C8A46E';

          return (
            <mesh
              key={mid}
              ref={(el) => {
                satMeshRefs.current[idx] = el;
              }}
              position={[x, y, 0]}
              scale={isSelected ? 1.45 : 1.0}
            >
              <boxGeometry args={[0.09, 0.09, 0.09]} />
              <meshStandardMaterial
                ref={(el) => {
                  satMatRefs.current[idx] = el;
                }}
                color={isSelected ? '#DFC498' : color}
                emissive={isSelected ? '#C8A46E' : color}
                emissiveIntensity={isSelected ? 1.5 : 0.75}
                metalness={0.85}
                roughness={0.18}
              />
            </mesh>
          );
        })}
      </group>

      {!lowPerf && (
        <Sparkles count={28} scale={[2.2, 1.4, 0.5]} size={1.6} speed={0.35} color="#C8A46E" opacity={0.65} />
      )}
    </group>
  );
}
