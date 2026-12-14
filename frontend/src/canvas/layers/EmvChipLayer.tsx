import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useChurnStore } from '../../stores/useChurnStore';
import { CARD_HEIGHT, CARD_WIDTH, createRoundedCardShape } from './cardGeometry';

interface EmvChipLayerProps {
  riskColorTarget: React.MutableRefObject<THREE.Color>;
}

export function EmvChipLayer({ riskColorTarget }: EmvChipLayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const traceMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const elapsedRef = useRef(0);

  const carrierGeo = useMemo(() => {
    const shape = createRoundedCardShape(CARD_WIDTH - 0.14, CARD_HEIGHT - 0.14, 0.12);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: false, curveSegments: 20 });
    geo.center();
    return geo;
  }, []);

  const circuitGeos = useMemo(() => {
    const curves = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.72, 0.08, 0.008),
        new THREE.Vector3(-0.22, 0.08, 0.008),
        new THREE.Vector3(0.05, 0.28, 0.008),
        new THREE.Vector3(1.1, 0.28, 0.008),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.72, -0.02, 0.008),
        new THREE.Vector3(0.18, -0.02, 0.008),
        new THREE.Vector3(0.45, -0.34, 0.008),
        new THREE.Vector3(1.22, -0.34, 0.008),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.02, 0.22, 0.008),
        new THREE.Vector3(-1.02, 0.68, 0.008),
        new THREE.Vector3(0.55, 0.68, 0.008),
      ]),
    ];
    return curves.map((c) => new THREE.TubeGeometry(c, 28, 0.011, 8, false));
  }, []);

  useEffect(() => {
    return () => {
      carrierGeo.dispose();
      circuitGeos.forEach((g) => g.dispose());
    };
  }, [carrierGeo, circuitGeos]);

  useFrame((_state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    elapsedRef.current += delta;
    const ex = useChurnStore.getState().transient.explodeFactor;
    g.visible = ex > 0.03;
    if (!g.visible) return;
    g.position.set(-ex * 0.14, ex * 0.34, 0.014 + ex * 0.52);

    if (traceMatRef.current) {
      traceMatRef.current.emissive.lerp(riskColorTarget.current, 0.1);
      traceMatRef.current.emissiveIntensity = 0.55 + Math.sin(elapsedRef.current * 2.2) * 0.25;
    }
  });

  const padOffsets: [number, number][] = [
    [-0.14, 0.1],
    [0, 0.1],
    [0.14, 0.1],
    [-0.14, -0.1],
    [0, -0.1],
    [0.14, -0.1],
  ];

  return (
    <group ref={groupRef}>
      <mesh geometry={carrierGeo}>
        <meshStandardMaterial color="#18181B" metalness={0.75} roughness={0.35} transparent opacity={0.92} />
      </mesh>

      {/* Brushed Brass ISO-7816 EMV contact module */}
      <group position={[-1.02, 0.05, 0.012]}>
        <RoundedBox args={[0.52, 0.4, 0.018]} radius={0.04} smoothness={3}>
          <meshStandardMaterial color="#C8A46E" metalness={0.94} roughness={0.2} />
        </RoundedBox>
        {padOffsets.map(([px, py], i) => (
          <RoundedBox key={i} args={[0.11, 0.14, 0.012]} radius={0.015} position={[px, py, 0.008]}>
            <meshStandardMaterial color="#DFC498" metalness={0.96} roughness={0.14} />
          </RoundedBox>
        ))}
      </group>

      {circuitGeos.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshStandardMaterial
            ref={i === 0 ? traceMatRef : undefined}
            color="#C8A46E"
            emissive="#C8A46E"
            emissiveIntensity={0.65}
            metalness={0.85}
            roughness={0.22}
          />
        </mesh>
      ))}
    </group>
  );
}
