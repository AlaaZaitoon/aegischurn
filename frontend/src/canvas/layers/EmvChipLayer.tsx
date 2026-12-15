import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useChurnStore } from '../../stores/useChurnStore';
import { CARD_HEIGHT, CARD_WIDTH, createBevelFrameGeometry, createRoundedCardShape } from './cardGeometry';

interface EmvChipLayerProps {
  riskColorTarget: React.MutableRefObject<THREE.Color>;
}

export function EmvChipLayer({ riskColorTarget }: EmvChipLayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const traceMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const elapsedRef = useRef(0);

  const carrierGeo = useMemo(() => {
    const shape = createRoundedCardShape(CARD_WIDTH - 0.14, CARD_HEIGHT - 0.14, 0.12);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: false, curveSegments: 16 });
    geo.center();
    return geo;
  }, []);

  const carrierRimGeo = useMemo(
    () => createBevelFrameGeometry(CARD_WIDTH - 0.1, CARD_HEIGHT - 0.1, 0.022, 0.13, 0.012),
    [],
  );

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
      carrierRimGeo.dispose();
      circuitGeos.forEach((g) => g.dispose());
    };
  }, [carrierGeo, carrierRimGeo, circuitGeos]);

  useFrame((_state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    elapsedRef.current += delta;
    const ex = useChurnStore.getState().transient.explodeFactor;
    g.visible = ex > 0.03;
    if (!g.visible) return;
    g.position.set(-ex * 0.2, ex * 0.4, 0.014 + ex * 0.56);

    if (traceMatRef.current) {
      traceMatRef.current.emissive.lerp(riskColorTarget.current, 0.1);
      traceMatRef.current.emissiveIntensity = 0.85 + Math.sin(elapsedRef.current * 2.2) * 0.25;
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
        <meshStandardMaterial color="#27272F" metalness={0.55} roughness={0.34} transparent opacity={0.94} />
      </mesh>
      <mesh geometry={carrierRimGeo}>
        <meshStandardMaterial color="#C8A46E" emissive="#8F6F3D" emissiveIntensity={0.42} metalness={0.9} roughness={0.22} />
      </mesh>

      {/* Brushed Brass ISO-7816 EMV contact module */}
      <group position={[-1.02, 0.05, 0.012]}>
        <RoundedBox args={[0.52, 0.4, 0.018]} radius={0.04} smoothness={3}>
          <meshStandardMaterial color="#DFC498" emissive="#8A6B39" emissiveIntensity={0.3} metalness={0.88} roughness={0.2} />
        </RoundedBox>
        {padOffsets.map(([px, py], i) => (
          <RoundedBox key={i} args={[0.11, 0.14, 0.012]} radius={0.015} position={[px, py, 0.008]}>
            <meshStandardMaterial color="#F2DCBA" emissive="#A37D43" emissiveIntensity={0.25} metalness={0.92} roughness={0.14} />
          </RoundedBox>
        ))}
      </group>

      {circuitGeos.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshStandardMaterial
            ref={i === 0 ? traceMatRef : undefined}
            color="#DFC498"
            emissive="#C8A46E"
            emissiveIntensity={0.9}
            metalness={0.85}
            roughness={0.22}
          />
        </mesh>
      ))}
    </group>
  );
}
