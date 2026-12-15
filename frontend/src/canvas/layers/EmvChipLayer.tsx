import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useChurnStore } from '../../stores/useChurnStore';
import { CARD_HEIGHT, CARD_WIDTH, createBevelFrameGeometry, createRoundedCardShape } from './cardGeometry';
import { createLayerFocusState, stepLayerFocus } from './layerFocus';

const CHIP_RIM_BASE = new THREE.Color('#8F6F3D');
const CHIP_RIM_GLOW = new THREE.Color('#FFE09A');
const TRACE_GLOW = new THREE.Color('#FFE2A4');
const CARRIER_GLOW = new THREE.Color('#C8A46E');

interface EmvChipLayerProps {
  riskColorTarget: React.MutableRefObject<THREE.Color>;
}

export function EmvChipLayer({ riskColorTarget }: EmvChipLayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const carrierMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const rimMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const chipMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const focusStateRef = useRef(createLayerFocusState());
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

  const padMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#F2DCBA',
        emissive: '#A37D43',
        emissiveIntensity: 0.25,
        metalness: 0.92,
        roughness: 0.14,
      }),
    [],
  );

  const circuitMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#DFC498',
        emissive: '#C8A46E',
        emissiveIntensity: 0.9,
        metalness: 0.85,
        roughness: 0.22,
      }),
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
      padMat.dispose();
      circuitMat.dispose();
      circuitGeos.forEach((g) => g.dispose());
    };
  }, [carrierGeo, carrierRimGeo, padMat, circuitMat, circuitGeos]);

  useFrame((_state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    elapsedRef.current += delta;
    const t = useChurnStore.getState().transient;
    const ex = t.explodeFactor;
    g.visible = ex > 0.03;
    if (!g.visible) return;

    const { focus, dim } = stepLayerFocus(focusStateRef.current, delta, 2, t, false);
    const pulse = Math.sin(elapsedRef.current * 3.0) * 0.22 * focus;
    const layerScale = 1 + focus * 0.048 - dim * 0.015;
    const zLift = Math.min(1, ex * 2) * focus * 0.09;

    g.position.set(-ex * 0.2, ex * 0.4, 0.014 + ex * 0.56 + zLift);
    g.scale.set(layerScale, layerScale, 1 + focus * 0.28);

    if (carrierMatRef.current) {
      carrierMatRef.current.opacity = 0.94 - dim * 0.3;
      carrierMatRef.current.emissive.copy(CARRIER_GLOW);
      carrierMatRef.current.emissiveIntensity = focus * 0.16;
    }
    if (rimMatRef.current) {
      rimMatRef.current.emissive.lerpColors(CHIP_RIM_BASE, CHIP_RIM_GLOW, focus);
      rimMatRef.current.emissiveIntensity = Math.max(0.12, (0.42 + focus * 2.15 + pulse) * (1 - 0.72 * dim));
    }
    if (chipMatRef.current) {
      chipMatRef.current.emissiveIntensity = Math.max(0.1, (0.3 + focus * 1.25) * (1 - 0.65 * dim));
    }
    padMat.emissive.lerpColors(CHIP_RIM_BASE, CHIP_RIM_GLOW, focus * 0.85);
    padMat.emissiveIntensity = Math.max(0.08, (0.25 + focus * 1.45) * (1 - 0.65 * dim));

    circuitMat.emissive.lerp(riskColorTarget.current, 0.1);
    if (focus > 0.01) {
      circuitMat.emissive.lerp(TRACE_GLOW, focus * 0.75);
    }
    circuitMat.emissiveIntensity = Math.max(
      0.2,
      (0.85 + Math.sin(elapsedRef.current * 2.2) * 0.25 + focus * 1.9 + pulse) * (1 - 0.72 * dim),
    );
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
        <meshStandardMaterial ref={carrierMatRef} color="#27272F" metalness={0.55} roughness={0.34} transparent opacity={0.94} />
      </mesh>
      <mesh geometry={carrierRimGeo}>
        <meshStandardMaterial ref={rimMatRef} color="#C8A46E" emissive="#8F6F3D" emissiveIntensity={0.42} metalness={0.9} roughness={0.22} />
      </mesh>

      {/* Brushed Brass ISO-7816 EMV contact module */}
      <group position={[-1.02, 0.05, 0.012]}>
        <RoundedBox args={[0.52, 0.4, 0.018]} radius={0.04} smoothness={3}>
          <meshStandardMaterial ref={chipMatRef} color="#DFC498" emissive="#8A6B39" emissiveIntensity={0.3} metalness={0.88} roughness={0.2} />
        </RoundedBox>
        {padOffsets.map(([px, py], i) => (
          <RoundedBox key={i} args={[0.11, 0.14, 0.012]} radius={0.015} position={[px, py, 0.008]} material={padMat} />
        ))}
      </group>

      {circuitGeos.map((geo, i) => (
        <mesh key={i} geometry={geo} material={circuitMat} />
      ))}
    </group>
  );
}
