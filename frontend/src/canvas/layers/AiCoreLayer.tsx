import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshTransmissionMaterial, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useChurnStore } from '../../stores/useChurnStore';
import type { ModelId } from '../../types/api';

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
  const orbitRef = useRef<THREE.Group>(null);
  const coreLightMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const elapsedRef = useRef(0);

  const activeModelId = useChurnStore((s) => s.activeModelId);
  const consensus = useChurnStore((s) => s.prediction?.model_consensus);

  useFrame((_state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    elapsedRef.current += delta;
    const t = useChurnStore.getState().transient;
    const ex = t.explodeFactor;
    // Hide internal crystal/satellites cleanly when card is sealed so nothing clips front/back plates
    g.visible = ex > 0.04;
    if (!g.visible) return;
    g.position.set(0.18 * ex, -ex * 0.34, -0.012 - ex * 0.52);

    if (crystalRef.current) {
      const s = Math.min(1, 0.35 + ex * 0.72);
      crystalRef.current.scale.set(s, s, s);
    }

    if (orbitRef.current) {
      const os = Math.min(1, 0.4 + ex * 0.65);
      orbitRef.current.scale.set(os, os, os);
      orbitRef.current.rotation.z += delta * 0.42;
    }
    if (coreLightMatRef.current) {
      coreLightMatRef.current.emissive.lerp(riskColorTarget.current, 0.12);
      coreLightMatRef.current.color.lerp(riskColorTarget.current, 0.12);
      coreLightMatRef.current.emissiveIntensity = 1.2 + Math.sin(elapsedRef.current * 3.0) * 0.25;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Central glassmorphic prism: single-pass physical glass on mobile (zero extra FBO scene renders) */}
      <mesh ref={crystalRef} rotation={[0.4, 0.6, 0]}>
        <octahedronGeometry args={[0.38, 0]} />
        {lowPerf ? (
          <meshPhysicalMaterial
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
            <mesh key={mid} position={[x, y, 0]} scale={isSelected ? 1.45 : 1.0}>
              <boxGeometry args={[0.09, 0.09, 0.09]} />
              <meshStandardMaterial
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
