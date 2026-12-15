import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useChurnStore } from '../../stores/useChurnStore';
import { isCreditCustomer } from '../../types/api';
import { CARD_HEIGHT, CARD_WIDTH, createBevelFrameGeometry, createRoundedCardShape } from './cardGeometry';
import { createLayerFocusState, stepLayerFocus } from './layerFocus';

const NFC_RIM_BASE = new THREE.Color('#6F5836');
const NFC_RIM_GLOW = new THREE.Color('#FFDE96');
const COIL_ACTIVE_EMISSIVE = new THREE.Color('#C8A46E');
const COIL_INACTIVE_EMISSIVE = new THREE.Color('#4A453F');
const COIL_GLOW_EMISSIVE = new THREE.Color('#FFE09E');
const SUBSTRATE_GLOW = new THREE.Color('#C8A46E');
const INACTIVE_NODE_EMISSIVE = new THREE.Color('#FFE09E');

export function NfcCoilLayer({ compactPerf = false }: { compactPerf?: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const substrateMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const rimMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const anchorMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const nodeMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const focusStateRef = useRef(createLayerFocusState());
  const elapsedRef = useRef(0);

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

  const substrateRimGeo = useMemo(
    () => createBevelFrameGeometry(CARD_WIDTH - 0.14, CARD_HEIGHT - 0.14, 0.022, 0.12, 0.012),
    [],
  );

  const coilRings = useMemo(
    () => [
      createBevelFrameGeometry(CARD_WIDTH - 0.34, CARD_HEIGHT - 0.34, 0.014, 0.09),
      createBevelFrameGeometry(CARD_WIDTH - 0.46, CARD_HEIGHT - 0.46, 0.012, 0.07),
      createBevelFrameGeometry(CARD_WIDTH - 0.58, CARD_HEIGHT - 0.58, 0.01, 0.06),
    ],
    [],
  );

  const coilMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: isActive === 1 ? '#DFC498' : '#8A8378',
        emissive: isActive === 1 ? '#C8A46E' : '#4A453F',
        emissiveIntensity: isActive === 1 ? 0.88 : 0.28,
        metalness: 0.88,
        roughness: 0.22,
      }),
    [isActive],
  );

  useEffect(() => {
    return () => {
      substrateGeo.dispose();
      substrateRimGeo.dispose();
      coilRings.forEach((g) => g.dispose());
    };
  }, [substrateGeo, substrateRimGeo, coilRings]);

  useEffect(() => {
    return () => {
      coilMat.dispose();
    };
  }, [coilMat]);

  useFrame((_state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    elapsedRef.current += delta;
    const t = useChurnStore.getState().transient;
    const ex = t.explodeFactor;
    g.visible = ex > 0.03;
    if (!g.visible) return;

    const { focus, dim } = stepLayerFocus(focusStateRef.current, delta, 3, t, false);
    const pulse = Math.sin(elapsedRef.current * 3.0) * 0.22 * focus;
    const layerScale = 1 + focus * 0.048 - dim * 0.015;
    const zLift = Math.min(1, ex * 2) * focus * 0.1;

    g.position.set(0, 0, zLift);
    g.scale.set(layerScale, layerScale, 1 + focus * 0.28);

    if (substrateMatRef.current) {
      substrateMatRef.current.opacity = 0.76 - dim * 0.28;
      substrateMatRef.current.emissive.copy(SUBSTRATE_GLOW);
      substrateMatRef.current.emissiveIntensity = focus * 0.16;
    }
    if (rimMatRef.current) {
      rimMatRef.current.emissive.lerpColors(NFC_RIM_BASE, NFC_RIM_GLOW, focus);
      rimMatRef.current.emissiveIntensity = Math.max(0.1, (0.24 + focus * 2.15 + pulse) * (1 - 0.72 * dim));
    }

    const baseCoilEmissive = isActive === 1 ? COIL_ACTIVE_EMISSIVE : COIL_INACTIVE_EMISSIVE;
    const baseCoilIntensity = isActive === 1 ? 0.88 : 0.34;
    coilMat.emissive.lerpColors(baseCoilEmissive, COIL_GLOW_EMISSIVE, focus * 0.82);
    coilMat.emissiveIntensity = Math.max(0.14, (baseCoilIntensity + focus * 1.85 + pulse) * (1 - 0.7 * dim));

    nodeMatRefs.current.forEach((mat, idx) => {
      if (!mat) return;
      const active = idx < numProducts;
      if (active) {
        mat.emissiveIntensity = Math.max(0.35, (1.15 + focus * 1.35 + pulse * 0.5) * (1 - 0.65 * dim));
      } else {
        mat.emissive.copy(INACTIVE_NODE_EMISSIVE);
        mat.emissiveIntensity = focus * 0.32;
      }
    });

    if (anchorMatRef.current) {
      const baseAnchor = hasCard === 1 ? 0.5 : 0.08;
      anchorMatRef.current.emissiveIntensity = Math.max(0.05, (baseAnchor + focus * 1.2) * (1 - 0.65 * dim));
    }
  });

  const nodeSlots = [-0.9, -0.3, 0.3, 0.9];

  return (
    <group ref={groupRef}>
      <mesh geometry={substrateGeo}>
        <meshStandardMaterial ref={substrateMatRef} color="#23232B" metalness={0.45} roughness={0.4} transparent opacity={0.76} />
      </mesh>
      <mesh geometry={substrateRimGeo}>
        <meshStandardMaterial ref={rimMatRef} color="#C8A46E" emissive="#6F5836" emissiveIntensity={0.24} metalness={0.88} roughness={0.24} />
      </mesh>

      {coilRings.map((ringGeo, idx) => (
        <mesh key={idx} geometry={ringGeo} scale={[1, 1, 0.25]} material={coilMat} />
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
                ref={(el) => {
                  nodeMatRefs.current[idx] = el;
                }}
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
          ref={anchorMatRef}
          color={hasCard === 1 ? '#C8A46E' : '#363432'}
          emissive={hasCard === 1 ? '#C8A46E' : '#8F6F3D'}
          emissiveIntensity={hasCard === 1 ? 0.5 : 0.08}
          metalness={0.9}
          roughness={0.2}
        />
      </RoundedBox>
    </group>
  );
}
