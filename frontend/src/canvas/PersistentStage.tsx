import { useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { isConstrainedMobileViewport } from '../lib/deviceProfile';
import { useChurnStore } from '../stores/useChurnStore';
import { CameraRig } from './CameraRig';
import { ExplodedBankCard } from './ExplodedBankCard';

function SceneCompileNotifier() {
  const { gl, scene, camera } = useThree();
  const setSceneCompiled = useChurnStore((s) => s.setSceneCompiled);

  useEffect(() => {
    let innerId = 0;
    let settleId = 0;
    const outerId = requestAnimationFrame(() => {
      // Wait 1 frame so <Environment frames={1}> binds scene.environment, then pre-compile
      // all exploded sub-layers inside Preloader so Frame 4 scroll never stalls on GLSL compile.
      innerId = requestAnimationFrame(() => {
        const toggled: THREE.Object3D[] = [];
        scene.traverse((obj) => {
          if (!obj.visible) {
            obj.visible = true;
            toggled.push(obj);
          }
        });
        try {
          gl.compile(scene, camera);
        } finally {
          for (const obj of toggled) {
            obj.visible = false;
          }
        }
        settleId = requestAnimationFrame(() => setSceneCompiled(true));
      });
    });
    return () => {
      cancelAnimationFrame(outerId);
      cancelAnimationFrame(innerId);
      cancelAnimationFrame(settleId);
    };
  }, [gl, scene, camera, setSceneCompiled]);

  return null;
}

export function PersistentStage() {
  const [lowPerf, setLowPerf] = useState(false);
  const [webglSupported, setWebglSupported] = useState(true);
  const [isMobilePerf, setIsMobilePerf] = useState(() => isConstrainedMobileViewport());
  const stageActive = useChurnStore((s) => s.stageActive);
  const setSceneCompiled = useChurnStore((s) => s.setSceneCompiled);
  const setWebglFailed = useChurnStore((s) => s.setWebglFailed);

  useEffect(() => {
    let lastW = window.innerWidth;
    const syncViewportProfile = () => {
      // Ignore vertical-only Chrome URL bar resize noise on mobile phones
      if (Math.abs(window.innerWidth - lastW) > 8) {
        lastW = window.innerWidth;
        setIsMobilePerf(isConstrainedMobileViewport());
      }
    };
    window.addEventListener('resize', syncViewportProfile, { passive: true });
    return () => window.removeEventListener('resize', syncViewportProfile);
  }, []);

  useEffect(() => {
    try {
      const probe = document.createElement('canvas');
      const ctx = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!ctx) {
        setWebglSupported(false);
        setWebglFailed(true);
        setSceneCompiled(true);
      }
    } catch {
      setWebglSupported(false);
      setWebglFailed(true);
      setSceneCompiled(true);
    }
  }, [setSceneCompiled, setWebglFailed]);

  if (!webglSupported) {
    return null;
  }

  const useComposer = !isMobilePerf && !lowPerf;

  return (
    <div
      id="persistent-stage-wrapper"
      className={`no-print fixed inset-x-0 top-0 z-10 pointer-events-none ${
        isMobilePerf ? 'h-[100lvh]' : 'bottom-0'
      }`}
      aria-hidden="true"
    >
      <Canvas
        frameloop={stageActive ? 'always' : 'demand'}
        dpr={isMobilePerf ? [1, 1.75] : lowPerf ? [1, 1.05] : [1, 1.5]}
        camera={{ position: [0, 0, 6.2], fov: 40, near: 0.1, far: 45 }}
        gl={{
          antialias: !useComposer,
          powerPreference: 'high-performance',
          alpha: true,
          stencil: false,
        }}
        style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <ambientLight intensity={0.68} color="#F2F0EC" />
        <directionalLight position={[4, 5, 6]} intensity={1.35} color="#FFF8EE" />
        <directionalLight position={[-4, 1.5, 4]} intensity={0.75} color="#DFC498" />
        <pointLight position={[0.4, 0.2, 2.8]} intensity={2.2} distance={10} color="#F2E2C4" />
        <pointLight position={[2.2, -1.2, -2.4]} intensity={1.8} distance={9} color="#C8A46E" />

        {/* 100% offline procedural studio lighting via Lightformer panels (baked once) */}
        <Environment frames={1} resolution={isMobilePerf ? 128 : lowPerf ? 96 : 256}>
          <Lightformer
            form="rect"
            intensity={2.8}
            color="#F2F0EC"
            scale={[10, 4, 1]}
            position={[0, 5, 3]}
            rotation={[Math.PI / 3, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={2.6}
            color="#C8A46E"
            scale={[6, 3, 1]}
            position={[-5, 1.5, 2]}
            rotation={[0, Math.PI / 2, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.9}
            color="#DFC498"
            scale={[6, 4, 1]}
            position={[5, -0.5, 2.5]}
            rotation={[0, -Math.PI / 2, 0]}
          />
          <Lightformer
            form="ring"
            intensity={1.3}
            color="#DFC498"
            scale={[5, 5, 1]}
            position={[0, -4, -2]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </Environment>

        {!isMobilePerf && <PerformanceMonitor onDecline={() => setLowPerf(true)} />}
        <CameraRig />
        <ExplodedBankCard lowPerf={lowPerf} compactPerf={isMobilePerf} />
        <SceneCompileNotifier />

        {useComposer && (
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={0.92} intensity={0.34} />
            <Vignette darkness={0.42} offset={0.22} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
