import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useChurnStore } from '../../stores/useChurnStore';
import { isCreditCustomer } from '../../types/api';
import { CARD_HEIGHT, CARD_WIDTH, createBevelFrameGeometry, createRoundedCardShape } from './cardGeometry';

export function NfcCoilLayer({ compactPerf = false }: { compactPerf?: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const customer = useChurnStore((s) => s.customer);
  const isCredit = isCreditCustomer(customer);
  const numProducts = isCredit
    ? Math.min(4, Math.max(1, customer.Total_Relationship_Count))
    : customer.NumOfProducts;
  const isActive = isCredit ? (customer.Months_Inactive_12_mon <= 1 ? 1 : 0) : customer.IsActiveMember;
  const hasCard = isCredit ? (customer.Total_Trans_Ct >= 50 ? 1 : 0) : customer.HasCrCard;

  const substrateGeo = useMemo(() => {
    const shape = createRoundedCardShape(CARD_WIDTH - 0.18, CARD_HEIGHT - 0.18, 0.11);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.006,
      bevelEnabled: false,
      curveSegments: compactPerf ? 10 : 18,
    });
    geo.center();
    return geo;
  }, [compactPerf]);

  const coilRings = useMemo(
    () => [
      createBevelFrameGeometry(CARD_WIDTH - 0.34, CARD_HEIGHT - 0.34, 0.014, 0.09),
      createBevelFrameGeometry(CARD_WIDTH - 0.46, CARD_HEIGHT - 0.46, 0.012, 0.07),
      createBevelFrameGeometry(CARD_WIDTH - 0.58, CARD_HEIGHT - 0.58, 0.01, 0.06),
    ],
    [],
  );

  useEffect(() => {
    return () => {
      substrateGeo.dispose();
      coilRings.forEach((g) => g.dispose());
    };
  }, [substrateGeo, coilRings]);

  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    const ex = useChurnStore.getState().transient.explodeFactor;
    g.visible = ex > 0.03;
    g.position.set(0, 0, 0);
  });

  const nodeSlots = [-0.9, -0.3, 0.3, 0.9];

  return (
    <group ref={groupRef}>
      <mesh geometry={substrateGeo}>
        <meshStandardMaterial color="#23232B" metalness={0.45} roughness={0.4} transparent opacity={0.76} />
      </mesh>

      {coilRings.map((ringGeo, idx) => (
        <mesh key={idx} geometry={ringGeo} scale={[1, 1, 0.25]}>
          <meshStandardMaterial
            color={isActive === 1 ? '#DFC498' : '#8A8378'}
            emissive={isActive === 1 ? '#C8A46E' : '#4A453F'}
            emissiveIntensity={isActive === 1 ? 0.88 : 0.28}
            metalness={0.88}
            roughness={0.22}
          />
        </mesh>
      ))}

      {/* Four activity/product indicator crystal nodes */}
      <group position={[0, -0.32, 0.012]}>
        {nodeSlots.map((nx, idx) => {
          const active = idx < numProducts;
          const warnZone = isCredit ? (active && numProducts <= 1) : (active && numProducts >= 3);
          const color = warnZone ? '#D94E41' : active ? '#3E9B6C' : '#2E2D2B';
          return (
            <RoundedBox key={idx} args={[0.38, 0.14, 0.022]} radius={0.03} position={[nx, 0, 0]}>
              <meshStandardMaterial
                color={color}
                emissive={active ? color : '#000000'}
                emissiveIntensity={active ? 1.15 : 0}
                metalness={0.75}
                roughness={0.22}
              />
            </RoundedBox>
          );
        })}
      </group>

      {/* Credit card status anchor bar */}
      <RoundedBox args={[0.85, 0.08, 0.016]} radius={0.02} position={[0.92, 0.48, 0.01]}>
        <meshStandardMaterial
          color={hasCard === 1 ? '#C8A46E' : '#363432'}
          emissive={hasCard === 1 ? '#C8A46E' : '#000000'}
          emissiveIntensity={hasCard === 1 ? 0.5 : 0}
          metalness={0.9}
          roughness={0.2}
        />
      </RoundedBox>
    </group>
  );
}
