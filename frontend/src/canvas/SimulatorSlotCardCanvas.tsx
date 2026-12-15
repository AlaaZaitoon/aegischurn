import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { useChurnStore } from '../stores/useChurnStore';
import { BackplateLayer } from './layers/BackplateLayer';
import { FrontShellLayer } from './layers/FrontShellLayer';

const COLOR_BRASS = new THREE.Color('#C8A46E');
const COLOR_SAGE = new THREE.Color('#3E9B6C');
const COLOR_OCHRE = new THREE.Color('#D4943A');
const COLOR_VERMILION = new THREE.Color('#D94E41');

function InlineSlotCardMesh() {
  const rootRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);
  const riskColorTarget = useRef<THREE.Color>(COLOR_BRASS.clone());
  const riskIntensityRef = useRef<number>(0.45);

  useFrame((state, delta) => {
    const group = rootRef.current;
    if (!group) return;
    elapsedRef.current += delta;

    const { transient, prediction, cardFlipped } = useChurnStore.getState();
    const level = prediction?.risk_level ?? 'moderate';
    if (level === 'low') {
      riskColorTarget.current.copy(COLOR_SAGE);
      riskIntensityRef.current = 0.35;
    } else if (level === 'high') {
      riskColorTarget.current.copy(COLOR_VERMILION);
      riskIntensityRef.current = 0.95;
    } else {
      riskColorTarget.current.copy(COLOR_OCHRE);
      riskIntensityRef.current = 0.62;
    }

    // Fill #card-slot cleanly (88% box width/height fit) with zero scroll-chase offset
    const vp = state.viewport.getCurrentViewport(state.camera, [0, 0, 0]);
    const fitScale = Math.min((vp.width * 0.88) / 3.48, (vp.height * 0.88) / 2.22);
    const idleFloatY = Math.sin(elapsedRef.current * 1.35) * 0.015;
    const idleSwayY = Math.sin(elapsedRef.current * 0.85) * 0.035;

    group.position.set(0, idleFloatY, 0);
    group.scale.set(fitScale, fitScale, fitScale);

    const flipY = cardFlipped ? Math.PI : 0;
    const tiltX = transient.slotHover[1] * -0.14;
    const tiltY = transient.slotHover[0] * 0.18 + idleSwayY + flipY;

    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, tiltX, Math.min(1, delta * 12));
    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, tiltY, Math.min(1, delta * 12));
    group.rotation.z = 0;
  });

  return (
    <group ref={rootRef}>
      <FrontShellLayer riskColorTarget={riskColorTarget} riskIntensityRef={riskIntensityRef} sealed />
      <BackplateLayer riskColorTarget={riskColorTarget} riskIntensityRef={riskIntensityRef} sealed />
    </group>
  );
}

/**
 * Self-contained in-flow 3D card renderer for mobile #card-slot so native touch
 * scroll compositing keeps the card locked inside its container with zero jitter.
 */
export function SimulatorSlotCardCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const setWebglFailed = useChurnStore((s) => s.setWebglFailed);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? true),
      { rootMargin: '120px 0px', threshold: 0.01 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={hostRef} className="pointer-events-none h-full w-full" aria-hidden="true">
      <Canvas
        frameloop={inView ? 'always' : 'demand'}
        dpr={[1.5, 2.25]}
        camera={{ position: [0, 0, 4.4], fov: 38, near: 0.1, far: 25 }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: true, stencil: false }}
        onCreated={({ gl }) => {
          if (!gl.getContext()) setWebglFailed(true);
        }}
        style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <ambientLight intensity={0.72} color="#F2F0EC" />
        <directionalLight position={[3.5, 4.5, 5.5]} intensity={1.35} color="#FFF8EE" />
        <directionalLight position={[-3.5, -1, 4]} intensity={0.7} color="#DFC498" />
        <Environment frames={1} resolution={128}>
          <Lightformer
            form="rect"
            intensity={2.6}
            color="#F2F0EC"
            scale={[8, 3, 1]}
            position={[0, 4, 3]}
            rotation={[Math.PI / 3, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#C8A46E"
            scale={[5, 3, 1]}
            position={[-4, 1, 2]}
            rotation={[0, Math.PI / 2, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#DFC498"
            scale={[5, 3, 1]}
            position={[4, -1, 2]}
            rotation={[0, -Math.PI / 2, 0]}
          />
        </Environment>
        <InlineSlotCardMesh />
      </Canvas>
    </div>
  );
}
